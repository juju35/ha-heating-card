// The overview card: the whole home floor by floor, its summary, its filters and sorts, the quick actions confirmed at
// the top of the card, and a tap on a zone.
import assert from "node:assert/strict";
import { test } from "node:test";
import { mockHass } from "../scripts/mock-states.mjs";
import { load } from "./load.mjs";

const hc = load();

const card = (config = {}, hass = mockHass()) => {
  const calls = [];
  hass.callService = (...a) => {
    calls.push(a);
    return Promise.resolve();
  };
  const c = new hc.HeatingOverviewCard();
  c.setConfig(config);
  c.hass = hass;
  c.calls = calls;
  return c;
};
const html = (c) => c.shadowRoot.innerHTML;
// The zone names of the tiles, in order.
const tiles = (c) => [...html(c).matchAll(/<div class="tname">([^<]*)<\/div>/g)].map((m) => m[1]);
const floorsShown = (c) => [...html(c).matchAll(/<div class="gtitle">.*?<span>([^<]*)<\/span>/g)].map((m) => m[1]);
// A click on an element of the card, as composedPath() would report it (detail 1: a mouse click).
const click = (c, dataset, extra = {}) => {
  const el = { dataset, tagName: "BUTTON", ...extra };
  c._onClick({ composedPath: () => [el], stopPropagation() {}, detail: 1 });
};
// The orders for every zone, behind the button of the header.
const ordering = (c) => {
  click(c, { action: "orders" });
  return c;
};
const plain = (x) => JSON.parse(JSON.stringify(x));

