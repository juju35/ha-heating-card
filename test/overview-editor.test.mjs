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

live("a zone unfolds under the row of its tile: the page never goes up, nor when it is folded back", "heating-overview-card", {}, async (page) => {
  await page.setViewportSize({ width: 1000, height: 500 });
  await page.evaluate(() => {
    for (const where of ["afterbegin", "beforeend"]) document.body.insertAdjacentHTML(where, '<div style="height: 1500px"></div>');
    window.tile = () => [...window.el.shadowRoot.querySelectorAll(".tile")].at(-1).getBoundingClientRect();
    window.scrollTo(0, window.scrollY + window.tile().bottom - 300);
  });
  const at = () => page.evaluate(() => ({ y: Math.round(window.scrollY), tile: window.tile().bottom, panel: window.el.shadowRoot.querySelector(".ovpanel")?.getBoundingClientRect().top }));
  const before = await at();
  await page.locator(".tile .ovhit").last().click({ position: { x: 60, y: 8 } });
  await page.waitForTimeout(700);
  const open = await at();
  assert.ok(open.y >= before.y, `${before.y} -> ${open.y}`);
  assert.ok(open.panel >= open.tile && open.panel - open.tile < 40, JSON.stringify(open));
  await page.locator(".tile .ovhit").last().click({ position: { x: 60, y: 8 } });
  await page.waitForTimeout(100);
  const folded = await at();
  assert.equal(folded.panel, undefined);
  assert.equal(folded.y, open.y);
});

live("a zone that starts heating keeps its place under the finger, then takes its own", "heating-overview-card", { sort: "state", group_by: "none" }, async (page) => {
  const places = await page.evaluate(() => {
    const names = () => [...window.el.shadowRoot.querySelectorAll(".tname")].map((n) => n.textContent).join();
    const before = names();
    window.el.dispatchEvent(new Event("pointermove"));
    const { hass } = window.el;
    const states = Object.fromEntries(Object.entries(hass?.states || window.el._hass.states).map(([id, s]) => [id, id.startsWith("climate.") ? { ...s, state: "heat", attributes: { ...s.attributes, hvac_action: s.attributes.hvac_action === "heating" ? "idle" : "heating" } } : s]));
    window.el.hass = { ...window.el._hass, states };
    const held = names();
    window.el._settled = 0;
    window.el._refresh();
    return { before, held, after: names() };
  });
  assert.equal(places.held, places.before);
  assert.notEqual(places.after, places.before);
});

live("a state that changes in something the card does not show writes nothing", "heating-overview-card", {}, async (page) => {
  const changes = await page.evaluate(async () => {
    await new Promise((r) => setTimeout(r, 100));
    let n = 0;
    new MutationObserver((l) => (n += l.length)).observe(window.el.shadowRoot, { childList: true, subtree: true, attributes: true, characterData: true });
    const hass = window.el._hass;
    for (let i = 0; i < 5; i++) window.el.hass = { ...hass, states: Object.fromEntries(Object.entries(hass.states).map(([id, s]) => [id, { ...s, last_reported: String(i) }])) };
    await new Promise((r) => setTimeout(r, 50));
    return n;
  });
  assert.equal(changes, 0);
});

live("a new alert takes its place ten seconds after the card was touched, by itself", "heating-overview-card", { sort: "state", group_by: "none" }, async (page) => {
  const places = await page.evaluate(async () => {
    const { el } = window;
    const names = () => [...el.shadowRoot.querySelectorAll(".tname")].map((n) => n.textContent);
    const last = names().at(-1);
    const id = el._zonesNow.find((z) => z.name === last).id;
    el._settled = Date.now() - 9700;
    const hass = el._hass;
    el.hass = { ...hass, states: { ...hass.states, [id]: { ...hass.states[id], state: "unavailable" } } };
    const held = names().at(-1) === last;
    await new Promise((r) => setTimeout(r, 600));
    return { held, after: names().indexOf(last), alerts: el.shadowRoot.querySelectorAll(".tile.alert").length };
  });
  assert.equal(places.held, true);
  assert.ok(places.after < places.alerts, JSON.stringify(places));
});
