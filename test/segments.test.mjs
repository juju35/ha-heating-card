// Browser test (Chromium through Playwright) of the rows of choices (modes, presets, pilot wire orders) in long
// languages: every label shown is whole (wrapped on two lines at most, never cut) and no button leaves its row.
// Skipped when Playwright or Chromium is not installed.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { areas, devices, entities, floors, states, weeks } from "../scripts/mock-states.mjs";
import { source } from "./source.mjs";

const HA_CARD = `customElements.define("ha-card", class extends HTMLElement { constructor() { super();
  this.attachShadow({ mode: "open" }).innerHTML = "<style>:host{display:block;overflow:hidden}</style><slot></slot>"; } });`;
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

test("rows of choices: whole labels, on two lines at most, inside their row (« Frost protection », #60)", { timeout: 300000 }, async (t) => {
  if (skip) return t.skip(skip);
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  await page.setContent("<!doctype html><body style='margin:0;font-family:Roboto,Arial,sans-serif'></body>");
  await page.addScriptTag({ content: HA_CARD });
  await page.addScriptTag({ content: source });
  const cases = [];
  for (const language of ["en", "de", "pl", "el", "ru", "hu", "sr"]) for (const zone of [0, 3]) for (const width of [340, 400, 460, 500]) cases.push({ language, zone, width });
  const results = await page.evaluate(
    async ({ cases, data }) => {
      const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await document.fonts.ready;
      const out = [];
      for (const c of cases) {
        const box = document.body.appendChild(document.createElement("div"));
        box.style.width = `${c.width}px`;
        const el = document.createElement("heating-card");
        el.setConfig({ type: "custom:heating-card", language: c.language });
        el.hass = { ...data, language: c.language, locale: { language: c.language }, themes: { darkMode: false }, callService: async () => {},
                    callWS: async (m) => ({ response: { [m.target?.entity_id]: data.weeks[m.target?.entity_id] } }) };
        box.appendChild(el);
        await frame();
        el.shadowRoot.querySelector(`[data-action="zone"][data-zone="${c.zone}"]`)?.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true, detail: 1 }));
        await frame();
        for (const row of el.shadowRoot.querySelectorAll(".segments")) {
          const r = row.getBoundingClientRect();
          for (const seg of row.querySelectorAll(".seg")) {
            const s = seg.getBoundingClientRect();
            const sl = seg.querySelector(".sl");
            const shown = sl && sl.getClientRects().length && getComputedStyle(sl).display !== "none";
            const cs = shown ? getComputedStyle(sl) : null;
            const lh = shown ? parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2 : 0;
            out.push({
              ...c,
              label: seg.getAttribute("title"),
              out: Math.max(r.left - s.left, s.right - r.right),
              cut: shown ? sl.scrollWidth - sl.clientWidth : 0,
              lines: shown ? Math.round(sl.getBoundingClientRect().height / lh) : 0,
            });
          }
        }
        box.remove();
      }
      return out;
    },
    { cases, data: { states, entities, devices, areas, floors, weeks } },
  );
  await page.close();
  assert.ok(results.some((r) => r.lines > 0), "no label measured");
  for (const r of results) {
    const at = `"${r.label}" ${r.language} zone ${r.zone} ${r.width}px`;
    assert.ok(r.out <= 0.5, `button ${r.out}px out of its row: ${at}`);
    assert.ok(r.cut <= 0.5, `label cut by ${r.cut}px: ${at}`);
    assert.ok(r.lines <= 2, `label on ${r.lines} lines: ${at}`);
  }
});
