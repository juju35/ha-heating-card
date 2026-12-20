import assert from "node:assert/strict";
import { test } from "node:test";
import { FIRE_NOW, mockHass } from "../scripts/mock-states.mjs";
import { load } from "./load.mjs";

const NOW = Date.parse(FIRE_NOW);
const hc = load({ now: NOW });
const plain = (x) => JSON.parse(JSON.stringify(x));
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const MIN = 60000;

// The wood stove of the mock home (no integration: a flue probe and the room's sensor), swept on 30 January.
const WOOD = {
  zones: [{ name: "Wood stove", illustration: "stove", temperature: "sensor.poele_bois_piece", entities: { flue_gas: "sensor.poele_bois_fumees" } }],
  chimney_sweep: "2026-01-30",
  wood_per_hour: 0.0125,
  wood_unit: "stere",
};
const hass = (overrides) => mockHass(overrides, { locale: { language: "en", time_format: "24" }, config: { unit_system: { temperature: "°C" }, time_zone: "UTC" } });
const card = async (config, h = hass()) => {
  const c = new hc.HeatingCard();
  c.setConfig(config);
  c.hass = h;
  await tick();
  c.hass = { ...h };
  return c;
};
const html = (c) => c.shadowRoot.innerHTML;
const text = (c) => html(c).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

test("a fire is a run of statistics above the threshold, two runs apart two fires", () => {
  const row = (m, v) => ({ start: NOW + m * MIN, end: NOW + (m + 5) * MIN, max: v });
  const rows = hc.statRows([row(0, 30), row(5, 80), row(10, 250), row(15, 120), row(20, 40), row(25, 40), row(30, 90), row(35, 70)]);
  const fires = plain(hc.fireSessions(rows, 60));
  assert.deepEqual(fires.map((f) => [(f.start - NOW) / MIN, (f.end - NOW) / MIN, f.peak]), [[5, 20, 250], [30, 40, 90]]);
  // Statistics' start and end in seconds (older Home Assistant) read as moments too.
  assert.equal(hc.statRows([{ start: NOW / 1000, end: NOW / 1000 + 300, mean: 5 }], "mean")[0].start, NOW);
});

test("a wood fire's loads are the times the flue rose over the reload line again", () => {
  const vals = [20, 150, 250, 180, 90, 80, 200, 260, 95, 210, 120, 70];
  const rows = hc.statRows(vals.map((v, i) => ({ start: NOW + i * 5 * MIN, end: NOW + (i + 1) * 5 * MIN, mean: v })), "mean");
  assert.equal(hc.loadsOf(rows, { start: NOW, end: NOW + 60 * MIN }, 100), 3);
  assert.equal(hc.loadsOf(rows, { start: NOW, end: NOW + 20 * MIN }, 100), 1);
});

test("the season starts on 1 September where Home Assistant is, and °F sensors get °F thresholds", () => {
  assert.equal(new Date(hc.seasonStart("UTC", NOW)).toISOString(), "2026-09-01T00:00:00.000Z");
  assert.equal(new Date(hc.seasonStart("America/New_York", Date.parse("2027-03-15T12:00:00Z"))).toISOString(), "2026-09-01T04:00:00.000Z");
  assert.equal(new Date(hc.tzDayStart("Europe/Paris", Date.parse("2026-12-20T23:30:00Z"))).toISOString(), "2026-12-20T23:00:00.000Z");
  assert.equal(hc.inUnit(60, "°F"), 140);
  assert.equal(hc.inUnit(60, "°C"), 60);
});

test("the chimney sweep is due a year (or sweep_every months) after the last one, from a date or an entity", () => {
  const last = hc.sweepDate({ states: {} }, "2026-01-30", "UTC");
  assert.deepEqual(plain(hc.sweepDue(last, undefined, NOW, "UTC")).days, 41);
  assert.equal(Math.round(hc.sweepDue(last, 12, NOW, "UTC").frac * 100), 89);
  assert.equal(hc.sweepDue(last, 6, NOW, "UTC").days, -143);
  const h = { states: { "input_datetime.ramonage": { state: "2026-03-02", attributes: { has_date: true, year: 2026, month: 3, day: 2 } } } };
  assert.equal(new Date(hc.sweepDate(h, "input_datetime.ramonage", "UTC")).toISOString(), "2026-03-02T00:00:00.000Z");
  assert.equal(hc.sweepDate(h, "input_datetime.missing", "UTC"), null);
});

