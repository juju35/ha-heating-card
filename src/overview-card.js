// ── Overview card ──────────────────────────────────────────────────────────────────────────────────────────────
// The heating of the whole home at a glance (what the overview of ha-climate-air-card showed of the thermostats, with
// the zones, pilot wire and schedules of this card): a summary (zones heating, average room temperature from the
// coldest to the warmest zone, average target, open windows, low batteries, pilot wire radiators per order), quick
// actions for every zone (comfort, eco, frost protection, away, off) confirmed at the top of the card, and the zones
// floor by floor, one tile each, with − and + for its target. A tap on a zone unfolds its full card under its row, the
// other tiles staying in place (or opens its more-info dialog), and a click elsewhere folds it back. Under four zones, the
// tiles say it all: no summary nor floors, the zones that heat first. One zone is the card itself.
import { esc, fmtNum, numOf, unavailable } from "./core.js";
import { svgIcon } from "./icons.js";
import { BOOST, HEAT, IDLE, PILOT_COLORS } from "./colors.js";
import { PILOT_ICONS, PILOT_ORDER, presetKey } from "./presets-pilot-wire.js";
import { BATTERY_LOW, CLIMATE_PRESET, CLIMATE_TARGET, CLIMATE_TURN_OFF } from "./feature-flags-timings.js";
import { areaIdOf, areaSensor, deviceName, nameOf, sharedDevices, zonesOf } from "./discovery.js";
import { ILLUSTRATIONS, art, variantOf } from "./illustrations.js";
import { FULL_STYLE, OVERVIEW_STYLE } from "./styles.js";
import { HeatingCard, HeatingMiniCard, isOutside, watchOutside } from "./cards.js";

export const OV_ORDERS = ["comfort", "eco", "frost", "away", "off"];
export const OV_DEFAULT_ACTIONS = ["comfort", "eco", "frost", "away"];
export const OV_ICONS = { comfort: "comfort", eco: "eco", frost: "frost", away: "away", off: "power" };
export const OV_COLORS = { ...PILOT_COLORS, away: "var(--purple-color, #926bc7)" };
// The presets a thermostat takes for each quick action, the first it offers wins ("none" is manual: back to its own
// target), and the orders a pilot wire radiator takes.
export const OV_PRESETS = { comfort: ["comfort", "home", "none"], eco: ["eco"], frost: ["frost", "away"], away: ["away", "frost", "eco"] };
export const OV_PILOT = { comfort: ["comfort"], eco: ["eco"], frost: ["frost"], away: ["frost", "eco"], off: ["off"] };
// Sorts of the zones within a floor; `area` keeps the order of the area registry.
export const OV_RANK = (m, alerts) => (alerts ? 0 : m.heating ? 1 : m.on ? 2 : m.online ? 3 : 4);
export const OV_SORTS = ["area", "name", "temperature", "state"];
export const OV_DETAILS = ["card", "more-info", "none"];
// After the confirmation closes, clicks on the card are ignored for this long: the second click of a double click on
// Confirm would otherwise land on the tile under it.
export const CONFIRM_GUARD = 400;
// From this many zones on, the summary and the floors are worth their room (`show_summary` and `group_by` have the last word).
export const OV_MANY = 4;
// A zone of `entities`: its thermostat or its pilot wire radiator, alone or with options of its own.
export const ovEntry = (e) => (typeof e === "string" ? { entity: e } : e && typeof e === "object" && e.entity ? e : null);
// The tiles keep their places this long after they moved or the card was touched: never under a finger about to tap again.
export const OV_STEADY_MS = 60000;
// Less for a new alert, which takes its place as soon as the card is left alone.
export const OV_URGENT_MS = 10000;
export const listOf = (v) => [].concat(v ?? []).filter((x) => x != null && x !== "");

// `fold`: the card folds on its header, which stays with its buttons. `true` folded, `false` unfolded, `auto` unfolded when
// something in it is `awake` as it is first drawn; then as it was left..
const ovFoldTaps = (card) =>
  card.addEventListener?.(
    "click",
    (ev) => {
      const button = ev.composedPath?.()[0]?.closest?.(".ovfold");
      if (!button || button.getRootNode() !== card.shadowRoot) return;
      ev.stopPropagation();
      card._folded = !card._folded;
      card.toggleAttribute("folded", card._folded);
      button.setAttribute("aria-expanded", String(!card._folded));
    },
    true,
  );
// The arrows of the mini cards (mdi:arrow-expand, mdi:arrow-collapse), and the chevron a page can ask for instead.
const OV_FOLD_OUT = "M10,21V19H6.41L10.91,14.5L9.5,13.09L5,17.59V14H3V21H10M14.5,10.91L19,6.41V10H21V3H14V5H17.59L13.09,9.5L14.5,10.91Z";
const OV_FOLD_IN = "M19.5,3.09L15,7.59V4H13V11H20V9H16.41L20.91,4.5L19.5,3.09M4,13V15H7.59L3.09,19.5L4.5,20.91L9,16.41V20H11V13H4Z";
// `label`: the title, escaped.
const ovFold = (card, many, awake, label) => {
  const { fold } = card._config;
  const folds = many && fold != null;
  if (folds) card._folded ??= fold === "auto" ? !awake : fold !== false;
  card.toggleAttribute?.("folded", !!folds && card._folded);
  return folds ? `<button class="ovfold" data-k="fold" aria-expanded="${!card._folded}" aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="out" d="${OV_FOLD_OUT}"/><path class="in" d="${OV_FOLD_IN}"/></svg><svg class="chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg></button>` : "";
};

export class HeatingOverviewCard extends HeatingMiniCard {
  // For the list of the visual editor: this card, whose options have no default written there.
  static tag = "heating-overview-card";
  static defaults = {};

