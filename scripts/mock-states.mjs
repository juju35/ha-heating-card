// Mock Home Assistant registries and states of a neutral home, used by the screenshots and the tests: a wall
// thermostat and a pilot wire radiator (Nodon-style select through Zigbee2MQTT) with its weekly schedule in the living
// room, a radiator valve with an open window in the bedroom, a thermostat turned off in the office and a towel
// radiator on pilot wire (French option names, as some integrations spell them) in the bathroom. Entity ids are in
// French on purpose (the cards never rely on them); the names shown are in English.
export const states = {};
export const entities = {};
export const devices = {};
export const areas = {};
export const floors = {};

// Screenshots are taken at this moment (UTC), so that the schedule's "now" line and next event never move.
export const NOW = "2026-11-11T10:30:00Z";

const floor = (floor_id, name, level) => (floors[floor_id] = { floor_id, name, level, icon: null, aliases: [] });
const area = (area_id, name, floor_id = null) => (areas[area_id] = { area_id, name, icon: null, floor_id });
const device = (id, name, model, area_id) => (devices[id] = { id, name, model, area_id, name_by_user: null });
const entity = (entity_id, device_id, state, attributes = {}, extra = {}) => {
  entities[entity_id] = { entity_id, device_id, platform: extra.platform || "mqtt", translation_key: extra.translation_key || null, area_id: extra.area_id || null };
  if (extra.hidden) entities[entity_id].hidden = true;
  states[entity_id] = { entity_id, state: String(state), attributes, last_changed: NOW, last_updated: NOW };
};

// Two floors: the living room and the office downstairs, the bedroom and the bathroom upstairs.
floor("ground_floor", "Ground floor", 0);
floor("first_floor", "First floor", 1);
floor("basement", "Basement", -1);
area("living_room", "Living room", "ground_floor");
area("bedroom", "Bedroom", "first_floor");
area("office", "Office", "ground_floor");
area("bathroom", "Bathroom", "first_floor");

const PRESETS = ["none", "eco", "comfort", "away", "boost"];

// Living room: wall thermostat heating, its battery and child lock; a pilot wire radiator; a schedule.
device("thermo_salon", "Living room thermostat", "Smart thermostat", "living_room");
entity("climate.salon_thermostat", "thermo_salon", "heat", {
  friendly_name: "Living room thermostat",
  hvac_modes: ["off", "heat", "auto"],
  hvac_action: "heating",
  current_temperature: 19.5,
  current_humidity: 46,
  temperature: 21,
  min_temp: 7,
  max_temp: 30,
  target_temp_step: 0.5,
  preset_modes: PRESETS,
  preset_mode: "comfort",
  supported_features: 401,
}, { platform: "netatmo" });
entity("sensor.salon_thermostat_batterie", "thermo_salon", "82", { device_class: "battery", unit_of_measurement: "%", friendly_name: "Living room thermostat Battery" });
entity("switch.salon_thermostat_child_lock", "thermo_salon", "off", { friendly_name: "Living room thermostat Child lock" });
device("fp_salon", "Living room radiator", "SIN-4-FP-21", "living_room");
entity("select.salon_radiateur_fil_pilote", "fp_salon", "comfort", {
  friendly_name: "Living room radiator Pilot wire mode",
  options: ["comfort", "eco", "frost_protection", "off", "comfort_-1", "comfort_-2"],
}, { translation_key: "pilot_wire_mode" });
// Its module meters it: power drawn and energy counted, found on its device.
entity("sensor.salon_radiateur_power", "fp_salon", "1450", { device_class: "power", state_class: "measurement", unit_of_measurement: "W", friendly_name: "Living room radiator Power" });
entity("sensor.salon_radiateur_energy", "fp_salon", "182.4", { device_class: "energy", state_class: "total_increasing", unit_of_measurement: "kWh", friendly_name: "Living room radiator Energy" });
entity("schedule.salon_chauffage", null, "on", { friendly_name: "Living room heating", next_event: "2026-11-11T22:00:00Z", editable: true }, { platform: "schedule", area_id: "living_room" });

