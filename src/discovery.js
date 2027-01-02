// ── Discovery ──────────────────────────────────────────────────────────────────────────────────────────────────
import { CLIMATE_FAN_MODE, CLIMATE_TURN_OFF, CLIMATE_TURN_ON } from "./feature-flags-timings.js";
import { pilotMode } from "./presets-pilot-wire.js";
import { PLAN_PREFIX, chauffageThermostat, isPlan } from "./schedules.js";

export const dc = (cls) => (st) => st?.attributes.device_class === cls;

// Entities a thermostat's device may have next to its climate entity (ported from ha-climate-air-card). Each role is
// looked up by its registry translation_key, then by the entity_id (English, French, German and Spanish slugs), then
// by its attributes, so that it works with Zigbee2MQTT, ZHA, Netatmo, tado° or Heatzy entities alike.
export const ROLES = {
  indoor_temp: {
    domain: "sensor",
    id: /(indoor_temperature|temperature_interieure|innentemperatur|temperatura_interior|local_temperature)$/,
    test: dc("temperature"),
  },
  outdoor_temp: { domain: "sensor", id: /(outdoor_temperature|temperature_exterieure|aussentemperatur|temperatura_exterior)(_\d+)?$/ },
  humidity: { domain: "sensor", test: dc("humidity") },
  power: { domain: "sensor", id: /(real_time_power|current_power|puissance_instantanee)/, test: dc("power") },
  valve: {
    domain: ["sensor", "number"],
    keys: ["valve_position", "pi_heating_demand", "heating_demand"],
    id: /(valve_(position|opening|state)|pi_heating_demand|heating_demand|position_vanne|ouverture_vanne|ventilstellung|ventilposition)$/,
  },
  window: {
    domain: "binary_sensor",
    keys: ["window_open", "window_detection"],
    id: /(window_open|window_detection|open_window|fenetre_ouverte|fenster_offen|ventana_abierta)$/,
    test: dc("window"),
  },
  battery: { domain: "sensor", test: dc("battery") },
  // A stove's device (Palazzetti, Fumis, Edilkamin, MCZ Maestro, Rika Firenet, Duepi EVO…): its phase as a text
  // sensor, its power level (a number to set), the pellets left, the flue gas temperature, its room fan, an alarm and
  // the ignitions counted. Only read for a zone whose device is drawn as a stove.
  stove_status: {
    domain: "sensor",
    keys: ["status", "stove_status", "burner_status", "operating_phase"],
    id: /(stove_status|burner_status|operating_(phase|state)|_phase|_status|_stato|_etat|_zustand|_estado)$/,
    test: (st) => !!st && !Number.isFinite(Number.parseFloat(st.state)) && !st.attributes.device_class,
  },
  stove_power: { domain: "number", keys: ["power_level", "heating_power", "combustion_power"], id: /(power_level|heating_power|combustion|flame_power|puissance|leistung|potencia|potenza|_power)$/ },
  pellets: { domain: "sensor", keys: ["pellet_level", "pellet_quantity"], id: /(pellet|granul|hopper|tremie|tank_level|vorrat)/ },
  pellets_low: { domain: "binary_sensor", id: /(pellet|granul|reserve|hopper)/ },
  flue_gas: { domain: "sensor", keys: ["flue_gas_temperature", "exhaust_temperature", "smoke_temperature"], id: /(flue|fume|smoke|exhaust|abgas|humos|fumi|rook|chimney|flame_temp)/ },
  stove_fan: { domain: ["number", "fan", "select"], id: /(fan|ventil|ventola|ventilador|soufflerie|geblaese)/ },
  stove_alarm: { domain: ["sensor", "binary_sensor"], keys: ["alarm", "error", "last_alarm"], id: /(alarm|error|fault|erreur|fehler|stoerung|allarme|averia)/ },
  ignitions: { domain: "sensor", id: /(ignition|allumage|zuendung|encendido|accensioni)/ },
  // A boiler's device (OpenTherm Gateway, ebusd, ViCare, myVAILLANT, EMS-ESP, ÖkoFEN…): its flow and return water
  // temperatures, the burner's modulation and flame, the water pressure and an oil tank's level. Read for a boiler only.
  flow_temp: {
    domain: "sensor",
    keys: ["flow_temperature", "supply_temperature", "boiler_water_temperature", "boiler_temperature", "ch_water_temperature"],
    id: /(flow|supply|vorlauf|depart|impulsion|mandata|aanvoer|boiler|ch_water)_?(water_)?temp/,
  },
  return_temp: { domain: "sensor", keys: ["return_temperature", "return_water_temperature"], id: /(return|r[uü]+cklauf|ruecklauf|retour|retorno|ritorno)_?(water_)?temp/ },
  modulation: { domain: "sensor", keys: ["relative_modulation_level", "modulation", "burner_modulation"], id: /(modulation|burner_(power|load|level))/ },
  pressure: { domain: "sensor", keys: ["water_pressure", "ch_water_pressure", "system_pressure"], id: /(pressure|pression|druck|presion|pressione)/, test: dc("pressure") },
  burner: { domain: "binary_sensor", keys: ["flame", "flame_on", "flame_status", "burner_active", "burner"], id: /(flame|burner|bruleur|brenner|quemador|bruciatore)/ },
  fuel: { domain: "sensor", keys: ["fuel_level", "tank_level", "oil_level"], id: /(fuel|fioul|heiz_?oel|heating_oil|oil_level|gasoil|gasoleo|gasolio|diesel|cuve|oil_tank)/ },
  // An underfloor heating thermostat's floor probe (Danfoss Icon, Heatmiser, Zigbee floor thermostats…).
  floor_temp: { domain: "sensor", keys: ["floor_temperature", "external_floor_temperature"], id: /(floor|plancher|sol|fussboden|boden|suelo|pavimento)_?temp/ },
};
// The roles read only for a stove (and a pellet boiler, which burns the same way), for a boiler, for a heated floor.
export const STOVE_ROLES = new Set(["stove_status", "stove_power", "pellets", "pellets_low", "flue_gas", "stove_fan", "stove_alarm", "ignitions"]);
export const BOILER_ROLES = new Set(["flow_temp", "return_temp", "modulation", "pressure", "burner", "fuel"]);
// The devices that burn pellets (phases, hopper) and the boilers (flow, burner, pressure, tank).
export const FIRES = new Set(["stove", "pellet_boiler"]);
export const BOILERS = new Set(["pellet_boiler", "gas_boiler", "oil_boiler"]);
// Whether a device role is looked for on a device drawn as `variant`: its own roles only on the devices that have them
// (a boiler's alarm is the stove's alarm role).
export const roleFor = (role, variant) => {
  if (STOVE_ROLES.has(role)) return FIRES.has(variant) || (role === "stove_alarm" && BOILERS.has(variant));
  if (BOILER_ROLES.has(role)) return BOILERS.has(variant);
  if (role === "floor_temp") return variant === "floor";
  return true;
};
// A boiler's water pressure under this (bar) is flagged, as is an oil tank at or under this level (%).
export const PRESSURE_LOW = 0.8;
export const FUEL_LOW = 15;

