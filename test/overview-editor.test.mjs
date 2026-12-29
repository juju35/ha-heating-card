// The overview in a real page: its buttons over the tiles, the unfolded zone, and the list of its visual editor. Needs
// Chromium (`npx playwright install chromium`).
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { mockHass } from "../scripts/mock-states.mjs";
import { source } from "./source.mjs";

let browser = null;
try {
  const { chromium } = await import("playwright");
  browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
} catch {}
after(() => browser?.close());

const live = (name, tag, config, run) =>
  test(name, { skip: !browser && "no Chromium" }, async () => {
    const page = await browser.newPage({ viewport: { width: 1000, height: 1600 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setContent('<!doctype html><div id="root" style="width: 440px"></div>');
    await page.evaluate(() => customElements.define("ha-card", class extends HTMLElement {
      constructor() {
        super();
        this.attachShadow({ mode: "open" }).innerHTML = "<style>:host { display: block }</style><slot></slot>";
      }
    }));
    await page.addScriptTag({ content: source });
    await page.evaluate(([t, c, hass]) => {
      Object.assign(window, { calls: [], sent: [] });
      Object.assign(hass, { callService: async (...a) => void window.calls.push(a), callWS: async () => ({}), callApi: async () => [] });
      const el = document.createElement(t);
      window.el = el;
      el.addEventListener("config-changed", (ev) => window.sent.push(ev.detail.config));
      el.setConfig({ type: `custom:${t}`, ...c });
      document.querySelector("#root").append(el);
      el.hass = hass;
    }, [tag, config, JSON.parse(JSON.stringify(mockHass()))]);
    try {
      await run(page);
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  });

live("a tile unfolds under the header, its − and + act on their own, and nothing is drawn again for nothing", "heating-overview-card", {}, async (page) => {
  const tile = (name) => page.locator(".tile", { hasText: name });
  await tile("Living room").locator('[data-value="1"]').click();
  await page.waitForFunction(() => window.calls.length);
  assert.deepEqual(await page.evaluate(() => window.calls), [["climate", "set_temperature", { entity_id: "climate.salon_thermostat", temperature: 21.5 }]]);
  assert.equal(await page.locator(".ovpanel").count(), 0);
  await tile("Bedroom").locator(".ovhit").click({ position: { x: 20, y: 20 } });
  assert.equal(await page.locator(".ovpanel .ovhead b").innerText(), "Bedroom");
  assert.equal(await page.locator(".tile").count(), 4);
  const changes = await page.evaluate(async () => {
    let n = 0;
    new MutationObserver((l) => (n += l.length)).observe(window.el.shadowRoot, { childList: true, subtree: true, attributes: true, characterData: true });
    for (let i = 0; i < 5; i++) window.el.hass = { ...window.el.hass };
    await new Promise((r) => setTimeout(r, 50));
    return n;
  });
  assert.equal(changes, 0);
  // The orders of the unfolded zone go to it.
  await page.locator('.ovpanel [data-action="preset"][data-value="comfort"]').click();
  assert.deepEqual(await page.evaluate(() => window.calls.at(-1)), ["climate", "set_preset_mode", { entity_id: "climate.chambre_vanne", preset_mode: "comfort" }]);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".ovpanel").count(), 0);
});

live("the editor lists the zones: their picture, their order, hidden ones, back to automatic", "heating-overview-card-editor", { title: "Home" }, async (page) => {
  const rows = page.locator("heating-overview-zones-editor .rows .row");
  const last = () => page.evaluate(() => window.sent.at(-1));
  assert.deepEqual(await rows.locator(".txt b").allInnerTexts(), ["Living room", "Bedroom", "Office", "Bathroom"]);
  assert.equal(await page.evaluate(() => window.sent.length), 0);
  await rows.nth(1).locator('[data-act="pick"]').click();
  await page.locator('[data-act="choose"][data-value="stove"]').click();
  const found = ["climate.salon_thermostat", { entity: "climate.chambre_vanne", illustration: "stove" }, "climate.bureau_thermostat", "select.salle_de_bain_seche_serviettes"];
  assert.deepEqual(await last(), { type: "custom:heating-overview-card-editor", title: "Home", entities: found });
  await rows.nth(2).locator(".grip").focus();
  await page.keyboard.press("ArrowUp");
  assert.deepEqual((await last()).entities, [found[0], found[2], found[1], found[3]]);
  await rows.first().locator('[data-act="eye"]').click();
  assert.deepEqual((await last()).entities[0], { entity: "climate.salon_thermostat", hidden: true });
  await page.locator('[data-act="reset"]').click();
  assert.deepEqual(await last(), { type: "custom:heating-overview-card-editor", title: "Home" });
});
