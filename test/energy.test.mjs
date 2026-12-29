// The pilot wire radiators' energy today (#69): the meter found on the radiator's device or given in YAML, the
// recorder's statistics asked for it, the zone's and the home's totals, and their cost at `price`.
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { energyToday, mockHass } from "../scripts/mock-states.mjs";
import { load } from "./load.mjs";

const hc = load();
// The statistics are shared by every card (ENERGY): each test starts without any.
beforeEach(() => hc.ENERGY.clear());
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const plain = (x) => JSON.parse(JSON.stringify(x));
const SALON = "select.salon_radiateur_fil_pilote";
const TOWEL = "select.salle_de_bain_seche_serviettes";

// A mock hass whose recorder answers are recorded in `asked`.
const recorded = (extra = {}) => {
  const hass = mockHass({}, extra);
  const ws = hass.callWS;
  hass.asked = [];
  hass.callWS = (msg) => {
    hass.asked.push(msg);
    return ws(msg);
  };
  return hass;
};
const card = async (config, hass = recorded(), Card = hc.HeatingCard) => {
  const c = new Card();
  c.setConfig(config);
  c.hass = hass;
  await tick();
  await tick();
  return c;
};
const html = (c) => c.shadowRoot.innerHTML;
// Adds a sensor to the radiator's device (a new registry and states, as Home Assistant pushes them).
const addSensor = (hass, id, device, state, attributes) => {
  hass.entities = { ...hass.entities, [id]: { entity_id: id, device_id: device, platform: "mqtt" } };
  hass.states = { ...hass.states, [id]: { entity_id: id, state, attributes } };
};
const meter = (unit = "kWh", state_class = "total_increasing") => ({ device_class: "energy", unit_of_measurement: unit, state_class });

test("a radiator's energy meter is its device's only cumulative energy sensor, else the one named as its energy", () => {
  const hass = mockHass();
  assert.equal(hc.pilotEnergyOf(hass, SALON), "sensor.salon_radiateur_energy");
  assert.equal(hc.pilotEnergyOf(hass, TOWEL), "sensor.salle_de_bain_seche_serviettes_energie");
  // Not a meter: a power sensor, a daily energy without state_class, a gas meter in m³.
  const none = mockHass();
  none.entities = { ...none.entities };
  none.states = { ...none.states };
  delete none.entities["sensor.salon_radiateur_energy"];
  addSensor(none, "sensor.salon_radiateur_today", "fp_salon", "1.2", { device_class: "energy", unit_of_measurement: "kWh" });
  addSensor(none, "sensor.salon_radiateur_gas", "fp_salon", "3", { device_class: "energy", unit_of_measurement: "m³", state_class: "total" });
  assert.equal(hc.pilotEnergyOf(none, SALON), undefined);
  // Two meters: the one named as its energy (Zigbee's summation delivered), none when both or neither are.
  const two = mockHass();
  addSensor(two, "sensor.salon_radiateur_summation_delivered", "fp_salon", "182400", meter("Wh"));
  addSensor(two, "sensor.salon_radiateur_index", "fp_salon", "9", meter("MWh", "total"));
  delete two.entities["sensor.salon_radiateur_energy"];
  two.entities = { ...two.entities };
  assert.equal(hc.pilotEnergyOf(two, SALON), "sensor.salon_radiateur_summation_delivered");
  const both = mockHass();
  addSensor(both, "sensor.salon_radiateur_l2_energy", "fp_salon", "4", meter());
  assert.equal(hc.pilotEnergyOf(both, SALON), undefined);
});