  // The drawings a device of `entities` can have, for a page that lets them be chosen (see the editor).
  static pictures(asked) {
    return HeatingZonesEditor.pictures(asked);
  }

  // A page that builds this card for a room can pass its thermostats in `entities`.
  static get takesEntities() {
    return true;
  }

  static getConfigElement() {
    return document.createElement("heating-overview-card-editor");
  }

  constructor() {
    super();
    ovFoldTaps(this);
    // A tap elsewhere on the page closes the confirmation (as Cancel), the orders and the unfolded zone; Escape too.
    this._dismiss = watchOutside(
      (ev) => isOutside(this, ev),
      () => {
        if (this._confirm) this._closeConfirm();
        else if (this._opened || this._ordering) this._fold();
      },
    );
    const touched = () => {
      this._settled = Date.now();
    };
    for (const type of ["pointerdown", "pointermove", "keydown"]) this.addEventListener?.(type, touched, { capture: true, passive: true });
    this._onEscape = (ev) => {
      if (ev.key !== "Escape" || !this._confirm) return;
      ev.stopPropagation();
      this._closeConfirm();
    };
  }

  connectedCallback() {
    super.connectedCallback();
    this._dismiss.on();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._dismiss.off();
    window.removeEventListener?.("keydown", this._onEscape);
    // Left with the confirmation open: closed, as Cancel; the unfolded zone too.
    this._confirm = null;
    this._opened = null;
    this._ordering = false;
    this._places = null;
    clearTimeout(this._urgentTimer);
  }

  setConfig(config) {
    this._places = this._folded = null;
    super.setConfig(config);
  }

