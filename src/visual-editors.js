// ── Visual editors (ha-form) ─────────────────────────────────────────────────────────────────────────────────────
// Every option of the card, and its zones as folded sections (one per zone, plus an empty one to add a zone).
import { lang, t } from "./core.js";
import { PILOT_ORDER } from "./presets-pilot-wire.js";
import { ZONE_KEYS, normZone, zonesOf } from "./discovery.js";
import { ILLUSTRATIONS } from "./illustrations.js";
import { DEFAULT_COLLAPSED } from "./cards.js";
import { HeatingOverviewCard, OV_DEFAULT_ACTIONS, OV_DETAILS, OV_MANY, OV_ORDERS, OV_SORTS } from "./overview-card.js";
import { ovEditor } from "./overview-editor.js";
import { ART_STYLE } from "./styles.js";
import { ROOM_TYPES } from "./room-scene.js";

const scheduleFields = () => [
  { name: "override_until", selector: { entity: { domain: "sensor", device_class: "timestamp" } } },
  { name: "override_active", selector: { entity: { domain: "binary_sensor" } } },
  { name: "preheating_active", selector: { entity: { domain: "binary_sensor" } } },
  { name: "scheduled_temperature", selector: { entity: { domain: ["sensor", "number", "input_number"] } } },
];

// The controls `hide_controls` can hide (an external regulation driving them).
export const HIDE_CONTROLS = ["power", "modes", "presets", "target", "timer", "options", "schedule"];

export const LANGUAGES = [
  ["en", "English"], ["fr", "Français"], ["de", "Deutsch"], ["es", "Español"], ["sr", "Српски"], ["sr-Latn", "Srpski (latinica)"],
  ["it", "Italiano"], ["nl", "Nederlands"], ["pt", "Português (Portugal)"], ["pl", "Polski"], ["ro", "Română"], ["da", "Dansk"],
  ["sv", "Svenska"], ["bg", "Български"], ["ru", "Русский"], ["uk", "Українська"], ["hu", "Magyar"], ["sk", "Slovenčina"],
  ["cs", "Čeština"], ["sl", "Slovenščina"], ["lv", "Latviešu"], ["el", "Ελληνικά"],
];

// The language option of the editors: automatic (Home Assistant's), or one of the card's languages.
export const languageField = (tr) => ({
  name: "language",
  selector: { select: { mode: "dropdown", options: [{ value: "", label: tr("ed_language_auto") }, ...LANGUAGES.map(([value, label]) => ({ value, label }))] } },
});

// The sections folded at first (`collapsed`), on every card: the mini card and the overview unfold into the full card.
export const collapsedField = (tr) => ({
  name: "collapsed",
  selector: { select: { multiple: true, mode: "list", options: [["stove", "sec_stove"], ["boiler", "sec_boiler"], ["pilot_wire", "pilot_wire"], ["schedule", "schedule"]].map(([value, k]) => ({ value, label: tr(k) })) } },
});

// The illustrated header (`illustration: false` in YAML for the classic one) and its day / night colors: the full card,
// the mini card and the overview (and the full card they unfold into).
export const bannerFields = (tr) => ({
  type: "grid",
  name: "",
  schema: [
    { name: "banner", selector: { boolean: {} } },
    { name: "animations", selector: { boolean: {} } },
    { name: "illustration_theme", selector: { select: { mode: "dropdown", options: ["auto", "day", "night"].map((v) => ({ value: v, label: tr(`theme_${v}`) })) } } },
    { name: "room_type", selector: { select: { mode: "dropdown", options: ["default", ...ROOM_TYPES].map((v) => ({ value: v, label: tr(`room_${v}`) })) } } },
  ],
});
// The price of a kWh (`price`), for the cost of the pilot wire radiators' energy today: a number field, or a text field
// for a price typed in YAML with a decimal comma ("0,2516").
export const priceField = (config) => ({ name: "price", selector: typeof config?.price === "string" ? { text: {} } : { number: { min: 0, step: "any", mode: "box" } } });
export const bannerData = (config) => ({ banner: config.illustration !== false, animations: config.animations !== false, illustration_theme: config.illustration_theme || "auto", room_type: config.room_type || "default" });
// Writes the form's banner fields into `out` as YAML options (defaults left out) and takes them out of `value`.
export const bannerChanged = (value, out) => {
  delete out.illustration;
  delete out.animations;
  delete out.illustration_theme;
  delete out.room_type;
  if (value.banner === false) out.illustration = false;
  if (value.animations === false) out.animations = false;
  if (value.illustration_theme && value.illustration_theme !== "auto") out.illustration_theme = value.illustration_theme;
  if (value.room_type && value.room_type !== "default") out.room_type = value.room_type;
  delete value.room_type;
  delete value.banner;
  delete value.animations;
  delete value.illustration_theme;
};