test("an energy sensor given in YAML wins over the one found, and the editor keeps it with its radiator", async () => {
  const zone = hc.normZone({ pilot_wire: [{ entity: "switch.r", power: "sensor.r_power", energy: "sensor.r_energy" }, "select.x"] });
  assert.deepEqual(plain(zone.pilot_wire), ["switch.r", "select.x"]);
  assert.deepEqual(plain(zone.pilot_energy), { "switch.r": "sensor.r_energy" });
  const hass = recorded();
  addSensor(hass, "sensor.other_energy", null, "10", meter());
  const c = await card({ zones: [{ name: "Living room", pilot_wire: [{ entity: SALON, energy: "sensor.other_energy" }] }] }, hass);
  assert.equal(c._zones()[0].pilot_energy[SALON], "sensor.other_energy");
  assert.ok(hass.asked.some((m) => m.statistic_id === "sensor.other_energy"));
  assert.ok(!hass.asked.some((m) => m.statistic_id === "sensor.salon_radiateur_energy"));
  const ed = new hc.HeatingCardEditor();
  let out;
  ed.dispatchEvent = (e) => (out = e.detail.config);
  ed.setConfig({ zones: [{ name: "Bathroom", pilot_wire: [{ entity: "switch.r", energy: "sensor.r_energy" }, { entity: "switch.s", power: "sensor.s_power", energy: "sensor.s_energy" }] }] });
  ed._hass = mockHass();
  ed._changed({ stopPropagation() {}, detail: { value: { zone_0: { name: "Bath", pilot_wire: ["switch.r", "switch.s"] }, zone_1: {}, price: 0.25 } } });
  assert.deepEqual(plain(out.zones), [{ name: "Bath", pilot_wire: [{ entity: "switch.r", energy: "sensor.r_energy" }, { entity: "switch.s", power: "sensor.s_power", energy: "sensor.s_energy" }] }]);
  assert.equal(out.price, 0.25);
});

test("today's energy is the recorder's change over the calendar day, asked once per meter and kept 5 minutes", async () => {
  const hass = recorded();
  const c = await card({}, hass);
  const asked = hass.asked.filter((m) => m.type === "recorder/statistic_during_period");
  const salon = asked.find((m) => m.statistic_id === "sensor.salon_radiateur_energy");
  assert.deepEqual(plain(salon), { type: "recorder/statistic_during_period", statistic_id: "sensor.salon_radiateur_energy", calendar: { period: "day" }, types: ["change"], units: { energy: "kWh" } });
  const last = hass.asked.find((m) => m.type === "recorder/statistics_during_period" && m.statistic_ids[0] === "sensor.salon_radiateur_energy");
  assert.equal(last.period, "5minute");
  assert.deepEqual(plain(last.types), ["state"]);
  // The living room's radiator: its power and its energy today, short on a narrow card.
  assert.match(html(c), /class="pw-power pw-energy" data-entity="sensor\.salon_radiateur_energy" role="button" tabindex="0" title="Energy today · 3\.1 kWh">.*<span class="el">3\.1 kWh today<\/span><span class="es">3\.1 kWh<\/span>/);
  // Drawn again: nothing asked again.
  const n = hass.asked.length;
  c._refresh();
  await tick();
  assert.equal(hass.asked.length, n);
  // Stale after 5 minutes: asked again.
  for (const e of hc.ENERGY.values()) e.at -= 300001;
  c._refresh();
  await tick();
  assert.ok(hass.asked.length > n);
});

test("what the meter counted since the last 5-minute statistic is added, in kWh whatever its unit", async () => {
  const hass = recorded();
  const c = await card({ zones: [{ pilot_wire: TOWEL }] }, hass);
  assert.equal(c._energyToday("sensor.salle_de_bain_seche_serviettes_energie"), 1.2);
  // The Wh meter moves on by 150 Wh: 1.35 kWh today; a meter reset (lower state) adds nothing.
  const id = "sensor.salle_de_bain_seche_serviettes_energie";
  hass.states = { ...hass.states, [id]: { ...hass.states[id], state: "96250" } };
  c.hass = hass;
  assert.ok(Math.abs(c._energyToday(id) - 1.35) < 1e-9);
  hass.states = { ...hass.states, [id]: { ...hass.states[id], state: "10" } };
  c.hass = hass;
  assert.equal(c._energyToday(id), 1.2);
  assert.equal(hc.kwhOf({ state: "2", attributes: { unit_of_measurement: "MWh" } }), 2000);
  assert.equal(hc.kwhOf({ state: "unavailable", attributes: { unit_of_measurement: "kWh" } }), null);
});

test("without statistics, or without the recorder, no energy shows", async () => {
  const none = await card({}, recorded({ callWS: async () => ({ change: null }) }));
  assert.doesNotMatch(html(none), /class="pw-power pw-energy"/);
  const failing = await card({}, recorded({ callWS: async () => Promise.reject(new Error("no recorder")) }));
  assert.doesNotMatch(html(failing), /class="pw-power pw-energy"/);
  const noWs = mockHass();
  delete noWs.callWS;
  const c = new hc.HeatingCard();
  c.setConfig({});
  c.hass = noWs;
  assert.doesNotMatch(html(c), /class="pw-power pw-energy"/);
});