  getCardSize() {
    const n = this._zonesNow?.length || 1;
    if (n === 1) return 3;
    return 2 + (this._parts(n).summary ? 2 : 0) + Math.ceil(n / 2) * (this._config?.compact ? 1 : 2);
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6, rows: "auto" };
  }

  // What `n` zones show: the summary and the floors from OV_MANY on, unless the config says otherwise.
  _parts(n) {
    const { show_summary: summary, group_by: by } = this._config || {};
    return { summary: summary ?? n >= OV_MANY, floors: by ? by !== "none" : n >= OV_MANY };
  }

  // ── Zones: found (or `zones`), less `exclude`, plus `include`, kept by area and floor ──
  _zones() {
    const h = this._hass;
    const c = this._config;
    const ex = new Set(listOf(c.exclude));
    const floorOf = (area) => h.areas?.[area]?.floor_id ?? null;
    // Zones found (no `zones`, `entity` or `pilot_wire` given), whose sensors were not set by hand.
    const found = !(Array.isArray(c.zones) && c.zones.length) && !c.entity && !c.pilot_wire;
    let zones = zonesOf(h, c).map((z) => ({ ...z, area: z.area || areaIdOf(h, z.entity || z.pilot_wire[0]) }));
    // A home program can also look like a pilot wire select in manually configured zones.
    if (!found && c.program_entity) {
      zones = zones.filter((z) => {
        if (!z.pilot_wire.includes(c.program_entity)) return true;
        z.pilot_wire = z.pilot_wire.filter((id) => id !== c.program_entity);
        return z.entity || z.pilot_wire.length || z.temperature;
      });
    }
    if (ex.size) {
      zones = zones
        .map((z) => {
          const out = { ...z, pilot_wire: z.pilot_wire.filter((p) => !ex.has(p)) };
          // A zone whose thermostat is left out keeps its pilot wire radiators, with the area's room sensors.
          if (ex.has(z.entity)) {
            delete out.entity;
            if (z.area) {
              out.temperature ??= areaSensor(h, z.area, "temperature");
              out.humidity ??= areaSensor(h, z.area, "humidity");
            }
          }
          return out;
        })
        .filter((z) => z.entity || z.pilot_wire.length);
    }
    const own = (Array.isArray(c.entities) ? c.entities : []).map(ovEntry).filter(Boolean);
    for (const id of [...listOf(c.include), ...own.map((e) => e.entity)]) {
      if (id === c.program_entity || !h.states[id] || ex.has(id) || zones.some((z) => z.entity === id || z.pilot_wire.includes(id))) continue;
      const area = areaIdOf(h, id);
      const home = area && zones.find((z) => z.area === area);
      if (/^(select|switch)\./.test(id)) {
        if (home) home.pilot_wire = [...home.pilot_wire, id];
        else zones.push({ pilot_wire: [id], area, name: h.areas?.[area]?.name || nameOf(h, id), temperature: area ? areaSensor(h, area, "temperature") : undefined });
      } else if (home && !home.entity) {
        home.entity = id;
        // A found zone's room sensor stood in for a missing thermostat: the thermostat now reads its own room
        // temperature, a sensor set by hand winning over it (#49) only when it comes from `zones`.
        if (found) delete home.temperature;
      }
      else zones.push({ entity: id, pilot_wire: [], area, ...(home ? { name: nameOf(h, id) } : {}) });
    }
    // `entities`: these zones only, in this order, with what was found about each and the options given here.
    if (own.length) {
      const all = zones;
      zones = [];
      for (const { entity, hidden, ...more } of own) {
        const z = all.find((x) => x.entity === entity || x.pilot_wire.includes(entity));
        if (z && !hidden && !zones.some((x) => x.from === z)) zones.push({ ...z, ...more, from: z });
      }
    }
    const areas = listOf(c.areas);
    const floors = listOf(c.floors);
    const exAreas = listOf(c.exclude_areas);
    const exFloors = listOf(c.exclude_floors);
    const kept = zones
      .filter((z) => (!areas.length || areas.includes(z.area)) && !exAreas.includes(z.area))
      .filter((z) => (!floors.length || floors.includes(floorOf(z.area))) && !exFloors.includes(floorOf(z.area)));
    const shared = sharedDevices(h, kept.flatMap((z) => z.pilot_wire));
    const out = kept.map((z, i) => this._resolve(z, i, shared));
    // Meters no longer shown (a radiator left out, a registry change) are no longer asked for.
    const meters = new Set(out.flatMap((r) => Object.values(r.pilot_energy || {})));
    this._energyForget((s) => !meters.has(s));
    // The commands of the unfolded zone are the full card's, which acts on the zone selected.
    const open = this._opened ? out.findIndex((z) => this._keyOf(z) === this._opened) : -1;
    if (open < 0) this._opened = null;
    this._zone = Math.max(0, open);
    return out;
  }

  // What needs a look in a zone: an open window, a low battery, a device offline ([icon, text, entity, kind]).
  _alertsOf(m) {
    if (this._config.show_alerts === false) return [];
    const e = m.z.ent;
    const out = [];
    if (this._st(e.window)?.state === "on") out.push(["window", this._t("window_open"), e.window, "window"]);
    else if (m.windowUnknown) out.push(["help", this._t("window_check"), e.window, "window_check"]);
    const battery = numOf(this._st(e.battery));
    if (battery != null && battery <= BATTERY_LOW && !m.batteryAlert) out.push(["battery_low", `${this._t("battery_low")} · ${fmtNum(this._locale(), battery, 0)} %`, e.battery, "battery"]);
    if (m.batteryAlert) out.push(["battery_low", m.batteryAlert.text, m.batteryAlert.entity, "battery", m.batteryAlert.title]);
    if (!m.online) out.push(["offline", this._t("offline"), this._mainEntity(m.z), "offline"]);
    else if (m.offlineAlert) out.push(["offline", m.offlineAlert.text, m.offlineAlert.entity, "offline", m.offlineAlert.title]);
    return out;
  }

  // What a quick action does: the service calls for every zone that takes it (its thermostat's preset, or off; the
  // order of each pilot wire radiator), the zones already there, and the zones it cannot reach (a thermostat turned
  // off or offline, without such a preset).
  _plan(order, models) {
    const zones = [];
    const skipped = [];
    for (const m of models) {
      const z = m.z;
      const calls = [];
      let there = false;
      if (z.id && m.online) {
        const a = this._st(z.id).attributes;
        const f = a.supported_features || 0;
        if (order === "off") {
          if (!m.on) there = true;
          else if ((a.hvac_modes || []).includes("off")) calls.push(["climate", "set_hvac_mode", { entity_id: z.id, hvac_mode: "off" }]);
          else if (f & CLIMATE_TURN_OFF) calls.push(["climate", "turn_off", { entity_id: z.id }]);
        } else if (m.on && f & CLIMATE_PRESET) {
          const presets = a.preset_modes || [];
          const preset = order === "frost" && z.frost_preset
            ? presets.find((p) => p === z.frost_preset)
            : OV_PRESETS[order].map((k) => presets.find((p) => (k === "none" ? p === "none" : presetKey(p) === k))).find((p) => p != null);
          if (preset != null && preset === a.preset_mode) there = true;
          else if (preset != null) calls.push(["climate", "set_preset_mode", { entity_id: z.id, preset_mode: preset }]);
        }
      }
      for (const id of z.pilots) {
        const cur = this._pilotState(z, id);
        const want = cur && OV_PILOT[order].find((o) => this._pilotOptions(z, id).includes(o));
        if (!want) continue;
        if (want === cur) there = true;
        else {
          const call = this._pilotCall(z, id, want);
          if (call) calls.push(call);
        }
      }
      if (calls.length || there) zones.push({ m, calls });
      else skipped.push(m);
    }
    return { zones, skipped, calls: zones.flatMap((x) => x.calls) };
  }

  // ── Render ──
  _ids(zones) {
    const ids = super._ids(zones);
    if (this._config.program_entity) ids.push(this._config.program_entity);
    return ids;
  }

  _render(zones) {
    if (!zones.length) return this._empty();
    const c = this._config;
    const models = zones.map((z) => this._model(z));
    for (const m of models) m.alerts = this._alertsOf(m);
    // With `fold`, a lone zone keeps the header of the list: in a room of House Card, all the cards read alike.
    const lone = models.length === 1 && c.fold == null;
    const awake = models.some((m) => m.heating || m.alert || m.alerts.length);
    const chevron = ovFold(this, !lone, awake, esc(c.title || c.name || this._t("title")));
    const parts = this._parts(models.length);
    const summary = this._summary(models);
    const opened = this._opened ? models[this._zone] : null;
    const html = [];
    if (lone) html.push(this._lone(models[0], summary));
    else {
      const temps = models.filter((m) => m.cur != null);
      const avg = !parts.summary && temps.length ? `${this._t("ov_average")} ${this._temp(temps.reduce((x, m) => x + m.cur, 0) / temps.length)}` : "";
      this._orders = c.show_actions === false ? [] : listOf(c.actions ?? OV_DEFAULT_ACTIONS).filter((o) => OV_ORDERS.includes(o)).map((o) => [o, this._plan(o, models)]);
      this._chevron = chevron;
      const [m] = models;
      const sub = models.length > 1 ? [summary.sub, avg] : [m.z.name, m.cur != null ? this._temp(m.cur) : ""];
      html.push(this._header(c.title || c.name || this._t("title"), sub.filter(Boolean).join(" · "), summary, this._focus(models)));
      if (this._ordering && this._orders.length) html.push(this._actions());
    }
    if (opened && lone) html.push(this._panel(opened, lone));
    const program = c.program_entity && this._st(c.program_entity);
    if (program && !unavailable(program) && program.state) {
      html.push(`<div class="chips">${this._chip("calendar", `${this._t("ed_program_entity")} · ${program.state}`)}</div>`);
    }
    if (!lone) {
      if (parts.summary) html.push(this._stats(models));
      html.push(this._groups(models, parts.floors, opened));
    }
    const confirm = this._confirm && !lone ? this._confirmHtml(models) : "";
    const cls = `overview${confirm || this._timer ? " dialog-open" : ""}`;
    return `${this._styles(summary.color, `${opened ? FULL_STYLE : ""}${OVERVIEW_STYLE}`)}<ha-card class="${cls}">${html.join("")}${confirm}${this._timerHtml()}</ha-card>`;
  }

  // What tells a zone from the others, whatever its place.
  _keyOf(z) {
    return this._mainEntity(z) || z.name;
  }

  // The button of the orders for every zone, at the top right: the order every zone is on, else a house.
  _zoomButton() {
    const chevron = this._zonesNow?.length < 2 && this._config.fold == null ? "" : this._chevron || "";
    if (!this._orders?.length || this._zonesNow?.length < 2) return chevron;
    const now = this._orders.find(([, plan]) => plan.zones.length && !plan.calls.length)?.[0];
    const label = esc([this._t("ov_actions"), now && this._t(`p_${now}`)].filter(Boolean).join(" · "));
    return `<button class="zoom orders" data-action="orders" style="--ac:${now ? OV_COLORS[now] : "currentColor"}" title="${label}" aria-label="${label}" aria-expanded="${!!this._ordering}">${svgIcon(now ? OV_ICONS[now] : "home")}</button>${chevron}`;
  }

  // The target of a thermostat on its tile, a button on each side; nothing for a range, or a target set elsewhere.
  _tileStep(m, i) {
    const { z } = m;
    if (this._config.show_controls === false || !m.online || !z.id || m.range || !this._showTarget(m) || this._hidden(z, "target")) return "";
    if (!m.extTarget && !((this._st(z.id).attributes.supported_features || 0) & CLIMATE_TARGET)) return "";
    const btn = (dir, key, icon, off) => {
      const text = esc(`${this._t(key)} · ${z.name}`);
      return `<button class="round" data-action="temp" data-value="${dir}" data-zone="${i}" title="${text}" aria-label="${text}"${off ? " disabled" : ""}>${svgIcon(icon)}</button>`;
    };
    const sent = this._pending && [z.id, z.target_entity].includes(this._pending.entity);
    return `<div class="tstep">${btn("-1", "temp_down", "minus", m.target <= m.min)}<b class="${sent ? "pending" : ""}">${esc(`${fmtNum(this._locale(), m.target)}°`)}</b>${btn("1", "temp_up", "plus", m.target >= m.max)}</div>`;
  }

  // One zone: the header is its own, with its target; an alert takes the place of its state.
  _lone(m, summary) {
    const c = this._config;
    const { z } = m;
    const title = c.title || c.name || z.name;
    if (z.missing) return `${this._header(title, "", summary, m)}${this._zoneBody(m)}`;
    const alert = m.alerts[0];
    const sum = alert ? { ...summary, status: alert[1], color: "var(--hc-warn)", heating: false } : summary;
    const banner = this._illustrated();
    const temp = !banner && m.cur != null ? this._temp(m.cur) : "";
    const sub = [title !== z.name ? z.name : "", temp, alert ? m.status : m.radiatorHeat ? m.thermoStatus : "", m.pilot ? "" : m.presetText, m.fireSub].filter(Boolean).join(" · ");
    const label = esc([z.name, m.cur != null ? this._temp(m.cur) : "", sum.status].filter(Boolean).join(", "));
    const hit = c.detail === "none" ? "" : `<button class="ovhit" data-action="open" data-zone="0" aria-expanded="${!!this._opened}" aria-label="${label}" title="${esc(z.name)}"></button>`;
    const head = banner
      ? this._header(title, sub, sum, m)
      : `<div class="header" style="--hc-color:${sum.color}">${this._tileLook(m, this._zoneIconOf(m))}</div><div class="titles"><div class="trow"><div class="name">${esc(title)}</div>` +
        `<span class="st${sum.heating ? " heating" : ""}" title="${esc(sum.status)}" role="status"><span class="dot"></span><span class="stt">${esc(sum.status)}</span></span></div>` +
        `${sub ? `<div class="sub" title="${esc(sub)}">${esc(sub)}</div>` : ""}</div></div>`;
    // Unfolded, the full card has them.
    const step = this._opened ? "" : this._tileStep(m, 0);
    const more = this._opened ? "" : this._tileMore(m, alert ? 1 : 0);
    return `<div class="lone${banner ? "" : " bare"}" style="--zc:${m.color}"><div class="lhead">${head}${hit}</div>${step}</div>${more ? `<div class="tmore">${more}</div>` : ""}`;
  }

  // The full card of a zone, unfolded under the row of its tile: right after it in the order of the grid (`place`), which
  // fills the rest of the row with the next ones.
  _panel(m, lone, place) {
    const close = esc(this._t("ov_close"));
    const head = lone ? "" : `<div class="ovhead"><b>${esc(m.z.name)}</b><span class="st${m.heating ? " heating" : ""}"><span class="dot"></span><span class="stt">${esc(m.status)}</span></span></div>`;
    return `<div class="ovpanel${lone ? " alone" : ""}" style="--hc-color:${m.color}${place == null ? "" : `;order:${place}`}">${head}<button class="ovclose" data-action="fold" title="${close}" aria-label="${close}">${svgIcon("close")}</button>${this._zoneBody(m, lone && this._illustrated())}</div>`;
  }

  _stat(icon, color, label, value, sub, cls = "", title = "") {
    return (
      `<div class="stat${cls ? ` ${cls}` : ""}" style="--sc:${color}"${title ? ` title="${esc(title)}"` : ""}><div class="si">${svgIcon(icon)}</div>` +
      `<div class="sv"><small>${esc(label)}</small><b>${esc(value)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</div></div>`
    );
  }

  _count(icon, text, n, cls, attrs = "") {
    return `<span class="chip ${cls}"${attrs}>${svgIcon(icon)}<span>${esc(text)}</span><b>${esc(n)}</b></span>`;
  }

  _stats(models) {
    const loc = this._locale();
    const c = this._config;
    const heating = models.filter((m) => m.heating);
    const boost = heating.some((m) => m.boost);
    const stats = [
      this._stat("fire", heating.length ? (boost ? BOOST : HEAT) : IDLE, this._t("st_heating"), `${heating.length}/${models.length}`, heating.map((m) => m.z.name).join(", "), heating.length ? `heating${boost ? " boost" : ""}` : ""),
    ];
    const temps = models.filter((m) => m.cur != null);
    if (temps.length) {
      const avg = temps.reduce((s, m) => s + m.cur, 0) / temps.length;
      const lo = temps.reduce((a, b) => (b.cur < a.cur ? b : a));
      const hi = temps.reduce((a, b) => (b.cur > a.cur ? b : a));
      const many = temps.length > 1;
      const range = many ? `${fmtNum(loc, lo.cur)}–${fmtNum(loc, hi.cur)}°` : "";
      const title = many ? `${this._t("ov_coldest", { name: `${lo.z.name} (${this._temp(lo.cur)})` })} · ${this._t("ov_warmest", { name: `${hi.z.name} (${this._temp(hi.cur)})` })}` : "";
      stats.push(this._stat("thermometer", "var(--primary-color, #03a9f4)", this._t("ov_average"), this._temp(avg), range, "", title));
    }
    const targets = models.filter((m) => m.on && m.target != null);
    if (targets.length) {
      const avg = targets.reduce((s, m) => s + m.target, 0) / targets.length;
      const lo = Math.min(...targets.map((m) => m.target));
      const hi = Math.max(...targets.map((m) => m.target));
      stats.push(this._stat("target", HEAT, this._t("target"), this._temp(avg), lo !== hi ? `${fmtNum(loc, lo)}–${fmtNum(loc, hi)}°` : ""));
    }
    // Counts: open windows, low batteries, devices offline, then the pilot wire radiators per order.
    const counts = [];
    for (const [kind, icon, key] of [
      ["window", "window", "window_open"],
      ["window_check", "help", "window_check"],
      ["battery", "battery_low", "battery_low"],
      ["offline", "offline", "offline"],
    ]) {
      const hits = models.filter((m) => m.alerts.some((a) => a[3] === kind));
      if (!hits.length) continue;
      const one = hits.length === 1 ? hits[0].alerts.find((a) => a[3] === kind)[2] : "";
      const names = hits.map((m) => m.z.name).join(", ");
      const attrs = ` title="${esc(`${this._t(key)}: ${names}`)}"${one ? ` data-entity="${esc(one)}" role="button" tabindex="0"` : ""}`;
      counts.push(this._count(icon, this._t(key), hits.length, kind === "offline" ? "" : "warn", attrs));
    }
    if (c.show_pilot_wire !== false) {
      const per = new Map();
      for (const m of models) for (const id of m.z.pilots) {
        const mode = this._pilotState(m.z, id);
        if (mode) per.set(mode, (per.get(mode) || 0) + 1);
      }
      for (const mode of PILOT_ORDER.filter((o) => per.has(o))) {
        const n = per.get(mode);
        counts.push(this._count(PILOT_ICONS[mode], this._t(`p_${mode}`), n, "pw", ` style="--pc:${PILOT_COLORS[mode]}" title="${esc(`${this._t("pilot_wire")} · ${this._t(`p_${mode}`)}: ${n}`)}"`));
      }
    }
    // The pilot wire radiators' energy today in the whole home, and its cost with `price`.
    // A meter given to radiators of several zones is counted once.
    const home = c.show_pilot_wire !== false ? this._energySum(models.flatMap((m) => m.z.pilots.map((p) => m.z.pilot_energy?.[p]))) : null;
    if (home != null) counts.push(this._count("energy", this._t("energy_today"), this._energyText(home), "nrg", ` title="${esc(this._t("ov_energy"))}"`));
    return `<div class="stats">${stats.join("")}</div>${counts.length ? `<div class="counts">${counts.join("")}</div>` : ""}`;
  }

  _actions() {
    const label = this._t("ov_actions");
    const buttons = this._orders.map(([o, plan]) => {
      // Every zone it reaches already there: shown as the home's current order.
      const done = plan.zones.length > 0 && !plan.calls.length;
      const text = this._t(`p_${o}`);
      return `<button class="act${done ? " on" : ""}" data-action="order" data-value="${o}" style="--ac:${OV_COLORS[o]}" title="${esc(`${label} · ${text}`)}" aria-pressed="${done}"${plan.calls.length ? "" : " disabled"}>${svgIcon(OV_ICONS[o])}<span class="al2">${esc(text)}</span></button>`;
    });
    return `<div class="actions" role="group" aria-label="${esc(label)}"><span class="al">${esc(label)}</span>${buttons.join("")}</div>`;
  }

  // The zones by floor (in the floor registry's level order, the areas without floor last), or all together.
  _groups(models, floored, opened) {
    const c = this._config;
    const h = this._hass;
    const sort = OV_SORTS.includes(c.sort) ? c.sort : models.length < OV_MANY && !c.entities?.length ? "state" : "area";
    const sorted = models.map((m, i) => ({ m, i }));
    if (sort === "name") sorted.sort((a, b) => a.m.z.name.localeCompare(b.m.z.name, this._locale()));
    else if (sort === "temperature") sorted.sort((a, b) => (a.m.cur ?? Number.POSITIVE_INFINITY) - (b.m.cur ?? Number.POSITIVE_INFINITY));
    else if (sort === "state") sorted.sort((a, b) => OV_RANK(a.m, a.m.alerts.length) - OV_RANK(b.m, b.m.alerts.length));
    const { order, big } = this._steady(sorted, sort === "state");
    const floors = h.floors || {};
    const floorOf = (m) => {
      const f = h.areas?.[m.z.area]?.floor_id;
      return f && floors[f] ? f : null;
    };
    const byFloor = floored && order.some((x) => floorOf(x.m));
    let groups = [[null, order]];
    if (byFloor) {
      const ids = [...new Set(order.map((x) => floorOf(x.m)))];
      const level = (f) => (f == null ? Number.POSITIVE_INFINITY : Number(floors[f].level ?? 0));
      ids.sort((a, b) => level(a) - level(b) || String(floors[a]?.name ?? "").localeCompare(String(floors[b]?.name ?? "")));
      groups = ids.map((f) => [f, order.filter((x) => floorOf(x.m) === f)]);
    }
    const cols = Number(c.columns) > 0 ? Math.min(6, Math.round(Number(c.columns))) : 0;
    const few = !cols && !c.compact && models.length < OV_MANY;
    const whole = few && !byFloor && models.length % 2 ? (order.find((x) => this._keyOf(x.m.z) === big) || order.at(-1)).m : null;
    if (whole) whole.whole = true;
    const tilesCls = ["tiles", c.compact ? "compact" : "", cols ? "fixed" : few ? "few" : ""].filter(Boolean).join(" ");
    const html = groups
      .map(([f, items]) => {
        const title = byFloor ? this._groupTitle(f == null ? this._t("ov_other") : floors[f].name, items.map((x) => x.m)) : "";
        const at = opened ? items.findIndex((x) => x.m === opened) : -1;
        const unfolded = at < 0 ? "" : this._panel(opened, false, at);
        return `<div class="group">${title}<div class="${tilesCls}"${cols ? ` style="--cols:${cols}"` : ""}>${items.map((x, place) => this._tile(x.m, x.i, place)).join("")}${unfolded}</div></div>`;
      })
      .join("");
    return `<div class="groups">${html}</div>`;
  }

  // The zones in the order they had, and the one on a row of its own, for a while after a move or a touch, and as long as
  // one is unfolded. Then, or when a zone comes or goes, the ones worked out from their states.
  _steady(sorted, byState) {
    const now = Date.now();
    const by = new Map(sorted.map((x) => [this._keyOf(x.m.z), x]));
    const keys = [...by.keys()];
    const old = this._places;
    clearTimeout(this._urgentTimer);
    const urgent = byState ? keys.filter((k) => by.get(k).m.alerts.length) : [];
    const news = !!old && urgent.some((k) => !old.urgent.includes(k));
    const left = this._settled + (news ? OV_URGENT_MS : OV_STEADY_MS) - now;
    if (old && old.keys.length === keys.length && old.keys.every((k) => by.has(k)) && (this._opened || left > 0)) {
      if (news && !this._opened && this.isConnected) this._urgentTimer = setTimeout(() => this._refresh(), left);
      return { order: by.size === sorted.length ? old.keys.map((k) => by.get(k)) : sorted, big: old.big };
    }
    const hot = sorted.find((x) => x.m.heating);
    const big = hot ? this._keyOf(hot.m.z) : null;
    if (old && (keys.join() !== old.keys.join() || big !== old.big)) this._settled = now;
    this._places = { keys, big, urgent };
    return { order: sorted, big };
  }

  // A floor's heading: its name, then how many of its zones heat and its average room temperature.
  _groupTitle(name, models) {
    const temps = models.filter((m) => m.cur != null);
    const heating = models.filter((m) => m.heating).length;
    const avg = temps.length ? this._temp(temps.reduce((s, m) => s + m.cur, 0) / temps.length) : "";
    const meta = [heating ? `${svgIcon("fire")}<span>${heating}</span>` : "", avg ? `<span>${esc(avg)}</span>` : ""].filter(Boolean).join(" · ");
    return `<div class="gtitle">${svgIcon("home")}<span>${esc(name)}</span>${meta ? `<span class="gmeta" style="--gc:${HEAT}">${meta}</span>` : ""}</div>`;
  }

  _tile(m, i, place) {
    const z = m.z;
    const c = this._config;
    const loc = this._locale();
    const comfort = !!m.pilotHeat;
    const cls = [
      "tile",
      m.on ? "on" : "",
      m.heating ? "heating" : "",
      m.heating || comfort ? "active" : "",
      m.heating && m.boost ? "boost" : "",
      m.pilot ? `pw-${m.pilot}` : "",
      m.online ? "" : "na",
      m.alerts.length ? "alert" : "",
      this._opened && this._opened === this._keyOf(z) ? "sel" : "",
      m.whole ? "whole" : "",
    ].filter(Boolean);
    const icon = this._zoneIconOf(m);
    const step = c.compact ? "" : this._tileStep(m, i);
    const temp = m.cur != null ? `<b>${esc(this._temp(m.cur))}</b>` : "";
    const target = this._showTarget(m) && !step ? `<small>→ ${esc(m.range ? this._targetText(m) : `${fmtNum(loc, m.target)}°`)}</small>` : "";
    const status = [m.status, m.presetText && !m.pilot ? m.presetText : ""].filter(Boolean).join(" · ");
    const heat = cls.includes("active") ? '<svg class="heat" viewBox="0 0 30 44" aria-hidden="true"><path d="M6 40q-2.5-3 0-6t0-6"/><path d="M15 40q-2.5-3 0-6t0-6"/><path d="M24 40q-2.5-3 0-6t0-6"/></svg>' : "";
    const open = c.detail !== "none";
    // The button of the zone lies under its − and +: a button holds no other.
    const label = `${z.name}: ${[m.cur != null ? this._temp(m.cur) : "", m.scheduledText && this._targetText(m), status, m.shedText, m.targetNotice, m.scheduledText, m.preheatingText, m.overrideText, ...m.alerts.map((a) => a[1])].filter(Boolean).join(", ")}`;
    return (
      `<div class="${cls.join(" ")}" style="--zc:${m.color};order:${place}"${open ? "" : ` role="group" aria-label="${esc(label)}"`}>${heat}` +
      `${open ? `<button class="ovhit" data-action="open" data-zone="${i}" aria-label="${esc(label)}"${c.detail === "more-info" ? "" : ` aria-expanded="${cls.includes("sel")}"`}></button>` : ""}` +
      `${this._tileLook(m, icon)}${c.compact && m.alerts.length ? '<span class="adot"></span>' : ""}</div>` +
      `<span class="sdot${m.alerts.length ? " warn" : m.online && (m.on || m.heating) ? " on" : ""}" aria-hidden="true"></span>` +
      `<div class="tname">${esc(z.name)}</div><div class="ttemp${m.scheduledText ? " compare" : ""}">${temp}${target}</div><div class="tsub">${esc(status)}</div>` +
      `${step}<div class="tmore">${this._tileMore(m)}</div></div>`
    );
  }

  _zoneIconOf(m) {
    return this._zoneIcon(m, m.heating ? "fire" : m.pilot ? PILOT_ICONS[m.pilot] : m.on ? "radiator" : "radiator_off");
  }

  // What needs a look in a zone (but the alerts said elsewhere), then its radiators, its notices, its energy and its schedule.
  _tileMore(m, from = 0) {
    const { z } = m;
    const c = this._config;
    const more = m.alerts.slice(from).map(([ic, text, entity, , title]) => this._chip(ic, text, "warn", entity, title));
    // The pilot wire radiators of a zone, each in the color of its order (a zone's only radiator already sets its state).
    if (c.show_pilot_wire !== false && z.pilots.length && (z.id || z.pilots.length > 1)) {
      const icons = z.pilots.map((id) => {
        const mode = this._pilotState(z, id);
        const watts = this._pilotPower(z, id);
        const text = `${deviceName(this._hass, id) || this._label(id)}: ${mode ? this._t(`p_${mode}`) : this._t("st_unavailable")}${watts ? ` · ${watts}` : ""}`;
        return `<span style="--pc:${mode ? PILOT_COLORS[mode] : IDLE}" title="${esc(text)}">${svgIcon(mode ? PILOT_ICONS[mode] : "radiator_off")}</span>`;
      });
      more.push(`<span class="tline">${svgIcon("pilot")}<span class="pws">${icons.join("")}</span></span>`);
    }
    // Compact tiles hide the status row. Keep native preheating visible there too.
    const preheat = m.preheatingText || (c.compact && m.nativePreheat ? m.status : "");
    const shed = m.shedText || (c.compact && m.suspended ? m.status : "");
    for (const [icon, text] of [["suspended", shed], ["target", m.targetNotice], ["calendar", m.scheduledText], ["radiator", preheat], ["timer", m.overrideText]]) {
      if (text) more.push(`<span class="tline notice">${svgIcon(icon)}<span>${esc(text)}</span></span>`);
    }
    // The zone's radiators' energy today, beside their orders.
    const kwh = c.show_pilot_wire !== false ? this._zoneEnergy(z) : null;
    if (kwh != null) more.push(`<span class="tline" title="${esc(`${this._t("ov_energy")} · ${this._kwh(kwh)}`)}">${svgIcon("energy")}<span>${esc(this._kwh(kwh))}</span></span>`);
    if (c.show_schedule !== false && z.schedule) {
      const s = this._scheduleState(z.schedule);
      more.push(`<span class="tline" title="${esc(`${this._t("schedule")} · ${s.text}`)}">${svgIcon("calendar")}<span>${esc(s.text)}</span></span>`);
    }
    return more.join("");
  }

  // The zone's own device drawn small (wall thermostat, radiator or valve, with its animations), as the tiles of the
  // climate-air overview; a zone with its own `icon`, or not found, keeps the round state icon.
  _tileLook(m, icon) {
    const z = m.z;
    if (z.icon || z.missing || !(z.id || z.pilots.length)) return `<div class="tbadge">${z.icon ? `<ha-icon icon="${esc(z.icon)}"></ha-icon>` : svgIcon(icon)}`;
    const cls = ["picture", m.on ? "running" : "", m.heating ? "active" : "", m.boost ? "boost" : "", m.pilot ? `pw-${m.pilot}` : ""];
    if (m.pilotHeat) cls.push("active");
    const variant = variantOf(this._hass, z.id, z.illustration);
    return `<div class="tbadge tpic"><div class="${cls.filter(Boolean).join(" ")}" style="--hc-color:${m.color}">${art(variant, m, `${this._uid}-t${z.index}`)}</div>`;
  }

  _confirmHtml(models) {
    const o = this._confirm.order;
    const plan = this._plan(o, models);
    const text = this._t(`p_${o}`);
    const names = plan.zones.map((x) => x.m.z.name).join(", ");
    const skipped = plan.skipped.map((m) => m.z.name).join(", ");
    return (
      `<div class="backdrop" data-action="confirm_backdrop"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="hc-ov-${this._uid}" style="--ac:${OV_COLORS[o]}">` +
      `<div class="msg" id="hc-ov-${this._uid}">${svgIcon(OV_ICONS[o])}<span>${esc(this._t("ov_confirm", { mode: text }))}</span></div>` +
      `<div class="mzones">${esc(names)}</div>${skipped ? `<div class="mskip">${esc(this._t("ov_skipped", { list: skipped }))}</div>` : ""}` +
      `<div class="modal-actions"><button class="btn" data-action="confirm_cancel">${esc(this._t("ov_cancel"))}</button>` +
      `<button class="btn primary" data-action="confirm_ok">${svgIcon(OV_ICONS[o])}<span>${esc(this._t("ov_apply"))}</span></button></div></div></div>`
    );
  }

  // ── Actions ──
  _onClick(ev) {
    const path = ev.composedPath();
    const el = path.find((n) => n.dataset && (n.dataset.action || n.dataset.entity));
    if (!this._confirm && Date.now() - (this._confirmClosed || 0) < CONFIRM_GUARD) return ev.stopPropagation();
    if (this._confirm) {
      ev.stopPropagation();
      const action = el?.dataset.action;
      if (action === "confirm_ok") this._applyOrder(this._confirm.order);
      if (action === "confirm_ok" || action === "confirm_cancel" || (action === "confirm_backdrop" && path[0] === el)) this._closeConfirm();
      return;
    }
    if (el?.dataset.action === "order" && !el.disabled) {
      ev.stopPropagation();
      return this._openConfirm(el.dataset.value, ev.detail === 0);
    }
    if (el?.dataset.action === "orders") {
      ev.stopPropagation();
      this._ordering = !this._ordering;
      return this._refresh();
    }
    if (el?.dataset.action === "fold") {
      ev.stopPropagation();
      return this._fold(ev.detail === 0);
    }
    if (el?.dataset.action === "open") {
      ev.stopPropagation();
      const z = this._zonesNow?.[Number(el.dataset.zone)];
      if (!z) return;
      if (this._config.detail === "more-info") {
        const id = this._mainEntity(z);
        if (id) this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: id }, bubbles: true, composed: true }));
        return;
      }
      const key = this._keyOf(z);
      if (this._opened === key) return this._fold();
      this._opened = key;
      this._refresh();
      // The page only goes down, for a panel under its end.
      const panel = this.shadowRoot.querySelector(".ovpanel");
      if (panel?.getBoundingClientRect?.().bottom > window.innerHeight) panel.scrollIntoView({ block: "nearest", behavior: this._config.animations === false ? "auto" : "smooth" });
      return;
    }
    return super._onClick(ev);
  }

  // The unfolded zone and the orders closed; from the keyboard, the focus goes back to the zone.
  _fold(keyboard) {
    const zone = this._zone;
    this._opened = null;
    this._ordering = false;
    this._refresh();
    if (keyboard) this.shadowRoot.querySelector(`.ovhit[data-zone="${zone}"]`)?.focus({ preventScroll: true });
  }

  _onKey(ev) {
    if (ev.key === "Escape" && !this._timer && !this._confirm && (this._opened || this._ordering)) {
      ev.stopPropagation();
      return this._fold(true);
    }
    return super._onKey(ev);
  }

  // Opened from the keyboard (Enter / Space: no click count), the focus goes to Confirm.
  _openConfirm(order, keyboard) {
    this._confirm = { order };
    window.addEventListener?.("keydown", this._onEscape);
    this._refresh();
    if (keyboard) this.shadowRoot.querySelector('.modal [data-action="confirm_ok"]')?.focus({ preventScroll: true });
  }

  _closeConfirm() {
    this._confirm = null;
    this._ordering = false;
    this._confirmClosed = Date.now();
    window.removeEventListener?.("keydown", this._onEscape);
    this._refresh();
  }

  // Sends the calls of a quick action, with the states of the moment.
  _applyOrder(order) {
    const models = (this._zonesNow || []).map((z) => this._model(z));
    for (const call of this._plan(order, models).calls) this._call(...call);
  }

  // ── For the list of the visual editor: the zones, each by its thermostat or its first radiator ──
  // Worked out once for an update: the list asks for them at each of its rows.
  _listedZones() {
    if (this._listed?.hass !== this._hass || this._listed.config !== this._config) this._listed = { hass: this._hass, config: this._config, zones: this._zones() };
    return this._listed.zones;
  }

  _found() {
    return this._listedZones().map((z) => this._mainEntity(z)).filter(Boolean);
  }

  _collect() {
    return this._found().map((entity) => ({ conf: { entity } }));
  }

  _sort() {
    return this._config.sort || "area";
  }

  _item(conf) {
    const z = this._listedZones().find((x) => x.id === conf.entity || x.pilots.includes(conf.entity)) || this._resolve({ entity: conf.entity, pilot_wire: [] }, 0);
    const m = this._model({ ...z, ...conf, index: `e${z.index}` });
    const look = variantOf(this._hass, z.id, conf.illustration);
    return { model: { ...m, on: true, heating: true }, fullName: z.name, kindName: this._t(`ill_${look}`), pic: this._drawn({ ...m, on: true, heating: true }, look) };
  }

  _drawn(m, look) {
    return `<div class="picture running" style="--hc-color:${HEAT}">${art(look, m, `${this._uid}-${look}`)}</div>`;
  }

  // The nine drawings, to choose from.
  _choices(item) {
    return ILLUSTRATIONS.map((value) => ({ option: "illustration", value, label: this._t(`ill_${value}`), art: this._drawn(item.model, value) }));
  }
}
