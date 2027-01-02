import assert from "node:assert/strict";
import { test } from "node:test";
import { mockHass, weeks } from "../scripts/mock-states.mjs";
import { load } from "./load.mjs";

const hc = load();

const card = (config = {}, hass = mockHass(), Card = hc.HeatingCard) => {
  const calls = [];
  hass.callService = (...a) => {
    calls.push(a);
    return Promise.resolve();
  };
  const c = new Card();
  c.setConfig(config);
  c.hass = hass;
  c.calls = calls;
  return c;
};
const html = (c) => c.shadowRoot.innerHTML;
// A click on an element of the card, as composedPath() would report it.
const click = (c, dataset, tagName = "BUTTON") => c._onClick({ composedPath: () => [{ dataset, tagName }], stopPropagation() {} });
// Objects made in the card's sandbox have its own prototypes: compared as plain data.
const plain = (x) => JSON.parse(JSON.stringify(x));
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));

// The entity and the view a reading of the card opens, found by its text.
const opens = (h, text) => {
  const el = [...h.matchAll(/<(?:div|span) class="(?:line|big|pt)"([^>]*)>(.*?)<\/(?:div|span)>/g)].find((x) => x[2].replace(/<[^>]*>/g, "").includes(text));
  assert.ok(el, `no reading with ${text}`);
  return [el[1].match(/data-entity="([^"]*)"/)?.[1], el[1].match(/data-view="([^"]*)"/)?.[1]];
};

test("the room temperature opens its graph, on the full and mini cards, and calls no service", () => {
  const id = "climate.salon_thermostat";
  const sensor = "sensor.salon_thermostat_local_temperature";
  const cur = Number(mockHass().states[id].attributes.current_temperature);
  const withSensor = (value) => {
    const h = mockHass();
    h.states = { ...h.states, [sensor]: { entity_id: sensor, state: String(value), attributes: { device_class: "temperature", unit_of_measurement: "°C" } } };
    h.entities = { ...h.entities, [sensor]: { ...h.entities[id], entity_id: sensor } };
    return h;
  };
  for (const Card of [hc.HeatingCard, hc.HeatingMiniCard]) {
    const of = (hass, config = {}) => html(card({ entity: id, ...config }, hass, Card));
    // The thermostat alone: its history, not its controls.
    assert.deepEqual(opens(of(mockHass()), String(cur)), [id, "history"]);
    // Its own sensor when it reads the same, the thermostat when it differs (a calibrated valve).
    assert.deepEqual(opens(of(withSensor(cur)), String(cur)), [sensor, undefined]);
    assert.deepEqual(opens(of(withSensor(cur + 2)), String(cur)), [id, "history"]);
    // A room sensor set by hand is the one shown.
    assert.deepEqual(opens(of(mockHass(), { temperature: "sensor.salle_de_bain_temperature" }), "21.6"), ["sensor.salle_de_bain_temperature", undefined]);
    const c = card({ entity: id }, mockHass(), Card);
    click(c, { entity: id, view: "history" }, "DIV");
    assert.deepEqual(plain(c.events.at(-1).detail), { entityId: id, view: "history" });
    assert.equal(c.calls.length, 0);
  }
  assert.deepEqual(opens(html(card({ entity: "climate.chambre_vanne" }, mockHass(), hc.HeatingMiniCard)), "Valve"), ["sensor.chambre_vanne_position", undefined]);
});

test("pilot wire orders are recognized whatever the integration spells them", () => {
  const cases = {
    comfort: "comfort", Confort: "comfort", "comfort_-1": "comfort_1", "comfort-2": "comfort_2", "Confort -1": "comfort_1",
    eco: "eco", Éco: "eco", frost_protection: "frost", "Hors-gel": "frost", hors_gel: "frost", off: "off", Arrêt: "off", away: null, boost: null,
  };
  for (const [v, want] of Object.entries(cases)) assert.equal(hc.pilotMode(v), want, v);
  assert.equal(hc.isPilotSelect({ attributes: { options: ["comfort", "eco", "frost_protection", "off"] } }), true);
  assert.equal(hc.isPilotSelect({ attributes: { options: ["low", "medium", "high"] } }), false);
});

test("thermostats are climate entities that heat and cannot cool, dry or blow", () => {
  assert.equal(hc.isThermostat({ attributes: { hvac_modes: ["off", "heat"] } }), true);
  assert.equal(hc.isThermostat({ attributes: { hvac_modes: ["off", "heat", "cool"] } }), false);
  assert.equal(hc.isThermostat({ attributes: { hvac_modes: ["off", "fan_only"] } }), false);
});

test("zones are found by area: thermostat, pilot wire radiators, schedule and room sensors", () => {
  const zones = hc.discoverZones(mockHass());
  assert.deepEqual(
    plain(zones).map((z) => [z.name, z.entity || null, [...z.pilot_wire], z.schedule || null]),
    [
      ["Living room", "climate.salon_thermostat", ["select.salon_radiateur_fil_pilote"], "schedule.salon_chauffage"],
      ["Bedroom", "climate.chambre_vanne", [], null],
      ["Office", "climate.bureau_thermostat", [], null],
      ["Bathroom", null, ["select.salle_de_bain_seche_serviettes"], null],
    ],
  );
  assert.equal(zones[3].temperature, "sensor.salle_de_bain_temperature");
});

test("a zone given as a select or a switch is a pilot wire zone", () => {
  const [z] = hc.zonesOf(null, { zones: ["switch.radiator"] });
  assert.equal(z.entity, undefined);
  assert.deepEqual([...z.pilot_wire], ["switch.radiator"]);
  const [top] = hc.zonesOf(null, { entity: "climate.a", schedule: "schedule.b", title: "x" });
  assert.equal(top.entity, "climate.a");
  assert.equal(top.schedule, "schedule.b");
});

