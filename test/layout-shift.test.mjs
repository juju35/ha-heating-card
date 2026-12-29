// Browser test (Chromium through Playwright): a state update must not move the page. Home Assistant's <ha-card> and
// <ha-icon> render their shadow DOM a microtask after they are connected (the stand-ins below do the same): a card
// that rewrote its shadow root on every update collapsed to its border while the status pill was measured, which
// shortened the page and scrolled it (the dashboard jumped on every sensor change). Each card is mounted at the bottom
// of a scrolled page (no scroll anchoring, as in Safari) and gets 20 updates, half of them to an entity it does not
// show: those change nothing in its DOM, the others patch it in place (no node removed, <ha-card> and the icons
// kept), and neither the card's height nor the scroll position moves.
// Skipped when Playwright or Chromium is not installed.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { mockHass, weeks } from "../scripts/mock-states.mjs";
import { source } from "./source.mjs";

const src = source;
const STAND_INS = `
customElements.define("ha-card", class extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    const root = this.attachShadow({ mode: "open" });
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(":host{display:block;border:1px solid #ddd;border-radius:12px;overflow:hidden}");
    root.adoptedStyleSheets = [sheet];
    this.updateComplete = new Promise((done) => queueMicrotask(() => { root.innerHTML = "<slot></slot>"; done(true); }));
  }
});
customElements.define("ha-icon", class extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    const root = this.attachShadow({ mode: "open" });
    queueMicrotask(() => { root.innerHTML = '<span style="display:inline-flex;width:var(--mdc-icon-size,24px);height:var(--mdc-icon-size,24px)"></span>'; });
  }
});`;

let browser;
let skip = false;
before(async () => {
  try {
    const { chromium } = await import("playwright");
    browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  } catch (err) {
    skip = `Chromium not available: ${err.message.split("\n")[0]}`;
  }
});
after(() => browser?.close());

const { callService, callWS, ...hass } = mockHass();
const CASES = [
  ["heating-card", {}],
  ["heating-mini-card", {}],
  ["heating-mini-card", { entity: "climate.salon_thermostat" }],
  ["heating-overview-card", {}],
];

test("state updates patch the cards in place: no DOM change for other entities, no height change, no scroll", { timeout: 120000 }, async (t) => {
  if (skip) return t.skip(skip);
  for (const [tag, config] of CASES) {
    const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
    await page.setContent(
      "<!doctype html><body style='margin:0;font-family:Arial,sans-serif;overflow-anchor:none'><div style='height:1500px'></div><div id='root' style='width:400px'></div><div style='height:40px'></div></body>",
    );
    await page.addScriptTag({ content: STAND_INS });
    await page.addScriptTag({ content: src });
    const r = await page.evaluate(
      async ({ tag, config, hass, weeks }) => {
        const frame = () => new Promise((res) => requestAnimationFrame(res));
        const el = document.createElement(tag);
        el.setConfig({ type: `custom:${tag}`, ...config });
        let h = { ...hass, callService: async () => {}, callWS: async (m) => ({ response: { [m.target?.entity_id]: weeks[m.target?.entity_id] } }) };
        el.hass = h;
        document.getElementById("root").appendChild(el);
        for (let i = 0; i < 10; i++) await frame();
        window.scrollTo(0, document.documentElement.scrollHeight);
        await frame();
        const scroll = window.scrollY;
        const height = el.getBoundingClientRect().height;
        const kept = [...el.shadowRoot.querySelectorAll("ha-card, ha-icon")];
        const log = { unrelated: 0, removed: 0, heights: new Set([height]) };
        let own = false;
        const mo = new MutationObserver((ms) => {
          for (const m of ms) {
            if (!own) log.unrelated++;
            log.removed += [...m.removedNodes].filter((n) => n.nodeType === 1).length;
          }
        });
        mo.observe(el.shadowRoot, { subtree: true, childList: true, attributes: true, characterData: true });
        for (let i = 0; i < 20; i++) {
          own = i % 2 === 1;
          const states = { ...h.states };
          if (own) {
            const id = "climate.salon_thermostat";
            states[id] = { ...states[id], attributes: { ...states[id].attributes, current_temperature: 19 + i / 10 } };
          } else states["sensor.unrelated"] = { entity_id: "sensor.unrelated", state: String(i), attributes: {} };
          h = { ...h, states };
          el.hass = h;
          for (let f = 0; f < 3; f++) {
            await frame();
            log.heights.add(el.getBoundingClientRect().height);
          }
          // Records of this update are counted under its kind.
          for (const m of mo.takeRecords()) {
            if (!own) log.unrelated++;
            log.removed += [...m.removedNodes].filter((n) => n.nodeType === 1).length;
          }
        }
        mo.disconnect();
        return {
          unrelated: log.unrelated,
          removed: log.removed,
          heights: [...log.heights],
          drift: window.scrollY - scroll,
          kept: kept.every((n) => n.isConnected),
        };
      },
      { tag, config, hass, weeks },
    );
    const label = `${tag} ${JSON.stringify(config)}`;
    assert.equal(r.unrelated, 0, `${label}: an update of another entity changes nothing`);
    assert.equal(r.removed, 0, `${label}: an update of its entities removes no node`);
    assert.ok(r.kept, `${label}: <ha-card> and the icons are kept`);
    assert.deepEqual(r.heights, [r.heights[0]], `${label}: the height never changes`);
    assert.equal(r.drift, 0, `${label}: the page does not scroll`);
    await page.close();
  }
});