// A stove's phase from its status text (any language and integration): alarm, ignition, cooling down, standby or off,
// burning; null when the text says nothing known.
export const stovePhase = (text) => {
  const t = String(text ?? "").toLowerCase();
  if (!t || t === "unknown" || t === "unavailable") return null;
  if (/alarm|error|fault|erreur|fehler|allarme|block|failure/.test(t)) return "alarm";
  if (/cool|extinc|refroid|abk[uü]hl|spegn|apagando|shut|stopping|clean|nettoy|fire.?stop/.test(t)) return "cooling";
  if (/ignit|allum|z[uü]nd|encend|accens|start|pre.?heat|heating.?up|warm.?up|load|flame.?light|check.?up|heat.?up|fueling|ign.?test|test.?fire/.test(t)) return "ignition";
  // Palazzetti's `ecomode`: target reached, flame off — standby, not the bare `eco` of the burning test below (#66).
  if (/stand.?by|veille|wait|idle|eco.?mode|bereit|attesa|espera|^off$|off.?timer|^aus$|apagad|spent|eteint|éteint|^0$/.test(t)) return /^off/.test(t) || t === "0" || /apagad|spent|eteint|éteint|^aus$/.test(t) ? "off" : "standby";
  if (/burn|flame|work|modul|combust|run|marche|brenn|funcion|lavoro|power|heat|^on$|normal|eco/.test(t)) return "burning";
  return null;
};
export const STOVE_STEPS = ["off", "ignition", "burning", "cooling"];
// The outdoor sensor never stands for the room: skip it when looking for the indoor one.
export const OUTDOOR = /(outdoor|exterieur|aussen|exterior)/;