// Bedroom: radiator valve idle, valve closed, window open, battery.
device("vanne_chambre", "Bedroom radiator valve", "Zigbee radiator valve", "bedroom");
entity("climate.chambre_vanne", "vanne_chambre", "heat", {
  friendly_name: "Bedroom radiator valve",
  hvac_modes: ["off", "heat"],
  hvac_action: "idle",
  current_temperature: 18.4,
  temperature: 18,
  min_temp: 5,
  max_temp: 30,
  target_temp_step: 0.5,
  preset_modes: PRESETS,
  preset_mode: "eco",
  supported_features: 401,
});
entity("sensor.chambre_vanne_position", "vanne_chambre", "0", { unit_of_measurement: "%", friendly_name: "Bedroom radiator valve Valve position" }, { translation_key: "valve_position" });
entity("binary_sensor.chambre_vanne_fenetre_ouverte", "vanne_chambre", "on", { device_class: "window", friendly_name: "Bedroom radiator valve Window open" }, { translation_key: "window_open" });
entity("sensor.chambre_vanne_batterie", "vanne_chambre", "64", { device_class: "battery", unit_of_measurement: "%", friendly_name: "Bedroom radiator valve Battery" });

// Lounge: a pellet stove burning at power 3 (Palazzetti-style climate entity, its device's status, power level,
// pellets, flue gas and fan). Hidden from discovery, so that the other captures keep their four zones: the stove's
// captures name it.
area("lounge", "Lounge", "ground_floor");
device("poele_salon", "Pellet stove", "Connection Box", "lounge");
entity("climate.poele_granules", "poele_salon", "heat", {
  friendly_name: "Pellet stove",
  hvac_modes: ["off", "heat"],
  hvac_action: "heating",
  current_temperature: 19.5,
  temperature: 21,
  min_temp: 13,
  max_temp: 30,
  target_temp_step: 1,
  supported_features: 393,
}, { platform: "palazzetti", hidden: true });
entity("sensor.poele_granules_status", "poele_salon", "burning", { friendly_name: "Pellet stove Status" }, { platform: "palazzetti", translation_key: "status" });
entity("number.poele_granules_puissance", "poele_salon", "3", { min: 1, max: 5, step: 1, friendly_name: "Pellet stove Combustion power" }, { platform: "palazzetti", translation_key: "combustion_power" });
entity("sensor.poele_granules_pellet_level", "poele_salon", "35", { unit_of_measurement: "%", friendly_name: "Pellet stove Pellet level" }, { platform: "palazzetti", translation_key: "pellet_level" });
entity("sensor.poele_granules_flue_gas_temperature", "poele_salon", "168", { device_class: "temperature", unit_of_measurement: "°C", friendly_name: "Pellet stove Flue gas temperature" }, { platform: "palazzetti" });
entity("number.poele_granules_fan_speed", "poele_salon", "3", { min: 1, max: 5, step: 1, friendly_name: "Pellet stove Fan speed" }, { platform: "palazzetti" });
entity("sensor.poele_granules_ignitions", "poele_salon", "2", { friendly_name: "Pellet stove Ignitions", state_class: "total_increasing" }, { platform: "palazzetti" });

// The other heat sources, each in a room of its own and hidden from discovery like the stove (their captures name
// them). Dining room: underfloor heating (a Danfoss Icon room thermostat and its floor probe).
const climate = (id, dev, name, cur, tgt, extra, reg) =>
  entity(id, dev, "heat", { friendly_name: name, hvac_modes: ["off", "heat"], hvac_action: "heating", current_temperature: cur, temperature: tgt, min_temp: 5, max_temp: 30, target_temp_step: 0.5, supported_features: 401, ...extra }, { hidden: true, ...reg });