// card-mod (#107 of ha-climate-air-card) inserts a <card-mod> element into the card's shadow root once the card has
// drawn: folding a section and the state updates patch the card around it, never removing it.
test("card-mod's element in the shadow root survives a section fold and the state updates", { timeout: 60000 }, async (t) => {
  if (skip) return t.skip(skip);
  const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
  await page.setContent("<!doctype html><body><div id='root' style='width:400px'></div></body>");
  await page.addScriptTag({ content: STAND_INS });
  await page.addScriptTag({ content: src });
  const r = await page.evaluate(
    async ({ hass, weeks }) => {
      const frame = () => new Promise((res) => requestAnimationFrame(res));
      const el = document.createElement("heating-card");
      el.setConfig({ type: "custom:heating-card", entity: "climate.salon_thermostat", pilot_wire: "select.salon_radiateur_fil_pilote" });
      let h = { ...hass, callService: async () => {}, callWS: async (m) => ({ response: { [m.target?.entity_id]: weeks[m.target?.entity_id] } }) };
      el.hass = h;
      document.getElementById("root").appendChild(el);
      for (let i = 0; i < 5; i++) await frame();
      const mod = document.createElement("card-mod");
      mod.innerHTML = "<style>.name{color:rgb(255,0,0)}</style>";
      el.shadowRoot.appendChild(mod);
      el.shadowRoot.querySelector('[data-section="pilot_wire"]')?.click();
      await frame();
      const id = "climate.salon_thermostat";
      for (let i = 0; i < 6; i++) {
        const st = h.states[id];
        h = { ...h, states: { ...h.states, [id]: { ...st, state: i % 2 ? "off" : "heat", attributes: { ...st.attributes, current_temperature: 19 + i / 10 } } } };
        el.hass = h;
        await frame();
      }
      return { connected: mod.isConnected, last: el.shadowRoot.lastChild === mod, cards: el.shadowRoot.querySelectorAll("ha-card").length };
    },
    { hass, weeks },
  );
  assert.ok(r.connected, "the <card-mod> element is still in the shadow root");
  assert.ok(r.last, "it stays after the card's own nodes");
  assert.equal(r.cards, 1, "the card is not drawn twice around it");
  await page.close();
});