export class HeatingCardEditor extends HTMLElement {
  static get mini() {
    return false;
  }

  setConfig(config) {
    this._config = { ...config };
    this._render();
  }

  set hass(hass) {
    const prev = this._hass && lang(this._hass, this._config);
    this._hass = hass;
    if (this._form && prev === lang(hass, this._config)) this._form.hass = hass;
    else this._render();
  }

  // The unfolded mini card is the full card: its editor offers the full card's options too, plus the detail button.
  _defaults() {
    const d = { show_title: true, show_subtitle: true, show_controls: true, show_presets: true, show_options: true, show_sensors: true, show_alerts: true, show_pilot_wire: true, show_schedule: true, show_fires: true, airing_first: false };
    if (this.constructor.mini) d.zoom = true;
    return d;
  }

  _zoneList() {
    if (Array.isArray(this._config.zones)) return this._config.zones.map(normZone);
    if (this._config.entity || this._config.pilot_wire) return zonesOf(null, this._config);
    return [];
  }

  _schema() {
    const tr = (k, v) => t(this._hass, this._config, k, v);
    const zones = this._zoneList();
    const zoneSchema = [
      { name: "name", selector: { text: {} } },
      { name: "entity", selector: { entity: { domain: "climate" } } },
      { name: "pilot_wire", selector: { entity: { multiple: true, domain: ["select", "switch"] } } },
      { type: "grid", name: "", schema: [
        { name: "temperature", selector: { entity: { domain: "sensor", device_class: "temperature" } } },
        { name: "humidity", selector: { entity: { domain: "sensor", device_class: "humidity" } } },
      ] },
      { type: "grid", name: "", schema: [
        { name: "schedule", selector: { entity: { filter: [{ domain: "schedule" }, { domain: "switch", integration: "scheduler" }, { domain: "sensor", integration: "schedule_creator" }, { domain: "sensor", integration: "chauffage" }] } } },
        { name: "window", selector: { entity: { domain: "binary_sensor" } } },
      ] },
      { type: "grid", name: "", schema: scheduleFields() },
      // An external regulation (#81): the comfort target on a helper, the heat demand from another entity, the
      // controls it drives hidden.
      { type: "grid", name: "", schema: [
        { name: "target_entity", selector: { entity: { domain: ["input_number", "number"] } } },
        { name: "heating_entity", selector: { entity: { domain: ["binary_sensor", "input_boolean", "switch", "sensor"] } } },
      ] },
      { name: "shed_entity", selector: { entity: { domain: ["binary_sensor", "input_boolean", "switch", "schedule"] } } },
      // A meter of its own on the zone's circuit (#113)
      { name: "power_entity", selector: { entity: { domain: "sensor", device_class: "power" } } },
      { type: "grid", name: "", schema: [
        { name: "power_threshold", selector: { number: { min: 0, max: 10000, step: 1, mode: "box", unit_of_measurement: "W" } } },
        { name: "power_max_age", selector: { number: { min: 0, max: 86400, step: 1, mode: "box", unit_of_measurement: "s" } } },
      ] },
      { name: "hide_controls", selector: { select: { multiple: true, mode: "list", options: HIDE_CONTROLS.map((v) => ({ value: v, label: tr(`hide_${v}`) })) } } },
      { name: "illustration", selector: { select: { mode: "dropdown", options: ["auto", ...ILLUSTRATIONS].map((v) => ({ value: v, label: tr(`ill_${v}`) })) } } },
      { name: "animations", selector: { select: { mode: "dropdown", options: ["auto", ...ILLUSTRATIONS].map((v) => ({ value: v, label: tr(`ill_${v}`) })) } } },
      { type: "grid", name: "", schema: ["switch_on", "switch_off"].map((name) => ({ name, selector: { select: { mode: "dropdown", options: PILOT_ORDER.map((v) => ({ value: v, label: tr(`p_${v}`) })) } } })) },
    ];
    const toggles = Object.keys(this._defaults()).map((name) => ({ name, selector: { boolean: {} } }));
    return [
      { name: "title", selector: { text: {} } },
      ...[...zones, null].map((z, i) => ({
        type: "expandable",
        name: `zone_${i}`,
        title: z ? `${tr("ed_zone", { n: i + 1 })}${z.name ? ` · ${z.name}` : z.entity ? ` · ${z.entity}` : ""}` : tr("ed_add_zone"),
        icon: z ? "mdi:radiator" : "mdi:plus",
        schema: zoneSchema,
      })),
      { type: "grid", name: "", schema: toggles },
      priceField(this._config),
      bannerFields(tr),
      collapsedField(tr),
      languageField(tr),
    ];
  }