// The device switches listed as options: icon and label (`sw_<key>`) from the registry translation_key (fourth item),
// else from the entity ID, since integrations often name them in English only. The first match wins; others keep their
// own name. The quiet, health, fresh air and X-Fan switches are an air conditioner's (Gree, through the gree or
// gree_cloud integration), as is the UV lamp (gree_custom): its entity ID holds `lamp` (`lampe_uv`) or `led` (`uv_led`),
// so it comes before the display and the indicator light.
export const SWITCHES = [
  [/child_?lock|lock|verrou|kindersicherung/, "lock", "child_lock"],
  [/window|fenetre|fenster/, "window", "window_detection"],
  [/frost|freeze|antigel|hors_?gel/, "frost", "frost"],
  [/(?:^|_)(?:quiet|silent|silencieux|silencieuse|silencioso|silenzioso|leise)(?:_|$)/, "quiet", "quiet", ["quiet"]],
  [/(?:^|_)(?:health|sante)(?:_|$)/, "health", "health", ["health_mode", "health"]],
  [/(?:^|_)(?:fresh_?air|air_?frais|frischluft)(?:_|$)/, "fresh_air", "fresh_air", ["fresh_air"]],
  [/(?:^|_)(?:x_?fan|xtra_?fan)(?:_|$)/, "fan", "xfan", ["xfan"]],
  [/eco/, "eco", "eco"],
  [/(?:^|_)uv(?:_|$)|uv_?(?:lamp|light)/, "uv_lamp", "uv_lamp", ["uv_lamp", "uv_light"]],
  [/display|screen|ecran|led/, "monitor", "display"],
  [/tone|sound|buzzer|beep|bip/, "sound", "sound"],
  [/boost|turbo/, "boost", "boost"],
  [/light|lamp/, "light", "light", ["light"]],
];
export const switchInfo = (id, key) => (key && SWITCHES.find((s) => s[3]?.includes(key))) || SWITCHES.find(([re]) => re.test(id.split(".")[1] || id));

// Memo for the lookups that scan the registry or all of `hass.states`, keyed on the `hass.entities` object (it only
// changes with the registry) and started over when the number of states changes (states still arriving at start-up)
// or the area or device registry changes (an area renamed, a device moved to another area).
export const MEMO = new WeakMap();
// The number of states, counted once per `hass.states` object (a new one comes with each state change): memo() runs
// for every role of every zone on each update, and counting thousands of states each time cost more than the lookup.
export const COUNTS = new WeakMap();
export const stateCount = (states) => {
  if (!states) return 0;
  let n = COUNTS.get(states);
  if (n === undefined) COUNTS.set(states, (n = Object.keys(states).length));
  return n;
};
export const memo = (hass, key, compute) => {
  const reg = hass?.entities;
  if (!reg) return compute();
  const count = stateCount(hass.states);
  let m = MEMO.get(reg);
  if (!m || m.count !== count || m.areas !== hass.areas || m.devices !== hass.devices) {
    MEMO.set(reg, (m = { count, areas: hass.areas, devices: hass.devices, map: new Map() }));
  }
  if (!m.map.has(key)) m.map.set(key, compute());
  return m.map.get(key);
};

export const byDevice = (hass) =>
  memo(hass, "devices", () => {
    const index = new Map();
    for (const e of Object.values(hass.entities || {})) {
      if (!e.device_id || e.hidden) continue;
      if (!index.has(e.device_id)) index.set(e.device_id, []);
      index.get(e.device_id).push(e);
    }
    return index;
  });