test("the overview shows the whole home floor by floor, with its summary", () => {
  const c = card();
  const h = html(c);
  assert.match(h, /<ha-card class="overview">/);
  assert.match(h, /1 of 4 zones heating/);
  assert.deepEqual(floorsShown(c), ["Ground floor", "First floor"]);
  assert.deepEqual(tiles(c), ["Living room", "Office", "Bedroom", "Bathroom"]);
  // Zones heating, average room temperature (coldest – warmest), average target of the thermostats that are on.
  assert.match(h, /<small>Heating<\/small><b>1\/4<\/b><small>Living room<\/small>/);
  assert.match(h, /<small>Average<\/small><b>19.2 °C<\/b><small>17.2–21.6°<\/small>/);
  assert.match(h, /Coldest: Office \(17.2 °C\) · Warmest: Bathroom \(21.6 °C\)/);
  assert.match(h, /<small>Target<\/small><b>19.5 °C<\/b><small>18–21°<\/small>/);
  // Alerts and the pilot wire radiators per order, a count each.
  assert.match(h, /chip warn" title="Window open: Bedroom" data-entity="binary_sensor.chambre_vanne_fenetre_ouverte"/);
  assert.match(h, /Pilot wire · Comfort: 1/);
  assert.match(h, /Pilot wire · Eco: 1/);
  // The zone that heats glows and gives off heat; its flame flickers.
  assert.match(h, /class="tile on heating active"/);
  assert.match(h, /<svg class="heat"/);
  assert.match(h, /class="tile on pw-eco"/);
  assert.match(h, /class="tile on alert"/);
  // Tile B look: each tile has its status dot — the zone's color while it heats or is on, amber on an alert, grey at
  // rest — on a neutral background (no glow behind it), with a 10 px radius.
  assert.match(h, /class="tile on heating active"[\s\S]*?<span class="sdot on" aria-hidden="true"><\/span>/);
  assert.match(h, /class="tile on alert"[\s\S]*?<span class="sdot warn" aria-hidden="true"><\/span>/);
  assert.match(h, /class="tile" [\s\S]*?<span class="sdot" aria-hidden="true"><\/span>/);
  assert.doesNotMatch(h, /\.tile[.\w-]*::before/);
  assert.match(h, /\.tile \{[^}]*border-radius: 10px;/);
  assert.match(h, /\.stat \{[^}]*border-radius: 10px;/);
  // The living room's pilot wire radiator and schedule show on its tile.
  assert.match(h, /title="Living room radiator: Comfort · 1450"/);
  assert.match(h, /Schedule · On until/);
});

test("without floors, or with group_by: none, the zones are not grouped", () => {
  const hass = mockHass();
  delete hass.floors;
  assert.deepEqual(floorsShown(card({}, hass)), []);
  const c = card({ group_by: "none" });
  assert.deepEqual(floorsShown(c), []);
  assert.deepEqual(tiles(c), ["Living room", "Bedroom", "Office", "Bathroom"]);
});

test("a zone without floor goes under Other areas, after the floors", () => {
  const hass = mockHass();
  hass.areas = { ...hass.areas, office: { ...hass.areas.office, floor_id: null } };
  assert.deepEqual(floorsShown(card({}, hass)), ["Ground floor", "First floor", "Other areas"]);
});

test("areas, floors and entities filter the zones", () => {
  assert.deepEqual(tiles(card({ areas: ["bedroom", "office"], group_by: "floor" })), ["Office", "Bedroom"]);
  assert.deepEqual(tiles(card({ exclude_areas: ["office"], sort: "area" })), ["Living room", "Bedroom", "Bathroom"]);
  assert.deepEqual(tiles(card({ floors: ["first_floor"] })), ["Bedroom", "Bathroom"]);
  assert.deepEqual(tiles(card({ exclude_floors: "first_floor" })), ["Living room", "Office"]);
  // A thermostat left out takes its zone with it, unless the zone has pilot wire radiators.
  assert.deepEqual(tiles(card({ exclude: ["climate.bureau_thermostat"], sort: "area" })), ["Living room", "Bedroom", "Bathroom"]);
  const c = card({ exclude: ["climate.salon_thermostat"] });
  assert.deepEqual(tiles(c), ["Living room", "Office", "Bedroom", "Bathroom"]);
  const living = c._zonesNow[0];
  assert.equal(living.id, null);
  assert.deepEqual([...living.pilots], ["select.salon_radiateur_fil_pilote"]);
});

test("include adds a hidden thermostat or pilot wire radiator to its area's zone, or as a zone of its own", () => {
  const hass = mockHass();
  hass.entities = { ...hass.entities, "select.salle_de_bain_seche_serviettes": { ...hass.entities["select.salle_de_bain_seche_serviettes"], hidden: true } };
  assert.deepEqual(tiles(card({ group_by: "floor" }, hass)), ["Living room", "Office", "Bedroom"]);
  const c = card({ include: ["select.salle_de_bain_seche_serviettes"] }, hass);
  assert.deepEqual(tiles(c), ["Living room", "Office", "Bedroom", "Bathroom"]);
  const bath = c._zonesNow.find((z) => z.name === "Bathroom");
  assert.equal(bath.ent.indoor_temp, "sensor.salle_de_bain_temperature");
});

test("the zones sort by name, coldest first, or alerts and heating first", () => {
  const flat = { group_by: "none" };
  assert.deepEqual(tiles(card({ ...flat, sort: "name" })), ["Bathroom", "Bedroom", "Living room", "Office"]);
  assert.deepEqual(tiles(card({ ...flat, sort: "temperature" })), ["Office", "Bedroom", "Living room", "Bathroom"]);
  assert.deepEqual(tiles(card({ ...flat, sort: "state" })), ["Bedroom", "Living room", "Bathroom", "Office"]);
});

test("a quick action asks first, at the top of the card, then sets every zone it reaches", () => {
  const c = card();
  click(c, { action: "order", value: "frost" });
  const h = html(c);
  assert.match(h, /<ha-card class="overview dialog-open">/);
  assert.match(h, /Set the heating to Frost protection\?/);
  assert.match(h, /<div class="mzones">Living room, Bedroom, Bathroom<\/div>/);
  assert.match(h, /Not available in: Office/);
  assert.equal(c.calls.length, 0);
  // No filled button (the same in every ha-* card): Cancel and the quick actions outlined at 18 % of the text color on a
  // see-through face, Apply and the order in effect in their color.
  assert.match(h, /:is\(\.round, \.seg, \.toggle, \.act, \.btn\) \{ box-sizing: border-box; background: transparent;[^}]*border: 1px solid color-mix\(in srgb, var\(--primary-text-color, #212121\) 18%, transparent\)/);
  assert.match(h, /:is\(\.act, \.btn\) \{ --hc-acc: var\(--ac\); \}/);
  assert.match(h, /\.btn\.primary \{ border-color: color-mix\(in srgb, var\(--hc-acc\) 60%, transparent\)/);
  assert.doesNotMatch(h, /\.(btn|act|round|seg|toggle)[^{]*\{[^}]*background: var\(--secondary-background-color/);
  click(c, { action: "confirm_ok" });
  assert.doesNotMatch(html(c), /overview dialog-open/);
  // The thermostats without a frost protection preset take away; each pilot wire radiator its own spelling of frost.
  assert.deepEqual(plain(c.calls), [
    ["climate", "set_preset_mode", { entity_id: "climate.salon_thermostat", preset_mode: "away" }],
    ["select", "select_option", { entity_id: "select.salon_radiateur_fil_pilote", option: "frost_protection" }],
    ["climate", "set_preset_mode", { entity_id: "climate.chambre_vanne", preset_mode: "away" }],
    ["select", "select_option", { entity_id: "select.salle_de_bain_seche_serviettes", option: "Hors-gel" }],
  ]);
});

test("Cancel, a click on the backdrop, Escape or a click elsewhere close the confirmation without a call", () => {
  const c = card();
  const backdrop = { dataset: { action: "confirm_backdrop" }, tagName: "DIV" };
  for (const close of [
    () => click(c, { action: "confirm_cancel" }),
    () => c._onClick({ composedPath: () => [backdrop], stopPropagation() {}, detail: 1 }),
    () => c._onEscape({ key: "Escape", stopPropagation() {} }),
    () => c._dismiss.tap({ composedPath: () => [] }),
  ]) {
    c._confirmClosed = 0;
    click(c, { action: "order", value: "eco" });
    assert.match(html(c), /overview dialog-open/);
    close();
    assert.doesNotMatch(html(c), /overview dialog-open/);
  }
  assert.equal(c.calls.length, 0);
});

test("off turns the thermostats off and the pilot wire radiators to off; a zone already there counts", () => {
  const c = ordering(card({ actions: ["off"] }));
  const plan = c._plan("off", c._zonesNow.map((z) => c._model(z)));
  assert.deepEqual(plain(plan.zones.map((x) => x.m.z.name)), ["Living room", "Bedroom", "Office", "Bathroom"]);
  assert.deepEqual(plain(plan.calls).map((x) => [x[1], x[2].entity_id]), [
    ["set_hvac_mode", "climate.salon_thermostat"],
    ["select_option", "select.salon_radiateur_fil_pilote"],
    ["set_hvac_mode", "climate.chambre_vanne"],
    ["select_option", "select.salle_de_bain_seche_serviettes"],
  ]);
  assert.equal((html(c).match(/data-action="order"/g) || []).length, 1);
});

test("a quick action every zone already took shows as pressed, and does nothing", () => {
  const hass = mockHass({
    "climate.salon_thermostat": { preset_mode: "eco" },
    "select.salon_radiateur_fil_pilote": { state: "eco" },
  });
  const c = card({}, hass);
  // The button of the orders says the one every zone is on.
  assert.match(html(c), /class="zoom orders"[^>]*title="All zones · Eco"[^>]*aria-expanded="false"/);
  assert.doesNotMatch(html(c), /data-action="order"/);
  ordering(c);
  assert.match(html(c), /class="act on" data-action="order" data-value="eco"[^>]*aria-pressed="true" disabled/);
  assert.match(html(c), /class="act" data-action="order" data-value="comfort"[^>]*aria-pressed="false">/);
  click(c, { action: "order", value: "eco" }, { disabled: true });
  assert.doesNotMatch(html(c), /overview dialog-open/);
});

test("a tap on a zone unfolds the full card on it, opens its more-info dialog, or does nothing", () => {
  const c = card();
  click(c, { action: "open", zone: "1" }, { tagName: "DIV" });
  assert.equal(c._zone, 1);
  // Under the header, the tiles staying in place, its own marked.
  assert.match(html(c), /class="ovpanel"[\s\S]*<div class="ovhead"><b>Bedroom<\/b>/);
  assert.match(html(c), /class="stepper"/);
  assert.equal(tiles(c).length, 4);
  assert.match(html(c), /class="tile on alert sel"/);
  // Its button, a second tap on the tile, Escape or a click elsewhere fold it back.
  for (const close of [
    () => click(c, { action: "fold" }),
    () => click(c, { action: "open", zone: "1" }),
    () => c._onKey({ key: "Escape", stopPropagation() {} }),
    () => c._dismiss.tap({ composedPath: () => [] }),
  ]) {
    if (!c._opened) click(c, { action: "open", zone: "1" });
    assert.match(html(c), /class="ovpanel"/);
    close();
    assert.doesNotMatch(html(c), /class="ovpanel"/);
  }
  const m = card({ detail: "more-info" });
  click(m, { action: "open", zone: "3" }, { tagName: "DIV" });
  assert.equal(m.events.at(-1).type, "hass-more-info");
  assert.equal(m.events.at(-1).detail.entityId, "select.salle_de_bain_seche_serviettes");
  assert.doesNotMatch(html(card({ detail: "none" })), /data-action="open"/);
});

test("compact tiles, and the summary and quick actions left out", () => {
  const c = card({ compact: true, show_summary: false, show_actions: false, columns: 3 });
  const h = html(c);
  assert.match(h, /class="tiles compact fixed" style="--cols:3"/);
  assert.match(h, /<span class="adot"><\/span>/);
  assert.doesNotMatch(h, /class="stats"/);
  assert.doesNotMatch(h, /class="actions"/);
  const quiet = html(card({ show_alerts: false, show_pilot_wire: false, show_schedule: false }));
  assert.doesNotMatch(quiet, /Window open/);
  assert.doesNotMatch(quiet, /Pilot wire ·/);
  assert.doesNotMatch(quiet, /On until/);
});

test("a low battery and a device offline are counted with the open windows", () => {
  const c = card({}, mockHass({ "sensor.chambre_vanne_batterie": { state: "9" }, "climate.bureau_thermostat": { state: "unavailable" } }));
  const h = html(c);
  assert.match(h, /Low battery · 9 %/);
  assert.match(h, /title="Low battery: Bedroom"/);
  assert.match(h, /title="Device offline: Office"/);
  assert.match(h, /class="tile na alert"/);
});

test("the overview editor leaves defaults out and keeps an empty list of quick actions", () => {
  const e = new hc.HeatingOverviewCardEditor();
  e.setConfig({ type: "custom:heating-overview-card" });
  e.hass = mockHass();
  const names = e._schema().flatMap((s) => (s.schema ? s.schema : [s]).map((x) => x.name));
  for (const n of ["areas", "exclude_areas", "floors", "exclude_floors", "include", "exclude", "group_by", "sort", "detail", "columns", "compact", "actions"]) assert.ok(names.includes(n), n);
  // The full card a zone unfolds into: its options are offered too; `zones` stays YAML only.
  for (const n of ["show_controls", "show_sensors", "show_pilot_wire", "show_schedule", "collapsed", "banner", "illustration_theme"]) assert.ok(names.includes(n), n);
  assert.ok(!names.includes("zones"));
  let out;
  e.dispatchEvent = (ev) => (out = ev.detail.config);
  const value = { ...e._data(), sort: "temperature", areas: [], actions: [] };
  e._changed({ stopPropagation() {}, detail: { value } });
  assert.deepEqual(plain(out), { type: "custom:heating-overview-card", sort: "temperature", actions: [] });
  e._changed({ stopPropagation() {}, detail: { value: { ...e._data(), actions: ["comfort", "eco", "frost", "away"] } } });
  assert.deepEqual(plain(out), { type: "custom:heating-overview-card", sort: "temperature" });
  // Folded sections: the default left out, an empty list kept (nothing folded); zones set in YAML kept.
  e.setConfig({ type: "custom:heating-overview-card", zones: ["climate.salon_thermostat"] });
  e._changed({ stopPropagation() {}, detail: { value: { ...e._data(), show_controls: false, collapsed: [] } } });
  assert.deepEqual(plain(out), { type: "custom:heating-overview-card", zones: ["climate.salon_thermostat"], show_controls: false, collapsed: [] });
  e._changed({ stopPropagation() {}, detail: { value: { ...e._data(), collapsed: ["schedule"] } } });
  assert.equal(out.collapsed, undefined);
  // The unfolded full card's illustrated header: written as `illustration: false` and a forced theme.
  e._changed({ stopPropagation() {}, detail: { value: { ...e._data(), banner: false, illustration_theme: "day" } } });
  assert.equal(out.illustration, false);
  assert.equal(out.illustration_theme, "day");
  e.setConfig(out);
  e._changed({ stopPropagation() {}, detail: { value: { ...e._data(), banner: true, illustration_theme: "auto" } } });
  assert.equal(out.illustration, undefined);
  assert.equal(out.illustration_theme, undefined);
});

test("the overview is registered with the other cards", () => {
  assert.ok(hc.window.customCards.some((x) => x.type === "heating-overview-card" && x.preview));
  assert.equal(hc.HeatingOverviewCard.getConfigElement().constructor, hc.HeatingOverviewCardEditor);
});

test("overview tiles draw the zone's device, a zone's own icon kept", () => {
  assert.match(html(card()), /class="tbadge tpic"><div class="picture/);
  assert.match(html(card({ zones: [{ entity: "climate.salon_thermostat", icon: "mdi:sofa" }, "climate.chambre_vanne"] })), /class="tbadge"><ha-icon icon="mdi:sofa"/);
});

test("a Versatile Thermostat paused by auto start/stop reads Paused, keeps its target, and off turns it off for good (#40)", () => {
  const hass = mockHass();
  const st = hass.states["climate.bureau_thermostat"];
  hass.states["climate.bureau_thermostat"] = {
    ...st,
    attributes: { ...st.attributes, preset_mode: "comfort", preset_modes: ["comfort", "eco"], specific_states: { hvac_off_reason: "hvac_off_auto_start_stop" } },
  };
  const c = card({ actions: ["off"] }, hass);
  const h = html(c);
  assert.match(h, /<div class="tname">Office<\/div><div class="ttemp"><b>17.2 °C<\/b><\/div><div class="tsub">Paused · Comfort<\/div>/);
  const plan = c._plan("off", c._zonesNow.map((z) => c._model(z)));
  assert.ok(plain(plan.calls).some((x) => x[1] === "set_hvac_mode" && x[2].entity_id === "climate.bureau_thermostat" && x[2].hvac_mode === "off"));
  // Older releases say it at the root; a real off (another reason) stays Off.
  hass.states["climate.bureau_thermostat"] = { ...st, attributes: { ...st.attributes, is_auto_stop_detected: true } };
  c.hass = { ...hass };
  assert.match(html(c), /<div class="tsub">Paused<\/div>/);
  hass.states["climate.bureau_thermostat"] = { ...st, attributes: { ...st.attributes, specific_states: { hvac_off_reason: "hvac_off_manual" } } };
  c.hass = { ...hass };
  assert.match(html(c), /<div class="tname">Office<\/div><div class="ttemp"><b>17.2 °C<\/b><\/div><div class="tsub">Off<\/div>/);
});

test("a thermostat included into a found zone reads its own room temperature, not the area's sensor (#49)", () => {
  const hass = mockHass();
  const id = "climate.salle_de_bain_vanne";
  hass.states = { ...hass.states, [id]: { entity_id: id, state: "heat", attributes: { hvac_modes: ["off", "heat"], current_temperature: 19.2, temperature: 22, friendly_name: "Bathroom valve" } } };
  hass.entities = { ...hass.entities, [id]: { entity_id: id, area_id: "bathroom", hidden: true } };
  const c = card({ include: [id] }, hass);
  const bath = c._zonesNow.find((z) => z.name === "Bathroom");
  assert.equal(bath.id, id);
  assert.equal(c._model(bath).cur, 19.2);
  // Set by hand in `zones`, the area's sensor still wins.
  const own = card({ zones: [{ name: "Bathroom", entity: id, temperature: "sensor.salle_de_bain_temperature" }] }, hass);
  assert.equal(own._model(own._zonesNow[0]).cur, 21.6);
});

test("a tap on a stove unfolds its zone: the stove section is drawn inside the overview", () => {
  const c = card({ zones: [{ entity: "climate.poele_granules" }] });
  assert.doesNotMatch(html(c), /class="ovpanel/);
  click(c, { action: "open", zone: "0" });
  assert.match(html(c), /class="ovpanel alone"/);
  assert.match(html(c), /class="section stove"/);
  assert.match(html(c), /class="stile"/);
});

test("a read-only home program never becomes a pilot wire radiator or receives orders (#85)", () => {
  const hass = mockHass();
  const program = "select.house_program";
  const pilot = "select.salon_radiateur_fil_pilote";
  hass.states[program] = { entity_id: program, state: "comfort", attributes: { options: ["comfort", "eco", "off"] } };
  const ordinary = card({}, hass);
  assert.ok(ordinary._zones().some((z) => z.pilots.includes(program)));
  const c = card({ program_entity: program, include: [program] }, hass);
  assert.equal(c._zones().length, 4);
  assert.ok(c._zones().every((z) => !z.pilots.includes(program)));
  assert.match(html(c), /Home program · comfort/);
  c._applyOrder("eco");
  assert.ok(c.calls.every(([, , data]) => data.entity_id !== program));
  c.setConfig({ program_entity: program, zones: [program, { pilot_wire: [pilot, program] }, { temperature: "sensor.room" }] });
  assert.deepEqual(plain(c._zones().map((z) => z.pilots)), [[pilot], []]);
  assert.equal(c._pilotCall(c._zones()[0], program, "eco"), null);
  assert.ok(c._pilotCall(c._zones()[0], pilot, "eco"));
  assert.ok(ordinary._zones().some((z) => z.pilots.includes(program)));
  c.disconnectedCallback();
  ordinary.disconnectedCallback();
});

test("only an active override shows a future deadline (#85)", () => {
  const hass = mockHass();
  const override_active = "binary_sensor.active";
  const override_until = "sensor.end";
  hass.states[override_until] = { state: new Date(Date.now() + 600000).toISOString(), attributes: {} };
  const c = card({ zones: [{ entity: "climate.salon_thermostat", override_active, override_until }] }, hass);
  assert.doesNotMatch(html(c), /Override until/);
  for (const state of ["on", "off", "on", "unavailable", "unknown"]) {
    hass.states[override_active] = { state, attributes: {} };
    c.hass = hass;
    assert.equal(html(c).includes("Override until"), state === "on");
  }
  c.disconnectedCallback();
  assert.deepEqual(c.calls, []);
});

test("explicit frost presets never fall back to away (#85)", () => {
  const entity = "climate.salon_thermostat";
  const hass = mockHass();
  hass.states[entity].attributes.preset_modes = ["away", "Winter 7"];
  const c = card({ zones: [{ entity, frost_preset: "Winter 7" }, { entity: "climate.chambre_vanne", frost_preset: "missing" }] }, hass);
  click(c, { action: "order", value: "frost" });
  assert.match(html(c), /Not available in: Bedroom/);
  click(c, { action: "confirm_ok" });
  assert.deepEqual(plain(c.calls), [["climate", "set_preset_mode", { entity_id: entity, preset_mode: "Winter 7" }]]);
});

test("overview zone editor adds and clears override and frost options (#85)", () => {
  const e = new hc.HeatingOverviewCardEditor();
  const entity = "climate.salon_thermostat";
  e.setConfig({ zones: [entity, "climate.chambre_vanne"] });
  e.hass = mockHass();
  let out;
  e.dispatchEvent = (ev) => (out = ev.detail.config);
  const change = (zone_0) => e._changed({ stopPropagation() {}, detail: { value: { ...e._data(), zone_0 } } });
  const fields = { scheduled_temperature: "sensor.plan", preheating_active: "binary_sensor.warm", override_active: "binary_sensor.active", override_until: "sensor.end", frost_preset: "Winter" };
  change(fields);
  assert.deepEqual(plain(out.zones), [{ entity, ...fields }, "climate.chambre_vanne"]);
  change({});
  assert.deepEqual(plain(out.zones), [{ entity }, "climate.chambre_vanne"]);
});

test("scheduled targets and preheating update independently (#85)", () => {
  const hass = mockHass();
  const entity = "climate.salon_thermostat";
  hass.states[entity].attributes.temperature = 21;
  hass.states["sensor.end"] = { state: new Date(Date.now() + 600000).toISOString(), attributes: {} };
  const zone = { entity, scheduled_temperature: "sensor.plan", preheating_active: "binary_sensor.warm", override_until: "sensor.end" };
  const c = card({ zones: [zone] }, hass);
  for (const state of ["19", "21", "unknown", "unavailable", "", "19"]) {
    hass.states["sensor.plan"] = { state, attributes: {} };
    c.hass = hass;
    assert.equal(html(c).includes("Scheduled target 19"), state === "19");
  }
  for (const state of ["on", "off", "unavailable"]) {
    hass.states["binary_sensor.warm"] = { state, attributes: {} };
    c.hass = hass;
    assert.equal(html(c).includes("Preheating"), state === "on");
    assert.equal(html(c).includes("Override until"), state !== "on");
  }
  c.disconnectedCallback();
  assert.deepEqual(c.calls, []);
});

test("native preheating keeps a single label and only confirmed overrides (#85)", (t) => {
  const hass = mockHass();
  const entity = "climate.salon_thermostat";
  const st = hass.states[entity];
  hass.states[entity] = { ...st, attributes: { ...st.attributes, hvac_action: "preheating" } };
  hass.states["binary_sensor.warm"] = { state: "on", attributes: {} };
  hass.states["sensor.end"] = { state: new Date(Date.now() + 600000).toISOString(), attributes: {} };
  const zone = { entity, preheating_active: "binary_sensor.warm", override_active: "binary_sensor.active", override_until: "sensor.end" };
  const c = card({ zones: [zone] }, hass);
  t.after(() => c.disconnectedCallback());
  for (const state of ["off", "on", "unknown", "unavailable"]) {
    hass.states["binary_sensor.active"] = { state, attributes: {} };
    c.hass = hass;
    const label = html(c).match(/aria-label="([^"]*Preheating[^"]*)"/)?.[1];
    assert.equal(label?.match(/Preheating/g)?.length, 1);
    assert.equal(html(c).includes("Override until"), state === "on");
    assert.doesNotMatch(html(c), /<span>Preheating<\/span>/);
  }
});

test("− and + on a tile set its target, but on a range, a compact tile or a card without controls", (t) => {
  const c = card();
  t.after(() => c.disconnectedCallback());
  // The two thermostats that are on, not the pilot wire bathroom.
  assert.equal((html(c).match(/class="tstep"/g) || []).length, 2);
  assert.match(html(c), /data-action="temp" data-value="1" data-zone="1" title="[^"]*Bedroom"/);
  const target = c._model(c._zonesNow[1]).target;
  click(c, { action: "temp", value: "1", zone: "1" });
  assert.equal(c._model(c._zonesNow[1]).target, target + 0.5);
  assert.match(html(c), /<b class="pending">/);
  c._cancelTarget();
  for (const config of [{ compact: true }, { show_controls: false }, { hide_controls: ["target"] }]) assert.doesNotMatch(html(card(config)), /class="tstep"/);
});

test("under four zones, no summary nor floors: what heats comes first", () => {
  const zones = ["climate.chambre_vanne", "climate.bureau_thermostat", "climate.salon_thermostat"];
  const few = card({ zones });
  assert.doesNotMatch(html(few), /class="stats"|class="gtitle"/);
  assert.match(html(few), /class="tiles few"/);
  assert.match(html(few), /class="sub"[^>]*>1 of 3 zones heating · Average /);
  assert.equal(tiles(few).length, 3);
  assert.match(html(card({ zones, show_summary: true, group_by: "floor" })), /class="stats"[\s\S]*class="gtitle"/);
  assert.doesNotMatch(html(card({ show_summary: false })), /class="stats"/);
});

test("one zone: the header is its own, with its target, and no order for every zone", () => {
  const c = card({ zones: ["climate.salon_thermostat"] });
  assert.match(html(c), /class="lone"/);
  assert.match(html(c), /class="banner/);
  assert.match(html(c), /class="tstep"/);
  assert.doesNotMatch(html(c), /class="(zoom orders|stats|tiles[^"]*)"/);
  // Without the picture: the thermostat drawn in its place. An alert takes the place of the state.
  const bare = html(card({ entities: ["climate.chambre_vanne"], illustration: false }));
  assert.match(bare, /class="lone bare"/);
  assert.match(bare, /class="tbadge tpic"/);
  assert.match(bare, /class="stt">Window open</);
  assert.doesNotMatch(bare, /chip warn/);
});

test("entities: these zones only, in this order, with all that was found about them", () => {
  const entities = ["climate.bureau_thermostat", { entity: "climate.salon_thermostat", name: "Lounge", illustration: "stove" }, "select.salon_radiateur_fil_pilote", { entity: "climate.chambre_vanne", hidden: true }];
  const c = card({ entities });
  assert.deepEqual(tiles(c), ["Office", "Lounge"]);
  assert.deepEqual([...c._zonesNow[1].pilots], ["select.salon_radiateur_fil_pilote"]);
  assert.equal(c._zonesNow[1].illustration, "stove");
  assert.ok(c._zonesNow[1].schedule);
  assert.equal(hc.HeatingOverviewCard.takesEntities, true);
  assert.deepEqual(tiles(card({ entities: ["climate.not_there"] })), []);
});

test("the drawings of a thermostat, for a page that lets them be chosen: the nine of the editor", () => {
  const hass = mockHass();
  const entity = Object.keys(hass.states).find((id) => id.startsWith("climate."));
  const { options, auto, styles, list } = hc.HeatingOverviewCard.pictures({ hass, entry: { entity, illustration: "stove" }, language: "en" });
  assert.deepEqual(plain(options), ["illustration"]);
  assert.ok(auto && auto !== "Stove" && styles);
  assert.equal(list.length, 9);
  assert.ok(list.every((x) => x.option === "illustration" && x.label && x.art.includes("<svg")));
});