test("the full card shows the home summary, the zone tabs and the selected zone", () => {
  const c = card();
  const h = html(c);
  assert.match(h, /1 of 4 zones heating/);
  assert.equal((h.match(/role="tab"/g) || []).length, 4);
  // The illustrated header draws the zone's device; the classic header keeps it in the hero.
  assert.match(h, /class="bdev running active"/);
  assert.doesNotMatch(h, /class="picture /);
  assert.match(html(card({ illustration: false })), /class="picture running active"/);
  assert.match(h, /aria-valuenow="21"/);
  assert.match(h, /Living room radiator/);
  click(c, { action: "zone", zone: "1" });
  assert.match(html(c), /Window open/);
  assert.match(html(c), /Valve 0 %/);
});

test("− / + move the target at once and send it once the taps stop, clamped to the entity's range", async () => {
  const c = card({ entity: "climate.salon_thermostat" });
  click(c, { action: "temp", value: "1", zone: "0" });
  click(c, { action: "temp", value: "1", zone: "0" });
  assert.match(html(c), /aria-valuenow="22"/);
  assert.equal(c.calls.length, 0);
  await tick(1000);
  assert.deepEqual(plain(c.calls), [["climate", "set_temperature", { entity_id: "climate.salon_thermostat", temperature: 22 }]]);
  // The spin button: End jumps to the maximum.
  c._onKey({ key: "End", target: { getAttribute: () => "spinbutton", dataset: { action: "temp", zone: "0" } }, preventDefault() {} });
  assert.match(html(c), /aria-valuenow="30"/);
  assert.match(html(c), /data-value="1" data-zone="0" title="Raise the target" aria-label="Raise the target" disabled/);
  c.disconnectedCallback();
});

test("a tap on the selected preset goes back to none; modes, power and presets call the climate services", () => {
  const c = card({ entity: "climate.salon_thermostat" });
  click(c, { action: "preset", value: "comfort", zone: "0" });
  click(c, { action: "preset", value: "eco", zone: "0" });
  click(c, { action: "hvac", value: "auto", zone: "0" });
  click(c, { action: "power", zone: "0" });
  assert.deepEqual(plain(c.calls), [
    ["climate", "set_preset_mode", { entity_id: "climate.salon_thermostat", preset_mode: "none" }],
    ["climate", "set_preset_mode", { entity_id: "climate.salon_thermostat", preset_mode: "eco" }],
    ["climate", "set_hvac_mode", { entity_id: "climate.salon_thermostat", hvac_mode: "auto" }],
    ["climate", "set_hvac_mode", { entity_id: "climate.salon_thermostat", hvac_mode: "off" }],
  ]);
});

test("power turns an office thermostat back on with set_hvac_mode, not turn_on", () => {
  const c = card({ entity: "climate.bureau_thermostat" });
  click(c, { action: "power", zone: "0" });
  assert.deepEqual(plain(c.calls), [["climate", "set_hvac_mode", { entity_id: "climate.bureau_thermostat", hvac_mode: "heat" }]]);
});

test("pilot wire buttons pick the select's own option, and a switch relay follows switch_on / switch_off", () => {
  const c = card({ pilot_wire: "select.salle_de_bain_seche_serviettes" });
  click(c, { action: "pilot", entity: "select.salle_de_bain_seche_serviettes", value: "frost", zone: "0" });
  assert.deepEqual(plain(c.calls).at(-1), ["select", "select_option", { entity_id: "select.salle_de_bain_seche_serviettes", option: "Hors-gel" }]);
  const hass = mockHass();
  hass.states["switch.relais"] = { entity_id: "switch.relais", state: "on", attributes: {} };
  const s = card({ zones: [{ pilot_wire: ["switch.relais"], switch_on: "eco", switch_off: "comfort", name: "Hall" }] }, hass);
  assert.match(html(s), /aria-pressed="true" title="Eco"/);
  click(s, { action: "pilot", entity: "switch.relais", value: "comfort", zone: "0" });
  assert.deepEqual(plain(s.calls).at(-1), ["switch", "turn_off", { entity_id: "switch.relais" }]);
});

test("the weekly schedule is read with schedule.get_schedule and drawn day by day", async () => {
  const c = card({ entity: "climate.salon_thermostat", schedule: "schedule.salon_chauffage", collapsed: [] });
  await tick(10);
  const h = html(c);
  assert.equal((h.match(/class="track/g) || []).length, 7);
  assert.equal((h.match(/class="slot"/g) || []).length, Object.values(weeks["schedule.salon_chauffage"]).flat().length);
  assert.match(h, /On until/);
  assert.deepEqual(plain(hc.weekOf({ monday: [{ from: "22:00:00", to: "00:00:00" }] })[0]), [[1320, 1440]]);
});

test("a Scheduler component switch is drawn as the zone's week, shaded by temperature (#54)", () => {
  const hass = mockHass();
  const sched = {
    entity_id: "switch.schedule_salon",
    state: "on",
    attributes: {
      friendly_name: "Living room plan",
      weekdays: ["workday"],
      timeslots: ["00:00:00 - 06:30:00", "06:30:00 - 08:30:00", "08:30:00 - 17:00:00", "17:00:00 - 22:00:00", "sunset+01:00:00", "23:30:00 - 00:00:00"],
      actions: [
        { service: "climate.set_temperature", service_data: { temperature: 17 } },
        { service: "climate.set_temperature", service_data: { temperature: 20 } },
        { service: "climate.turn_off" },
        { service: "climate.set_temperature", service_data: { temperature: 21 } },
        { service: "climate.set_hvac_mode", service_data: { hvac_mode: "off" } },
        { service: "climate.set_temperature", service_data: { temperature: 17 } },
      ],
      entities: ["climate.salon_thermostat"],
    },
  };
  hass.states = { ...hass.states, "switch.schedule_salon": sched };
  const asked = [];
  const ws = hass.callWS;
  hass.callWS = (msg) => {
    asked.push(msg);
    return ws(msg);
  };
  const week = plain(hc.schedulerWeek(hass, sched));
  // Monday to Friday (no Workday sensor), the turn_off and hvac_mode off slots left out.
  assert.deepEqual(week[0], [[0, 390, 17], [390, 510, 20], [1020, 1320, 21], [1410, 1440, 17]]);
  assert.deepEqual(week[5], []);
  assert.equal(hc.slotMinutes("sunrise-00:30:00", { rise: 480, set: 1080 }), 450);
  // Wednesday 18:00: on until 22:00; Wednesday 09:00: off until 17:00; Friday 23:45: on until Saturday 00:00.
  assert.equal(hc.weekNow(week, new Date(2026, 11, 2, 18, 0)).next.getHours(), 22);
  const off = hc.weekNow(week, new Date(2026, 11, 2, 9, 0));
  assert.deepEqual([off.on, off.next.getHours()], [false, 17]);
  // On Friday night the last slot ends at midnight: the weekend is empty.
  assert.equal(hc.weekNow(week, new Date(2026, 11, 4, 23, 45)).next.getDate(), 5);
  const c = card({ entity: "climate.salon_thermostat", schedule: "switch.schedule_salon", collapsed: [] }, hass);
  const h = html(c);
  assert.equal((h.match(/class="slot"/g) || []).length, 20);
  assert.match(h, /opacity:1\.00" title="05:00 PM–10:00 PM · 21 °C"/);
  assert.match(h, /Schedule · Living room plan/);
  assert.ok(!asked.some((m) => JSON.stringify(m).includes("switch.schedule_salon")), "nothing fetched for a Scheduler switch");
  // (whereas a schedule helper's week is asked for, once per state object)
  hass.states = { ...hass.states, "schedule.salon_chauffage": { ...hass.states["schedule.salon_chauffage"], last_updated: "scheduler-test" } };
  card({ entity: "climate.salon_thermostat", schedule: "schedule.salon_chauffage", collapsed: [] }, hass);
  assert.ok(asked.some((m) => m.service === "get_schedule"));
  hass.states = { ...hass.states, "switch.schedule_salon": { ...sched, state: "off" } };
  c.hass = { ...hass };
  assert.match(html(c), /<b>Disabled<\/b>/);
  assert.deepEqual(plain(hc.schedulersFor(hass, Object.keys(hass.states), ["climate.salon_thermostat"])), ["switch.schedule_salon"]);
});

test("Scheduler: a single time lasts until the next trigger, over midnight and the days it does not run", () => {
  const hass = mockHass();
  const temp = (t) => ({ service: "climate.set_temperature", service_data: { temperature: t } });
  const sw = (weekdays, timeslots, actions) => ({ state: "on", attributes: { weekdays, timeslots, actions } });
  // Every day, 06:00 → 21 °C and 22:00 → 17 °C: 17 °C from 22:00 to 06:00 the next morning.
  const daily = plain(hc.schedulerWeek(hass, sw(["daily"], ["06:00:00", "22:00:00"], [temp(21), temp(17)])));
  assert.deepEqual(daily[2], [[0, 360, 17], [360, 1320, 21], [1320, 1440, 17]]);
  const night = hc.weekNow(daily, new Date(2026, 11, 2, 3, 0));
  assert.deepEqual([night.on, night.next.getHours()], [true, 6]);
  // Weekend only: Sunday's 17 °C goes on through the week until Saturday's 06:00.
  const weekend = plain(hc.schedulerWeek(hass, sw(["weekend"], ["06:00:00", "22:00:00"], [temp(21), temp(17)])));
  assert.deepEqual(weekend[0], [[0, 1440, 17]]);
  assert.deepEqual(weekend[5], [[0, 360, 17], [360, 1320, 21], [1320, 1440, 17]]);
  // A slot over midnight on Fridays ends on Saturday.
  const friday = plain(hc.schedulerWeek(hass, sw(["fri"], ["22:00:00 - 02:00:00"], [temp(20)])));
  assert.deepEqual([friday[4], friday[5]], [[[1320, 1440, 20]], [[0, 120, 20]]]);
  // A preset or a pilot wire order without temperature: shaded by its level, named in the tooltip.
  const presets = sw(["daily"], ["06:00:00 - 22:00:00", "22:00:00 - 06:00:00"], [
    { service: "select.select_option", service_data: { option: "comfort" } },
    { service: "climate.set_preset_mode", service_data: { preset_mode: "eco" } },
  ]);
  assert.deepEqual(plain(hc.schedulerWeek(hass, presets))[0], [[0, 360, null, "eco"], [360, 1320, null, "comfort"], [1320, 1440, null, "eco"]]);
  hass.states = { ...hass.states, "switch.schedule_x": presets };
  const h = html(card({ entity: "climate.salon_thermostat", schedule: "switch.schedule_x", collapsed: [] }, hass));
  assert.match(h, /opacity:1\.00" title="06:00 AM–10:00 PM · Comfort"/);
  assert.match(h, /opacity:0\.55" title="10:00 PM–24:00 · Eco"/);
});

test("Scheduler: found for a zone without schedule helper, the enabled one shown", () => {
  const hass = mockHass();
  const sw = (state) => ({ state, attributes: { weekdays: ["daily"], timeslots: ["06:00:00 - 22:00:00"], actions: [{ service: "climate.set_temperature", service_data: { temperature: 19 } }], entities: ["climate.chambre_vanne"] } });
  hass.states = { ...hass.states, "switch.schedule_a": sw("off"), "switch.schedule_b": sw("on") };
  const zone = plain(hc.discoverZones(hass)).find((z) => z.entity === "climate.chambre_vanne");
  assert.equal(zone.schedule, "switch.schedule_a");
  assert.deepEqual(zone.schedulers, ["switch.schedule_a", "switch.schedule_b"]);
  const c = card({ show_schedule: true }, hass);
  assert.equal(c._zones().find((z) => z.id === "climate.chambre_vanne").schedule, "switch.schedule_b");
  // Turned around: the other one is shown, without the zones being found again.
  hass.states = { ...hass.states, "switch.schedule_a": sw("on"), "switch.schedule_b": sw("off") };
  c.hass = { ...hass };
  assert.equal(c._zones().find((z) => z.id === "climate.chambre_vanne").schedule, "switch.schedule_a");
});

test("Schedule Creator: the plan sensor of a zone's thermostat or radiator is drawn, nothing fetched (#89)", () => {
  const hass = mockHass();
  const plan = "sensor.schedule_creator_plan_climate_chambre_vanne";
  const day = "0-420@heat:17#0|420-540@heat:20.5#0|540-1020@off#0|1000-1440@set:19#1";
  const st = { entity_id: plan, state: "running", attributes: { friendly_name: "Plan Bedroom", week: [day, day, day, day, day, "", "480-1320@heat#0"].join("/"), week_start: "2026-12-21", current_blocked: "off" } };
  hass.states = { ...hass.states, [plan]: st };
  const asked = [];
  hass.callWS = (msg) => {
    asked.push(msg);
    return Promise.resolve({});
  };
  const week = plain(hc.planWeek(st));
  // The slot that turns the heating off is left out, a slot without temperature has none.
  assert.deepEqual(week[0], [[0, 420, 17], [420, 540, 20.5], [1000, 1440, 19]]);
  assert.deepEqual([week[5], week[6]], [[], [[480, 1320]]]);
  // A pilot wire radiator's plan: its orders.
  const wire = (week) => plain(hc.planWeek({ state: "idle", attributes: { week, week_start: "2026-12-21" } }))[0];
  assert.deepEqual(wire("0-360@Eco#0|360-540@Confort__1#0|540-600@Arr_t#0//////"), [[0, 360, null, "Eco"], [360, 540, null, "Confort__1"], [540, 600]]);
  // Overlapping slots: the earlier one wins.
  assert.deepEqual(wire("0-420@heat:17#0|400-540@heat:20#1//////"), [[0, 420, 17], [420, 540, 20]]);
  // Found for the zone on its own.
  assert.equal(plain(hc.discoverZones(hass)).find((z) => z.entity === "climate.chambre_vanne").schedule, plan);
  const c = card({ entity: "climate.chambre_vanne", schedule: plan, collapsed: [] }, hass);
  assert.equal((html(c).match(/class="slot"/g) || []).length, 16);
  assert.match(html(c), /Schedule · Plan Bedroom/);
  assert.ok(!asked.some((m) => m.type === "call_service" || m.type === "schedule/list"));
  // No enabled schedule in an active profile; then a slot whose condition is not met.
  c.hass = { ...hass, states: { ...hass.states, [plan]: { ...st, state: "none" } } };
  assert.match(html(c), /<b>Disabled<\/b>/);
  c.hass = { ...hass, states: { ...hass.states, [plan]: { ...st, attributes: { ...st.attributes, current_blocked: "on" } } } };
  assert.match(html(c), /<b>Off<\/b>/);
});

test("Chauffage: the week comes from chauffage.get_week for the sensor's thermostat (#89)", async () => {
  const hass = mockHass();
  const id = "sensor.bedroom_planned_preset";
  const st = { entity_id: id, state: "eco", last_updated: "chauffage-1", attributes: { friendly_name: "Bedroom Planned preset", preset_name: "Eco" } };
  hass.states = { ...hass.states, [id]: st };
  hass.entities = { ...hass.entities, [id]: { entity_id: id, platform: "chauffage", translation_key: "planned_preset", device_id: "chauffage_bedroom" } };
  hass.devices = { ...hass.devices, chauffage_bedroom: { id: "chauffage_bedroom", name: "Bedroom", identifiers: [["chauffage", "01ABC_climate.chambre_vanne"]] } };
  const day = [{ start: "00:00", end: "06:30", preset: "eco" }, { start: "06:30", end: "22:00", preset: "comfort", hvac_mode: "heat" }, { start: "22:00", end: "24:00", preset: null, hvac_mode: "off" }];
  const asked = [];
  hass.callWS = async (msg) => {
    asked.push(msg);
    if (msg.domain === "chauffage") return { response: { "climate.chambre_vanne": { schedule: "normal", monday: day, tuesday: day, wednesday: day, thursday: day, friday: day, saturday: day, sunday: day } } };
    throw new Error("unsupported");
  };
  assert.equal(hc.chauffageThermostat(hass, id), "climate.chambre_vanne");
  assert.equal(hc.chauffageThermostat(hass, "climate.chambre_vanne"), null);
  assert.equal(plain(hc.discoverZones(hass)).find((z) => z.entity === "climate.chambre_vanne").schedule, id);
  const c = card({ entity: "climate.chambre_vanne", schedule: id, collapsed: [] }, hass);
  assert.match(html(c), /<b>On<\/b>/);
  await tick();
  assert.deepEqual(plain(asked.find((m) => m.domain === "chauffage")), { type: "call_service", domain: "chauffage", service: "get_week", service_data: { entity_id: ["climate.chambre_vanne"] }, return_response: true });
  // The slot that is off is left out.
  assert.deepEqual(plain(hc.SCHEDULES.get(id).week)[0], [[0, 390, null, "eco"], [390, 1320, null, "comfort"]]);
  assert.equal((html(c).match(/class="slot"/g) || []).length, 14);
  assert.match(html(c), /06:30 AM–10:00 PM · Comfort/);
  // Another schedule activated: the week is asked for again.
  const before = asked.filter((m) => m.domain === "chauffage").length;
  c.hass = { ...hass, states: { ...hass.states, "select.chauffage_schedule": { state: "Away", attributes: {} }, [id]: { ...st } } };
  await tick();
  assert.equal(asked.filter((m) => m.domain === "chauffage").length, before + 1);
  // One failed read keeps the week known; in another active schedule, it is not that one's.
  const answer = hass.callWS;
  hass.callWS = async () => {
    throw new Error("busy");
  };
  const states = { ...hass.states, "select.chauffage_schedule": { state: "Away", attributes: {} } };
  c.hass = { ...hass, states: { ...states, [id]: { ...st, last_updated: "chauffage-2" } } };
  await tick();
  assert.equal((html(c).match(/class="slot"/g) || []).length, 14);
  c.hass = { ...hass, states: { ...states, "select.chauffage_schedule": { state: "Normal", attributes: {} }, [id]: { ...st, last_updated: "chauffage-3" } } };
  await tick();
  assert.match(html(c), /could not be read/);
  hass.callWS = answer;
  // The same slot all week: no change to come.
  assert.deepEqual(plain(hc.weekNow(Array.from({ length: 7 }, () => [[0, 1440, null, "away"]]), new Date(2026, 11, 22, 12))), { on: true, next: null });
  // The thermostat paused: the sensor is unavailable.
  c.hass = { ...hass, states: { ...hass.states, [id]: { ...st, state: "unavailable" } } };
  assert.match(html(c), /<b>Disabled<\/b>/);
});

test("the schedule section folds back when clicking elsewhere on the page", () => {
  const c = card({ entity: "climate.salon_thermostat", schedule: "schedule.salon_chauffage" });
  assert.match(html(c), /data-section="schedule" aria-expanded="false"/);
  click(c, { action: "toggle_section", section: "schedule" });
  assert.match(html(c), /data-section="schedule" aria-expanded="true"/);
  c._outside.tap({ composedPath: () => [] });
  assert.match(html(c), /data-section="schedule" aria-expanded="false"/);
});

test("no rewrite under a press: an update is held until the click, which draws it at once, or the release", async () => {
  const c = card({ entity: "climate.salon_thermostat", schedule: "schedule.salon_chauffage" });
  const open = /data-section="schedule" aria-expanded="true"/;
  // Pressed: an update (here the section's state changed from elsewhere) does not rewrite the card under the pointer.
  c._onPress();
  c._toggled = new Map([["schedule", false]]);
  c._refresh();
  assert.doesNotMatch(html(c), open, "held under the press");
  // Released without a click: drawn right after.
  c._onPressEnd();
  await tick();
  assert.match(html(c), open);
  // The click itself draws at once.
  c._onPress();
  c._onPressClick({ detail: 1 });
  click(c, { action: "toggle_section", section: "schedule" });
  assert.doesNotMatch(html(c), open);
  c._onPressEnd();
  await tick();
});

test("folding: a tap elsewhere (pointer), not a drag that ends outside; leaving the page folds back too", () => {
  const c = card({ entity: "climate.salon_thermostat", schedule: "schedule.salon_chauffage" });
  c.connectedCallback();
  const open = /data-section="schedule" aria-expanded="true"/;
  click(c, { action: "toggle_section", section: "schedule" });
  // A slider pressed in the card and released outside of it: nothing folds.
  c._outside.tap({ composedPath: () => [c] });
  assert.match(html(c), open);
  // Left with the section open and back: folded.
  c.disconnectedCallback();
  c.connectedCallback();
  assert.doesNotMatch(html(c), open);
  c.disconnectedCallback();
  const mini = card({}, mockHass(), hc.HeatingMiniCard);
  mini.connectedCallback();
  click(mini, { action: "zone", zone: "3" }, "DIV");
  assert.match(html(mini), /role="tab" aria-selected="true"/);
  mini.disconnectedCallback();
  mini.connectedCallback();
  assert.match(html(mini), /class="rows"/, "back compact");
  mini.disconnectedCallback();
});

test("an unavailable thermostat shows it, without controls", () => {
  const hass = mockHass({ "climate.salon_thermostat": { state: "unavailable" } });
  const c = card({ entity: "climate.salon_thermostat" }, hass);
  assert.match(html(c), /Unavailable/);
  assert.doesNotMatch(html(c), /data-action="temp"/);
});

test("a thermostat without presets, target or off mode shows none of their controls", () => {
  const hass = mockHass({ "climate.bureau_thermostat": { supported_features: 0, hvac_modes: ["heat"], state: "heat" } });
  const c = card({ entity: "climate.bureau_thermostat" }, hass);
  assert.doesNotMatch(html(c), /data-action="(temp|power|preset|hvac)"/);
});

test("the mini card lists the zones and unfolds the full card on the zone clicked", () => {
  const c = card({}, mockHass(), hc.HeatingMiniCard);
  assert.equal((html(c).match(/class="row"/g) || []).length, 4);
  assert.match(html(c), /Window open/);
  click(c, { action: "zone", zone: "3" }, "DIV");
  assert.match(html(c), /role="tab" aria-selected="true" data-action="zone" data-zone="3"/);
  c._unzoom.tap({ composedPath: () => [] });
  assert.match(html(c), /class="rows"/);
});

test("a mini card on one thermostat keeps − / + and power", () => {
  const c = card({ entity: "climate.salon_thermostat" }, mockHass(), hc.HeatingMiniCard);
  assert.match(html(c), /data-action="temp" data-value="-1"/);
  assert.match(html(c), /data-action="power"/);
});

test("an unrelated state change does not rebuild the card", () => {
  const hass = mockHass();
  const c = card({}, hass);
  let renders = 0;
  const render = c._render.bind(c);
  c._render = (z) => {
    renders++;
    return render(z);
  };
  c.hass = { ...hass, states: { ...hass.states, "light.elsewhere": { entity_id: "light.elsewhere", state: "on", attributes: {} } } };
  assert.equal(renders, 0);
});

test("every language has every English key, with the same placeholders", () => {
  const en = hc.STRINGS.en;
  const langs = Object.keys(hc.STRINGS);
  assert.equal(langs.length, 22);
  for (const l of langs) {
    for (const [k, v] of Object.entries(en)) {
      assert.equal(typeof hc.STRINGS[l][k], "string", `${l}.${k}`);
      for (const ph of v.match(/\{\w+\}/g) || []) assert.ok(hc.STRINGS[l][k].includes(ph), `${l}.${k} lacks ${ph}`);
    }
  }
});

test("the editor writes zones from their sections and leaves defaults out", () => {
  const e = new hc.HeatingCardEditor();
  const events = [];
  e.dispatchEvent = (ev) => events.push(ev);
  e.setConfig({ type: "custom:heating-card" });
  e._hass = mockHass();
  e._changed({
    stopPropagation() {},
    detail: { value: { show_title: true, zone_0: { entity: "climate.chambre_vanne", illustration: "auto", pilot_wire: [] }, zone_1: { illustration: "auto" }, collapsed: ["schedule"] } },
  });
  assert.deepEqual(JSON.parse(JSON.stringify(events.at(-1).detail.config)), { type: "custom:heating-card", zones: [{ entity: "climate.chambre_vanne" }] });
  // The illustrated header's options: on and automatic left out, the classic header and a forced theme written.
  e._changed({ stopPropagation() {}, detail: { value: { banner: false, illustration_theme: "night", zone_0: { entity: "climate.chambre_vanne" } } } });
  assert.deepEqual(JSON.parse(JSON.stringify(events.at(-1).detail.config)), {
    type: "custom:heating-card",
    illustration: false,
    illustration_theme: "night",
    zones: [{ entity: "climate.chambre_vanne" }],
  });
  e.setConfig(events.at(-1).detail.config);
  assert.equal(e._data().banner, false);
  e._changed({ stopPropagation() {}, detail: { value: { banner: true, illustration_theme: "auto", zone_0: { entity: "climate.chambre_vanne" } } } });
  assert.deepEqual(JSON.parse(JSON.stringify(events.at(-1).detail.config)), { type: "custom:heating-card", zones: [{ entity: "climate.chambre_vanne" }] });
});

test("the mini card editor offers the full card options its unfolded view uses, plus zoom", () => {
  const names = (E, type) => {
    const e = new E();
    e.setConfig({ type });
    e._hass = mockHass();
    return e._schema().flatMap((x) => (x.schema && !x.type?.startsWith("expandable") ? x.schema : [x]).map((y) => y.name));
  };
  const full = names(hc.HeatingCardEditor, "custom:heating-card");
  const mini = names(hc.HeatingMiniCardEditor, "custom:heating-mini-card");
  for (const n of ["show_title", "show_subtitle", "show_controls", "show_sensors", "show_alerts", "show_pilot_wire", "show_schedule", "collapsed", "language", "banner", "illustration_theme"]) {
    assert.ok(full.includes(n), `full: ${n}`);
    assert.ok(mini.includes(n), `mini: ${n}`);
  }
  assert.ok(mini.includes("zoom"));
  assert.ok(!full.includes("zoom"));
  const e = new hc.HeatingMiniCardEditor();
  const events = [];
  e.dispatchEvent = (ev) => events.push(ev);
  e.setConfig({ type: "custom:heating-mini-card" });
  e._hass = mockHass();
  assert.deepEqual(plain(e._data().collapsed), ["schedule"]);
  e._changed({ stopPropagation() {}, detail: { value: { ...e._data(), show_schedule: false, collapsed: [] } } });
  assert.deepEqual(plain(events.at(-1).detail.config), { type: "custom:heating-mini-card", show_schedule: false, collapsed: [] });
});

test("power turns off with climate.turn_off a thermostat that has no off mode", () => {
  const hass = mockHass({ "climate.bureau_thermostat": { state: "heat", hvac_modes: ["heat", "auto"], supported_features: 385 } });
  const c = card({ entity: "climate.bureau_thermostat" }, hass);
  click(c, { action: "power", zone: "0" });
  assert.deepEqual(plain(c.calls), [["climate", "turn_off", { entity_id: "climate.bureau_thermostat" }]]);
});

test("power turns a thermostat back on in the mode it had before the card turned it off", () => {
  const c = card({ entity: "climate.salon_thermostat" }, mockHass({ "climate.salon_thermostat": { state: "auto" } }));
  click(c, { action: "power", zone: "0" });
  c.hass = { ...mockHass({ "climate.salon_thermostat": { state: "off" } }), callService: c.hass.callService };
  click(c, { action: "power", zone: "0" });
  assert.deepEqual(plain(c.calls).at(-1), ["climate", "set_hvac_mode", { entity_id: "climate.salon_thermostat", hvac_mode: "auto" }]);
});

test("discovery leaves out an air conditioner's or a fan's selects and names a second thermostat of an area after its device", () => {
  const hass = mockHass();
  hass.states = { ...hass.states };
  hass.entities = { ...hass.entities };
  hass.devices = { ...hass.devices, clim: { id: "clim", name: "Split", area_id: "bedroom" }, valve2: { id: "valve2", name: "Bedroom second valve", area_id: "bedroom" } };
  const add = (id, device_id, state, attributes) => {
    hass.entities[id] = { entity_id: id, device_id };
    hass.states[id] = { entity_id: id, state, attributes };
  };
  add("climate.split", "clim", "cool", { hvac_modes: ["off", "cool", "heat"] });
  add("select.split_mode", "clim", "eco", { options: ["comfort", "eco", "off", "frost_protection"] });
  add("climate.vanne2", "valve2", "heat", { hvac_modes: ["off", "heat"] });
  const zones = plain(hc.discoverZones(hass));
  assert.ok(!zones.some((z) => z.entity === "climate.split" || (z.pilot_wire || []).includes("select.split_mode")));
  const second = zones.find((z) => z.entity === "climate.vanne2");
  assert.equal(second.name, "Bedroom second valve");
});

test("the schedule falls back to schedule/list when get_schedule is missing", async () => {
  const hass = mockHass();
  hass.callWS = async (msg) => {
    if (msg.type === "schedule/list") return [{ id: "abc", name: "Living room heating", monday: [{ from: "07:00:00", to: "09:00:00" }] }];
    if (msg.type === "config/entity_registry/get") return { unique_id: "abc" };
    throw new Error("unknown service");
  };
  hass.states = { ...hass.states, "schedule.salon_chauffage": { ...hass.states["schedule.salon_chauffage"], last_updated: "fallback" } };
  const week = await hc.fetchWeek(hass, "schedule.salon_chauffage");
  assert.deepEqual(plain(week)[0], [[420, 540]]);
  assert.deepEqual(plain(week)[1], []);
});

test("an update held back while a dropdown has the focus is drawn once it leaves", async () => {
  const c = card({ entity: "climate.salon_thermostat" });
  c.shadowRoot.activeElement = { tagName: "SELECT", attributes: [] };
  c.hass = mockHass({ "climate.salon_thermostat": { current_temperature: 23.5 } });
  assert.doesNotMatch(html(c), /23\.5/);
  c.shadowRoot.activeElement = null;
  c.shadowRoot.listeners.focusout({ target: { tagName: "SELECT" } });
  await tick(5);
  assert.match(html(c), /23\.5/);
});

test("fan mode and target humidity of a thermostat that has them are dropdowns calling their services", () => {
  const hass = mockHass({ "climate.salon_thermostat": { supported_features: 401 | 8 | 4, fan_modes: ["auto", "on"], fan_mode: "auto", humidity: 45, min_humidity: 30, max_humidity: 60 } });
  const c = card({ entity: "climate.salon_thermostat" }, hass);
  assert.match(html(c), /data-attr="fan_mode"/);
  assert.match(html(c), /data-attr="humidity"/);
  const change = (attr, service, value) =>
    c._onChange({ target: { tagName: "SELECT", value, dataset: { action: "attr", attr, service, zone: "0" }, blur() {} } });
  change("fan_mode", "set_fan_mode", "on");
  change("humidity", "set_humidity", "50");
  assert.deepEqual(plain(c.calls), [
    ["climate", "set_fan_mode", { entity_id: "climate.salon_thermostat", fan_mode: "on" }],
    ["climate", "set_humidity", { entity_id: "climate.salon_thermostat", humidity: 50 }],
  ]);
});

test("comfort −1 and −2 keep their −1 / −2 on icon-only pilot wire buttons", () => {
  const c = card({ pilot_wire: "select.salon_radiateur_fil_pilote" });
  assert.match(html(c), /title="Comfort −1"[^>]*>.*?<span class="tag" aria-hidden="true">−1<\/span>/);
});

test("a thermostat without an area and a second thermostat of an area get zones of their own", () => {
  const hass = mockHass();
  hass.states = { ...hass.states };
  hass.entities = { ...hass.entities };
  hass.devices = { ...hass.devices, valve2: { id: "valve2", name: "Bedroom second valve", area_id: "bedroom" }, loose: { id: "loose", name: "Garage heater", area_id: null } };
  for (const [id, device_id] of [["climate.vanne2", "valve2"], ["climate.garage", "loose"]]) {
    hass.entities[id] = { entity_id: id, device_id };
    hass.states[id] = { entity_id: id, state: "heat", attributes: { hvac_modes: ["off", "heat"], current_temperature: 15, temperature: 16, supported_features: 1 } };
  }
  const c = card({}, hass);
  assert.equal((html(c).match(/role="tab"/g) || []).length, 6);
  assert.match(html(c), /Bedroom second valve/);
  assert.match(html(c), /Garage heater/);
});

test("a top-level name titles the card and the area stands under it, not the name again", () => {
  const c = card({ entity: "climate.chambre_vanne", name: "Bedroom valve" });
  // The status is in the pill on the title's row, no longer repeated in the subtitle.
  assert.match(html(c), /<div class="name">Bedroom valve<\/div><span class="st bst"[^>]*title="Idle"[^>]*>.*?<\/span><\/div><div class="sub" title="Bedroom · Eco">Bedroom · Eco<\/div>/);
  const classic = card({ entity: "climate.chambre_vanne", name: "Bedroom valve", illustration: false });
  assert.match(html(classic), /<div class="name">Bedroom valve<\/div><span class="st"[^>]*title="Idle"[^>]*>.*?<\/span><\/div><div class="sub" title="Bedroom · Eco">Bedroom · Eco<\/div>/);
});

test("the illustrated header: theme, readout, ground strip and icon color follow the zone", () => {
  // Heating: orange, heat halo, readout current → target, the Netatmo badge on the fire icon (the build embeds the
  // logos from images/badges/).
  hc.BRAND_LOGOS.netatmo = "data:image/png;base64,AA==";
  let h = html(card({ entity: "climate.salon_thermostat" }, mockHass(), hc.HeatingMiniCard));
  assert.match(h, /class="banner w-/);
  assert.match(h, /class="bground g-heat"/);
  assert.match(h, /class="bhalo"/);
  assert.match(h, /class="bcur"[^>]*>19\.5°<\/text><text class="btgt"[^>]*>→ 21°</);
  assert.match(h, /<span class="brand"><img src=/);
  assert.match(h, /class="badge heating" style="--hc-color:var\(--state-climate-heat-color/);
  // Eco preset: green with a leaf; an open window turns the icon amber.
  h = html(card({ entity: "climate.chambre_vanne" }, mockHass(), hc.HeatingMiniCard));
  assert.match(h, /class="bground g-eco"/);
  assert.match(h, /class="bleaf"/);
  assert.match(h, /class="badge" style="--hc-color:var\(--hc-warn\)"/);
  // Frost protection (a target of 10° or less): blue snowflakes.
  const frost = mockHass({ "climate.chambre_vanne": { preset_mode: "none", temperature: 7 }, "binary_sensor.chambre_vanne_fenetre_ouverte": { state: "off" } });
  h = html(card({ entity: "climate.chambre_vanne" }, frost, hc.HeatingMiniCard));
  assert.match(h, /class="bground g-frost"/);
  assert.match(h, /class="bflake f0"/);
  // Off: grey strip and icon, the radiator-off icon.
  h = html(card({ entity: "climate.bureau_thermostat" }, mockHass(), hc.HeatingMiniCard));
  assert.match(h, /class="bground g-off"/);
  assert.match(h, /class="badge" style="--hc-color:var\(--disabled-text-color/);
  assert.doesNotMatch(h, /class="brand"/, "no logo for a platform without one");
  // The overview has it too (the first zone that heats), and keeps the classic one with `illustration: false`.
  h = html(card({}, mockHass(), hc.HeatingOverviewCard));
  assert.match(h, /class="banner/);
  assert.match(h, /class="bground g-/);
  assert.doesNotMatch(html(card({ illustration: false }, mockHass(), hc.HeatingOverviewCard)), /class="banner/);
});

test("night follows the dark theme alone (a light theme stays day after sunset), and illustration_theme forces it", () => {
  const sun = (state, darkMode = false) =>
    mockHass({}, { states: { ...mockHass().states, "sun.sun": { entity_id: "sun.sun", state, attributes: {} } }, themes: { darkMode } });
  assert.match(html(card({}, sun("above_horizon", true))), /class="banner night w-/);
  assert.match(html(card({ illustration_theme: "day" }, sun("above_horizon", true))), /class="banner w-/);
  assert.match(html(card({}, sun("below_horizon"))), /class="banner w-/, "light theme after sunset: day");
  assert.match(html(card({}, sun("above_horizon"), hc.HeatingCard)), /class="banner w-/);
  assert.match(html(card({}, mockHass({}, { themes: { darkMode: true } }))), /class="banner night w-/);
  assert.match(html(card({ illustration_theme: "day" }, sun("below_horizon"))), /class="banner w-/);
  assert.match(html(card({ illustration_theme: "night" }, sun("above_horizon"))), /class="banner night w-/);
});

test("several cards on a page keep their SVG ids apart", () => {
  // The banner's picture has none.
  assert.doesNotMatch(html(card()).match(/<div class="banner[\s\S]*?<div class="htext"/)[0], / id="|url\(#/);
  const a = html(card({ illustration: false }));
  const b = html(card({ illustration: false }));
  const ids = (h) => [...h.matchAll(/id="(hc-[\w-]+)"/g)].map((m) => m[1]);
  assert.ok(ids(a).length);
  assert.equal(ids(a).filter((id) => ids(b).includes(id)).length, 0);
});

test("a stove: found from its integration or name, its phase read in any language", () => {
  assert.equal(hc.guessVariant("palazzetti Connection Box Pellet stove"), "stove");
  assert.equal(hc.guessVariant("Poêle à granulés"), "stove");
  assert.equal(hc.guessVariant("Zigbee radiator valve"), "valve");
  for (const [text, phase] of [["burning", "burning"], ["Accensione", "ignition"], ["Cooling", "cooling"], ["Standby", "standby"], ["off", "off"], ["Alarm: pellet end", "alarm"], ["modulation", "burning"], ["", null], ["unknown", null]])
    assert.equal(hc.stovePhase(text), phase, text);
  // Palazzetti's `ecomode` (target reached, flame off) is standby, not burning (#66).
  for (const text of ["ecomode", "Eco mode", "eco_mode"]) assert.equal(hc.stovePhase(text), "standby", text);
  // Every Palazzetti status enum value reads as its phase.
  for (const [text, phase] of [["off", "off"], ["off_timer", "off"], ["test_fire", "ignition"], ["heatup", "ignition"], ["fueling", "ignition"], ["ign_test", "ignition"], ["burning", "burning"], ["burning_mod", "burning"], ["cool_fluid", "cooling"], ["fire_stop", "cooling"], ["clean_fire", "cooling"], ["cleanup", "cooling"], ["cooling", "cooling"], ["chimney_alarm", "alarm"]])
    assert.equal(hc.stovePhase(text), phase, text);
  // The stove is hidden from discovery: the zones found stay four.
  assert.equal(hc.discoverZones(mockHass()).length, 4);
});

test("a stove zone shows its phases, power levels, pellets, flue gas, fan and ignitions, and sets its power", () => {
  const c = card({ entity: "climate.poele_granules" });
  const h = html(c);
  assert.match(h, /Burning/);
  assert.match(h, /class="phase on" aria-current="step">Burning/);
  assert.match(h, /class="segments levels"/);
  assert.match(h, /data-action="stove_power" data-value="3"[^>]*aria-pressed="true"/);
  assert.match(h, /Pellets[\s\S]*35 %/);
  assert.match(h, /Flue gas[\s\S]*168 °C/);
  assert.match(h, /Ignitions[\s\S]*>2</);
  click(c, { action: "stove_power", value: "5", entity: "number.poele_granules_puissance", zone: "0" });
  assert.deepEqual(plain(c.calls.at(-1)), ["number", "set_value", { entity_id: "number.poele_granules_puissance", value: 5 }]);
});

test("a stove's mini card shows its power level and pellets left", () => {
  const h = html(card({ entity: "climate.poele_granules" }, mockHass(), hc.HeatingMiniCard));
  assert.match(h.replace(/<[^>]*>/g, ""), /Power 3\/5 · Pellets 35 %/);
  // Each figure opens its own graph; a number entity's history, not its slider.
  assert.deepEqual(opens(h, "Power 3/5"), ["number.poele_granules_puissance", "history"]);
  assert.deepEqual(opens(h, "Pellets 35"), ["sensor.poele_granules_pellet_level", undefined]);
});

test("a stove in alarm or low on pellets raises an alert", () => {
  const hass = mockHass({ "sensor.poele_granules_status": { state: "Alarm" }, "sensor.poele_granules_pellet_level": { state: "6" } });
  const h = html(card({ entity: "climate.poele_granules" }, hass));
  assert.match(h, /class="phases alarm"/);
  assert.match(h, /chip warn[^>]*>[\s\S]*Low pellets/);
});

// A Klover stove on Agua IOT (Micronova board): its status, alarm and flame temperature sensors, its power number, its
// fan on the climate entity and a fan-only climate entity per duct, as the integration creates them.
const aguaHass = (status = "WORK", alarm = "0") => {
  const base = mockHass();
  const states = { ...base.states };
  const entities = { ...base.entities };
  const add = (id, state, attributes = {}) => {
    states[id] = { entity_id: id, state, attributes, last_changed: "", last_updated: "" };
    entities[id] = { entity_id: id, device_id: "agua_stove", platform: "aguaiot", translation_key: null, area_id: null };
  };
  add("climate.poele_maison", "heat", { friendly_name: "Poêle maison", hvac_modes: ["heat", "off"], hvac_action: "heating", current_temperature: 21, temperature: 20, min_temp: 7, max_temp: 40, fan_mode: "5", fan_modes: ["1", "2", "3", "4", "5"], supported_features: 393 });
  add("climate.poele_maison_canalization_1", "heat", { friendly_name: "Poêle maison Canalization 1", hvac_modes: ["heat"], hvac_action: "heating", fan_mode: "5", fan_modes: ["OFF", "1", "2", "3", "4", "5", "A"], supported_features: 8 });
  add("climate.poele_maison_canalization_2", "unavailable", { friendly_name: "Poêle maison Canalization 2", hvac_modes: ["off"], fan_modes: ["OFF", "1", "2", "3", "4", "5", "A"], supported_features: 8 });
  add("sensor.poele_maison_status", status, { device_class: "enum", friendly_name: "Poêle maison Status", options: ["ALARM", "CHECK UP", "CLEANING", "FINAL CLEANING", "FLAME LIGHT", "LOAD PELLET", "OFF", "STAND-BY", "WORK"] });
  add("sensor.poele_maison_alarm", alarm, { device_class: "enum", friendly_name: "Poêle maison Alarm" });
  add("sensor.poele_maison_flame_temperature", "284", { device_class: "temperature", unit_of_measurement: "°C", friendly_name: "Poêle maison Flame Temperature" });
  add("sensor.poele_maison_real_power", "1", { friendly_name: "Poêle maison Real Power" });
  add("number.poele_maison_power", "5", { min: 1, max: 5, step: 1, friendly_name: "Poêle maison Power" });
  const devices = { ...base.devices, agua_stove: { id: "agua_stove", name: "Poêle maison", manufacturer: "Micronova", model: "OBLO' - OBA", area_id: "living_room", name_by_user: null } };
  return { ...base, states, entities, devices };
};

test("a Klover stove on Agua IOT: found from its integration, its phases, power, flame temperature and fan", () => {
  assert.equal(hc.guessVariant("aguaiot Micronova OBLO' - OBA Poêle maison"), "stove");
  assert.equal(hc.guessVariant("Klover stove"), "stove");
  for (const [text, phase] of [["WORK", "burning"], ["FLAME LIGHT", "ignition"], ["CHECK UP", "ignition"], ["LOAD PELLET", "ignition"], ["CLEANING", "cooling"], ["FINAL CLEANING", "cooling"], ["STAND-BY", "standby"], ["OFF", "off"], ["ALARM", "alarm"]])
    assert.equal(hc.stovePhase(text), phase, text);
  const h = html(card({ entity: "climate.poele_maison" }, aguaHass()));
  assert.match(h, /class="phase on" aria-current="step">Burning/);
  assert.match(h, /data-action="stove_power" data-value="5"[^>]*aria-pressed="true"/);
  assert.match(h, /Flue gas[\s\S]*284 °C/);
  // The fan speeds of a duct (a fan-only climate entity) are buttons, as the power levels are, and set its fan mode; the
  // stove's own fan mode is its power level, not a fan.
  assert.match(h, /data-action="stove_fan" data-value="A" data-entity="climate.poele_maison_canalization_1"[^>]*aria-pressed="false"/);
  assert.match(h, /data-action="stove_fan" data-value="5" data-entity="climate.poele_maison_canalization_1"[^>]*aria-pressed="true"/);
  assert.doesNotMatch(h, /data-action="stove_fan"[^>]*data-entity="climate.poele_maison"/);
  // ... and it is not offered a second time as a dropdown.
  assert.doesNotMatch(h, /data-service="set_fan_mode"/);
  const c = card({ entity: "climate.poele_maison" }, aguaHass());
  click(c, { action: "stove_fan", value: "3", entity: "climate.poele_maison_canalization_1", zone: "0" });
  assert.deepEqual(plain(c.calls.at(-1)), ["climate", "set_fan_mode", { entity_id: "climate.poele_maison_canalization_1", fan_mode: "3" }]);
  // No alarm while it says 0, or a row of dashes.
  assert.doesNotMatch(h, /chip warn/);
  assert.doesNotMatch(html(card({ entity: "climate.poele_maison" }, aguaHass("WORK", "--------"))), /chip warn/);
  assert.match(html(card({ entity: "climate.poele_maison" }, aguaHass("ALARM", "AL 03"))), /chip warn[^>]*>[\s\S]*AL 03/);
  assert.match(html(card({ entity: "climate.poele_maison" }, aguaHass("FLAME LIGHT"))), /class="phase on" aria-current="step">Ignition/);
});

test("a pressed power level or fan speed shows it is taken into account until the stove reports it", async () => {
  const hass = aguaHass();
  const c = card({ entity: "climate.poele_maison" }, hass);
  assert.doesNotMatch(html(c), /class="seg[^"]*pending/);
  click(c, { action: "stove_power", value: "3", entity: "number.poele_maison_power", zone: "0" });
  assert.match(html(c), /class="seg pending" aria-busy="true" data-action="stove_power" data-value="3"/);
  // The stove still says 5: the press stays marked; the fan's buttons are untouched.
  assert.doesNotMatch(html(c), /data-action="stove_fan"[^>]*aria-busy/);
  c.hass = aguaHass();
  assert.match(html(c), /class="seg pending" aria-busy="true" data-action="stove_power" data-value="3"/);
  // It reports 3: nothing is pending any more, the level is on.
  const done = aguaHass();
  done.states["number.poele_maison_power"] = { ...done.states["number.poele_maison_power"], state: "3" };
  c.hass = done;
  assert.doesNotMatch(html(c), /class="seg[^"]*pending/);
  assert.match(html(c), /class="seg on" data-action="stove_power" data-value="3"/);
  // The power button: pending until the zone reports its new state.
  const p = card({ entity: "climate.poele_maison" }, aguaHass());
  click(p, { action: "power", zone: "0" });
  assert.match(html(p), /class="round power on pending" aria-busy="true"/);
  const off = aguaHass();
  off.states["climate.poele_maison"] = { ...off.states["climate.poele_maison"], state: "off" };
  p.hass = off;
  assert.doesNotMatch(html(p), /round power[^"]*pending/);
  // A refused call clears the mark.
  const f = card({ entity: "climate.poele_maison" }, aguaHass());
  f._hass.callService = () => Promise.reject(new Error("refused"));
  click(f, { action: "stove_fan", value: "2", entity: "climate.poele_maison_canalization_1", zone: "0" });
  assert.match(html(f), /seg pending/);
  await tick(5);
  assert.doesNotMatch(html(f), /seg pending/);
});

test("a climate entity that only sets a fan speed beside its device's thermostat is a duct, not a zone", () => {
  const ids = hc.discoverZones(aguaHass()).map((z) => z.entity);
  assert.ok(ids.includes("climate.poele_maison"));
  assert.ok(!ids.includes("climate.poele_maison_canalization_1"));
  // Alone on its device, or on none, it stays a zone as it was.
  const lone = mockHass();
  lone.states["climate.lone"] = { entity_id: "climate.lone", state: "heat", attributes: { hvac_modes: ["heat"], supported_features: 8 }, last_changed: "", last_updated: "" };
  assert.ok(hc.discoverZones(lone).some((z) => z.entity === "climate.lone"));
});

test("a fan-only climate entity is told by its feature bits, on / off included", () => {
  const st = (supported_features) => ({ attributes: { supported_features } });
  // FAN_MODE alone, or with TURN_OFF / TURN_ON (8 + 128 + 256 = 392): a duct.
  for (const f of [8, 136, 264, 392]) assert.equal(hc.isFanOnly(st(f)), true, String(f));
  // A target temperature, a preset, a swing or no fan mode at all: a thermostat, not a duct.
  for (const f of [0, 1, 9, 24, 40, 393, 128, undefined]) assert.equal(hc.isFanOnly(st(f)), false, String(f));
  // A duct that gains on / off stays a duct; one that gains a target temperature becomes a zone.
  const ductAt = (f) => {
    const h = aguaHass();
    const id = "climate.poele_maison_canalization_1";
    h.states[id] = { ...h.states[id], attributes: { ...h.states[id].attributes, supported_features: f } };
    return hc.discoverZones(h).map((z) => z.entity).includes(id);
  };
  assert.equal(ductAt(392), false);
  assert.equal(ductAt(9), true);
});

test("a duct's fan speeds read as Home Assistant translates them", () => {
  const hass = aguaHass();
  hass.formatEntityAttributeValue = (st, attr, v) => (attr === "fan_mode" && st.entity_id.includes("canalization") ? { OFF: "Off", A: "Auto" }[v] : undefined);
  const h = html(card({ entity: "climate.poele_maison" }, hass));
  assert.match(h, /data-action="stove_fan" data-value="A"[^>]*aria-label="[^"]*Auto"><span class="sl">Auto<\/span>/);
  assert.match(h, /data-action="stove_fan" data-value="OFF"[^>]*><span class="sl">Off<\/span>/);
  // No translation: the raw value; the power levels are never formatted as fan modes.
  assert.match(h, /data-action="stove_fan" data-value="3"[^>]*><span class="sl">3<\/span>/);
  assert.match(h, /data-action="stove_power" data-value="5"[^>]*><span class="sl">5<\/span>/);
});

test("the fan mode dropdown is hidden only for an Agua IOT stove whose fan modes are its power levels", () => {
  const dropdown = (h) => /data-service="set_fan_mode"/.test(html(card({ entity: "climate.poele_maison" }, h)));
  assert.equal(dropdown(aguaHass()), false);
  const other = aguaHass();
  other.entities["climate.poele_maison"] = { ...other.entities["climate.poele_maison"], platform: "palazzetti" };
  assert.equal(dropdown(other), true);
});

test("underfloor heating, towel rails and boilers: found from their integration, brand or name", () => {
  for (const [text, v] of [
    ["oekofen Pellematic", "pellet_boiler"],
    ["Chaudière à granulés", "pellet_boiler"],
    ["Hargassner Nano-PK", "pellet_boiler"],
    ["opentherm_gw OpenTherm Gateway", "gas_boiler"],
    ["vicare Vitodens 200", "gas_boiler"],
    ["Chaudière gaz", "gas_boiler"],
    ["Oil boiler", "oil_boiler"],
    ["Chaudière fioul", "oil_boiler"],
    ["esphome Diesel heater", "oil_boiler"],
    ["Plancher chauffant", "floor"],
    ["Danfoss Icon room thermostat", "floor"],
    ["Fußbodenheizung", "floor"],
    ["Sèche-serviettes", "towel"],
    ["Towel radiator", "towel"],
    ["Palazzetti pellet stove", "stove"],
    ["Zigbee radiator valve", "valve"],
    ["heatzy Pilote", "radiator"],
  ])
    assert.equal(hc.guessVariant(text), v, text);
  // Each is hidden from discovery: the zones found stay four.
  assert.equal(hc.discoverZones(mockHass()).length, 4);
});

test("underfloor heating shows its floor temperature", () => {
  const h = html(card({ entity: "climate.plancher_sejour" }));
  assert.match(h, /Floor 26\.5 °C/);
  assert.match(h, /class="banner w-floor /);
});

test("a towel rail on Boost says its time left", () => {
  const h = html(card({ entity: "climate.seche_serviettes" }));
  assert.match(h, /Heating · 30 min left/);
  assert.match(h, /class="banner w-towel /);
});

test("a pellet boiler burns as a stove: phases, pellets, flow and return in a Boiler section", () => {
  const h = html(card({ entity: "climate.chaudiere_granules" }));
  assert.match(h, /class="phase on" aria-current="step">Burning/);
  assert.match(h, />Boiler</);
  assert.match(h, /Pellets[\s\S]*52 %/);
  assert.match(h, /Flow[\s\S]*68 °C/);
  assert.match(h, /Return[\s\S]*52 °C/);
});

test("a gas boiler: flow, return, burner modulation and pressure; low pressure is an alert", () => {
  const h = html(card({ entity: "climate.chaudiere_gaz" }));
  assert.match(h, /class="flame gas"/);
  for (const re of [/Flow[\s\S]*55 °C/, /Return[\s\S]*42 °C/, /Burner[\s\S]*42 %/, /Pressure[\s\S]*1\.6 bar/]) assert.match(h, re);
  assert.doesNotMatch(h, /Low pressure/);
  const low = html(card({ entity: "climate.chaudiere_gaz" }, mockHass({ "sensor.chaudiere_gaz_pressure": { state: "0.5" } })));
  assert.match(low, /chip warn[^>]*>[\s\S]*Low pressure · 0\.5 bar/);
  // The mini card: its flow and burner on one line.
  assert.match(html(card({ entity: "climate.chaudiere_gaz" }, mockHass(), hc.HeatingMiniCard)).replace(/<[^>]*>/g, ""), /Flow 55 °C · Burner 42 %/);
  // Each figure opens the sensor it comes from; one read from the climate entity's attributes opens nothing.
  const mini = (over) => html(card({ entity: "climate.chaudiere_gaz" }, mockHass(over), hc.HeatingMiniCard));
  assert.deepEqual(opens(mini({}), "Burner 42"), ["sensor.chaudiere_gaz_modulation", undefined]);
  const attrs = mini({
    "climate.chaudiere_gaz": { relative_modulation_level: 37, flow_temperature: 51 },
    "sensor.chaudiere_gaz_modulation": { state: "unavailable" },
    "sensor.chaudiere_gaz_flow_temperature": { state: "unavailable" },
  });
  assert.deepEqual(opens(attrs, "Burner 37"), [undefined, undefined]);
  assert.deepEqual(opens(attrs, "Flow 51"), [undefined, undefined]);
});

test("an oil boiler: its tank as a bar and a low fuel alert; the burner off means not heating", () => {
  const h = html(card({ entity: "climate.chaudiere_fioul" }));
  assert.match(h, /class="pellets fuel"[\s\S]*Fuel[\s\S]*48 %/);
  const low = html(card({ entity: "climate.chaudiere_fioul" }, mockHass({ "sensor.chaudiere_fioul_fuel_level": { state: "9" }, "climate.chaudiere_fioul": { hvac_action: null }, "binary_sensor.chaudiere_fioul_burner": { state: "off" } })));
  assert.match(low, /chip warn[^>]*>[\s\S]*Low fuel/);
  assert.match(low, /Idle/);
  // `hvac_action: off` in heat mode: *Heating* while the burner fires, else *Idle*, never *Off* (#77).
  const model = (burner) => {
    const c = card({ entity: "climate.chaudiere_fioul" }, mockHass({ "climate.chaudiere_fioul": { hvac_action: "off" }, "binary_sensor.chaudiere_fioul_burner": { state: burner } }));
    return c._model(c._zones()[0]);
  };
  assert.equal(model("on").heating, true);
  assert.equal(model("on").status, "Heating");
  assert.equal(model("off").heating, false);
  assert.equal(model("off").status, "Idle");
});

test("the states are counted once per states object, not on every registry lookup", () => {
  const { stateCount } = load();
  const states = { "climate.a": {}, "climate.b": {} };
  assert.equal(stateCount(states), 2);
  // Counted already: the same object answers from the cache (Home Assistant replaces it on every change).
  states["climate.c"] = {};
  assert.equal(stateCount(states), 2);
  assert.equal(stateCount({ ...states }), 3);
  assert.equal(stateCount(undefined), 0);
});

test("a state push resolves the zones again only when the registries or the entity list change", () => {
  const hass = mockHass();
  const c = card({}, hass);
  let resolved = 0;
  const original = c._resolve.bind(c);
  c._resolve = (...a) => {
    resolved += 1;
    return original(...a);
  };
  const id = "climate.salon_thermostat";
  const st = hass.states[id];
  c.hass = { ...hass, states: { ...hass.states, [id]: { ...st, attributes: { ...st.attributes, current_temperature: 17.4 } } } };
  assert.equal(resolved, 0);
  assert.match(html(c), /17[.,]4/);
  c.hass = { ...hass, entities: { ...hass.entities } };
  assert.ok(resolved > 0);
});

test("show_presets: false and a presets list hide or narrow the preset row, keeping target, modes and power", () => {
  const base = html(card({ entity: "climate.salon_thermostat" }));
  assert.match(base, /data-action="preset"/);
  const hidden = html(card({ entity: "climate.salon_thermostat", show_presets: false }));
  assert.doesNotMatch(hidden, /data-action="preset"/);
  assert.match(hidden, /data-action="temp"/);
  assert.match(hidden, /data-action="power"/);
  const some = html(card({ entity: "climate.salon_thermostat", presets: ["eco"] }));
  assert.equal((some.match(/data-action="preset"/g) || []).length, 1);
  assert.match(some, /data-value="eco"/);
  assert.doesNotMatch(html(card({ entity: "climate.salon_thermostat", presets: [] })), /data-action="preset"/);
});

test("show_options: false hides the option toggles, and exclude leaves single ones out", () => {
  assert.match(html(card({ entity: "climate.salon_thermostat" })), /data-entity="switch.salon_thermostat_child_lock"/);
  const hidden = html(card({ entity: "climate.salon_thermostat", show_options: false }));
  assert.doesNotMatch(hidden, /data-action="toggle"/);
  assert.match(hidden, /data-action="power"/);
  assert.doesNotMatch(html(card({ entity: "climate.salon_thermostat", exclude: ["switch.salon_thermostat_child_lock"] })), /switch.salon_thermostat_child_lock/);
});

test("a pilot wire radiator with a power sensor shows its draw and glows only while it draws power", () => {
  const hass = mockHass();
  hass.states["switch.sdb_radiateur"] = { entity_id: "switch.sdb_radiateur", state: "on", attributes: { friendly_name: "Bathroom radiator" } };
  hass.states["sensor.sdb_radiateur_power"] = { entity_id: "sensor.sdb_radiateur_power", state: "0.4", attributes: { unit_of_measurement: "W", device_class: "power" } };
  const config = { zones: [{ name: "Bathroom", pilot_wire: [{ entity: "switch.sdb_radiateur", power: "sensor.sdb_radiateur_power" }] }] };
  const [z] = hc.zonesOf(null, config);
  assert.deepEqual([...z.pilot_wire], ["switch.sdb_radiateur"]);
  assert.equal(z.pilot_power["switch.sdb_radiateur"], "sensor.sdb_radiateur_power");
  const c = card(config, hass);
  assert.match(html(c), /class="pw-power" data-entity="sensor.sdb_radiateur_power"/);
  assert.doesNotMatch(html(c), /class="picture[^"]*active/);
  hass.states["sensor.sdb_radiateur_power"] = { ...hass.states["sensor.sdb_radiateur_power"], state: "1450" };
  const on = card(config, hass);
  assert.match(html(on), /class="pw-power on"/);
  assert.equal(on._model(on._zones()[0]).pilotHeat, true);
});

test("a thermostat with presets but none on reads Manual in its header, like the other presets (#52)", () => {
  const hass = mockHass();
  const t = hass.states["climate.salon_thermostat"];
  hass.states["climate.salon_thermostat"] = { ...t, attributes: { ...t.attributes, preset_mode: "none" } };
  const c = card({ entity: "climate.salon_thermostat" }, hass);
  const m = c._model(c._zones()[0]);
  assert.equal(m.manual, true);
  assert.equal(m.presetText, "Manual");
  assert.match(html(c), /class="sub"[^>]*>[^<]*Manual/);
  // On its schedule (auto), off, or without any preset to offer, nothing is added.
  hass.states["climate.salon_thermostat"] = { ...t, state: "auto", attributes: { ...t.attributes, preset_mode: "none" } };
  const auto = card({ entity: "climate.salon_thermostat" }, hass);
  assert.equal(auto._model(auto._zones()[0]).presetText, "");
  hass.states["climate.salon_thermostat"] = { ...t, state: "off", attributes: { ...t.attributes, preset_mode: "none" } };
  const off = card({ entity: "climate.salon_thermostat" }, hass);
  assert.equal(off._model(off._zones()[0]).presetText, "");
  hass.states["climate.salon_thermostat"] = { ...t, attributes: { ...t.attributes, preset_mode: undefined, preset_modes: undefined } };
  const none = card({ entity: "climate.salon_thermostat" }, hass);
  assert.equal(none._model(none._zones()[0]).presetText, "");
});

test("a zone of pilot wire radiators only heats while one of them draws power, whatever its order (#51)", () => {
  const hass = mockHass();
  hass.states["select.palier_fil_pilote"] = { entity_id: "select.palier_fil_pilote", state: "comfort", attributes: { friendly_name: "Landing radiator", options: ["comfort", "eco", "frost_protection", "off"] } };
  hass.states["sensor.palier_power"] = { entity_id: "sensor.palier_power", state: "0", attributes: { unit_of_measurement: "W", device_class: "power" } };
  const config = { power_threshold: 5, zones: [{ name: "Landing", pilot_wire: [{ entity: "select.palier_fil_pilote", power: "sensor.palier_power" }] }, { entity: "climate.salon_thermostat" }] };
  const idle = card(config, hass);
  assert.equal(idle._model(idle._zones()[0]).heating, false);
  hass.states["sensor.palier_power"] = { ...hass.states["sensor.palier_power"], state: "522" };
  const on = card(config, hass);
  const m = on._model(on._zones()[0]);
  assert.equal(m.heating, true);
  assert.match(m.status, /^Heating · Comfort · 522/);
  // Counted among the zones heating, on eco too.
  hass.states["select.palier_fil_pilote"] = { ...hass.states["select.palier_fil_pilote"], state: "eco" };
  const eco = card(config, hass);
  assert.equal(eco._model(eco._zones()[0]).heating, true);
  const ov = new hc.HeatingOverviewCard();
  ov.setConfig(config);
  ov.hass = hass;
  assert.match(ov.shadowRoot.innerHTML, /class="tile on heating active/);
  // With two radiators, the status gives the draw of the one that heats.
  hass.states["select.palier_2"] = { ...hass.states["select.palier_fil_pilote"], entity_id: "select.palier_2" };
  hass.states["sensor.palier_2_power"] = { ...hass.states["sensor.palier_power"], entity_id: "sensor.palier_2_power", state: "1400" };
  hass.states["sensor.palier_power"] = { ...hass.states["sensor.palier_power"], state: "0" };
  const two = card({ zones: [{ name: "Landing", pilot_wire: [{ entity: "select.palier_fil_pilote", power: "sensor.palier_power" }, { entity: "select.palier_2", power: "sensor.palier_2_power" }] }] }, hass);
  assert.match(two._model(two._zones()[0]).status, /^Heating · Eco · 1[ ,.\u202f]?400/);
  // Without a power sensor, comfort alone does not make it heat.
  const noSensor = card({ zones: [{ name: "Landing", pilot_wire: ["select.palier_fil_pilote"] }] }, hass);
  assert.equal(noSensor._model(noSensor._zones()[0]).heating, false);
});

test("a zone with a thermostat heats while one of its pilot wire radiators draws power (#32)", () => {
  const hass = mockHass();
  hass.states["climate.salon_thermostat"] = { ...hass.states["climate.salon_thermostat"], attributes: { ...hass.states["climate.salon_thermostat"].attributes, hvac_action: "idle" } };
  hass.states["switch.sdb_radiateur"] = { entity_id: "switch.sdb_radiateur", state: "on", attributes: { friendly_name: "Bathroom radiator" } };
  hass.states["sensor.sdb_radiateur_power"] = { entity_id: "sensor.sdb_radiateur_power", state: "0", attributes: { unit_of_measurement: "W", device_class: "power" } };
  const config = { zones: [{ entity: "climate.salon_thermostat", name: "Bathroom", pilot_wire: [{ entity: "switch.sdb_radiateur", power: "sensor.sdb_radiateur_power" }] }] };
  const idle = card(config, hass);
  const mi = idle._model(idle._zones()[0]);
  assert.equal(mi.heating, false);
  assert.equal(mi.status, "Idle");
  hass.states["sensor.sdb_radiateur_power"] = { ...hass.states["sensor.sdb_radiateur_power"], state: "833" };
  const on = card(config, hass);
  const m = on._model(on._zones()[0]);
  assert.equal(m.heating, true);
  assert.equal(m.radiatorHeat, true);
  assert.equal(m.status, "Heating · Radiator");
  assert.equal(m.thermoStatus, "Idle");
  // The status pill says it heats, the thermostat's own state stays in the subtitle.
  assert.match(html(on), /class="st bst heating"[^>]*title="Heating · Radiator"/);
  assert.match(html(on), /<div class="sub" title="[^"]*Idle/);
  // The overview says it too.
  const ov = new hc.HeatingOverviewCard();
  ov.setConfig(config);
  ov.hass = hass;
  assert.match(ov.shadowRoot.innerHTML, /class="stt">Heating · Radiator</);
  // A radiator without a power sensor on comfort leaves the thermostat's word.
  const noSensor = card({ zones: [{ entity: "climate.salon_thermostat", pilot_wire: ["switch.sdb_radiateur"] }] }, hass);
  assert.equal(noSensor._model(noSensor._zones()[0]).heating, false);
});

test("a pilot wire module that meters its draw needs no power sensor set: it heats while it draws power (#69)", () => {
  // A NodOn SIN-4-FP-21 (Zigbee2MQTT or ZHA): its pilot wire select, a power and an energy sensor on one device.
  const hass = mockHass();
  hass.entities = { ...hass.entities };
  const add = (id, state, attributes) => {
    hass.entities[id] = { entity_id: id, device_id: "fp_salon", platform: "mqtt" };
    hass.states[id] = { entity_id: id, state, attributes };
  };
  add("sensor.salon_radiateur_power", "0", { unit_of_measurement: "W", device_class: "power" });
  add("sensor.salon_radiateur_energy", "12.3", { unit_of_measurement: "kWh", device_class: "energy" });
  const config = { zones: [{ name: "Living room", pilot_wire: ["select.salon_radiateur_fil_pilote"] }] };
  const idle = card(config, hass);
  const zi = idle._zones()[0];
  assert.equal(zi.pilot_power["select.salon_radiateur_fil_pilote"], "sensor.salon_radiateur_power");
  const mi = idle._model(zi);
  assert.equal(mi.heating, false);
  assert.match(mi.status, /^Comfort · 0/);
  hass.states["sensor.salon_radiateur_power"] = { ...hass.states["sensor.salon_radiateur_power"], state: "1480" };
  const on = card(config, hass);
  const m = on._model(on._zones()[0]);
  assert.equal(m.heating, true);
  assert.match(m.status, /^Heating · Comfort · 1[ ,.\u202f]?480/);
  assert.match(html(on), /class="pw-power on" data-entity="sensor.salon_radiateur_power"/);
  // A sensor given by hand wins over the one found.
  hass.states["sensor.other_power"] = { entity_id: "sensor.other_power", state: "0", attributes: { unit_of_measurement: "W", device_class: "power" } };
  const given = card({ zones: [{ name: "Living room", pilot_wire: [{ entity: "select.salon_radiateur_fil_pilote", power: "sensor.other_power" }] }] }, hass);
  assert.equal(given._model(given._zones()[0]).heating, false);
  // Two power sensors on the module (two channels): whose is whose cannot be told, none is taken.
  // (Home Assistant pushes new registry and state objects when an entity is added.)
  hass.entities = { ...hass.entities };
  hass.states = { ...hass.states };
  add("sensor.salon_radiateur_power_2", "0", { unit_of_measurement: "W", device_class: "power" });
  const two = card(config, hass);
  assert.equal(two._zones()[0].pilot_power["select.salon_radiateur_fil_pilote"], undefined);
});

test("the editor keeps the power sensors of the pilot wire radiators", () => {
  const ed = new hc.HeatingCardEditor();
  let out;
  ed.dispatchEvent = (e) => (out = e.detail.config);
  ed.setConfig({ zones: [{ name: "Bathroom", pilot_wire: [{ entity: "switch.r", power: "sensor.r_power" }] }] });
  ed._hass = mockHass();
  ed._changed({ stopPropagation() {}, detail: { value: { zone_0: { name: "Bath", pilot_wire: ["switch.r"] }, zone_1: {} } } });
  assert.deepEqual(plain(out.zones), [{ name: "Bath", pilot_wire: [{ entity: "switch.r", power: "sensor.r_power" }] }]);
});

// tado° (#47): the office zone's climate entity on the zone's device, a radiator valve and a wall thermostat beside it,
// each with a battery binary sensor (on = low) and a connectivity binary sensor.
const tadoHass = (states = {}) => {
  const hass = mockHass();
  const ent = (entity_id, device_id, state, attributes) => {
    hass.entities[entity_id] = { entity_id, device_id, platform: "tado", translation_key: null, area_id: null };
    hass.states[entity_id] = { entity_id, state, attributes, last_changed: "", last_updated: "" };
  };
  hass.entities = { ...hass.entities, "climate.bureau_thermostat": { ...hass.entities["climate.bureau_thermostat"], platform: "tado" } };
  hass.devices = { ...hass.devices, va02: { id: "va02", name: "Office Radiator valve", model: "VA02", area_id: "office", name_by_user: null }, ru02: { id: "ru02", name: "Wall thermostat", model: "RU02", area_id: "office", name_by_user: null } };
  hass.states = { ...hass.states };
  ent("binary_sensor.va02_battery", "va02", "off", { device_class: "battery" });
  ent("binary_sensor.va02_connection", "va02", "on", { device_class: "connectivity" });
  ent("binary_sensor.ru02_battery", "ru02", "off", { device_class: "battery" });
  ent("binary_sensor.ru02_connection", "ru02", "on", { device_class: "connectivity" });
  for (const [id, state] of Object.entries(states)) hass.states[id] = { ...hass.states[id], state };
  return hass;
};

test("a low battery or an offline device beside the zone's thermostat is flagged (tado°, #47)", () => {
  let c = card({ entity: "climate.bureau_thermostat" }, tadoHass({ "binary_sensor.va02_battery": "on" }));
  assert.match(html(c), /chip warn" data-entity="binary_sensor\.va02_battery"[^>]*title="Low battery: Radiator valve"><svg[^>]*>.*?<span>Low battery · Radiator valve<\/span>/);
  c = card({ entity: "climate.bureau_thermostat" }, tadoHass({ "binary_sensor.va02_battery": "on", "binary_sensor.ru02_battery": "on" }));
  assert.match(html(c), /title="Low battery: Radiator valve, Wall thermostat">.*?<span>Low battery · 2 devices<\/span>/);
  c = card({ entity: "climate.bureau_thermostat" }, tadoHass({ "binary_sensor.va02_connection": "off" }));
  assert.match(html(c), /<span>Device offline · Radiator valve<\/span>/);
  // A device whose entities are all unavailable is offline too
  c = card({ entity: "climate.bureau_thermostat" }, tadoHass({ "binary_sensor.ru02_battery": "unavailable", "binary_sensor.ru02_connection": "unavailable" }));
  assert.match(html(c), /<span>Device offline · Wall thermostat<\/span>/);
  c = card({ entity: "climate.bureau_thermostat" }, tadoHass());
  assert.doesNotMatch(html(c), /Low battery|Device offline/);
});

test("the battery and connectivity sensors can be listed in the config", () => {
  const hass = tadoHass({ "binary_sensor.va02_battery": "on", "binary_sensor.ru02_connection": "off" });
  const c = card({ entity: "climate.bureau_thermostat", entities: { battery: ["binary_sensor.ru02_battery"], connectivity: "binary_sensor.va02_connection" } }, hass);
  assert.doesNotMatch(html(c), /Low battery/);
  assert.doesNotMatch(html(c), /Device offline · Wall thermostat/);
});

test("the overview counts a zone with a device low on battery or offline", () => {
  const c = card({}, tadoHass({ "binary_sensor.va02_battery": "on", "binary_sensor.ru02_connection": "off" }), hc.HeatingOverviewCard);
  const h = html(c);
  assert.match(h, /title="Low battery: Office"/);
  assert.match(h, /title="Device offline: Office"/);
});

test("with another integration, only a valve or a thermostat of the area is the zone's device", () => {
  const hass = tadoHass({ "binary_sensor.va02_battery": "on", "binary_sensor.ru02_battery": "on" });
  const platform = (id) => ({ ...hass.entities[id], platform: "mqtt" });
  hass.entities = Object.fromEntries(Object.entries(hass.entities).map(([id, e]) => [id, /bureau|va02|ru02/.test(id) ? platform(id) : e]));
  hass.devices = { ...hass.devices, ru02: { ...hass.devices.ru02, name: "Motion sensor", model: "PIR" } };
  const c = card({ entity: "climate.bureau_thermostat" }, hass);
  assert.match(html(c), /<span>Low battery · Radiator valve<\/span>/);
});

test("review fixes: whole-word zone prefix, fans are not valves, one Low battery chip per zone", () => {
  // « Bad » is not a word of « Badezimmer Ventil »
  let hass = tadoHass({ "binary_sensor.va02_battery": "on" });
  hass.devices = { ...hass.devices, va02: { ...hass.devices.va02, name: "Officeroom valve" } };
  assert.match(html(card({ entity: "climate.bureau_thermostat" }, hass)), /<span>Low battery · Officeroom valve<\/span>/);
  assert.equal(hc.HEATING_DEVICE.test("Ceiling Ventilator"), false);
  assert.equal(hc.HEATING_DEVICE.test("Ventilation unit"), false);
  assert.equal(hc.HEATING_DEVICE.test("Heizkörper Ventil"), true);
  // The thermostat's own low battery joins the devices' chip
  hass = tadoHass({ "binary_sensor.va02_battery": "on" });
  hass.entities = { ...hass.entities, "sensor.bureau_batterie": { entity_id: "sensor.bureau_batterie", device_id: "thermo_bureau", platform: "tado", translation_key: null, area_id: null } };
  hass.states["sensor.bureau_batterie"] = { entity_id: "sensor.bureau_batterie", state: "8", attributes: { device_class: "battery", unit_of_measurement: "%" } };
  const h = html(card({ entity: "climate.bureau_thermostat" }, hass));
  assert.equal((h.match(/<span>Low battery/g) || []).length, 1);
  assert.match(h, /title="Low battery: Thermostat, Radiator valve"/);
});

test("a room temperature sensor set by hand wins over the thermostat's own reading (#49)", () => {
  const hass = mockHass({ "climate.salon_thermostat": { current_temperature: 18.4 } });
  const read = (zone) => {
    const c = card({ zones: [{ entity: "climate.salon_thermostat", ...zone }] }, hass);
    return c._model(c._zones()[0]).cur;
  };
  assert.equal(read({}), 18.4);
  assert.equal(read({ temperature: "sensor.salle_de_bain_temperature" }), 21.6);
  assert.equal(read({ entities: { indoor_temp: "sensor.salle_de_bain_temperature" } }), 21.6);
  // An unavailable sensor gives the thermostat's reading back.
  const off = mockHass({ "climate.salon_thermostat": { current_temperature: 18.4 }, "sensor.salle_de_bain_temperature": { state: "unavailable" } });
  const c = card({ zones: [{ entity: "climate.salon_thermostat", temperature: "sensor.salle_de_bain_temperature" }] }, off);
  assert.equal(c._model(c._zones()[0]).cur, 18.4);
});

test("heating_from: temperature — a thermostat stuck on idle heats while its room is below its target", () => {
  const hass = mockHass();
  const id = "climate.salon_thermostat";
  const set = (attrs, state = "heat") => {
    hass.states[id] = { ...hass.states[id], state, attributes: { ...hass.states[id].attributes, preset_mode: "none", ...attrs } };
  };
  const model = (config) => {
    const c = card(config, hass);
    return c._model(c._zones()[0]);
  };
  set({ hvac_action: "idle", current_temperature: 19.5, temperature: 22 });
  // Without the option, what the entity says.
  assert.equal(model({ zones: [{ entity: id }] }).heating, false);
  const zone = { zones: [{ entity: id, heating_from: "temperature" }] };
  const m = model(zone);
  assert.equal(m.heating, true);
  assert.equal(m.status, "Heating");
  // A single zone given at the top level (mini card) takes it too.
  assert.equal(model({ entity: id, heating_from: "temperature" }).heating, true);
  set({ hvac_action: "idle", current_temperature: 22, temperature: 22 });
  assert.equal(model(zone).heating, false);
  assert.equal(model(zone).status, "Idle");
  // An action off in heat mode is guessed the same way (#75)
  set({ hvac_action: "off", current_temperature: 19.5, temperature: 22 });
  assert.equal(model(zone).heating, true);
  set({ hvac_action: "off", current_temperature: 23, temperature: 22 });
  assert.equal(model(zone).heating, false);
  assert.equal(model({ zones: [{ entity: id }] }).heating, false, "without the option, off is believed");
  // Off stays off; an entity that does say it heats is believed.
  set({ hvac_action: "off", current_temperature: 18, temperature: 22 }, "off");
  assert.equal(model(zone).heating, false);
  assert.equal(model(zone).status, "Off", "hvac_mode off still reads Off (#77)");
  set({ hvac_action: "heating", current_temperature: 23, temperature: 22 });
  assert.equal(model(zone).heating, true);
});

test("a zone of room sensors only is online while one of its sensors reads, never heating (#60)", () => {
  const T = "sensor.salle_de_bain_temperature";
  const H = "sensor.salle_de_bain_humidite";
  const cellar = { title: "Cellar", zones: [{ name: "Cellar", temperature: T, humidity: H }] };
  const withStates = (s) => {
    const hass = mockHass();
    for (const [id, state] of Object.entries(s)) hass.states[id] = { ...hass.states[id], state };
    return hass;
  };
  const model = (hass, Card = hc.HeatingCard) => {
    const c = card(cellar, hass, Card);
    return [c, c._model(c._zones()[0])];
  };
  let [c, m] = model(mockHass());
  assert.deepEqual([m.online, m.on, m.heating, m.cur, m.status, m.color], [true, false, false, 21.6, "Sensors only", "var(--disabled-text-color, #9e9e9e)"]);
  assert.doesNotMatch(html(c), /Device offline|Unavailable/);
  assert.match(html(c), /<span>63 %<\/span>/);
  // The mini card and the overview read it the same way.
  for (const Card of [hc.HeatingMiniCard, hc.HeatingOverviewCard]) {
    [c] = model(mockHass(), Card);
    assert.doesNotMatch(html(c), /Device offline|Unavailable/, Card.name);
    assert.match(html(c), /Sensors only/, Card.name);
  }
  // One sensor still reading keeps it online, whichever it is.
  [, m] = model(withStates({ [T]: "unavailable" }));
  assert.equal(m.online, true);
  assert.equal(m.cur, null);
  [, m] = model(withStates({ [H]: "unknown" }));
  assert.equal(m.online, true);
  // Offline only when all of them are, the chip opening its first sensor.
  [c, m] = model(withStates({ [T]: "unavailable", [H]: "unavailable" }));
  assert.deepEqual([m.online, m.status], [false, "Unavailable"]);
  assert.match(html(c), new RegExp(`chip" data-entity="${T.replace(/\./g, "\\.")}"[^>]*title="Device offline"`));
  [c] = model(withStates({ [T]: "unavailable", [H]: "unavailable" }), hc.HeatingOverviewCard);
  assert.match(html(c), /class="stt">Device offline</);
});

test("a zone of room sensors only shows a thermometer, no device, and its humidity on the mini card (#60)", () => {
  const cellar = { name: "Cellar", temperature: "sensor.salle_de_bain_temperature", humidity: "sensor.salle_de_bain_humidite" };
  const thermo = /<path d="M15 13V5A3 3 0 0 0 9 5V13/;
  // Full card and mini card: the header's icon is a thermometer, the banner draws no device (its thermometer alone).
  for (const Card of [hc.HeatingCard, hc.HeatingMiniCard]) {
    const h = html(card({ title: "Cellar", zones: [cellar] }, mockHass(), Card));
    assert.match(h, new RegExp(`class="badge"[^>]*>\\s*<svg[^>]*>${thermo.source}`), Card.name);
    assert.doesNotMatch(h, /class="bdev/, Card.name);
    // The classic header too, with no device picture.
    const classic = html(card({ title: "Cellar", zones: [cellar], illustration: false }, mockHass(), Card));
    assert.match(classic, new RegExp(`class="badge"><svg[^>]*>${thermo.source}`), Card.name);
    assert.doesNotMatch(classic, /class="picture/, Card.name);
  }
  // The mini card keeps its humidity chip under the banner.
  assert.match(html(card({ zones: [cellar] }, mockHass(), hc.HeatingMiniCard)), /<span>63 %<\/span>/);
  // In a list (mini card rows, overview tile), its round icon is a thermometer; the banner draws a zone with a device.
  const zones = [cellar, { name: "Office", entity: "climate.bureau_thermostat" }];
  const mini = html(card({ zones }, mockHass(), hc.HeatingMiniCard));
  assert.match(mini, new RegExp(`class="rbadge"><svg[^>]*>${thermo.source}`));
  assert.match(mini, /class="bdev/);
  const ov = html(card({ zones }, mockHass(), hc.HeatingOverviewCard));
  assert.match(ov, new RegExp(`class="tbadge"><svg[^>]*>${thermo.source}`));
});

test("a zone with a thermostat or pilot wire radiators keeps its offline chip (#60)", () => {
  const hass = mockHass();
  for (const id of ["climate.salon_thermostat", "select.salle_de_bain_seche_serviettes"]) hass.states[id] = { ...hass.states[id], state: "unavailable" };
  // The room sensors still read: the zone follows its thermostat or its radiator, not them.
  const zones = [
    { name: "Living room", entity: "climate.salon_thermostat", temperature: "sensor.salle_de_bain_temperature" },
    { name: "Bathroom", pilot_wire: "select.salle_de_bain_seche_serviettes", temperature: "sensor.salle_de_bain_temperature" },
  ];
  const c = card({ zones }, hass);
  for (const [i, id] of ["climate.salon_thermostat", "select.salle_de_bain_seche_serviettes"].entries()) {
    const m = c._model(c._zones()[i]);
    assert.deepEqual([m.online, m.status], [false, "Unavailable"], id);
    assert.ok(m.chips.some((x) => x.includes(`data-entity="${id}"`) && x.includes("Device offline")), id);
  }
});

test("visual editor: labels and lists translated again once the language's translations are in", () => {
  // Until its file has loaded, a language reads the English texts (scripts/i18n-split.mjs).
  const fr = { ...hc.STRINGS.fr };
  for (const k of Object.keys(fr)) hc.STRINGS.fr[k] = hc.STRINGS.en[k];
  try {
    const ed = new hc.HeatingCardEditor();
    ed.appendChild = (f) => {
      ed._form = f;
    };
    const config = { type: "custom:heating-card", language: "fr" };
    ed.setConfig(config);
    ed.hass = mockHass();
    const form = ed._form;
    assert.equal(form.computeLabel({ name: "title" }), hc.STRINGS.en.ed_title);
    Object.assign(hc.STRINGS.fr, fr);
    // The redraw the translations loader asks for once the file is in.
    ed.setConfig(config);
    assert.equal(form.computeLabel({ name: "title" }), fr.ed_title);
    assert.ok(JSON.stringify(form.schema).includes(JSON.stringify(fr.ill_radiator)));
  } finally {
    Object.assign(hc.STRINGS.fr, fr);
  }
});

// Versatile Thermostat's timed preset (#62): a preset for a while, VTherm restoring the previous one afterwards.
const vtherm = (attrs = {}) => {
  const h = mockHass({ "climate.salon_thermostat": attrs });
  h.entities = { ...h.entities, "climate.salon_thermostat": { ...h.entities["climate.salon_thermostat"], platform: "versatile_thermostat" } };
  h.services = { versatile_thermostat: { set_timed_preset: {}, cancel_timed_preset: {} } };
  return h;
};

test("timed preset: a timer beside the presets of a Versatile Thermostat, a popup at the top, Start calls VTherm (#62)", async () => {
  // Another thermostat: no timer
  assert.doesNotMatch(html(card({ entity: "climate.salon_thermostat" })), /data-action="timer"/);
  const c = card({ entity: "climate.salon_thermostat" }, vtherm());
  assert.match(html(c), /class="round timer" data-action="timer"/);
  click(c, { action: "timer", zone: "0" });
  await tick();
  const pop = html(c);
  assert.match(pop, /class="modal timed"/);
  assert.match(pop, /data-action="timer_preset" data-value="boost"[^>]*aria-pressed="true"/);
  assert.match(pop, /data-action="timer_minutes" data-value="30"[^>]*aria-pressed="true"/);
  click(c, { action: "timer_minutes", value: "60", zone: "0" });
  click(c, { action: "timer_preset", value: "eco", zone: "0" });
  click(c, { action: "timer_start", zone: "0" });
  await tick();
  assert.deepEqual(plain(c.calls.at(-1)), ["versatile_thermostat", "set_timed_preset", { entity_id: "climate.salon_thermostat", preset: "eco", duration_minutes: 60 }]);
  assert.doesNotMatch(html(c), /class="modal timed"/);
  // `timed_preset_durations` and `timed_preset_presets`; `show_timed_preset: false` hides it
  const d = card({ entity: "climate.salon_thermostat", timed_preset_durations: [10, 45], timed_preset_presets: ["boost"] }, vtherm());
  click(d, { action: "timer", zone: "0" });
  await tick();
  assert.deepEqual([...html(d).matchAll(/data-action="timer_minutes" data-value="(\d+)"/g)].map((x) => x[1]), ["10", "45"]);
  assert.deepEqual([...html(d).matchAll(/data-action="timer_preset" data-value="(\w+)"/g)].map((x) => x[1]), ["boost"]);
  assert.doesNotMatch(html(card({ entity: "climate.salon_thermostat", show_timed_preset: false }, vtherm())), /data-action="timer"/);
});

test("timed preset running: its time left in the status, the timer lit, Stop now cancels it (#62)", async () => {
  const h = vtherm({ preset_mode: "boost", timed_preset_manager: { is_active: true, preset: "boost", original_preset: "comfort", remaining_time_min: 23 } });
  const c = card({ entity: "climate.salon_thermostat" }, h);
  assert.match(html(c), /23 min left/);
  assert.match(html(c), /class="round timer on"/);
  click(c, { action: "timer", zone: "0" });
  await tick();
  assert.match(html(c), /Boost on, 23 min left/);
  click(c, { action: "timer_stop", zone: "0" });
  assert.deepEqual(plain(c.calls.at(-1)), ["versatile_thermostat", "cancel_timed_preset", { entity_id: "climate.salon_thermostat" }]);
  // The mini card: the timer beside − / +
  const mini = card({ entity: "climate.salon_thermostat" }, vtherm(), hc.HeatingMiniCard);
  assert.match(html(mini), /class="mcontrols">.*data-action="timer"/s);
});

test("a Versatile Thermostat's fan and swing modes read as its underlying climate translates them", () => {
  const hass = mockHass();
  const fr = { swing_mode: { fixed_middle: "Fixe milieu" }, swing_horizontal_mode: { left: "Gauche" }, fan_mode: { low: "Faible" } };
  hass.states["climate.vt_chambre"] = {
    entity_id: "climate.vt_chambre",
    state: "heat",
    attributes: {
      friendly_name: "Chambre",
      hvac_modes: ["off", "heat", "cool"],
      temperature: 18,
      current_temperature: 19,
      supported_features: 1 + 8 + 32 + 512,
      fan_modes: ["low", "medium low"],
      fan_mode: "low",
      swing_modes: ["fixed_middle", "full_swing"],
      swing_mode: "fixed_middle",
      swing_horizontal_modes: ["left", "center"],
      swing_horizontal_mode: "left",
      vtherm_over_climate: { underlying_entities: ["climate.pac_chambre"] },
    },
  };
  hass.states["climate.pac_chambre"] = { entity_id: "climate.pac_chambre", state: "heat", attributes: {} };
  hass.entities = { ...hass.entities, "climate.vt_chambre": { entity_id: "climate.vt_chambre", platform: "versatile_thermostat" } };
  // As Home Assistant does: the thermostat's own strings translate the standard fan modes only, and an untranslated
  // value comes back as itself.
  hass.formatEntityAttributeValue = (st, attr, v) =>
    (st.entity_id === "climate.pac_chambre" ? fr[attr]?.[v] : attr === "fan_mode" ? fr.fan_mode[v] : undefined) ?? v;
  const h = html(card({ entity: "climate.vt_chambre" }, hass));
  assert.match(h, /<option value="fixed_middle" selected>Fixe milieu<\/option>/);
  assert.match(h, /<option value="left" selected>Gauche<\/option>/);
  assert.match(h, /<option value="low" selected>Faible<\/option>/);
  // Translated nowhere: humanized rather than raw.
  assert.match(h, /<option value="full_swing">Full swing<\/option>/);
  assert.match(h, /<option value="medium low">Medium low<\/option>/);
});

test("a Versatile Thermostat over an air conditioner shows its quiet and health switches as options", () => {
  const hass = vtherm({ vtherm_over_climate: { underlying_entities: ["climate.pac_salon"] } });
  // The Gree air conditioner under the thermostat, on its own device: its switches by translation_key, whatever
  // their entity IDs (Home Assistant names them in the user's language).
  const gree = (entity_id, translation_key, state = "off") => {
    hass.states[entity_id] = { entity_id, state, attributes: { friendly_name: entity_id } };
    hass.entities = { ...hass.entities, [entity_id]: { entity_id, device_id: "gree_salon", platform: "gree", translation_key } };
  };
  gree("climate.pac_salon", null, "heat");
  gree("switch.pac_salon_mode_silencieux", "quiet");
  gree("switch.pac_salon_mode_sante", "health_mode", "on");
  gree("switch.pac_salon_air_frais", "fresh_air");
  gree("switch.pac_salon_ventilateur_xtra", "xfan");
  gree("switch.pac_salon_voyant", "light");
  const c = card({ entity: "climate.salon_thermostat", language: "fr" }, hass);
  const h = html(c);
  assert.match(h, /data-entity="switch.pac_salon_mode_silencieux" aria-pressed="false">.*?Silencieux<\/button>/s);
  assert.match(h, /data-entity="switch.pac_salon_mode_sante" aria-pressed="true">.*?Santé<\/button>/s);
  assert.match(h, /data-entity="switch.pac_salon_air_frais"[^>]*>.*?Air frais<\/button>/s);
  assert.match(h, /data-entity="switch.pac_salon_ventilateur_xtra"[^>]*>.*?X-Fan<\/button>/s);
  assert.match(h, /data-entity="switch.pac_salon_voyant"[^>]*>.*?Voyant<\/button>/s);
  // The thermostat's own device keeps its switches.
  assert.match(h, /data-entity="switch.salon_thermostat_child_lock"/);
  click(c, { action: "toggle", entity: "switch.pac_salon_mode_silencieux", zone: "0" });
  assert.deepEqual(plain(c.calls.at(-1)).slice(0, 2), ["switch", "toggle"]);
  // `exclude` leaves one out.
  const x = html(card({ entity: "climate.salon_thermostat", exclude: ["switch.pac_salon_voyant"] }, hass));
  assert.doesNotMatch(x, /switch.pac_salon_voyant/);
  assert.match(x, /switch.pac_salon_mode_sante/);
});

test("an air conditioner's UV lamp reads UV lamp, not the indicator light", () => {
  const hass = vtherm({ vtherm_over_climate: { underlying_entities: ["climate.pac_salon"] } });
  const gree = (entity_id, translation_key, state = "off") => {
    hass.states[entity_id] = { entity_id, state, attributes: { friendly_name: entity_id } };
    hass.entities = { ...hass.entities, [entity_id]: { entity_id, device_id: "gree_salon", platform: "gree_custom", translation_key } };
  };
  gree("climate.pac_salon", null, "heat");
  // gree_custom names it in the user's language: `lampe_uv` holds `lamp`, as the indicator light's patterns do.
  gree("switch.pac_salon_lampe_uv", "uv_lamp", "on");
  // Without a translation_key, from the entity ID alone.
  gree("switch.pac_salon_uv", null);
  // `uv_led` holds `led`, as the display's patterns do.
  gree("switch.pac_salon_uv_led", null);
  gree("switch.pac_salon_voyant", "light");
  const h = html(card({ entity: "climate.salon_thermostat", language: "fr" }, hass));
  assert.match(h, /data-entity="switch.pac_salon_lampe_uv" aria-pressed="true">(?:(?!<\/button>).)*?Lampe UV<\/button>/s);
  assert.match(h, /data-entity="switch.pac_salon_uv"[^>]*>(?:(?!<\/button>).)*?Lampe UV<\/button>/s);
  assert.match(h, /data-entity="switch.pac_salon_uv_led"[^>]*>(?:(?!<\/button>).)*?Lampe UV<\/button>/s);
  assert.match(h, /data-entity="switch.pac_salon_voyant"[^>]*>(?:(?!<\/button>).)*?Voyant<\/button>/s);
  const en = html(card({ entity: "climate.salon_thermostat", language: "en" }, hass));
  assert.match(en, /data-entity="switch.pac_salon_lampe_uv"[^>]*>(?:(?!<\/button>).)*?UV lamp<\/button>/s);
});

test("VTherm options follow reassignment without registry changes and skip technical switches", () => {
  const id = "climate.salon_thermostat";
  const hass = vtherm();
  const add = (entity_id, device_id, extra = {}) => {
    hass.entities[entity_id] = { entity_id, device_id, ...extra };
    hass.states[entity_id] = { entity_id, state: "off", attributes: {} };
  };
  add("climate.a", "a");
  add("climate.alias_a", "a");
  add("climate.b", "b");
  add("switch.a_quiet", "a");
  add("switch.b_health", "b");
  add("switch.a_config", "a", { entity_category: "config" });
  add("switch.a_debug", "a", { entity_category: "diagnostic" });
  add("switch.a_hidden", "a", { hidden: true });
  const c = card({ entity: id }, hass);
  const assign = (...underlying_entities) => {
    const st = hass.states[id];
    const attributes = { ...st.attributes, vtherm_over_climate: { underlying_entities } };
    c.hass = { ...hass, states: { ...hass.states, [id]: { ...st, attributes } } };
    return [...html(c).matchAll(/data-action="toggle" data-entity="switch\.([ab]_\w+)"/g)].map((m) => m[1]);
  };
  assert.deepEqual(assign("climate.a"), ["a_quiet"]);
  assert.deepEqual(assign("climate.b"), ["b_health"]);
  assert.deepEqual(assign("climate.a", "climate.alias_a", "climate.b", "switch.a_config"), ["a_quiet", "b_health"]);
  assert.deepEqual(assign(), []);
});

test("AC option names match whole words and prefer registry keys", async () => {
  const { switchInfo } = await import("../src/discovery.js");
  for (const id of ["max_fan_speed", "healthy", "passante", "refresh_air", "leiser"]) {
    assert.equal(switchInfo(`switch.${id}`), undefined, id);
  }
  for (const id of ["x_fan", "xfan", "xtra_fan"]) assert.equal(switchInfo(`switch.ac_${id}`)[2], "xfan");
  assert.equal(switchInfo("switch.ac_mode_silencieux")[2], "quiet");
  assert.equal(switchInfo("switch.ac_quiet", "health_mode")[2], "health");
});

test("hvac_action off in heat mode does not heat: no flame, no heat waves (#75)", () => {
  const hass = mockHass();
  const id = "climate.salon_thermostat";
  hass.states[id] = {
    ...hass.states[id],
    state: "heat",
    attributes: { ...hass.states[id].attributes, hvac_action: "off", preset_mode: "frost", current_temperature: 18.3, temperature: 7 },
  };
  const c = card({ entity: id }, hass);
  const m = c._model(c._zones()[0]);
  assert.equal(m.on, true);
  assert.equal(m.heating, false);
  // On but resting: *Idle*, not *Off* (#77).
  assert.equal(m.status, "Idle");
  assert.doesNotMatch(html(c), /class="picture[^"]*\bactive\b/);
  // An entity that says it heats is still believed.
  hass.states[id] = { ...hass.states[id], attributes: { ...hass.states[id].attributes, hvac_action: "heating" } };
  const c2 = card({ entity: id }, hass);
  assert.equal(c2._model(c2._zones()[0]).heating, true);
});

test("external regulation (#81): the comfort target on a helper, the demand from another entity, controls hidden", async () => {
  const hass = mockHass();
  const id = "climate.salon_thermostat";
  // The valve driven by an automation: its own setpoint at 30 °C, never the comfort one.
  hass.states[id] = { ...hass.states[id], state: "heat", attributes: { ...hass.states[id].attributes, temperature: 30, hvac_action: "heating", preset_mode: "none" } };
  hass.states["input_number.comfort_salon"] = { entity_id: "input_number.comfort_salon", state: "17.5", attributes: { min: 12, max: 24, step: 0.5, friendly_name: "Comfort" } };
  hass.states["binary_sensor.salon_demand"] = { entity_id: "binary_sensor.salon_demand", state: "off", attributes: {} };
  hass.states["sensor.salon_setpoint"] = { entity_id: "sensor.salon_setpoint", state: "30", attributes: { unit_of_measurement: "°C", device_class: "temperature", friendly_name: "Valve setpoint" } };
  const c = card(
    {
      zones: [
        {
          entity: id,
          target_entity: "input_number.comfort_salon",
          heating_entity: "binary_sensor.salon_demand",
          hide_controls: ["power", "modes", "presets"],
          info: [{ entity: "sensor.salon_setpoint", name: "Valve" }],
        },
      ],
    },
    hass,
  );
  const m = c._model(c._zones()[0]);
  assert.equal(m.target, 17.5);
  assert.equal(m.min, 12);
  assert.equal(m.max, 24);
  assert.equal(m.heating, false, "the regulation asks for no heat");
  assert.equal(m.status, "Idle");
  const h = html(c);
  assert.match(h, /aria-valuenow="17.5"/);
  assert.doesNotMatch(h, /data-action="hvac"/);
  assert.doesNotMatch(h, /data-action="power"/);
  assert.match(h, /Valve 30/);
  // − / + set the helper, never the thermostat.
  click(c, { action: "temp", value: "1", zone: "0" });
  assert.match(html(c), /aria-valuenow="18"/);
  await tick(1000);
  assert.deepEqual(plain(c.calls), [["input_number", "set_value", { entity_id: "input_number.comfort_salon", value: 18 }]]);
  // The demand on: heating.
  hass.states["binary_sensor.salon_demand"] = { ...hass.states["binary_sensor.salon_demand"], state: "on" };
  assert.equal(c._model(c._zones()[0]).heating, true);
  c.disconnectedCallback();
});

test("external target fails closed, recovers and routes a pending tap on detach (#84)", () => {
  const entity = "climate.salon_thermostat";
  const helper = "input_number.comfort";
  const hass = mockHass({ [entity]: { state: "heat", temperature: 30, target_temp_low: 7, target_temp_high: 30 } });
  const c = card({ entity, target_entity: helper }, hass);
  for (const state of [null, "unknown", "unavailable", "", "17x", "NaN", "Infinity"]) {
    if (state !== null) hass.states[helper] = { state, attributes: {} };
    c.hass = hass;
    const z = c._zones()[0];
    assert.equal(c._model(z).target, null);
    assert.equal(c._model(z).range, null);
    assert.match(html(c), /Target · Unavailable/);
    assert.doesNotMatch(html(c), /data-action="temp/);
    for (const bound of [undefined, "low", "high"]) c._step(z, 1, bound);
    assert.ok(!c._pending);
  }
  hass.states[helper] = { state: "19", attributes: { step: 0.5 } };
  c.hass = hass;
  assert.match(html(c), /aria-valuenow="19"/);
  c._step(c._zones()[0], 1);
  c.disconnectedCallback();
  assert.deepEqual(plain(c.calls), [["input_number", "set_value", { entity_id: helper, value: 19.5 }]]);
});

test("a helper lost during debounce receives no pending command (#84)", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const hass = mockHass();
  const helper = "number.comfort";
  hass.states[helper] = { state: "19", attributes: {} };
  const c = card({ entity: "climate.salon_thermostat", target_entity: helper }, hass, load().HeatingCard);
  c._step(c._zones()[0], -1);
  hass.states[helper] = { state: "unknown", attributes: {} };
  c.hass = hass;
  hass.states[helper] = { state: "21", attributes: {} };
  c.hass = hass;
  assert.equal(c._model(c._zones()[0]).target, 21);
  t.mock.timers.tick(1000);
  c.disconnectedCallback();
  assert.deepEqual(c.calls, []);
});

test("home program and zoned overrides refresh read-only in HA time (#85)", (t) => {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: Date.parse("2030-01-15T08:45:00Z") });
  const hass = mockHass();
  hass.config.time_zone = "Europe/Paris";
  hass.locale = { ...hass.locale, time_format: "24" };
  const program = "select.house_program";
  const sensor = "sensor.override";
  hass.states[program] = { state: "Week", attributes: {} };
  hass.states[sensor] = { state: "2030-01-15T09:30:00Z", attributes: {} };
  const zones = [{ entity: "climate.salon_thermostat", override_until: sensor }, "climate.bureau_thermostat"];
  const c = card({ zones, program_entity: program }, hass, load().HeatingOverviewCard);
  assert.equal(html(c).split(">Home program · Week<").length, 2);
  assert.match(html(c), /Override until 10:30/);
  hass.states[program] = { state: "Weekend", attributes: {} };
  c.hass = hass;
  assert.match(html(c), /Home program · Weekend/);
  t.mock.timers.tick(45 * 60000);
  assert.doesNotMatch(html(c), /Override until/);
  for (const state of ["unknown", "unavailable", "invalid", "2030-02-30T12:00:00Z", "2030-01-15T09:29:00Z"]) {
    hass.states[sensor] = { state, attributes: {} };
    c.hass = hass;
    assert.doesNotMatch(html(c), /Override until/);
  }
  c.disconnectedCallback();
  assert.deepEqual(c.calls, []);
});

test("reconfiguring a card keeps queued taps only for the same thermostat and target (#84)", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const Card = load().HeatingCard;
  const entity = "climate.salon_thermostat";
  const helper = "input_number.comfort";
  for (const target_entity of [undefined, helper]) {
    const hass = mockHass();
    hass.states[helper] = { state: "19", attributes: { step: 0.5 } };
    const zone = { entity, target_entity };
    const c = card(zone, hass, Card);
    c._step(c._zones()[0], 1);
    c.setConfig({ title: "New title", zones: ["climate.bureau_thermostat", zone] });
    t.mock.timers.tick(1000);
    const expected = target_entity
      ? ["input_number", "set_value", { entity_id: helper, value: 19.5 }]
      : ["climate", "set_temperature", { entity_id: entity, temperature: 21.5 }];
    assert.deepEqual(plain(c.calls), [expected]);
    c._step(c._zones()[1], 1);
    c.setConfig({ entity, target_entity: target_entity ? undefined : helper });
    t.mock.timers.tick(1000);
    c.disconnectedCallback();
    assert.deepEqual(plain(c.calls), [expected]);
  }
});

test("full and mini cards compare compatible targets and show preheating once (#85)", () => {
  const entity = "climate.salon_thermostat";
  const config = { entity, scheduled_temperature: "sensor.plan", preheating_active: "binary_sensor.warm" };
  for (const Card of [hc.HeatingCard, hc.HeatingMiniCard]) {
    const hass = mockHass();
    const st = hass.states[entity];
    hass.states[entity] = { ...st, attributes: { ...st.attributes, temperature: 21, hvac_action: "preheating" } };
    hass.states["binary_sensor.warm"] = { state: "on", attributes: {} };
    const c = card(config, hass, Card);
    for (const unit of ["°F", "%", "°C"]) {
      hass.states["sensor.plan"] = { state: "17", attributes: { unit_of_measurement: unit } };
      c.hass = hass;
      assert.equal(html(c).includes("Scheduled target 17 °C"), unit === "°C");
      assert.equal(html(c).match(/>Preheating</g)?.length, 1);
    }
    assert.match(html(c), /→ 21 °C/);
    hass.states[entity] = { ...st, attributes: { ...st.attributes, hvac_action: "heating" } };
    c.hass = hass;
    assert.equal(html(c).match(/>Preheating</g)?.length, 1);
    c.disconnectedCallback();
    assert.deepEqual(c.calls, []);
  }
});

test("room_type: another room behind the device, but for a heated floor", () => {
  const banner = (config) => html(card({ entity: "climate.salon_thermostat", ...config }));
  assert.doesNotMatch(banner({}), /<svg class="room-backdrop"/);
  assert.match(banner({ room_type: "kitchen" }), /class="banner in-room t-[\s\S]*<svg class="room-furniture"/);
  assert.doesNotMatch(banner({ room_type: "none" }), /<svg class="room-furniture"/);
  assert.match(banner({ entity: "climate.plancher_sejour", room_type: "kitchen" }), /class="banner w-floor/);
});

test("vacation and going to sleep have their own words, and still act as away and sleep", () => {
  for (const [preset, word, key] of [["vacation", "vacation", "away"], ["Holiday", "vacation", "away"], ["away", "away", "away"], ["going_to_sleep", "bedtime", "sleep"], ["sleep", "sleep", "sleep"], ["eco", "eco", "eco"], ["comfort_-1", "comfort_1", "comfort_1"]]) {
    assert.equal(hc.presetWord(preset), word, preset);
    assert.equal(hc.presetKey(preset), key, preset);
    for (const lang of Object.keys(hc.STRINGS)) assert.ok(hc.STRINGS[lang][`p_${word}`], `${lang} ${word}`);
  }
  for (const [lang, s] of Object.entries(hc.STRINGS)) assert.ok(s.p_vacation !== s.p_away && s.p_bedtime !== s.p_sleep, lang);
});

test("airing_first: a window open wins over a heating that is only deduced (#110)", () => {
  const hass = mockHass();
  const id = "climate.chambre_vanne";
  const set = (attrs = {}, valve = null) => {
    const attributes = { ...hass.states[id].attributes, temperature: 21, current_temperature: 18, ...attrs };
    for (const k of Object.keys(attributes)) if (attributes[k] === undefined) delete attributes[k];
    hass.states[id] = { ...hass.states[id], state: "heat", attributes };
    hass.states["sensor.chambre_vanne_position"] = { ...hass.states["sensor.chambre_vanne_position"], state: valve ?? "unavailable" };
  };
  const open = (state) => (hass.states["binary_sensor.chambre_vanne_fenetre_ouverte"] = { ...hass.states["binary_sensor.chambre_vanne_fenetre_ouverte"], state });
  const read = (config = {}) => {
    const c = card({ entity: id, airing_first: true, ...config }, hass);
    const m = c._model(c._zones()[0]);
    return [m.heating, m.status, html(c).includes("Heating not confirmed")];
  };
  open("on");
  set({ hvac_action: undefined });
  assert.deepEqual(read(), [false, "Airing", true]);
  assert.deepEqual(read({ airing_first: false }), [true, "Heating", false], "off by default");
  assert.deepEqual(read({ heating_from: "temperature" }), [false, "Airing", true]);
  // What says that it heats is believed: the thermostat, its valve, the heat demand.
  set({ hvac_action: "heating" });
  assert.deepEqual(read(), [true, "Heating", false]);
  set({ hvac_action: undefined }, "40");
  assert.deepEqual(read(), [true, "Heating", false]);
  set({ hvac_action: undefined });
  hass.states["input_boolean.demand"] = { entity_id: "input_boolean.demand", state: "on", attributes: {} };
  assert.deepEqual(read({ heating_entity: "input_boolean.demand" }), [true, "Heating", false]);
  // Idle stays idle, and the window closed gives back what the states say.
  set({ hvac_action: "idle" });
  assert.deepEqual(read(), [false, "Idle", false]);
  set({ hvac_action: undefined });
  open("off");
  assert.deepEqual(read(), [true, "Heating", false]);
});

test("shed_entity: a zone that asks for heat while its supply is suspended (#110)", () => {
  const hass = mockHass();
  const id = "climate.salon_thermostat";
  const on = (entity_id, state, attributes = {}) => (hass.states[entity_id] = { entity_id, state, attributes });
  const set = (attrs) => {
    const attributes = { ...hass.states[id].attributes, temperature: 21, current_temperature: 18, preset_mode: "none", ...attrs };
    for (const k of Object.keys(attributes)) if (attributes[k] === undefined) delete attributes[k];
    hass.states[id] = { ...hass.states[id], state: "heat", attributes };
  };
  const shed = (state) => on("binary_sensor.shed", state);
  const make = (config = {}) => card({ entity: id, shed_entity: "binary_sensor.shed", ...config }, hass);
  const read = (config) => {
    const c = make(config);
    const m = c._model(c._zones()[0]);
    return [m.heating, m.status];
  };
  const suspended = [false, "Heating requested · suspended"];
  shed("on");
  // Said by the thermostat, deduced from the mode, or given by the heat demand.
  set({ hvac_action: "heating" });
  assert.deepEqual(read(), suspended);
  assert.deepEqual(read({ shed_entity: undefined }), [true, "Heating"], "opt-in");
  const h = html(make());
  assert.match(h, /Heating requested · suspended/);
  assert.doesNotMatch(h, /class="bdev[^"]*active|class="badge heating|class="bhalo|st bst heating/);
  set({ hvac_action: undefined });
  assert.deepEqual(read(), suspended);
  on("input_boolean.demand", "on");
  set({ hvac_action: "idle" });
  assert.deepEqual(read({ heating_entity: "input_boolean.demand" }), suspended);
  // No heat asked for: nothing says it.
  assert.deepEqual(read(), [false, "Idle"]);
  assert.doesNotMatch(html(make()), /suspended/);
  // Anything but `on` changes nothing.
  set({ hvac_action: "heating" });
  for (const state of ["off", "unavailable", "unknown"]) {
    shed(state);
    assert.deepEqual(read(), [true, "Heating"], state);
  }
  assert.deepEqual(read({ shed_entity: "binary_sensor.missing" }), [true, "Heating"]);
  // The card draws itself again when it turns on, and sends nothing.
  const c = make();
  assert.doesNotMatch(html(c), /suspended/);
  c.hass = { ...hass, states: { ...hass.states, "binary_sensor.shed": { entity_id: "binary_sensor.shed", state: "on", attributes: {} } } };
  assert.match(html(c), /Heating requested · suspended/);
  assert.deepEqual(plain(c.calls), []);
});

test("shed_entity: a window open stays readable beside the suspension (#110)", () => {
  const hass = mockHass();
  const id = "climate.salon_thermostat";
  hass.states["binary_sensor.shed"] = { entity_id: "binary_sensor.shed", state: "on", attributes: {} };
  hass.states["binary_sensor.win"] = { entity_id: "binary_sensor.win", state: "on", attributes: {} };
  const { hvac_action, ...attributes } = hass.states[id].attributes;
  hass.states[id] = { ...hass.states[id], state: "heat", attributes: { ...attributes, preset_mode: "none" } };
  const read = (config) => {
    const c = card({ entity: id, window: "binary_sensor.win", shed_entity: "binary_sensor.shed", ...config }, hass);
    return [c._model(c._zones()[0]).status, html(c)];
  };
  for (const airing_first of [false, true]) {
    const [status, h] = read({ airing_first });
    assert.equal(status, "Heating requested · suspended");
    assert.match(h, /Window open/);
    assert.doesNotMatch(h, /Heating not confirmed/);
  }
  assert.equal(read({ airing_first: true, show_alerts: false })[0], "Heating requested · suspended · Airing");
});

test("shed_entity: radiators, stoves and boilers, heat measured all the same stays shown (#110)", () => {
  const hass = mockHass();
  const put = (entity_id, state, attributes = {}) => (hass.states[entity_id] = { entity_id, state, attributes });
  put("binary_sensor.shed", "on");
  put("select.rad", "comfort", { options: ["comfort", "eco", "off"] });
  put("sensor.rad_w", "500", { unit_of_measurement: "W" });
  const read = (zone) => {
    const c = card({ zones: [{ shed_entity: "binary_sensor.shed", ...zone }] }, hass);
    const m = c._model(c._zones()[0]);
    return [m.heating, !!m.pilotHeat, m.status, m.shedText];
  };
  // A radiator without a power sensor glows on comfort: not while suspended. Eco asks for nothing the card reads.
  assert.deepEqual(read({ pilot_wire: "select.rad" }), [false, false, "Heating requested · suspended · Comfort", undefined]);
  assert.doesNotMatch(html(card({ pilot_wire: "select.rad", shed_entity: "binary_sensor.shed" }, hass)), /class="bdev[^"]*active|class="bhalo/);
  put("select.rad", "eco", { options: ["comfort", "eco", "off"] });
  assert.deepEqual(read({ pilot_wire: "select.rad" }), [false, false, "Eco", undefined]);
  // One that draws power heats.
  put("select.rad", "comfort", { options: ["comfort", "eco", "off"] });
  const metered = { pilot_wire: [{ entity: "select.rad", power: "sensor.rad_w" }] };
  assert.deepEqual(read(metered), [true, true, "Heating · Comfort · 500", "Supply suspended"]);
  // A thermostat that asks beside a radiator that draws: both are said.
  const id = "climate.salon_thermostat";
  hass.states[id] = { ...hass.states[id], state: "heat", attributes: { ...hass.states[id].attributes, hvac_action: "heating", preset_mode: "none" } };
  const both = card({ zones: [{ entity: id, shed_entity: "binary_sensor.shed", ...metered }] }, hass);
  const m = both._model(both._zones()[0]);
  assert.deepEqual([m.heating, m.suspended, m.status, m.thermoStatus], [true, false, "Heating · Radiator", "Heating requested · suspended"]);
  put("sensor.rad_w", "0", { unit_of_measurement: "W" });
  assert.deepEqual(read({ entity: id, ...metered }), [false, false, "Heating requested · suspended", undefined]);
  // A stove: its fire seen burning, else only asked for.
  put("sensor.stove", "burning");
  const stove = { entity: id, illustration: "stove", entities: { stove_status: "sensor.stove" } };
  assert.deepEqual(read(stove), [true, false, "Burning", "Supply suspended"]);
  put("sensor.stove", "standby");
  assert.deepEqual(read(stove).slice(0, 3), [false, false, "Heating requested · suspended"]);
  // A boiler: its burner.
  put("binary_sensor.burner", "on");
  const boiler = { entity: id, illustration: "gas_boiler", entities: { burner: "binary_sensor.burner" } };
  assert.deepEqual(read(boiler), [true, false, "Heating", "Supply suspended"]);
  put("binary_sensor.burner", "off");
  assert.deepEqual(read(boiler).slice(0, 3), [false, false, "Heating requested · suspended"]);
});

test("shed_entity: not counted among the zones heating, in the list and the overview (#110)", () => {
  const hass = mockHass();
  const ids = ["climate.salon_thermostat", "climate.chambre_vanne"];
  for (const id of ids) hass.states[id] = { ...hass.states[id], state: "heat", attributes: { ...hass.states[id].attributes, hvac_action: "heating" } };
  hass.states["binary_sensor.shed"] = { entity_id: "binary_sensor.shed", state: "on", attributes: {} };
  const zones = [{ entity: ids[0], name: "A", shed_entity: "binary_sensor.shed" }, { entity: ids[1], name: "B" }];
  for (const tag of ["HeatingCard", "HeatingMiniCard", "HeatingOverviewCard"]) {
    const c = card({ zones }, hass, hc[tag]);
    const models = c._zones().map((z) => c._model(z));
    assert.deepEqual(models.map((m) => m.heating), [false, true], tag);
    assert.match(c._summary(models).sub, /\b1\b/);
    assert.match(html(c), /Heating requested · suspended/, tag);
  }
  // The compact tiles, which hide the status, say it too.
  const c = card({ zones, compact: true }, hass, hc.HeatingOverviewCard);
  assert.match(html(c), /tline notice">.*?Heating requested · suspended/);
});

test("shed_entity: in the zones of the visual editor, kept when it writes the config (#110)", () => {
  for (const Editor of [hc.HeatingCardEditor, hc.HeatingMiniCardEditor]) {
    const e = new Editor();
    e._hass = mockHass();
    e._config = { zones: [{ entity: "climate.salon_thermostat", shed_entity: "binary_sensor.shed" }] };
    assert.ok(e._schema().find((s) => s.name === "zone_0").schema.some((s) => s.name === "shed_entity"));
    assert.equal(e._data().zone_0.shed_entity, "binary_sensor.shed");
  }
});

test("power_entity: the zone's own meter says whether it heats, while its reading is recent (#113)", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const hass = mockHass();
  const Card = load().HeatingCard;
  const id = "climate.salon_thermostat";
  const on = (entity_id, state, attributes = {}, min = 0) => (hass.states[entity_id] = { entity_id, state, attributes, last_updated: new Date(Date.now() - min * 60000 - 1000).toISOString() });
  const asks = (hvac_action) => (hass.states[id] = { ...hass.states[id], state: "heat", attributes: { ...hass.states[id].attributes, temperature: 21, current_temperature: 18, preset_mode: "none", hvac_action } });
  const draws = (w, min, unit = "W") => on("sensor.zone_power", String(w), { unit_of_measurement: unit }, min);
  const zone = { entity: id, power_entity: "sensor.zone_power", power_threshold: 50, power_max_age: 300 };
  const read = (config = {}) => {
    const c = card({ ...zone, ...config }, hass, Card);
    const m = c._model(c._zones()[0]);
    return [m.heating, m.status];
  };
  asks("idle");
  draws(1500, 1);
  assert.deepEqual(read(), [true, "Heating"]);
  draws(1.5, 1, "kW");
  assert.deepEqual(read(), [true, "Heating"], "kW");
  assert.deepEqual(read({ power_entity: undefined }), [false, "Idle"], "opt-in");
  // Shed, and heating all the same: both are said
  on("binary_sensor.shed", "on");
  asks("heating");
  assert.deepEqual(read({ shed_entity: "binary_sensor.shed" }), [true, "Heating"]);
  assert.match(html(card({ ...zone, shed_entity: "binary_sensor.shed" }, hass, Card)), /Supply suspended/);
  // A recent 0 W: it does not heat, whatever it asks for; shed, it still says so
  draws(0, 1);
  assert.deepEqual(read(), [false, "Idle"]);
  assert.deepEqual(read({ shed_entity: "binary_sensor.shed" }), [false, "Heating requested · suspended"]);
  // Too old, it says neither one nor the other, and shows its age
  draws(0, 12);
  assert.deepEqual(read(), [true, "Heating"]);
  asks("idle");
  draws(1500, 12);
  assert.deepEqual(read(), [false, "Idle"]);
  const c = card(zone, hass, Card);
  assert.match(html(c), /1,?500 W · 12 min ago/);
  assert.ok(c._nextOverride > Date.now(), "drawn again as it ages");
  assert.deepEqual(read({ power_max_age: undefined }), [true, "Heating"], "no maximum age");
  on("sensor.zone_power", "unavailable");
  assert.deepEqual(read(), [false, "Idle"]);
  assert.deepEqual(plain(c.calls), []);
});

test("power_entity: a pilot wire zone suspended, a boiler that fires, a zone airing (#113)", () => {
  const hass = mockHass();
  const put = (entity_id, state, attributes = {}) => (hass.states[entity_id] = { entity_id, state, attributes });
  const read = (config) => {
    const c = card({ power_entity: "sensor.zone_power", ...config }, hass);
    return c._model(c._zones()[0]);
  };
  put("sensor.zone_power", "0", { unit_of_measurement: "W" });
  put("binary_sensor.shed", "on");
  put("select.wire", "comfort", { options: ["comfort", "eco", "off"] });
  const wire = read({ pilot_wire: ["select.wire"], shed_entity: "binary_sensor.shed" });
  assert.equal(wire.suspended, true);
  assert.equal(wire.pilotHeat, false);
  assert.equal(read({ pilot_wire: ["select.wire"] }).pilotHeat, false);
  // Its window open, a recent 0 W leaves no doubt: idle, not airing
  put("climate.room", "heat", { temperature: 21, current_temperature: 18, hvac_modes: ["off", "heat"] });
  put("binary_sensor.win", "on");
  const room = { entity: "climate.room", window: "binary_sensor.win", airing_first: true };
  assert.equal(read({ ...room, power_entity: undefined }).airing, true);
  assert.equal(read(room).airing, false);
  assert.equal(read(room).status, "Idle");
  // What the burner says is not undone by an electricity meter
  put("binary_sensor.burner", "on");
  const boiler = { entity: "climate.room", illustration: "gas_boiler", entities: { burner: "binary_sensor.burner" } };
  const fires = read({ ...boiler, power_entity: undefined });
  if (fires.boiler?.burner) assert.equal(read(boiler).heating, true);
  else assert.fail("the burner is not read");
});

test("window: a contact set by hand that does not read is to check (#114)", () => {
  const hass = mockHass();
  const config = { entity: "climate.salon_thermostat", window: "binary_sensor.my_window" };
  const show = (state, over = {}) => {
    hass.states["binary_sensor.my_window"] = { entity_id: "binary_sensor.my_window", state, attributes: {} };
    return html(card({ ...config, ...over }, hass));
  };
  for (const state of ["unknown", "unavailable"]) assert.match(show(state), /Window to check/, state);
  for (const state of ["on", "off"]) assert.doesNotMatch(show(state), /Window to check/, state);
  assert.doesNotMatch(show("unknown", { show_alerts: false }), /Window to check/);
  assert.doesNotMatch(show("unknown", { window: undefined }), /Window to check/, "nothing set, nothing said");
});