const sensor = (id, dev, state, unit, name, reg, attrs = {}) => entity(id, dev, state, { unit_of_measurement: unit, friendly_name: name, ...attrs }, reg);
area("dining_room", "Dining room", "ground_floor");
device("plancher_sejour", "Floor heating", "Danfoss Icon room thermostat", "dining_room");
climate("climate.plancher_sejour", "plancher_sejour", "Floor heating", 20.5, 21, {}, { platform: "zha" });
sensor("sensor.plancher_sejour_floor_temperature", "plancher_sejour", "26.5", "°C", "Floor heating Floor temperature", { platform: "zha", translation_key: "floor_temperature" }, { device_class: "temperature" });
// Upstairs bathroom: an electric towel rail on Boost, 30 min left.
area("bathroom_2", "Upstairs bathroom", "first_floor");
device("seche_serviettes", "Towel rail", "Electric towel rail", "bathroom_2");
climate("climate.seche_serviettes", "seche_serviettes", "Towel rail", 23, 24, { preset_modes: ["comfort", "eco", "boost"], preset_mode: "boost", boost_remaining_time: 30 }, { platform: "cozytouch" });
// Boiler room: a pellet boiler burning (ÖkoFEN-style: phase, hopper, flow and return, flue gas).
area("boiler_room", "Boiler room", "basement");
device("chaudiere_granules", "Pellet boiler", "Pellematic", "boiler_room");
climate("climate.chaudiere_granules", "chaudiere_granules", "Pellet boiler", 20.5, 21, {}, { platform: "oekofen" });
sensor("sensor.chaudiere_granules_status", "chaudiere_granules", "burning", undefined, "Pellet boiler Status", { platform: "oekofen", translation_key: "status" });
sensor("sensor.chaudiere_granules_pellet_level", "chaudiere_granules", "52", "%", "Pellet boiler Pellet level", { platform: "oekofen", translation_key: "pellet_level" });
sensor("sensor.chaudiere_granules_flow_temperature", "chaudiere_granules", "68", "°C", "Pellet boiler Flow temperature", { platform: "oekofen", translation_key: "flow_temperature" }, { device_class: "temperature" });
sensor("sensor.chaudiere_granules_return_temperature", "chaudiere_granules", "52", "°C", "Pellet boiler Return temperature", { platform: "oekofen", translation_key: "return_temperature" }, { device_class: "temperature" });
sensor("sensor.chaudiere_granules_flue_gas_temperature", "chaudiere_granules", "145", "°C", "Pellet boiler Flue gas temperature", { platform: "oekofen" }, { device_class: "temperature" });
// Kitchen: a gas boiler on OpenTherm, its burner firing at 42 %, flow and return, water pressure.
area("kitchen", "Kitchen", "ground_floor");
device("chaudiere_gaz", "Gas boiler", "OpenTherm Gateway", "kitchen");
climate("climate.chaudiere_gaz", "chaudiere_gaz", "Gas boiler", 20, 20.5, {}, { platform: "opentherm_gw" });
sensor("sensor.chaudiere_gaz_flow_temperature", "chaudiere_gaz", "55", "°C", "Gas boiler Flow water temperature", { platform: "opentherm_gw", translation_key: "flow_temperature" }, { device_class: "temperature" });
sensor("sensor.chaudiere_gaz_return_temperature", "chaudiere_gaz", "42", "°C", "Gas boiler Return water temperature", { platform: "opentherm_gw", translation_key: "return_temperature" }, { device_class: "temperature" });
sensor("sensor.chaudiere_gaz_modulation", "chaudiere_gaz", "42", "%", "Gas boiler Relative modulation level", { platform: "opentherm_gw", translation_key: "relative_modulation_level" });
sensor("sensor.chaudiere_gaz_pressure", "chaudiere_gaz", "1.6", "bar", "Gas boiler Water pressure", { platform: "opentherm_gw", translation_key: "water_pressure" }, { device_class: "pressure" });
entity("binary_sensor.chaudiere_gaz_flame", "chaudiere_gaz", "on", { friendly_name: "Gas boiler Flame" }, { platform: "opentherm_gw", translation_key: "flame" });
// Cellar: an oil boiler burning, its tank at 48 %.
area("cellar", "Cellar", "basement");
device("chaudiere_fioul", "Oil boiler", "Oil condensing boiler", "cellar");
climate("climate.chaudiere_fioul", "chaudiere_fioul", "Oil boiler", 19, 20, {}, { platform: "ems_esp" });
sensor("sensor.chaudiere_fioul_flow_temperature", "chaudiere_fioul", "62", "°C", "Oil boiler Flow temperature", { platform: "ems_esp", translation_key: "flow_temperature" }, { device_class: "temperature" });
sensor("sensor.chaudiere_fioul_fuel_level", "chaudiere_fioul", "48", "%", "Oil boiler Tank level", { platform: "ems_esp", translation_key: "fuel_level" });
entity("binary_sensor.chaudiere_fioul_burner", "chaudiere_fioul", "on", { friendly_name: "Oil boiler Burner" }, { platform: "ems_esp", translation_key: "burner_active" });

// Den: a wood stove with no integration of its own, a flue probe on its pipe and the room's sensor (both hidden from
// discovery: its captures make it a zone, `illustration: stove`). Its captures are taken on a Sunday evening, FIRE_NOW.
area("den", "Den", "ground_floor");
device("poele_bois", "Wood stove", "Flue thermometer", "den");
sensor("sensor.poele_bois_fumees", "poele_bois", "245", "°C", "Wood stove Flue", { platform: "esphome", hidden: true }, { device_class: "temperature" });
sensor("sensor.poele_bois_piece", "poele_bois", "21.5", "°C", "Den Temperature", { platform: "esphome", hidden: true }, { device_class: "temperature" });