test("a zone's energy is the sum of its radiators', the home's the sum of its zones'", async () => {
  const hass = recorded();
  const config = { zones: [{ name: "Both", pilot_wire: [SALON, TOWEL] }] };
  const c = await card(config, hass);
  assert.ok(Math.abs(c._zoneEnergy(c._zones()[0]) - 4.3) < 1e-9);
  const mini = await card({ ...config, price: "0,25" }, hass, hc.HeatingMiniCard);
  assert.match(html(mini), /Today 4\.3 kWh · €1\.08/);
  // The overview: the home's total in the summary, each zone's on its tile.
  const ov = await card({}, recorded(), hc.HeatingOverviewCard);
  const total = energyToday["sensor.salon_radiateur_energy"] + energyToday["sensor.salle_de_bain_seche_serviettes_energie"];
  assert.match(html(ov), new RegExp(`class="chip nrg" title="Energy today">.*?<span>Today</span><b>${total} kWh</b>`));
  assert.match(html(ov), /title="Energy today · 3\.1 kWh"/);
  assert.match(html(ov), /title="Energy today · 1\.2 kWh"/);
  // Hidden with the pilot wire.
  const off = await card({ show_pilot_wire: false }, recorded(), hc.HeatingOverviewCard);
  assert.doesNotMatch(html(off), /Energy today/);
  // The mini card's line follows show_sensors.
  const quiet = await card({ ...config, show_sensors: false }, recorded(), hc.HeatingMiniCard);
  assert.doesNotMatch(html(quiet), /Today 4\.3/);
});

test("price is a number per kWh, a decimal comma accepted, in Home Assistant's currency; no cost without it", async () => {
  assert.equal(hc.priceOf(0.2516), 0.2516);
  assert.equal(hc.priceOf("0,2516"), 0.2516);
  assert.equal(hc.priceOf(" 0.25 € "), 0.25);
  assert.equal(hc.priceOf(""), null);
  assert.equal(hc.priceOf("abc"), null);
  assert.equal(hc.priceOf(undefined), null);
  // A currency before the number, thousands separators.
  assert.equal(hc.priceOf("€0.25"), 0.25);
  assert.equal(hc.priceOf("€ 0,25"), 0.25);
  assert.equal(hc.priceOf("CHF 0.30"), 0.3);
  assert.equal(hc.priceOf("$1,234.50"), 1234.5);
  assert.equal(hc.priceOf("1.234,50 €"), 1234.5);
  assert.equal(hc.priceOf("1 234,5"), 1234.5);
  assert.equal(hc.priceOf("1'234.50"), 1234.5);
  assert.equal(hc.priceOf("1,234,567"), 1234567);
  assert.equal(hc.priceOf(".25"), 0.25);
  assert.equal(hc.priceOf("€"), null);
  const hass = recorded({ config: { unit_system: { temperature: "°C" }, currency: "CHF" } });
  const c = await card({ price: "0,5", zones: [{ pilot_wire: TOWEL }] }, hass, hc.HeatingMiniCard);
  assert.match(c._cost(2), /CHF/);
  assert.match(c._energyText(2), /^2(\.0)? kWh · CHF.?1\.00$/);
  c.setConfig({ zones: [{ pilot_wire: TOWEL }] });
  assert.equal(c._cost(2), "");
  assert.equal(c._energyText(1.2), "1.2 kWh");
});

// Two radiators on one module (a multi-channel pilot wire module): its sensors are its, not either radiator's.
const twoOnOne = () => {
  const hass = recorded();
  hass.entities = { ...hass.entities, "select.salon_radiateur_2": { entity_id: "select.salon_radiateur_2", device_id: "fp_salon", platform: "mqtt" } };
  hass.states = { ...hass.states, "select.salon_radiateur_2": { ...hass.states[SALON], entity_id: "select.salon_radiateur_2" } };
  return hass;
};