export const deviceOf = (hass, id) => hass?.entities?.[id]?.device_id;
export const deviceEntities = (hass, deviceId) => (deviceId ? (byDevice(hass).get(deviceId) || []).filter((e) => hass.states[e.entity_id]) : []);
export const areaIdOf = (hass, id) => {
  const e = hass?.entities?.[id];
  // A child device (Home Assistant 2026.12) without an area of its own: its parent's
  const dev = e?.device_id && hass.devices?.[e.device_id];
  return e?.area_id || dev?.area_id || hass.devices?.[dev?.parent_device_id]?.area_id || null;
};
export const areaName = (hass, id) => hass?.areas?.[areaIdOf(hass, id)]?.name || "";

export const findRole = (hass, list, role) => {
  const m = ROLES[role];
  const domains = [].concat(m.domain);
  const inDomain = list.filter((e) => domains.includes(e.entity_id.split(".")[0]) && !(role === "indoor_temp" && OUTDOOR.test(e.entity_id)));
  let hit = m.keys && inDomain.find((e) => m.keys.includes(e.translation_key));
  if (!hit && m.id) hit = inDomain.find((e) => m.id.test(e.entity_id));
  if (!hit && m.test && role !== "indoor_temp") hit = inDomain.find((e) => m.test(hass.states[e.entity_id]));
  return hit?.entity_id;
};

// The power sensor of a pilot wire radiator's own device (a NodOn SIN-4-FP-21 or a Legrand cable outlet over
// Zigbee2MQTT or ZHA, a metering relay…), for a radiator given without one (#69): its only power sensor (W or kW),
// else the only one named as its real-time power; none when it cannot be told whose it is (a multi-channel module).
export const POWER_UNIT = /^k?w$/i;
export const pilotPowerOf = (hass, id) =>
  memo(hass, `ppow:${id}`, () => {
    const list = deviceEntities(hass, deviceOf(hass, id)).filter((e) => {
      const st = hass.states[e.entity_id];
      return e.entity_id.startsWith("sensor.") && dc("power")(st) && POWER_UNIT.test(st.attributes.unit_of_measurement || "");
    });
    if (list.length === 1) return list[0].entity_id;
    const named = list.filter((e) => ROLES.power.id.test(e.entity_id));
    return named.length === 1 ? named[0].entity_id : undefined;
  });

// The energy meter of a pilot wire radiator's own device, as pilotPowerOf: its only cumulative energy sensor (Wh, kWh
// or MWh, state_class total or total_increasing), else the only one named as its energy (`_energy`, `_energie`,
// Zigbee's `_summation_delivered`); none when it cannot be told whose it is (a multi-channel module, whose per-channel
// meters `_energy_l1`, `_energy_l2` sit beside the total). A meter of the energy returned, produced or exported (a
// solar or bidirectional meter's other side) is never a radiator's.
export const ENERGY_UNIT = /^[km]?wh$/i;
export const ENERGY_OUT = /(return|produc|export|inject|feed_?in|generat|received|surplus|_out(_|$))/;
export const ENERGY_CHANNEL = /_(l|ch|channel|phase|output|relay)_?\d+$/;
export const pilotEnergyOf = (hass, id) =>
  memo(hass, `pnrg:${id}`, () => {
    const list = deviceEntities(hass, deviceOf(hass, id)).filter((e) => {
      const st = hass.states[e.entity_id];
      return e.entity_id.startsWith("sensor.") && dc("energy")(st) && ENERGY_UNIT.test(st.attributes.unit_of_measurement || "") && /^total/.test(st.attributes.state_class || "") && !ENERGY_OUT.test(e.entity_id);
    });
    if (list.length === 1) return list[0].entity_id;
    if (list.some((e) => ENERGY_CHANNEL.test(e.entity_id))) return undefined;
    const named = list.filter((e) => /_(energy|energie|summation_delivered)$/.test(e.entity_id));
    return named.length === 1 ? named[0].entity_id : undefined;
  });

// The devices holding more than one of `pilots` (a multi-channel pilot wire module): their power and energy sensors
// cannot be told apart, so none is given to their radiators without YAML.
export const sharedDevices = (hass, pilots) => {
  const seen = new Set();
  const shared = new Set();
  for (const p of new Set(pilots)) {
    const dev = deviceOf(hass, p);
    if (!dev) continue;
    if (seen.has(dev)) shared.add(dev);
    seen.add(dev);
  }
  return shared;
};