test("a wood stove shows the fire now, tonight's flue, the week's fires, the sweep and the season folded", async () => {
  const c = await card(WOOD);
  const t = text(c);
  for (const s of ["Fire lit · 2 h 14", "Flue 245 °C good draught", "Room 21.5 °C +3.2 since lit", "Lit at 17:40", "Flue today", "17:00", "under 100 °C: reload", "Fires · 7 days 10 fires · 23 h", "Due in 41 days", "every year · Jan 30", "This season 38 fires · 96 h"]) {
    assert.ok(t.includes(s), s);
  }
  // Under the illustrated header, the stove drawn: no hero repeating the room's temperature, no thermometer badge.
  assert.ok(!html(c).includes('class="hero"'));
  assert.ok(html(c).includes('data-section="season" aria-expanded="false"'));
  assert.ok(!t.includes("Saturday"));
  // Today's bar in full color, the others lighter; the curve starts at 17:00.
  assert.equal((html(c).match(/class="fd today"/g) || []).length, 1);
});

test("the season unfolded: its fires, hours, wood burnt and the last two fires with their loads", async () => {
  const c = await card({ ...WOOD, expanded: ["season"] });
  const t = text(c);
  for (const s of ["Fires 38", "Hours 96 h", "Wood ≈ 1.2 stere", "Saturday 15:10 – 23:30 · 3 loads 8 h 20", "Friday 18:00 – 22:45 4 h 45"]) assert.ok(t.includes(s), s);
  assert.ok(!t.includes("Thursday"));
});

test("This season stays folded whatever collapsed lists, and expanded unfolds it", async () => {
  for (const collapsed of [undefined, ["schedule"], []]) {
    const c = await card({ ...WOOD, collapsed });
    assert.ok(html(c).includes('data-section="season" aria-expanded="false"'), String(collapsed));
  }
  const open = await card({ ...WOOD, collapsed: ["schedule"], expanded: ["season"] });
  assert.ok(html(open).includes('data-section="season" aria-expanded="true"'));
  // The status pill keeps « Burning »; the time burnt is the subtitle's.
  assert.ok(/class="stt">Burning</.test(html(open)));
});

test("a cold flue: the fire is out, the last one shown instead of when it was lit", async () => {
  const c = await card(WOOD, hass({ "sensor.poele_bois_fumees": { state: "35" } }));
  const t = text(c);
  assert.ok(t.includes("Flue 35 °C out"), t);
  assert.ok(t.includes("Last fire"));
  assert.ok(!t.includes("Lit at"));
  assert.ok(!t.includes("Burning"));
});

test("a °F flue probe burns over 140 °F and asks for a log under 212 °F", async () => {
  const c = await card(WOOD, hass({ "sensor.poele_bois_fumees": { state: "190", unit_of_measurement: "°F" } }));
  const t = text(c);
  assert.ok(t.includes("190 °F reload"), t);
  assert.ok(t.includes("under 212 °F: reload"));
});

test("names and units given by the user are escaped, and show_fires: false leaves the fires out", async () => {
  const c = await card({ ...WOOD, zones: [{ ...WOOD.zones[0], name: "<b>Den</b>" }], wood_unit: "<i>kg</i>", expanded: ["season"] });
  assert.ok(!html(c).includes("<b>Den</b>"));
  assert.ok(!html(c).includes("<i>kg</i>"));
  assert.ok(html(c).includes("&lt;i&gt;kg&lt;/i&gt;"));
  const off = await card({ ...WOOD, show_fires: false });
  assert.ok(!html(off).includes('class="section fires"'));
  assert.ok(html(off).includes('class="hero"'));
});

test("a pellet stove with no flue statistics recorded shows no fires section", async () => {
  const c = await card({ entity: "climate.poele_granules" });
  assert.ok(!html(c).includes('class="section fires"'));
});

test("fire counts follow each language's plural rules", async () => {
  const fr = await card({ ...WOOD, language: "fr" });
  assert.ok(text(fr).includes("10 feux"));
  const pl = await card({ ...WOOD, language: "pl" });
  assert.ok(text(pl).includes("10 paleń"), text(pl));
});