  _data() {
    const data = { ...this._defaults(), ...this._config };
    if (data.collapsed === undefined) data.collapsed = DEFAULT_COLLAPSED;
    const zones = this._zoneList();
    for (const k of ZONE_KEYS) delete data[k];
    Object.assign(data, bannerData(this._config));
    delete data.zones;
    [...zones, {}].forEach((z, i) => {
      const { pilot_power, pilot_energy, ...rest } = z;
      data[`zone_${i}`] = { illustration: "auto", ...rest };
    });
    return data;
  }

  _render() {
    if (!this._config || !this._hass) return;
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.addEventListener("value-changed", (ev) => this._changed(ev));
      this.appendChild(this._form);
    }
    const tr = (k) => t(this._hass, this._config, k);
    this._form.hass = this._hass;
    this._form.computeLabel = (s) => tr(`ed_${s.name}`);
    this._form.computeHelper = (s) => {
      if (s.name === "zone_0" && !this._zoneList().length) return tr("ed_zones_auto");
      const key = `ed_${s.name}_helper`;
      const txt = tr(key);
      return txt === key ? undefined : txt;
    };
    this._form.schema = this._schema();
    this._form.data = this._data();
  }

  // The config from the form: zones rebuilt from their sections (an empty one dropped), defaults left out.
  _changed(ev) {
    ev.stopPropagation();
    const value = { ...ev.detail.value };
    const zones = [];
    const before = this._zoneList();
    for (const k of Object.keys(value).filter((k) => /^zone_\d+$/.test(k)).sort((a, b) => a.slice(5) - b.slice(5))) {
      const z = Object.fromEntries(Object.entries(value[k] || {}).filter(([kk, v]) => v !== "" && v != null && !(Array.isArray(v) && !v.length) && !(kk === "illustration" && v === "auto")));
      delete value[k];
      delete z.pilot_power;
      delete z.pilot_energy;
      // The power and energy sensors of the radiators (YAML only) stay with their radiator: `{ entity, power, energy }`.
      const { pilot_power: power = {}, pilot_energy: energy = {} } = before[Number(k.slice(5))] || {};
      if (z.pilot_wire) z.pilot_wire = z.pilot_wire.map((p) => (power[p] || energy[p] ? { entity: p, ...(power[p] ? { power: power[p] } : {}), ...(energy[p] ? { energy: energy[p] } : {}) } : p));
      if (z.entity || z.pilot_wire?.length || z.temperature) zones.push(z);
    }
    const out = { ...this._config };
    for (const k of [...ZONE_KEYS, "zones"]) delete out[k];
    bannerChanged(value, out);
    const defaults = this._defaults();
    for (const [k, v] of Object.entries(value)) {
      if (v === "" || v == null || v === defaults[k] || (k === "collapsed" && JSON.stringify(v) === JSON.stringify(DEFAULT_COLLAPSED))) delete out[k];
      else out[k] = v;
    }
    if (zones.length) out.zones = zones;
    const relang = lang(this._hass, this._config) !== lang(this._hass, out);
    const recount = zones.length !== this._zoneList().length;
    this._config = out;
    if (relang || recount) this._render();
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: out }, bubbles: true, composed: true }));
  }
}