export const roleOf = (hass, id, role) => memo(hass, `role:${id}:${role}`, () => findRole(hass, deviceEntities(hass, deviceOf(hass, id)), role));

// The integrations whose climate entity is a zone, with the radiator valves and thermostats serving it as devices of
// their own (tado°); with any other integration, only a device of the area named as a valve or a thermostat counts
// (a Zigbee motion sensor of the room is not the zone's).
export const ZONE_PLATFORMS = new Set(["tado"]);
export const HEATING_DEVICE = /valve|trv|thermostat|vanne|ventil(?!at)|v[aá]lvula|valvola|termostat|\b(va|ru|su)0\d\b/i;

// The devices serving a zone besides its thermostat's own: the other devices of the thermostat's integration in its
// area that have no climate entity of their own — tado°'s radiator valves and wall thermostat beside the zone's device
// (#47). A second thermostat of the area, with its climate entity, is its own zone and stays out.
export const zoneDevices = (hass, id) =>
  memo(hass, `zdev:${id}`, () => {
    const own = deviceOf(hass, id);
    const platform = hass?.entities?.[id]?.platform;
    const area = areaIdOf(hass, id);
    const out = own ? [own] : [];
    if (!platform || !area) return out;
    for (const [dev, list] of byDevice(hass)) {
      if (dev === own || !list.some((e) => e.platform === platform)) continue;
      if (list.some((e) => e.entity_id.startsWith("climate."))) continue;
      const d = hass.devices?.[dev];
      if (!ZONE_PLATFORMS.has(platform) && !HEATING_DEVICE.test(`${d?.model || ""} ${d?.name_by_user || d?.name || ""}`)) continue;
      if (hass.devices?.[dev]?.area_id === area || list.some((e) => areaIdOf(hass, e.entity_id) === area)) out.push(dev);
    }
    return out;
  });

// What tells a zone's devices are low on battery or offline: the battery binary sensors (on = low) of every device of
// the zone, the battery level sensors of the devices beside the thermostat (its own is the `battery` role), the
// connectivity binary sensors (off = offline), and the devices beside the thermostat with their entities (all of them
// unavailable = offline).
export const watchOf = (hass, id) =>
  memo(hass, `watch:${id}`, () => {
    const battery = [];
    const connectivity = [];
    const devices = [];
    zoneDevices(hass, id).forEach((dev, i) => {
      const list = deviceEntities(hass, dev).map((e) => e.entity_id);
      for (const eid of list) {
        const st = hass.states[eid];
        if (eid.startsWith("binary_sensor.") && dc("battery")(st)) battery.push(eid);
        else if (eid.startsWith("binary_sensor.") && dc("connectivity")(st)) connectivity.push(eid);
        else if (i > 0 && eid.startsWith("sensor.") && dc("battery")(st)) battery.push(eid);
      }
      if (i > 0 && list.length) devices.push({ id: dev, entities: list });
    });
    return { battery, connectivity, devices };
  });

// A zone without devices to watch (no thermostat).
export const NO_WATCH = Object.freeze({ battery: [], connectivity: [], devices: [] });

// A heating thermostat: a climate entity that heats and cannot cool, dry or only blow (those are air conditioners,
// for ha-climate-air-card).
export const isThermostat = (st) => {
  const modes = st?.attributes?.hvac_modes || [];
  return modes.some((m) => m === "heat" || m === "auto" || m === "heat_cool") && !modes.some((m) => m === "cool" || m === "dry" || m === "fan_only");
};

// A pilot wire radiator: a select offering at least three pilot wire orders.
export const isPilotSelect = (st) => new Set((st?.attributes?.options || []).map(pilotMode).filter(Boolean)).size >= 3;

// The first temperature (indoor) or humidity sensor of an area, for a zone without thermostat.
export const areaSensor = (hass, area, cls) =>
  Object.keys(hass.states).find(
    (id) =>
      id.startsWith("sensor.") &&
      areaIdOf(hass, id) === area &&
      dc(cls)(hass.states[id]) &&
      !(cls === "temperature" && OUTDOOR.test(id)) &&
      !hass.entities?.[id]?.hidden &&
      !hass.entities?.[id]?.entity_category,
  );

export const deviceName = (hass, id) => {
  const dev = hass.devices?.[deviceOf(hass, id)];
  return String(dev?.name_by_user || dev?.name || "").trim();
};