test("a device holding several radiators of the card gives none of them its power or energy sensor; YAML still does", async () => {
  const hass = twoOnOne();
  const c = await card({ zones: [{ pilot_wire: [SALON] }, { pilot_wire: ["select.salon_radiateur_2"] }] }, hass);
  for (const z of c._zones()) {
    assert.deepEqual(plain(z.pilot_energy), {});
    assert.deepEqual(plain(z.pilot_power), {});
  }
  assert.ok(!hass.asked.some((m) => m.statistic_id === "sensor.salon_radiateur_energy"));
  // One of them on the card: its device's sensors are found.
  const one = await card({ zones: [{ pilot_wire: [SALON] }] }, twoOnOne());
  assert.equal(one._zones()[0].pilot_energy[SALON], "sensor.salon_radiateur_energy");
  // Given in YAML: kept.
  const yaml = await card({ zones: [{ pilot_wire: [{ entity: SALON, power: "sensor.salon_radiateur_power", energy: "sensor.salon_radiateur_energy" }, "select.salon_radiateur_2"] }] }, twoOnOne());
  const z = yaml._zones()[0];
  assert.deepEqual(plain(z.pilot_energy), { [SALON]: "sensor.salon_radiateur_energy" });
  assert.deepEqual(plain(z.pilot_power), { [SALON]: "sensor.salon_radiateur_power" });
  // The overview too.
  const ov = await card({}, twoOnOne(), hc.HeatingOverviewCard);
  assert.ok(ov._zones().every((r) => !Object.values(r.pilot_energy).includes("sensor.salon_radiateur_energy")));
  assert.deepEqual([...hc.sharedDevices(twoOnOne(), [SALON, "select.salon_radiateur_2", TOWEL])], ["fp_salon"]);
});

test("a meter given to several radiators is counted once in the zone's and the home's energy", async () => {
  const shared = { entity: TOWEL, energy: "sensor.salon_radiateur_energy" };
  const c = await card({ zones: [{ name: "Both", pilot_wire: [SALON, shared] }] });
  assert.ok(Math.abs(c._zoneEnergy(c._zones()[0]) - 3.1) < 1e-9);
  const ov = await card({ show_summary: true, zones: [{ name: "A", pilot_wire: [SALON] }, { name: "B", pilot_wire: [shared] }] }, recorded(), hc.HeatingOverviewCard);
  assert.match(html(ov), /class="chip nrg" title="Energy today">.*?<span>Today<\/span><b>3\.1 kWh<\/b>/);
});

test("just after midnight (no change yet, a base known) it is 0 plus what the meter counted; an empty answer is asked again soon", async () => {
  const id = "sensor.salon_radiateur_energy";
  const change = null;
  const hass = recorded({ callWS: async (msg) => (msg.type === "recorder/statistic_during_period" ? { change } : { [id]: [{ start: 0, state: 182.4 }] }) });
  const c = await card({ zones: [{ pilot_wire: SALON }] }, hass);
  assert.equal(c._energyToday(id), 0);
  hass.states = { ...hass.states, [id]: { ...hass.states[id], state: "182.6" } };
  c.hass = hass;
  assert.ok(Math.abs(c._energyToday(id) - 0.2) < 1e-9);
  // Nothing at all known: asked again after a minute, not five.
  const empty = recorded({ callWS: async () => ({ change: null }) });
  hc.ENERGY.clear();
  const e = await card({ zones: [{ pilot_wire: SALON }] }, empty);
  const entry = hc.ENERGY.get(id);
  assert.equal(entry.kwh, null);
  assert.equal(entry.ttl, 60000);
  const n = empty.asked.length;
  entry.at -= 60001;
  e._energyTick();
  await tick();
  assert.ok(empty.asked.length > n);
  // A failing recorder likewise.
  hc.ENERGY.clear();
  await card({ zones: [{ pilot_wire: SALON }] }, recorded({ callWS: async () => Promise.reject(new Error("busy")) }));
  assert.equal(hc.ENERGY.get(id).ttl, 60000);
});

test("answers redraw a card once, and only when what it shows changed", async () => {
  const hass = recorded();
  const c = await card({ zones: [{ pilot_wire: [SALON, TOWEL] }] }, hass);
  let n = 0;
  const refresh = c._refresh.bind(c);
  c._refresh = () => {
    n++;
    refresh();
  };
  // Both answers come back the same: no redraw.
  for (const e of hc.ENERGY.values()) e.at -= 300001;
  c._energyTick();
  await tick();
  await tick();
  assert.equal(n, 0);
  // Both change: one redraw for the two.
  const ws = hass.callWS;
  hass.callWS = (msg) => (msg.type === "recorder/statistic_during_period" ? (hass.asked.push(msg), Promise.resolve({ change: 9 })) : ws(msg));
  for (const e of hc.ENERGY.values()) e.at -= 300001;
  c._energyTick();
  await tick();
  await tick();
  assert.equal(n, 1);
  assert.match(html(c), /9 kWh today/);
});