// Office: a thermostat turned off.
device("thermo_bureau", "Office thermostat", "Smart thermostat", "office");
entity("climate.bureau_thermostat", "thermo_bureau", "off", {
  friendly_name: "Office thermostat",
  hvac_modes: ["off", "heat"],
  hvac_action: "off",
  current_temperature: 17.2,
  temperature: 19,
  min_temp: 7,
  max_temp: 30,
  target_temp_step: 0.5,
  supported_features: 385,
});

// Bathroom: a towel radiator on pilot wire, a temperature and humidity sensor.
device("fp_sdb", "Towel radiator", "Pilot wire module", "bathroom");
entity("select.salle_de_bain_seche_serviettes", "fp_sdb", "Eco", { friendly_name: "Towel radiator Mode", options: ["Confort", "Eco", "Hors-gel", "Arrêt"] });
// Its module counts its energy (in Wh) but reports no power.
entity("sensor.salle_de_bain_seche_serviettes_energie", "fp_sdb", "96100", { device_class: "energy", state_class: "total_increasing", unit_of_measurement: "Wh", friendly_name: "Towel radiator Energy" });
device("capteur_sdb", "Bathroom sensor", "Temperature and humidity sensor", "bathroom");
entity("sensor.salle_de_bain_temperature", "capteur_sdb", "21.6", { device_class: "temperature", unit_of_measurement: "°C", friendly_name: "Bathroom sensor Temperature" });
entity("sensor.salle_de_bain_humidite", "capteur_sdb", "63", { device_class: "humidity", unit_of_measurement: "%", friendly_name: "Bathroom sensor Humidity" });

// The week of the living room schedule, as schedule.get_schedule returns it.
const slot = (from, to) => ({ from: `${from}:00`, to: `${to}:00`, data: {} });
export const weeks = {
  "schedule.salon_chauffage": {
    monday: [slot("06:30", "08:30"), slot("17:30", "22:00")],
    tuesday: [slot("06:30", "08:30"), slot("17:30", "22:00")],
    wednesday: [slot("06:30", "08:30"), slot("10:00", "22:00")],
    thursday: [slot("06:30", "08:30"), slot("17:30", "22:00")],
    friday: [slot("06:30", "08:30"), slot("17:30", "23:00")],
    saturday: [slot("08:00", "23:00")],
    sunday: [slot("08:00", "22:00")],
  },
};

// The radiators' energy today (kWh), as the recorder's statistic_during_period answers it.
export const energyToday = { "sensor.salon_radiateur_energy": 3.1, "sensor.salle_de_bain_seche_serviettes_energie": 1.2 };
// The recorder's statistics for the cards' energy today: the change since midnight, and the meter's state at the end of
// its last 5-minute statistic (its state now, so nothing is added to the change).
export const statistics = (msg, st = states) => {
  if (msg.type === "recorder/statistic_during_period") return { change: energyToday[msg.statistic_id] ?? null };
  // The flue's and the room's means and maxima: the wood stove's fires, nothing recorded for the others.
  if (msg.types?.includes("max")) return msg.statistic_ids.some((x) => x.startsWith("sensor.poele_bois")) ? fireStatistics(msg) : Object.fromEntries(msg.statistic_ids.map((x) => [x, []]));
  const id = msg.statistic_ids[0];
  const s = st[id];
  const v = Number(s?.state) / (s?.attributes.unit_of_measurement === "Wh" ? 1000 : 1);
  return { [id]: s ? [{ start: 0, end: 0, state: v }] : [] };
};