// The name shown for an entity: its device's name, else its own.
export const nameOf = (hass, id) => deviceName(hass, id) || String(hass.states[id]?.attributes.friendly_name || id);

// The Scheduler component switches whose `entities` include one of `targets` (the zone's thermostat or radiators).
export const schedulersFor = (hass, ids, targets) => {
  const want = new Set(targets.filter(Boolean));
  return ids.filter((id) => id.startsWith("switch.") && Array.isArray(hass.states[id]?.attributes?.timeslots) && (hass.states[id].attributes.entities || []).some((e) => want.has(e)));
};

// The plan sensor Schedule Creator keeps for one of `targets`, else Chauffage's planned preset sensor of the thermostat
// (#89): both are a zone's `schedule`.
export const plannerFor = (hass, targets) => {
  const wanted = targets.filter(Boolean);
  const plan = wanted.map((id) => `${PLAN_PREFIX}${id.replace(".", "_")}`).find((id) => isPlan(hass.states[id]));
  if (plan) return plan;
  return Object.keys(hass.entities || {}).find((id) => hass.entities[id].platform === "chauffage" && hass.entities[id].translation_key === "planned_preset" && hass.states[id] && wanted.includes(chauffageThermostat(hass, id)));
};

// A found zone's schedule: its schedule helper, else the Scheduler switches acting on it (`schedulers`, the first as
// `schedule`; the card shows the one enabled at the time, the zones being kept while the entities do not change), else
// the week of another planner.
export const withScheduler = (zone, hass, ids, targets) => {
  if (zone.schedule) return zone;
  const found = schedulersFor(hass, ids, targets);
  if (found.length) zone.schedule = found[0];
  if (found.length > 1) zone.schedulers = found;
  if (!found.length) {
    const planner = plannerFor(hass, targets);
    if (planner) zone.schedule = planner;
  }
  return zone;
};

// Every zone found on the instance: one per area holding heating thermostats or pilot wire radiators (its first
// thermostat, all its pilot wire radiators, its temperature and humidity sensors when there is no thermostat, and its
// schedule helper), in the order of the area registry; a thermostat beyond the first of its area, and entities
// without an area, get a zone of their own. Hidden and configuration entities are left out.
// A climate entity that only sets a fan speed (supported_features: FAN_MODE) beside a thermostat of its own device: a duct
// of the stove (Agua IOT's canalizations), not a zone. Alone on its device, it stays what it was.
// FAN_MODE set, and no feature beyond it and TURN_OFF / TURN_ON (128, 256): no target temperature, preset or mode.
export const isFanOnly = (st) => {
  const f = Number(st?.attributes?.supported_features) || 0;
  return (f & CLIMATE_FAN_MODE) !== 0 && (f & ~(CLIMATE_FAN_MODE | CLIMATE_TURN_OFF | CLIMATE_TURN_ON)) === 0;
};
export const isDuct = (hass, id) => {
  const dev = deviceOf(hass, id);
  return isFanOnly(hass.states[id]) && !!dev && deviceEntities(hass, dev).some((e) => e.entity_id !== id && e.entity_id.startsWith("climate.") && !isFanOnly(hass.states[e.entity_id]));
};
// The integration whose stoves keep their power level as the climate entity's fan mode.
export const AGUA_IOT = /agua.?iot/;