// Safari has no scroll anchoring: a card above the visible part of the page that changes height (a zone going offline,
// the compact view unfolded) would push what is on screen. The card scrolls the page by the same amount itself, once
// per grid row (two mini cards side by side grow together). Chromium plays Safari here: `overflow-anchor: none` and no
// `CSS.supports("overflow-anchor")`.
test("without scroll anchoring (Safari), a card above the screen that changes height does not move the page", { timeout: 60000 }, async (t) => {
  if (skip) return t.skip(skip);
  for (const ids of [["climate.salon_thermostat"], ["climate.salon_thermostat", "climate.chambre_vanne"]]) {
    const page = await browser.newPage({ viewport: { width: 500, height: 700 } });
    await page.setContent(
      "<!doctype html><body style='margin:0;font-family:Arial,sans-serif;overflow-anchor:none'><div style='height:1500px'></div><div id='grid' style='display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:8px;width:400px'></div><div id='marker' style='height:20px'></div><div style='height:3000px'></div></body>",
    );
    await page.addScriptTag({ content: `CSS.supports = () => false;${STAND_INS}` });
    await page.addScriptTag({ content: src });
    const r = await page.evaluate(
      async ({ hass, ids }) => {
        const frame = () => new Promise((res) => requestAnimationFrame(res));
        let h = { ...hass, callService: async () => {}, callWS: async () => ({}) };
        const els = ids.map((id) => {
          const wrap = document.createElement("div");
          wrap.style.gridColumn = `span ${12 / ids.length}`;
          const el = document.createElement("heating-mini-card");
          el.setConfig({ type: "custom:heating-mini-card", entity: id });
          el.hass = h;
          wrap.appendChild(el);
          document.getElementById("grid").appendChild(wrap);
          return el;
        });
        for (let i = 0; i < 10; i++) await frame();
        const marker = document.getElementById("marker");
        window.scrollTo(0, marker.getBoundingClientRect().top + window.scrollY - 40);
        await frame();
        const out = [];
        const step = async (fn) => {
          const top = marker.getBoundingClientRect().top;
          const height = els[0].getBoundingClientRect().height;
          fn();
          for (let i = 0; i < 3; i++) await frame();
          out.push({ grew: els[0].getBoundingClientRect().height - height, moved: marker.getBoundingClientRect().top - top });
        };
        await step(() => els[0]._setZoom(true));
        await step(() => {
          const id = ids[0];
          h = { ...h, states: { ...h.states, [id]: { ...h.states[id], state: "unavailable" } } };
          for (const el of els) el.hass = h;
        });
        await step(() => els[0]._setZoom(false));
        return out;
      },
      { hass, ids },
    );
    const label = `${ids.length} card(s) in the row`;
    assert.ok(r.some((s) => Math.abs(s.grew) > 10), `${label}: the card's height changes`);
    for (const s of r) assert.ok(Math.abs(s.moved) < 1, `${label}: what is on screen stays put (${JSON.stringify(r)})`);
    await page.close();
  }
});

test("compact tiles compare targets and keep native preheating visible (#85)", async (t) => {
  if (skip) return t.skip(skip);
  const page = await browser.newPage();
  t.after(() => page.close());
  await page.addScriptTag({ content: STAND_INS });
  await page.addScriptTag({ content: src });
  await page.evaluate((h) => {
    const entity = "climate.salon_thermostat";
    Object.assign(h.states[entity].attributes, { hvac_action: "preheating", temperature: 21 });
    h.states["sensor.plan"] = { state: "17", attributes: {} };
    h.states["binary_sensor.warm"] = { state: "on", attributes: {} };
    const el = document.createElement("heating-overview-card");
    el.setConfig({ compact: true, zones: [{ entity, scheduled_temperature: "sensor.plan", preheating_active: "binary_sensor.warm" }, "climate.bureau_thermostat"], sort: "area" });
    el.hass = { ...h, callService: async () => {}, callWS: async () => ({}) };
    document.body.appendChild(el);
  }, hass);
  const tile = page.locator(".tile").first();
  await tile.waitFor({ timeout: 3000 });
  assert.match(await tile.innerText(), /→ 21°/);
  assert.match(await tile.innerText(), /Scheduled target 17 °C/);
  assert.equal((await tile.innerText()).match(/Preheating/g)?.length, 1);
});