// The wood stove's fires (UTC, the captures' time zone), seen at FIRE_NOW, a Sunday at 19:54: 28 fires of 2 or 3 hours
// from October (hourly statistics only, like the recorder's after 10 days), then the last 7 days, 5-minute statistics:
// two fires on Monday, Tuesday and Thursday, Saturday's long one with 3 loads, and tonight's, lit at 17:40.
export const FIRE_NOW = "2026-12-20T19:54:00Z";
const at = (s) => Date.parse(`${s}:00Z`);
const H = 3600000;
const fires = [
  ...Array.from({ length: 28 }, (_, i) => {
    const start = at("2026-10-01T18:00") + i * 2 * 24 * H + (i % 3 === 0 ? 24 * H : 0);
    return { start, end: start + (i < 17 ? 3 : 2) * H, loads: [start], hourly: true };
  }),
  ...[["14T07:00", "14T07:30"], ["14T18:20", "14T20:00"], ["15T07:00", "15T08:00"], ["15T18:30", "15T20:30"], ["16T19:00", "16T19:40"], ["17T07:10", "17T08:05"], ["17T19:00", "17T20:00"], ["18T18:00", "18T22:45"], ["19T15:10", "19T23:30", ["19T18:00", "19T21:00"]], ["20T17:40", "20T19:54", [], 300, 352]].map(
    ([a, b, more = [], decay = more.length ? 120 : 600, peak = 280]) => ({ start: at(`2026-12-${a}`), end: at(`2026-12-${b}`), loads: [at(`2026-12-${a}`), ...more.map((x) => at(`2026-12-${x}`))], decay, peak }),
  ),
];
// The flue at t: 20 °C cold, rising after each load and slowly falling, under 60 °C once the fire is out.
const flueAt = (t) => {
  const f = fires.find((x) => t >= x.start && t < x.end + 3 * H);
  if (!f) return 20;
  if (t >= f.end) return 20 + 38 * Math.exp(-(t - f.end) / 1800000);
  const load = f.loads.filter((l) => l <= t).pop();
  const tau = (t - load) / 60000;
  return Math.max(62, 20 + (f.peak || 280) * (1 - Math.exp(-tau / 12)) * Math.exp(-tau / (f.decay || 600)));
};
// The room: 18.3 °C, warming by 3.2 °C from 17:40 tonight.
const roomAt = (t) => 18.3 + Math.max(0, Math.min(1, (t - at("2026-12-20T17:40")) / (134 * 60000))) * 3.2;
// The recorder's 5-minute and hourly statistics of the flue and the room (mean and max of each period).
export const fireStatistics = (msg, now = Date.parse(FIRE_NOW)) => {
  const step = msg.period === "hour" ? H : 300000;
  const out = {};
  for (const id of msg.statistic_ids) {
    const fn = id === "sensor.poele_bois_piece" ? roomAt : flueAt;
    const rows = [];
    for (let s = Math.ceil(Date.parse(msg.start_time) / step) * step; s + step <= now + step && s < now; s += step) {
      const end = Math.min(s + step, now);
      const hourly = fires.find((f) => f.hourly && s < f.end && end > f.start);
      const vals = [];
      for (let t = s; t < end; t += 60000) vals.push(fn(t));
      if (step === H && fn === flueAt && fires.some((f) => f.hourly && s < f.end + 3 * H && end > f.start)) {
        // The older fires, as hourly statistics only: hot through the hours they burnt.
        const v = hourly ? 190 : 30;
        rows.push({ start: s, end, mean: v, max: v });
        continue;
      }
      rows.push({ start: s, end, mean: vals.reduce((a, b) => a + b, 0) / vals.length, max: Math.max(...vals) });
    }
    out[id] = rows;
  }
  return out;
};

// Patches of the mock states for the animated states.
export const boost = { "climate.salon_thermostat": { preset_mode: "boost", temperature: 23 } };
export const valveHeating = { "climate.chambre_vanne": { hvac_action: "heating", temperature: 20, preset_mode: "comfort" }, "sensor.chambre_vanne_position": { state: "45" } };
export const pilotComfort = { "select.salle_de_bain_seche_serviettes": { state: "Confort" } };
export const pilotEco = { "select.salle_de_bain_seche_serviettes": { state: "Eco" } };

// A mock hass for these states, with `overrides` ({ entity_id: { state?, ...attributes } }) applied.
export const mockHass = (overrides = {}, extra = {}) => {
  const st = { ...states };
  for (const [id, o] of Object.entries(overrides)) {
    const { state, ...attrs } = o;
    st[id] = { ...st[id], ...(state != null ? { state } : {}), attributes: { ...st[id].attributes, ...attrs } };
  }
  return {
    states: st,
    entities,
    devices,
    areas,
    floors,
    language: "en",
    locale: { language: "en" },
    config: { unit_system: { temperature: "°C" } },
    themes: { darkMode: false },
    callService: () => Promise.resolve(),
    callWS: async (msg) => {
      if (msg.type === "call_service" && msg.service === "get_schedule") {
        const id = msg.target.entity_id;
        return { response: { [id]: weeks[id] } };
      }
      if (msg.type?.startsWith("recorder/")) return statistics(msg, st);
      throw new Error(`unsupported ${msg.type}`);
    },
    ...extra,
  };
};