export const discoverZones = (hass, program) =>
  memo(hass, program ? `zones:${program}` : "zones", () => {
    const shown = (id) => {
      const e = hass.entities?.[id];
      return !e?.hidden && !(e?.entity_category && !id.startsWith("select."));
    };
    const ids = Object.keys(hass.states).filter(shown);
    const thermostats = ids.filter((id) => id.startsWith("climate.") && isThermostat(hass.states[id]) && !isDuct(hass, id));
    // The selects of an air conditioner or a fan (a mode select whose options read like pilot wire orders) are theirs,
    // not a pilot wire radiator's: ha-climate-air-card's.
    const notHeating = new Set(
      Object.keys(hass.states)
        .filter((id) => id.startsWith("fan.") || (id.startsWith("climate.") && !isThermostat(hass.states[id])))
        .map((id) => deviceOf(hass, id))
        .filter(Boolean),
    );
    const pilots = ids.filter((id) => id !== program && id.startsWith("select.") && isPilotSelect(hass.states[id]) && !notHeating.has(deviceOf(hass, id)));
    const areas = new Map(Object.keys(hass.areas || {}).map((a) => [a, { climates: [], pilots: [] }]));
    const loose = [];
    for (const [list, key] of [
      [thermostats, "climates"],
      [pilots, "pilots"],
    ]) {
      for (const id of list) {
        const a = areaIdOf(hass, id);
        if (a && areas.has(a)) areas.get(a)[key].push(id);
        else loose.push(key === "climates" ? { entity: id } : { pilot_wire: [id], name: nameOf(hass, id) });
      }
    }
    const inArea = (area, test) => ids.find((id) => areaIdOf(hass, id) === area && test(id));
    const zones = [];
    for (const [area, { climates, pilots: pw }] of areas) {
      if (!climates.length && !pw.length) continue;
      const name = hass.areas[area]?.name;
      const zone = { name, area, pilot_wire: pw };
      if (climates.length) zone.entity = climates[0];
      else {
        zone.temperature = areaSensor(hass, area, "temperature");
        zone.humidity = areaSensor(hass, area, "humidity");
      }
      // The area's schedule helper, else a Scheduler component switch acting on the zone's thermostat or radiators (#54).
      zone.schedule = inArea(area, (id) => id.startsWith("schedule."));
      withScheduler(zone, hass, ids, [zone.entity, ...pw]);
      // A second thermostat of the area gets its own zone, named after its device (not the area again).
      zones.push(zone, ...climates.slice(1).map((entity) => withScheduler({ entity, area, name: nameOf(hass, entity) }, hass, ids, [entity])));
    }
    // Entities without an area take the Scheduler switch acting on them too.
    for (const z of loose) withScheduler(z, hass, ids, [z.entity, ...(z.pilot_wire || [])]);
    return [...zones, ...loose];
  });

// The zones of a card: `zones`, else the top-level `entity` / `pilot_wire` (one zone), else every zone found.
// A zone given as a bare entity id is a thermostat, or a pilot wire radiator for a select or a switch.
export const ZONE_KEYS = ["entity", "name", "icon", "illustration", "pilot_wire", "temperature", "humidity", "schedule", "window", "entities", "switch_on", "switch_off", "heating_from", "target_entity", "override_until", "override_active", "scheduled_temperature", "preheating_active", "frost_preset", "heating_entity", "shed_entity", "power_entity", "power_threshold", "power_max_age", "hide_controls", "info"];
// A pilot wire radiator is an entity id, or `{ entity, power, energy }` with the power and energy sensors of its relay:
// the ids stay in `pilot_wire`, the sensors go to `pilot_power` and `pilot_energy` (radiator → sensor).
export const normZone = (z) => {
  const zone = typeof z === "string" ? { entity: z } : { ...z };
  if (zone.entity && /^(select|switch)\./.test(zone.entity)) {
    zone.pilot_wire = [zone.entity, ...[].concat(zone.pilot_wire || [])];
    delete zone.entity;
  }
  const power = { ...(zone.pilot_power || {}) };
  const energy = { ...(zone.pilot_energy || {}) };
  zone.pilot_wire = [].concat(zone.pilot_wire || []).filter(Boolean).map((p) => {
    if (typeof p !== "object") return p;
    if (p.entity && p.power) power[p.entity] = p.power;
    if (p.entity && p.energy) energy[p.entity] = p.energy;
    return p.entity;
  }).filter(Boolean);
  zone.pilot_power = power;
  zone.pilot_energy = energy;
  return zone;
};
export const zonesOf = (hass, config) => {
  if (Array.isArray(config.zones) && config.zones.length) return config.zones.filter(Boolean).map(normZone);
  if (config.entity || config.pilot_wire) return [normZone(Object.fromEntries(ZONE_KEYS.filter((k) => config[k] != null).map((k) => [k, config[k]])))];
  // Discovered zones go through normZone too: a thermostat without an area, or the second one of an area, has no
  // pilot_wire list of its own.
  return hass ? discoverZones(hass, config.program_entity).map(normZone) : [];
};