export class HeatingMiniCardEditor extends HeatingCardEditor {
  static get mini() {
    return true;
  }
}

// The zones of the overview in a list: their order, their drawing among the nine the card knows, hidden with their eye
// (written in `entities`).
export const HeatingZonesEditor = ovEditor({
  card: HeatingOverviewCard,
  domains: ["climate", "select", "switch"],
  options: ["illustration"],
  choices: (card, item) => card._choices(item),
  fields: () => [],
  // The drawings hold still.
  styles: `${ART_STYLE} .picture, .picture * { animation: none !important; } .picture { width: 36px; height: 42px; }`,
});

// The overview's editor: which zones (areas, floors, entities to add or leave out), how they are grouped and sorted,
// what a tap on a zone does, the parts shown and the quick actions offered.
export class HeatingOverviewCardEditor extends HeatingCardEditor {
  // The summary and the floors are shown by themselves from OV_MANY zones on.
  _many() {
    if (!this._hass || !this._config) return true;
    const probe = (this._probe ||= document.createElement(HeatingOverviewCard.tag));
    probe.setConfig(this._config);
    probe._hass = this._hass;
    return probe._zones().length >= OV_MANY;
  }

  connectedCallback() {
    this._render();
  }

  // The form, then the list of the zones.
  _render() {
    super._render();
    if (!this._form) return;
    const tr = (k) => t(this._hass, this._config, k);
    this._form.computeHelper = (s) => {
      const key = `ed_${s.name}_helper`;
      const txt = tr(key);
      return s.name === "zoom" || txt === key ? undefined : txt;
    };
    if (!this.isConnected) return;
    if (!this._zones) {
      this._zones = document.createElement("heating-overview-zones-editor");
      this._zones.addEventListener("config-changed", (ev) => {
        ev.stopPropagation();
        this._config = ev.detail.config;
        this._render();
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: this._config }, bubbles: true, composed: true }));
      });
      this.appendChild(this._zones);
    }
    this._zones.setConfig(this._config);
    this._zones.hass = this._hass;
  }

  _defaults() {
    return {
      show_title: true,
      show_subtitle: true,
      show_summary: this._many(),
      show_actions: true,
      show_alerts: true,
      show_pilot_wire: true,
      show_schedule: true,
      show_fires: true,
      // The full card a zone unfolds into.
      show_controls: true,
      show_presets: true,
      show_options: true,
      show_sensors: true,
      compact: false,
      airing_first: false,
      group_by: this._many() ? "floor" : "none",
      sort: this._many() || this._config?.entities?.length ? "area" : "state",
      detail: "card",
      actions: OV_DEFAULT_ACTIONS,
    };
  }

  _schema() {
    const tr = (k) => t(this._hass, this._config, k);
    const select = (name, values, label) => ({ name, selector: { select: { mode: "dropdown", options: values.map((value) => ({ value, label: tr(label(value)) })) } } });
    const grid = (...schema) => ({ type: "grid", name: "", schema });
    const toggles = Object.entries(this._defaults())
      .filter(([, v]) => typeof v === "boolean")
      .map(([name]) => ({ name, selector: { boolean: {} } }));
    return [
      { name: "title", selector: { text: {} } },
      ...this._zoneList().map((z, i) => ({
        type: "expandable",
        name: `zone_${i}`,
        title: z.name || z.entity || z.pilot_wire[0] || String(i + 1),
        schema: [
          ...scheduleFields(),
          ...(z.entity ? [{ name: "frost_preset", selector: { text: {} } }] : []),
        ],
      })),
      { name: "program_entity", selector: { entity: { domain: "select" } } },
      grid({ name: "areas", selector: { area: { multiple: true } } }, { name: "exclude_areas", selector: { area: { multiple: true } } }),
      grid({ name: "floors", selector: { floor: { multiple: true } } }, { name: "exclude_floors", selector: { floor: { multiple: true } } }),
      grid({ name: "include", selector: { entity: { multiple: true, domain: ["climate", "select", "switch"] } } }, { name: "exclude", selector: { entity: { multiple: true } } }),
      grid(
        select("group_by", ["floor", "none"], (v) => `ed_group_${v}`),
        select("sort", OV_SORTS, (v) => `ed_sort_${v}`),
      ),
      grid(
        select("detail", OV_DETAILS, (v) => `ed_detail_${v.replace("-", "_")}`),
        { name: "columns", selector: { number: { min: 1, max: 6, mode: "box" } } },
      ),
      grid(...toggles),
      priceField(this._config),
      bannerFields(tr),
      { name: "actions", selector: { select: { multiple: true, mode: "list", options: OV_ORDERS.map((value) => ({ value, label: tr(`p_${value}`) })) } } },
      collapsedField(tr),
      languageField(tr),
    ];
  }

  _data() {
    const { illustration, ...config } = this._config;
    const data = { ...this._defaults(), collapsed: DEFAULT_COLLAPSED, ...config, ...bannerData(this._config) };
    this._zoneList().forEach(({ override_until, override_active, scheduled_temperature, preheating_active, frost_preset }, i) => {
      data[`zone_${i}`] = { override_until, override_active, scheduled_temperature, preheating_active, frost_preset };
    });
    return data;
  }

  // The config from the form: options left at their default, and emptied ones, are left out (an empty list of quick
  // actions is kept: no quick action; an empty list of folded sections too: nothing folded).
  _changed(ev) {
    ev.stopPropagation();
    const defaults = this._defaults();
    const out = { ...this._config };
    const value = { ...ev.detail.value };
    // Only patch the exposed fields, keeping shorthand zones and YAML-only options intact.
    this._zoneList().forEach((zone, i) => {
      const key = `zone_${i}`;
      const fields = value[key];
      delete value[key];
      if (!fields) return;
      for (const name of ["override_until", "override_active", "scheduled_temperature", "preheating_active", "frost_preset"]) {
        if ((fields[name] || undefined) === zone[name]) continue;
        if (Array.isArray(value.zones)) {
          const raw = value.zones[i];
          const updated = typeof raw === "string" ? { entity: raw } : { ...raw };
          if (fields[name]) updated[name] = fields[name];
          else delete updated[name];
          value.zones = [...value.zones];
          value.zones[i] = updated;
        } else if (fields[name]) value[name] = fields[name];
        else value[name] = null;
      }
    });
    // An option the form no longer sends (a list emptied) is left out too.
    const names = this._schema().filter((s) => s.type !== "expandable").flatMap((s) => (s.schema ? s.schema : [s]).map((x) => x.name));
    for (const k of names) if (!(k in value)) delete out[k];
    bannerChanged(value, out);
    for (const [k, v] of Object.entries(value)) {
      const empty = v === "" || v == null || (Array.isArray(v) && !v.length && k !== "actions" && k !== "collapsed");
      if (empty || JSON.stringify(v) === JSON.stringify(k === "collapsed" ? DEFAULT_COLLAPSED : defaults[k])) delete out[k];
      else out[k] = v;
    }
    const relang = lang(this._hass, this._config) !== lang(this._hass, out);
    this._config = out;
    if (relang) this._render();
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: out }, bubbles: true, composed: true }));
  }
}