test("several cards share one request per meter", async () => {
  const hass = recorded();
  const a = new hc.HeatingCard();
  const b = new hc.HeatingMiniCard();
  for (const c of [a, b]) {
    c.setConfig({ zones: [{ pilot_wire: SALON }] });
    c.hass = hass;
  }
  await tick();
  await tick();
  const asked = (type) => hass.asked.filter((m) => m.type === type && (m.statistic_id || m.statistic_ids[0]) === "sensor.salon_radiateur_energy").length;
  assert.equal(asked("recorder/statistic_during_period"), 1);
  assert.equal(asked("recorder/statistics_during_period"), 1);
  assert.match(html(b), /Today 3\.1 kWh/);
  // Stale: asked once again for both.
  for (const e of hc.ENERGY.values()) e.at -= 300001;
  a._energyTick();
  b._energyTick();
  await tick();
  assert.equal(asked("recorder/statistic_during_period"), 2);
});

test("nothing is asked for once the card is off the page, nor for a radiator removed from its configuration", async () => {
  const hass = recorded();
  const c = await card({ zones: [{ pilot_wire: [SALON, TOWEL] }] }, hass);
  const of = (id) => hass.asked.filter((m) => (m.statistic_id || m.statistic_ids?.[0]) === id).length;
  // A radiator removed: its meter is no longer polled.
  c.setConfig({ zones: [{ pilot_wire: [SALON] }] });
  assert.deepEqual([...c._eToday.keys()], ["sensor.salon_radiateur_energy"]);
  const towel = of("sensor.salle_de_bain_seche_serviettes_energie");
  for (const e of hc.ENERGY.values()) e.at -= 300001;
  c._energyTick();
  await tick();
  assert.equal(of("sensor.salle_de_bain_seche_serviettes_energie"), towel);
  assert.ok(!hc.ENERGY.get("sensor.salle_de_bain_seche_serviettes_energie").cards.has(c));
  // Off the page: no request, at a tick or at a new hass.
  c.disconnectedCallback();
  const n = hass.asked.length;
  for (const e of hc.ENERGY.values()) e.at -= 300001;
  c._energyTick();
  c.hass = { ...hass };
  c._refresh();
  await tick();
  assert.equal(hass.asked.length, n);
  // Back: asked again.
  c.connectedCallback();
  await tick();
  assert.ok(hass.asked.length > n);
});

test("the day is Home Assistant's, not the browser's", () => {
  // 23:30 UTC: already the next day in Paris, not yet in New York.
  const at = Date.UTC(2026, 11, 14, 23, 30);
  assert.equal(hc.dayKey({ config: { time_zone: "Europe/Paris" } }, at), "2026-12-15");
  assert.equal(hc.dayKey({ config: { time_zone: "America/New_York" } }, at), "2026-12-14");
  assert.match(hc.dayKey({ config: { time_zone: "Not/AZone" } }), /\d/);
});

test("the energy meter found leaves out returned or produced energy, and a module's total beside its channels", () => {
  const out = mockHass();
  addSensor(out, "sensor.salon_radiateur_energy_returned", "fp_salon", "1", meter());
  addSensor(out, "sensor.salon_radiateur_produced_energy", "fp_salon", "1", meter());
  addSensor(out, "sensor.salon_radiateur_summation_received", "fp_salon", "1", meter());
  assert.equal(hc.pilotEnergyOf(out, SALON), "sensor.salon_radiateur_energy");
  const ch = mockHass();
  addSensor(ch, "sensor.salon_radiateur_energy_l1", "fp_salon", "1", meter());
  addSensor(ch, "sensor.salon_radiateur_energy_l2", "fp_salon", "1", meter());
  assert.equal(hc.pilotEnergyOf(ch, SALON), undefined);
});

test("a count in the overview's summary is escaped", async () => {
  const ov = await card({ price: "0.25" }, recorded(), hc.HeatingOverviewCard);
  const chip = ov._count("energy", "x", "<i>1</i>", "nrg");
  assert.doesNotMatch(chip, /<i>/);
  assert.match(chip, /<b>&lt;i&gt;1&lt;\/i&gt;<\/b>/);
});
