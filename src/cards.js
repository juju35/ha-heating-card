// ── Cards ──────────────────────────────────────────────────────────────────────────────────────────────────────
import { esc, fmtNum, humanize, intlLocale, kwhOf, lang, numOf, priceOf, t, unavailable } from "./core.js";
import { svgIcon } from "./icons.js";
import { BOOST, HEAT, IDLE, MODE_COLORS, MODE_ICONS, PILOT_COLORS } from "./colors.js";
import { COMFORT_TAGS, PILOT_ICONS, PILOT_ORDER, pilotMode, presetIcon, presetKey, presetWord } from "./presets-pilot-wire.js";
import { BATTERY_LOW, CLIMATE_FAN_MODE, ENERGY_RETRY, ENERGY_TTL, LEVEL_WAIT, CLIMATE_PRESET, CLIMATE_RANGE, CLIMATE_SWING, CLIMATE_SWING_HORIZONTAL, CLIMATE_TARGET, CLIMATE_TARGET_HUMIDITY, CLIMATE_TURN_OFF, TEMP_DEBOUNCE, TEMP_SETTLE } from "./feature-flags-timings.js";
import { AGUA_IOT, BOILERS, FIRES, FUEL_LOW, PRESSURE_LOW, ROLES, STOVE_STEPS, areaName, deviceEntities, deviceName, deviceOf, isFanOnly, nameOf, pilotEnergyOf, pilotPowerOf, roleFor, sharedDevices, roleOf, stateCount, stovePhase, switchInfo, NO_WATCH, watchOf, zonesOf } from "./discovery.js";
import { SCHEDULES, chauffageKey, chauffageThermostat, fetchWeek, isPlan, isScheduler, ownWeek, weekNow } from "./schedules.js";
import { FIRE_LIT, FIRE_TTL, RELOAD_BELOW, burnt, fireSessions, inUnit, loadsOf, seasonStart, statRows, sweepDate, sweepDue, tzDayStart } from "./fires.js";
import { art, variantOf } from "./illustrations.js";
import { BANNER_LEVELS, BRAND_LOGOS, bannerScene, bannerTheme, fitScene } from "./illustrated-header.js";
import { BANNER_STYLE, BASE_STYLE, FULL_STYLE, MINI_STYLE, textWidth } from "./styles.js";
import { listOf } from "./overview-card.js";
import { STRINGS } from "./i18n/strings.js";
import { fitRoom, roomBackdrop, roomTypeOf } from "./room-scene.js";

// A heat demand on (`heating_entity`): a binary sensor or a switch on, a sensor reading heating / true / 1.
const DEMAND_ON = ["on", "heating", "heat", "true", "1", "yes", "open"];
// An `info` chip's icon, from its entity's device class.
const infoIcon = (st) => {
  const dc = st.attributes?.device_class;
  if (dc === "temperature") return "thermometer";
  if (dc === "humidity" || dc === "moisture") return "humidity";
  if (dc === "battery") return "battery";
  if (dc === "power" || dc === "energy") return "flash";
  if (dc === "connectivity") return "monitor";
  if (st.entity_id.startsWith("climate.")) return "radiator";
  return "gauge";
};

// The more-info view a reading asks for: the one of a sensor starts with its graph, the one of a climate or number entity
// with its controls, so its history is asked for (nothing there to change by mistake).
const viewOf = (id) => (/^(climate|number|input_number)\./.test(id) ? ' data-view="history"' : "");

const underlyingClimates = (h, id) => {
  const ids = h.states[id]?.attributes?.vtherm_over_climate?.underlying_entities;
  return ids ? listOf(ids).filter((e) => typeof e === "string" && e.startsWith("climate.")) : [];
};

export const DEFAULT_COLLAPSED = ["schedule"];
// Sections folded at first whatever `collapsed` lists (an existing configuration keeps them folded); `expanded` unfolds them.
export const ALWAYS_COLLAPSED = ["season"];
// The durations a timed preset offers by default (#62), in minutes: `timed_preset_durations` replaces them.
export const TIMED_DURATIONS = [15, 30, 60, 120, 180];
export const DIALOG_TAGS = new Set(["HA-MORE-INFO-DIALOG", "HA-DIALOG", "DIALOG"]);
export const isOutside = (card, ev) => {
  const path = ev.composedPath();
  return !path.includes(card) && !path.some((n) => DIALOG_TAGS.has(n.tagName));
};

// "A click elsewhere" is caught on the pointer, not only on the click event: on iOS (Safari and the companion app) a
// tap on something that is not clickable (the background, an empty spot, a card with no action) sends no click to the
// page. It counts when the press and the release are both outside the card (a slider dragged out of the card does not
// fold it), and a scroll does not count (the browser cancels the pointer). Keyboard clicks still go through the click
// event. `tap(ev)` (a press and a release at the same spot) is for the tests.
export const watchOutside = (isOut, handler) => {
  let downOutside = false;
  const onDown = (ev) => {
    downOutside = isOut(ev);
  };
  const onUp = (ev) => {
    if (downOutside && isOut(ev)) handler(ev);
    downOutside = false;
  };
  const onClick = (ev) => {
    if (ev.detail === 0 && isOut(ev)) handler(ev);
  };
  return {
    on() {
      document.addEventListener("pointerdown", onDown, true);
      document.addEventListener("pointerup", onUp, true);
      document.addEventListener("click", onClick, true);
    },
    tap(ev) {
      onDown(ev);
      onUp(ev);
    },
    off() {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("pointerup", onUp, true);
      document.removeEventListener("click", onClick, true);
    },
  };
};
// A state update patches the card in place instead of rewriting its shadow root. A rewrite replaced <ha-card> and
// every <ha-icon>, whose own shadow DOM Home Assistant renders a microtask later: the status pill's measurement
// forced a layout in between, with the card collapsed to its border, which shortened the page and moved its scroll
// position (the dashboard jumped on every sensor change); it also restarted the illustration's animations.
// `morph(root, html)` turns `root`'s children into `html`, keeping every node that is still there (same tag at the
// same place, or the same `data-key` among its siblings) and updating its attributes and text.
export const patchAttrs = (cur, next) => {
  // A custom element may style its own host (an inline style the markup never gives): that one stays.
  const own = cur.localName.includes("-") ? "style" : "";
  for (const { name } of [...cur.attributes]) if (!next.hasAttribute(name) && name !== own) cur.removeAttribute(name);
  for (const { name, value } of next.attributes) if (cur.getAttribute(name) !== value) cur.setAttribute(name, value);
};
export const keyOf = (n) => (n.nodeType === 1 ? n.getAttribute("data-key") : null);
// Nodes the card does not render itself stay where they are, untouched: card-mod's <card-mod> element (its styles),
// inserted into the shadow root after the card has drawn (#107). Neither matched to the card's markup nor trimmed.
export const FOREIGN_TAGS = new Set(["card-mod"]);
export const foreignNode = (n) => n.nodeType === 1 && FOREIGN_TAGS.has(n.localName);
export const patchChildren = (cur, next) => {
  const all = [...cur.childNodes];
  const old = all.filter((n) => !foreignNode(n));
  // With a foreign node among them, positions count the card's own nodes only, and a node added at the end goes
  // before the foreign ones, which keep the last place (card-mod's styles after the card's own).
  const at =
    old.length === all.length
      ? (i) => cur.childNodes[i] ?? null
      : (i) => {
          const own = [...cur.childNodes].filter((n) => !foreignNode(n));
          return own[i] ?? (own.length ? own[own.length - 1].nextSibling : cur.firstChild);
        };
  const fresh = [...next.childNodes];
  const byKey = new Map();
  for (const o of old) {
    const k = keyOf(o);
    if (k !== null && !byKey.has(k)) byKey.set(k, o);
  }
  const used = new Set();
  fresh.forEach((n, i) => {
    const k = keyOf(n);
    let o = k !== null ? byKey.get(k) : old[i];
    if (!o || o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || used.has(o) || (k === null && keyOf(o) !== null)) o = null;
    const ref = at(i);
    if (!o) {
      cur.insertBefore(n, ref);
      return;
    }
    used.add(o);
    if (o !== ref) cur.insertBefore(o, ref);
    if (n.nodeType !== 1) {
      if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue;
      return;
    }
    patchAttrs(o, n);
    // A custom element given no children (<ha-icon>) keeps those it draws itself.
    if (n.firstChild || !o.localName.includes("-")) patchChildren(o, n);
    // A dropdown the user changed no longer follows its options' attributes: selected as a fresh one would be.
    if (o.localName === "select") {
      const at = [...o.options].findIndex((x) => x.hasAttribute("selected"));
      o.selectedIndex = at < 0 ? 0 : at;
    }
  });
  let kept = 0;
  for (const n of [...cur.childNodes]) if (!foreignNode(n) && ++kept > fresh.length) cur.removeChild(n);
};
export const morph = (root, html) => {
  // No DOM to patch (the unit tests' stand-ins): written at once.
  if (!root.childNodes) {
    root.innerHTML = html;
    return;
  }
  const tpl = document.createElement("template");
  tpl.innerHTML = html;
  patchChildren(root, tpl.content);
};
// Safari (macOS and iOS, the companion app included) has no scroll anchoring: when a card above the visible part of
// the page changes height, everything under it moves and the page seems to scroll by itself. Chrome and Firefox keep
// what is on screen in place (`overflow-anchor`); there the card leaves it to the browser.
export const nativeAnchoring = () => !!globalThis.CSS?.supports?.("overflow-anchor", "auto");
// The element that scrolls the card: its nearest scrolling ancestor across shadow roots, else the page.
export const scrollerOf = (el) => {
  for (let n = el.parentNode || el.host; n; n = n.parentNode || n.host) {
    if (n.nodeType !== 1) continue;
    if (n === document.body || n === document.documentElement) break;
    const s = getComputedStyle(n);
    if (/(auto|scroll|overlay)/.test(s.overflowY) && n.scrollHeight > n.clientHeight) return n;
  }
  return document.scrollingElement || document.documentElement;
};
// The rows already made up for in this frame, by scroller: two cards side by side share a grid row, and grow with it
// together; the page is moved once.
export const ANCHORED = new Map();
// The radiators' energy today, per meter and shared by every card (as SCHEDULES): { day, at, ttl, kwh, base, pending,
// cards }, `cards` being the cards that show it, told when an answer comes.
export const ENERGY = new Map();
// Today's date where Home Assistant is (its time zone, the recorder's calendar day), else the browser's.
export const dayKey = (hass, at = Date.now()) => {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: hass?.config?.time_zone || undefined, year: "numeric", month: "2-digit", day: "2-digit" }).format(at);
  } catch {
    return new Date(at).toDateString();
  }
};
// Two energies that draw the same (both unknown, or within a thousandth of a Wh).
export const sameEnergy = (a, b) => (a == null || b == null ? (a ?? null) === (b ?? null) : Math.abs(a - b) < 1e-6);
// What identifies the focused control across a render (its tag and data attributes).
export const focusKey = (el) => {
  const data = [...(el?.attributes || [])].filter((a) => a.name.startsWith("data-")).map((a) => [a.name, a.value]);
  return data.length ? { tag: el.localName, data } : null;
};
// The longest a press holds the updates back (a long press included).
export const PRESS_HOLD = 1500;
export let UID = 0;

export class HeatingCard extends HTMLElement {
  static getConfigElement() {
    return document.createElement("heating-card-editor");
  }

  static getStubConfig() {
    return {};
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._uid = ++UID;
    this._zone = 0;
    // No rewrite of the card between a press and its click: Home Assistant updates the card several times a second,
    // and a rewrite under the pointer replaces the element pressed, so that the click lands on the card itself and
    // does nothing. The update held back is drawn once released: by the click (registered before the card's own
    // handler, which renders at once), else right after the release.
    // A release the page never reports (the finger lifted over a dialog or outside the window, a gesture iOS takes
    // over) does not hold the updates back for good: PRESS_HOLD at most.
    this._onPress = () => {
      this._byPointer = true;
      this._pressing = true;
      window.addEventListener("pointerup", this._onPressEnd, true);
      window.addEventListener("pointercancel", this._onPressEnd, true);
      clearTimeout(this._pressTimer);
      this._pressTimer = setTimeout(this._onPressEnd, PRESS_HOLD);
    };
    this._onPressEnd = () => {
      clearTimeout(this._pressTimer);
      window.removeEventListener("pointerup", this._onPressEnd, true);
      window.removeEventListener("pointercancel", this._onPressEnd, true);
      setTimeout(() => {
        this._pressing = false;
        if (this._dirty) this._update();
      }, 0);
    };
    this._onPressClick = (ev) => {
      if (ev.detail === 0) this._byPointer = false;
      this._pressing = false;
    };
    this.shadowRoot.addEventListener("pointerdown", this._onPress);
    this.shadowRoot.addEventListener("click", this._onPressClick);
    // From the keyboard, the focus is kept across rewrites (with the pointer it would draw the focus ring).
    this.shadowRoot.addEventListener("keydown", () => {
      this._byPointer = false;
    });
    this.shadowRoot.addEventListener("click", (ev) => this._onClick(ev));
    this.shadowRoot.addEventListener("change", (ev) => this._onChange(ev));
    this.shadowRoot.addEventListener("keydown", (ev) => this._onKey(ev));
    // A dropdown closed with Escape fires no `change`: the updates held back while it had the focus are drawn when
    // the focus leaves it (deferred, so the focus has settled).
    this.shadowRoot.addEventListener("focusout", (ev) => {
      if (ev.target?.tagName === "SELECT") setTimeout(() => this._update(), 0);
    });
    // A tap elsewhere on the page folds the sections back to their defaults (as in ha-carburants-france).
    this._outside = watchOutside(
      (ev) => isOutside(this, ev),
      () => {
        // The timed preset popup closes too (as Cancel).
        if (!this._toggled?.size && !this._timer) return;
        this._toggled = new Map();
        this._timer = null;
        this._refresh();
      },
    );
  }

  connectedCallback() {
    this._gone = false;
    this._outside.on();
    // Back on the page after leaving it: rendered again in its default state.
    if (this._hass && this._config) this._refresh();
    if (!this._fitObserver && typeof ResizeObserver === "function")
      this._fitObserver = new ResizeObserver(() => {
        this._fitPill();
        this._anchor();
      });
    this._box = null;
    this._fitObserver?.observe(this);
    document.fonts?.ready?.then(() => this._fitPill());
    // The "now" line and the next change of the schedule move on their own: redrawn every minute while the card is on
    // the page and shows a schedule (no other card is rebuilt, nor its animations restarted, for nothing).
    clearInterval(this._tick);
    this._tick = setInterval(() => {
      const folded = this._setZoom && !this._zoomed; // a mini card in its compact view draws no schedule
      if (!folded && this._config?.show_schedule !== false && this._zonesNow?.some((z) => z.schedule)) this._refresh();
      this._energyTick();
    }, 60000);
  }

  // A pill on a line of its own leaves it for a moment to be measured: the card keeps the height it had before the
  // drawing meanwhile, or a page scrolled to its end would move up.
  _fitPill() {
    const { style } = this;
    if (style) style.minHeight = `${this._fitHeight || 0}px`;
    this._measurePill();
    if (!style) return;
    style.minHeight = "";
    this._fitHeight = this.offsetHeight;
  }

  // The banner's status pill, measured after each render and on a new width (in every language): it sits on the
  // title's row, right after the title, only when the whole title and the pill's whole label fit there; otherwise it
  // takes a line of its own under the subtitle (.below), the title whole on its row (cut only when it does not fit
  // alone) and the subtitle on one line. When the three lines do not fit in the banner above the ground strip, or
  // the label does not fit its line, the pill shows its dot alone (.dot-only): beside the title when the whole title
  // leaves it room, else under the subtitle.
  _measurePill() {
    for (const t of this.shadowRoot?.querySelectorAll?.(".htext .titles, .header .titles") || []) {
      const row = t.querySelector(".trow");
      const chips = row ? [...row.querySelectorAll(":scope > .st")] : [];
      if (!chips[0]?.getBoundingClientRect) continue;
      t.classList.remove("below", "dot-only");
      const name = row.querySelector(".name");
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
      const outer = (c) => c.getBoundingClientRect().width + (parseFloat(getComputedStyle(c).marginLeft) || 0) + (parseFloat(getComputedStyle(c).marginRight) || 0);
      const others = [...row.children].filter((c) => c !== name && !chips.includes(c) && c.getClientRects().length);
      const room = row.getBoundingClientRect().width - others.reduce((w, c) => w + outer(c) + gap, 0);
      const title = name && getComputedStyle(name).display !== "none" ? textWidth(name) + gap : 0;
      const pills = () => chips.reduce((w, c) => w + c.getBoundingClientRect().width, gap * (chips.length - 1));
      if (title + pills() <= room) continue;
      t.classList.add("below");
      const banner = t.closest(".banner") || t;
      const ground = banner.querySelector(".bground");
      const floor = ground ? ground.getBoundingClientRect().top : banner.getBoundingClientRect().bottom;
      const box = t.getBoundingClientRect();
      // Whole: the label not cut and the pill not past the title block (into the picture).
      const whole = chips.every((c) => {
        const tx = c.querySelector(".stt");
        return (!tx || tx.scrollWidth <= tx.clientWidth + 0.5) && c.getBoundingClientRect().right <= box.right + 0.5;
      });
      if (whole && box.bottom <= floor + 0.5 && box.top >= banner.getBoundingClientRect().top - 0.5) continue;
      t.classList.add("dot-only");
      if (title + pills() <= room) t.classList.remove("below");
    }
    // Moved to the right over the room (a narrow card), the thermometer clears it too.
    const moved = this.shadowRoot?.querySelector?.(".bthermo");
    const over = moved?.getBoundingClientRect && !["none", "matrix(1, 0, 0, 1, 0, 0)"].includes(getComputedStyle(moved).transform);
    fitRoom(this.shadowRoot);
    fitScene(this.shadowRoot, `.htext :is(.name, .sub, .bst)${over ? ", .bfront :is(.bcur, .btgt)" : ""}`, 0.9);
  }

  // Scroll anchoring where the browser has none (Safari): the card's height changed (a state update, a section folded,
  // the compact view back) while its top was above the visible part of the page, so what is on screen, under it, was
  // pushed or pulled: the page is scrolled by the same amount, before the frame is painted (a ResizeObserver runs after
  // layout), and stays still. A card that starts on screen moves nothing above it: nothing to do.
  _anchor() {
    const r = this.getBoundingClientRect?.();
    if (!r) return;
    const sc = scrollerOf(this);
    const page = sc === document.scrollingElement || sc === document.documentElement;
    const view = page ? 0 : sc.getBoundingClientRect().top;
    const prev = this._box;
    this._box = { top: r.top - view + sc.scrollTop, height: r.height };
    if (!prev || Math.abs(r.height - prev.height) < 0.5 || nativeAnchoring()) return;
    if (r.top - view >= -0.5) return;
    // Once per grid row (same top and bottom on the page) and frame.
    const key = `${Math.round(prev.top)}:${Math.round(prev.top + prev.height)}`;
    let done = ANCHORED.get(sc);
    if (!done) {
      ANCHORED.set(sc, (done = new Set()));
      requestAnimationFrame(() => ANCHORED.delete(sc));
    }
    if (done.has(key)) return;
    done.add(key);
    sc.scrollTop += r.height - prev.height;
  }

  disconnectedCallback() {
    this._fitObserver?.disconnect();
    this._pressing = this._dirty = false;
    clearTimeout(this._pressTimer);
    window.removeEventListener("pointerup", this._onPressEnd, true);
    window.removeEventListener("pointercancel", this._onPressEnd, true);
    this._outside.off();
    // Left (another dashboard view, a conditional card hidden): the sections fold back to their defaults, a popup
    // closes (as Cancel).
    this._toggled = new Map();
    this._timer = null;
    clearInterval(this._tick);
    clearTimeout(this._overrideTimer);
    // No energy asked for, nor drawn, while off the page; asked again once back.
    this._gone = true;
    this._energyForget();
    clearTimeout(this._tempTimer);
    clearTimeout(this._settleTimer);
    for (const b of this._levelBusy?.values() || []) clearTimeout(b.timer);
    this._levelBusy = null;
    // Detached mid-debounce (dashboard edit, zoom): the pending target is sent now instead of being lost.
    const p = this._pending;
    if (p && !p.sent && this._hass) this._sendTarget(p);
    this._pending = null;
  }

  setConfig(config) {
    if (!config) throw new Error("Invalid configuration");
    this._config = {
      show_title: true,
      show_subtitle: true,
      show_controls: true,
      show_presets: true,
      show_options: true,
      show_sensors: true,
      show_alerts: true,
      show_pilot_wire: true,
      show_schedule: true,
      show_fires: true,
      ...config,
    };
    // A display edit or reordered zones must not discard a tap during debounce.
    const p = this._pending;
    if (p && !this._zones().some((z) => z.entity === p.climate && (p.helper ? z.target_entity === p.entity : !z.target_entity))) {
      this._cancelTarget();
    }
    this.toggleAttribute?.("hide-title", config.show_title === false);
    this.toggleAttribute?.("hide-subtitle", config.show_subtitle === false);
    this._sig = null;
    // The meters of the former configuration are no longer asked for (those still shown come back at the render).
    this._energyForget();
    this._update();
  }

  set hass(hass) {
    this._hass = hass;
    const pending = this._pending;
    if (pending?.helper && !this._extTarget({ target_entity: pending.entity })) {
      this._cancelTarget();
    }
    this._settle();
    this._update();
  }

  get hass() {
    return this._hass;
  }

  getCardSize() {
    return 7;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6 };
  }

  _t(key, vars) {
    return t(this._hass, this._config, key, vars);
  }

  _locale() {
    return intlLocale(this._hass, this._config);
  }

  _st(id) {
    return id ? this._hass.states[id] : undefined;
  }

  // A refused call (out of range, unavailable) is reported by Home Assistant's own toast: resolves to whether it went
  // through, never an unhandled rejection.
  _call(domain, service, data) {
    return Promise.resolve(this._hass.callService(domain, service, data)).then(
      () => true,
      () => false,
    );
  }

  _unit() {
    return this._hass.config?.unit_system?.temperature || "°C";
  }

  _temp(v, digits = 1) {
    return `${fmtNum(this._locale(), v, digits)} ${this._unit()}`;
  }

  // ── Zones ──
  // VTherm can change its underlying climates on a state push alone. Compare IDs by value so an equivalent
  // array does not invalidate the cache. The name, which can follow an entity's
  // friendly_name, is worked out again each time (cheap).
  _zones() {
    const h = this._hass;
    const key = [this._config, h.entities, h.devices, h.areas, h.floors, stateCount(h.states), lang(h, this._config)];
    let c = this._zoneCache;
    if (!c || key.some((v, i) => v !== c.key[i]) ||
        c.zones.some(([, r]) => underlyingClimates(h, r.id).join(",") !== r.underlyingKey)) {
      const zones = zonesOf(h, this._config);
      const shared = sharedDevices(h, zones.flatMap((z) => z.pilot_wire));
      c = this._zoneCache = { key, zones: zones.map((z, i) => [z, this._resolve(z, i, shared)]) };
      // Meters no longer shown (a radiator removed, a registry change) are no longer asked for.
      const keep = new Set(c.zones.flatMap(([, r]) => Object.values(r.pilot_energy || {})));
      this._energyForget((s) => !keep.has(s));
    }
    // Several Scheduler switches acting on a found zone: the one enabled now, else the first (chosen at each update,
    // the zones being kept while the entities do not change).
    const pick = (z, r) => z.schedulers?.find((s) => h.states[s]?.state === "on") || r.schedule;
    return c.zones.map(([z, r]) => ({ ...r, name: this._zoneName(z, r.id, r.pilots), schedule: pick(z, r) }));
  }

  _zoneName(z, id, pilots) {
    const hass = this._hass;
    return z.name || (id ? areaName(hass, id) || nameOf(hass, id) : pilots[0] ? areaName(hass, pilots[0]) || nameOf(hass, pilots[0]) : "") || this._t("zone");
  }

  // A zone with its entities found: the thermostat's device roles (overridable with `entities`), the zone's own
  // temperature / humidity / window sensors winning, and its pilot wire radiators.
  // `shared`: the devices holding several of the card's radiators (sharedDevices), whose sensors are not given to them.
  _resolve(z, index, shared = sharedDevices(this._hass, z.pilot_wire)) {
    const hass = this._hass;
    const id = z.entity && hass.states[z.entity] ? z.entity : null;
    const ent = { main: id };
    const over = z.entities || {};
    // A stove's, a boiler's or a heated floor's own roles are looked for only on that device.
    const variant = id ? variantOf(hass, id, z.illustration) : null;
    for (const role of Object.keys(ROLES)) {
      if (!roleFor(role, variant)) ent[role] = over[role];
      else ent[role] = over[role] || (id ? roleOf(hass, id, role) : undefined);
    }
    // The zone's devices to watch (battery, connection), found beside its thermostat; `entities: battery:` given as a
    // list or as a binary sensor, and `entities: connectivity:`, replace what is found.
    let watch = id ? watchOf(hass, id) : NO_WATCH;
    const given = (v) => [].concat(v || []).filter((x) => typeof x === "string" && hass.states[x]);
    if (Array.isArray(over.battery) || String(over.battery || "").startsWith("binary_sensor.")) {
      watch = { ...watch, battery: given(over.battery) };
      ent.battery = id ? roleOf(hass, id, "battery") : undefined;
      if (watch.battery.includes(ent.battery)) ent.battery = undefined;
    }
    if (over.connectivity) watch = { ...watch, connectivity: given(over.connectivity) };
    if (z.temperature) ent.indoor_temp = z.temperature;
    // A room temperature sensor set by hand (`temperature`, or `entities: indoor_temp:`) is read before the
    // thermostat's own `current_temperature` (#49): a towel rail or a valve often reads a few degrees off.
    const ownTemp = !!(z.temperature || over.indoor_temp);
    if (z.humidity) ent.humidity = z.humidity;
    if (z.window) ent.window = z.window;
    const pilots = z.pilot_wire.filter((p) => hass.states[p]);
    const missing = (z.entity && !id) || (!z.entity && z.pilot_wire.length && !pilots.length);
    const used = new Set(Object.values(ent).filter(Boolean));
    // Keep the thermostat's own options. On underlying devices expose only visible controls.
    const hidden = new Set(listOf(this._config.exclude));
    const under = underlyingClimates(hass, id);
    const primary = deviceOf(hass, id);
    const devices = new Set([primary, ...under.map((e) => deviceOf(hass, e))].filter(Boolean));
    const switches = [...devices].flatMap((d) => deviceEntities(hass, d))
      .filter((e) => e.device_id === primary || (!e.hidden && !e.entity_category))
      .map((e) => e.entity_id)
      .filter((s) => s.startsWith("switch.") && !used.has(s) && !pilots.includes(s) && !hidden.has(s));
    const name = this._zoneName(z, id, pilots);
    // A radiator's power sensor: the one given, else the one of its own device (a pilot wire module that meters, #69),
    // so that it reads its draw and heats while it draws power without any configuration; none is found for a device
    // holding several of the card's radiators (whose radiator it meters cannot be told).
    const own = (p) => !shared.has(deviceOf(hass, p));
    const pilot_power = { ...(z.pilot_power || {}) };
    for (const p of pilots) {
      if (pilot_power[p] || !own(p)) continue;
      const found = pilotPowerOf(hass, p);
      if (found && found !== ent.power) pilot_power[p] = found;
    }
    // Its energy meter likewise (`energy`, else its device's), for its energy today.
    const pilot_energy = { ...(z.pilot_energy || {}) };
    for (const p of pilots) if (!pilot_energy[p] && own(p)) pilot_energy[p] = pilotEnergyOf(hass, p);
    return { ...z, index, id, ent, ownTemp, watch, pilots, pilot_power, pilot_energy, switches, underlyingKey: under.join(","), name, missing, schedule: z.schedule && hass.states[z.schedule] ? z.schedule : null };
  }

  // Every entity the card shows, for the render signature.
  _ids(zones) {
    return zones.flatMap((z) => [z.id, ...Object.values(z.ent), ...(z.watch || NO_WATCH).battery, ...(z.watch || NO_WATCH).connectivity, ...(z.watch || NO_WATCH).devices.flatMap((d) => d.entities), ...z.pilots, ...z.pilots.map((p) => z.pilot_power?.[p]), ...z.pilots.map((p) => z.pilot_energy?.[p]), ...z.switches, z.schedule, ...(z.schedulers || []), z.target_entity, z.override_until, z.override_active, z.scheduled_temperature, z.preheating_active, z.heating_entity, z.shed_entity, z.power_entity, ...listOf(z.info).map((x) => (typeof x === "object" ? x.entity : x))]).filter(Boolean);
  }

  // ── Render loop: only when something shown changed (Home Assistant replaces a state object when it changes) ──
  _update() {
    if (!this._hass || !this._config) return;
    // Held back under a press (see the constructor): drawn once released.
    if (this._pressing) {
      this._dirty = true;
      return;
    }
    this._dirty = false;
    const zones = this._zones();
    const h = this._hass;
    const ids = this._ids(zones);
    const sig = [h.config?.time_zone, h.locale?.time_format, lang(h, this._config), h.entities, h.areas, h.floors, h.themes?.darkMode, this._unit(), this._zoomed, this._zone, this._pending, this._toggled, this._weekVersion, ...ids.map((id) => h.states[id])];
    if (this._sig && sig.length === this._sig.length && sig.every((v, i) => v === this._sig[i])) return;
    this._zonesNow = zones;
    for (const z of zones) if (z.schedule) this._loadWeek(z.schedule);
    const active = this.shadowRoot.activeElement;
    // A dropdown that has the focus (an open preset list) is not rebuilt under the finger: the signature is not
    // kept, so the update held back is drawn once the focus leaves it (focusout).
    if (active?.tagName === "SELECT") return;
    // Kept across the rewrite for the keyboard only (with the pointer it would draw the focus ring).
    const key = this._byPointer ? null : focusKey(active);
    let html;
    try {
      this._nextOverride = null;
      html = this._render(zones);
    } catch (err) {
      // A state the card cannot draw: the signature is not kept, so the next update tries again instead of the card
      // staying frozen on what it showed before; reported once.
      this._sig = null;
      if (!this._renderError) console.error("heating-card:", err);
      this._renderError = true;
      return;
    }
    this._renderError = false;
    const asked = !this._sig;
    this._sig = sig;
    clearTimeout(this._overrideTimer);
    if (!this._gone && this._nextOverride) {
      this._overrideTimer = setTimeout(() => this._refresh(), Math.min(2147483647, Math.max(0, this._nextOverride - Date.now())));
    }
    // Drawn the same (a state that changed in something the card does not show): nothing to write, nor to measure again.
    if (!asked && html === this._html) return;
    this._html = html;
    morph(this.shadowRoot, html);
    this._fitPill();
    // A new <ha-card> (first render) shows its content once Home Assistant has rendered it, a microtask later: the
    // pill measured before (on an empty card) is measured again then, before the frame is painted.
    const card = this.shadowRoot.querySelector("ha-card");
    if (card && card !== this._fitCard) {
      this._fitCard = card;
      card.updateComplete?.then?.(() => this._fitPill());
    }
    if (key && !this.shadowRoot.activeElement) [...this.shadowRoot.querySelectorAll(key.tag)].find((n) => key.data.every(([k, v]) => n.getAttribute(k) === v))?.focus({ preventScroll: true });
  }

  _refresh() {
    this._sig = null;
    this._update();
  }

  // Fetched once per state object of the schedule and shared by every card; the week already known stays shown while
  // a newer one loads.
  _loadWeek(id) {
    const st = this._st(id);
    // A Scheduler component switch or a Schedule Creator plan carries its week in its attributes: nothing to fetch.
    if (isScheduler(st) || isPlan(st)) return;
    const key = `${st?.last_updated || st?.last_changed || st?.state}${chauffageThermostat(this._hass, id) ? `|${chauffageKey(this._hass)}` : ""}`;
    const kept = SCHEDULES.get(id);
    if (kept?.key === key) {
      if (kept.loading) kept.waiting.add(this);
      return;
    }
    const plan = this._hass.states["select.chauffage_schedule"]?.state;
    const entry = { key, plan, week: kept?.week, loading: true, waiting: new Set([this]) };
    SCHEDULES.set(id, entry);
    if (typeof this._hass.callWS !== "function") {
      entry.week = null;
      entry.loading = false;
      return;
    }
    fetchWeek(this._hass, id).then((week) => {
      // Chauffage is asked again every few minutes: one failure keeps the week known, in the same active schedule.
      entry.week = week || (kept?.plan === plan && chauffageThermostat(this._hass, id) ? kept?.week : null) || null;
      entry.loading = false;
      for (const card of entry.waiting) {
        card._weekVersion = (card._weekVersion || 0) + 1;
        card._update();
      }
      entry.waiting.clear();
    });
  }

  // ── Zone model (from ha-climate-air-card's thermostat model) ──
  _target(st) {
    const p = this._pending;
    if (p?.entity === st.entity_id && p.data.temperature != null) return p.data.temperature;
    return st.attributes.temperature == null ? null : Number(st.attributes.temperature);
  }

  // A low / high range (heat_cool, auto) when the entity sets one instead of a single target.
  _range(st) {
    const a = st.attributes;
    const f = a.supported_features || 0;
    if (!(f & CLIMATE_RANGE) || a.target_temp_low == null || a.target_temp_high == null) return null;
    if (f & CLIMATE_TARGET && a.temperature != null) return null;
    const p = this._pending;
    if (p?.entity === st.entity_id && p.data.target_temp_low != null) return { low: p.data.target_temp_low, high: p.data.target_temp_high };
    return { low: Number(a.target_temp_low), high: Number(a.target_temp_high) };
  }

  // A control hidden by `hide_controls` (the card's or the zone's): power, modes, presets, target, timer, options,
  // schedule — those an external regulation drives.
  _hidden(z, key) {
    return listOf(this._config.hide_controls).includes(key) || listOf(z?.hide_controls).includes(key);
  }

  // The zone's comfort target from `target_entity` (an input_number or a number): its value (or the one being sent),
  // its bounds and its step; null without one, or while it does not read.
  _extTarget(z) {
    const st = z.target_entity ? this._st(z.target_entity) : null;
    if (unavailable(st) || !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(String(st.state).trim())) return null;
    const v = Number(st.state);
    if (!Number.isFinite(v)) return null;
    const a = st.attributes || {};
    const p = this._pending;
    const value = p?.entity === z.target_entity && p.data.temperature != null ? p.data.temperature : v;
    return { entity: z.target_entity, value, min: Number(a.min ?? 7), max: Number(a.max ?? 35), step: Number(a.step) || (this._unit() === "°F" ? 1 : 0.5) };
  }

  // `power_entity` (#113): what the zone's own meter says. { on, text, id }, `on` null when it says nothing for now: the
  // sensor does not read, or its reading is older than `power_max_age` (then told with its age, `old`).
  _zonePower(z) {
    const st = z.power_entity ? this._st(z.power_entity) : null;
    const w = numOf(st);
    if (w == null) return null;
    const unit = st.attributes.unit_of_measurement || "W";
    const watts = w * ({ kW: 1000, MW: 1e6, mW: 1e-3 }[unit] ?? 1);
    const text = `${fmtNum(this._locale(), w, 1)} ${unit}`;
    const max = Number(z.power_max_age) * 1000;
    const at = Date.parse(st.last_reported || st.last_updated || st.last_changed);
    if (max > 0 && Number.isFinite(at)) {
      const age = Date.now() - at;
      // Drawn again when the reading gets too old, then as its age goes on
      const next = age > max ? Date.now() + 60000 : at + max + 1000;
      this._nextOverride = Math.min(this._nextOverride ?? next, next);
      if (age > max) return { on: null, old: true, id: z.power_entity, text: this._t("power_old", { p: text, time: this._minutes(Math.max(1, Math.round(age / 60000))) }) };
    }
    return { on: watts > Number(z.power_threshold ?? this._config.power_threshold ?? 5), id: z.power_entity, text };
  }

  _model(z) {
    const m = { z, chips: [], online: true };
    const c = this._config;
    const num = (id) => numOf(this._st(id));
    const fmt = (id) => {
      const st = this._st(id);
      const v = numOf(st);
      if (v == null) return null;
      const unit = st.attributes.unit_of_measurement || "";
      return `${fmtNum(this._locale(), v, unit === "%" ? 0 : 1)}${unit ? ` ${unit}` : ""}`;
    };
    m.humidity = num(z.ent.humidity);
    // `shed_entity` (#110): the zone's supply suspended by load shedding. Only `on` says so.
    const shed = !!z.shed_entity && this._st(z.shed_entity)?.state === "on";
    if (z.id) {
      const st = this._st(z.id);
      const a = st.attributes;
      m.online = !unavailable(st);
      m.mode = st.state;
      // A Versatile Thermostat paused by its auto start/stop (#40) reports `off` but stays in service: it restarts on
      // its own, so the zone keeps its target and preset and reads *Paused*, as an idle zone, not *Off*.
      m.paused = m.online && st.state === "off" && autoStopped(a);
      m.on = m.online && (st.state !== "off" || m.paused);
      // An external regulation (#81): the comfort target read from (and set on) a helper, never the thermostat's own
      // technical setpoint (a valve opened at 30 °C, closed at 7 °C).
      const ext = this._extTarget(z);
      m.extTarget = ext;
      m.range = z.target_entity ? null : this._range(st);
      m.target = z.target_entity ? (ext?.value ?? null) : m.range ? null : this._target(st);
      if (z.target_entity && !ext) {
        m.targetNotice = `${this._t("target")} · ${this._t("st_unavailable")}`;
        m.chips.push(this._chip("target", m.targetNotice, "notice"));
      }
      // The room temperature: the sensor set by hand while it reads, else the thermostat's, else the one found.
      m.cur = (z.ownTemp ? num(z.ent.indoor_temp) : null) ?? (a.current_temperature != null ? Number(a.current_temperature) : num(z.ent.indoor_temp));
      m.curId = this._tempEntity(z, a, num(z.ent.indoor_temp));
      if (m.humidity == null && a.current_humidity != null) m.humidity = Number(a.current_humidity);
      m.valve = num(z.ent.valve);
      // `heating_from: temperature`: a thermostat that never says it heats (an Aqara W600 over Matter reads `idle` with
      // the room 3 °C under its target, others `off`) heats while its room is below its target, in heat mode.
      const guess = z.heating_from === "temperature" && m.on && !m.paused && m.cur != null && m.target != null && ["heat", "auto"].includes(m.mode);
      const action = guess && (!a.hvac_action || a.hvac_action === "idle" || a.hvac_action === "off") ? (m.cur < m.target ? "heating" : "idle") : a.hvac_action;
      m.action = action;
      const variant = variantOf(this._hass, z.id, z.illustration);
      if (FIRES.has(variant)) m.stove = this._stoveModel(z, a, fmt);
      if (BOILERS.has(variant)) m.boiler = this._boilerModel(z, a, fmt);
      if (variant === "floor") m.floorTemp = fmt(z.ent.floor_temp) || (a.floor_temperature != null ? this._temp(Number(a.floor_temperature)) : null);
      const phase = m.stove?.phase;
      // Whether it heats right now: what the entity says it does, else a stove's phase, else whether its valve is open.
      // `hvac_action: off` in heat mode (Versatile Thermostat with no heat demand, #75) means it does not heat: only a
      // stove's phase or a boiler's burner, read from their own sensors, still say otherwise; never the mode alone.
      const fromDevice = phase ? phase === "burning" || phase === "ignition" : m.boiler?.burner != null ? m.boiler.burner : null;
      m.heating =
        m.on &&
        (action && action !== "off"
          ? ["heating", "preheating"].includes(action)
          : action === "off"
            ? fromDevice === true
            : fromDevice != null
              ? fromDevice
              : m.valve != null
                ? m.valve > 0
                : m.mode === "heat");
      // Deduced: from the mode alone, or from the temperatures (`heating_from`). Nothing says that it heats.
      let deduced = guess && a.hvac_action !== action ? !(m.valve > 0) : !action && fromDevice == null && m.valve == null;
      // `heating_entity`: the heat demand of the zone, from the regulation (a binary sensor, an input_boolean…),
      // instead of what the thermostat says.
      const demand = z.heating_entity ? this._st(z.heating_entity) : null;
      if (demand && !unavailable(demand)) {
        m.heating = m.on && DEMAND_ON.includes(String(demand.state).toLowerCase());
        deduced = false;
      }
      // `airing_first` (#110): its window open, a zone whose heating is only deduced is airing, not heating.
      m.airing = !!c.airing_first && m.online && m.heating && deduced && this._st(z.ent.window)?.state === "on";
      // Its supply suspended, a zone that asks for heat does not get it; a fire or a burner seen lit does heat.
      m.suspended = shed && m.heating && fromDevice !== true;
      if (m.airing || m.suspended) m.heating = false;
      // A dedicated meter says it, whatever is asked for (#113): it draws power, it heats, its supply said suspended or not;
      // it draws none, it does not, unless a fire or a burner is seen lit. An old reading says neither.
      m.power = this._zonePower(z);
      const read = m.online ? (m.power?.on ?? null) : null;
      const measured = read === false && m.heating && fromDevice === true ? null : read;
      if (measured) m.suspended = false;
      if (measured !== null) m.airing = false;
      const contradicts = measured !== null && measured !== m.heating;
      if (contradicts) m.heating = measured;
      if (m.stove && !phase) m.stove.phase = !m.on ? "off" : m.heating ? "burning" : "standby";
      m.preset = m.on && a.preset_mode && a.preset_mode !== "none" ? a.preset_mode : "";
      m.boost = presetKey(m.preset) === "boost";
      // A boost's time left, when the integration says it (towel rails, Heatzy, Atlantic, Netatmo…), in minutes.
      const left = m.boost ? Number(a.boost_remaining_time ?? a.boost_remaining ?? a.boost_time_left ?? a.remaining_boost_time ?? Number.NaN) : Number.NaN;
      m.boostLeft = Number.isFinite(left) && left > 0 ? left : null;
      // Versatile Thermostat's timed preset (#62): a preset for a while, its own preset back afterwards (kept over a
      // restart by VTherm itself). The card offers it where the integration has the action.
      m.vtherm = this._hass.entities?.[z.id]?.platform === "versatile_thermostat" && !!this._hass.services?.versatile_thermostat?.set_timed_preset;
      const tp = a.timed_preset_manager ?? a.specific_states?.timed_preset_manager;
      m.timed = m.vtherm && tp?.is_active ? { preset: tp.preset, left: Number(tp.remaining_time_min) || 0, back: tp.original_preset } : null;
      m.color = !m.online || (!m.on && !measured) || m.suspended ? IDLE : m.boost && m.heating ? BOOST : m.heating ? HEAT : MODE_COLORS[m.paused ? "heat" : m.mode] || HEAT;
      m.status = !m.online
        ? this._t("st_unavailable")
        : !m.on
          ? this._t("st_off")
          : m.paused
            ? this._t("st_paused")
            : action
            ? // `hvac_action: off` while its mode is not off (Versatile Thermostat at its setpoint, #77) means it
              // rests, not that it is switched off: *Idle*, *Off* being kept for `hvac_mode: off`; *Heating* while a
              // boiler's burner fires all the same.
              this._actionLabel(z.id, action === "off" ? (m.heating ? "heating" : "idle") : action)
            : this._t(m.heating ? "st_heating" : "st_idle");
      if (demand && !unavailable(demand) && m.online && m.on && !m.paused) m.status = this._t(m.heating ? "st_heating" : "st_idle");
      if (contradicts) m.status = this._t(measured ? "st_heating" : "st_idle");
      if (m.airing) m.status = this._t("st_airing");
      if (m.suspended) {
        // The window's own alert says that it is open; without the alerts, the status does.
        m.status = [this._t("st_suspended"), m.airing && c.show_alerts === false ? m.status : ""].filter(Boolean).join(" · ");
        m.airing = false;
      }
      const min = ext ? ext.min : Number(a.min_temp ?? 7);
      const max = ext ? ext.max : Number(a.max_temp ?? 35);
      m.min = min;
      m.max = max;
      const set = m.range ? m.range.high : m.target;
      m.level = m.on && set != null ? (set - min) / (max - min || 1) : 0;
      m.display = m.on ? (m.range ? `${fmtNum(this._locale(), m.range.low, 0)}-${fmtNum(this._locale(), m.range.high, 0)}` : m.target != null ? `${fmtNum(this._locale(), m.target)}°` : "--") : "";
      // A thermostat in heat mode that offers presets but has none on is set by hand (not on its schedule, `auto`): *Manual*, like the other presets (#52), so
      // its header keeps the same lines as a zone on a preset.
      const presets = (a.preset_modes || []).filter((p) => p && p !== "none");
      m.manual = m.on && m.mode === "heat" && !m.preset && !m.paused && presets.length > 0;
      m.presetText = m.preset ? this._presetLabel(z.id, m.preset) : m.manual ? this._t("p_manual") : "";
      // A stove says its phase (ignition, burning, cooling down…) rather than heating or idle.
      if (m.stove && m.online && phase && !m.suspended) m.status = this._t(`ph_${phase}`);
      if (m.boostLeft != null && m.online && m.on) m.status = `${m.status} · ${this._t("boost_left", { time: this._minutes(m.boostLeft) })}`;
      else if (m.timed && m.online && m.on) m.status = `${m.status} · ${this._t("boost_left", { time: this._minutes(m.timed.left) })}`;
      // A zone with a thermostat and pilot wire radiators also heats while one of its radiators draws more than
      // `power_threshold` (a radiator without a power sensor never says it heats): *Heating · Radiator*, the
      // thermostat's own state kept apart for the subtitle.
      if (m.online && !m.heating && z.pilots.some((id) => this._pilotDraws(z, id))) {
        m.heating = true;
        m.airing = false;
        m.suspended = false;
        m.radiatorHeat = true;
        m.pilotHeat = true;
        m.thermoStatus = m.status;
        m.color = HEAT;
        m.status = `${this._t("st_heating")} · ${this._t("ill_radiator")}`;
      }
    } else if (!z.pilots.length) {
      // A zone of room sensors only (#60): no thermostat nor radiator, so it is online while one of its sensors
      // reads (offline only when all are unavailable), and never on nor heating: neutral color, *Sensors only*.
      m.sensorsOnly = true;
      m.online = this._sensors(z).some((id) => !unavailable(this._st(id)));
      m.on = false;
      m.heating = false;
      m.cur = num(z.ent.indoor_temp);
      m.curId = z.ent.indoor_temp;
      m.color = IDLE;
      m.status = this._t(m.online ? "st_sensors" : "st_unavailable");
      // A wood stove or a fireplace with no thermostat, drawn as a stove (`illustration: stove`) with its flue sensor:
      // it burns while its flue is above `fire_lit`.
      const flue = this._st(z.ent.flue_gas);
      if (z.illustration === "stove" && numOf(flue) != null) {
        m.fireplace = true;
        m.heating = numOf(flue) > inUnit(Number(c.fire_lit ?? FIRE_LIT), flue.attributes.unit_of_measurement);
        m.on = m.heating;
        m.color = m.heating ? HEAT : IDLE;
        m.status = this._t(m.heating ? "ph_burning" : "ph_off");
        // Burning for how long, from the fire's statistics (the section's figures, computed once), under the name.
        if (c.show_fires !== false && m.online) {
          m.fire = this._fireModel(m);
          if (m.heating && m.fire.litAt != null) m.fireSub = this._t("fire_lit_for", { time: this._burnt(m.fire.now - m.fire.litAt) });
        }
      }
    } else {
      // A pilot wire zone: its first radiator's order sets the color and the state.
      const first = z.pilots[0];
      const mode = first ? this._pilotState(z, first) : null;
      m.online = !!first && !unavailable(this._st(first));
      m.pilot = mode;
      m.on = m.online && mode && mode !== "off";
      // It heats while one of its radiators draws more than `power_threshold`, whatever its order (#51); a radiator
      // without a power sensor never says it heats.
      // The zone's own meter first (#113), when it has one that reads.
      m.power = this._zonePower(z);
      const measured = m.online ? (m.power?.on ?? null) : null;
      m.heating = measured ?? (m.online && z.pilots.some((id) => this._pilotDraws(z, id)));
      m.cur = num(z.ent.indoor_temp);
      m.curId = z.ent.indoor_temp;
      m.color = m.heating && !m.on ? HEAT : m.online && mode ? PILOT_COLORS[mode] : IDLE;
      m.status = !m.online ? this._t("st_unavailable") : mode ? this._t(`p_${mode}`) : this._fmtState(first);
      if (m.heating) m.status = `${this._t("st_heating")} · ${m.status}`;
      // It glows while it heats: on comfort, or, with the power sensor of its relay, while it draws power.
      const glows = !!(m.on && first && this._pilotHeats(z, first, mode));
      m.pilotHeat = measured ?? glows;
      // Glowing from its comfort order alone, its supply suspended: it does not.
      m.suspended = shed && glows && !m.heating;
      if (m.suspended) {
        m.pilotHeat = false;
        m.color = IDLE;
        m.status = `${this._t("st_suspended")} · ${m.status}`;
      }
      // The draw of the radiator that heats (the first one otherwise), so a heating zone never reads 0 W.
      const shown = (m.heating && z.pilots.find((id) => this._pilotDraws(z, id))) || first;
      const watts = shown && !z.id ? this._pilotPower(z, shown) : "";
      if (watts) m.status = `${m.status} · ${watts}`;
    }
    // Chips: an open window, a low battery, the valve, humidity, outdoor temperature and power (as in
    // ha-climate-air-card), each only if found.
    const e = z.ent;
    if (z.scheduled_temperature && m.on && m.target != null) {
      const sensor = this._st(z.scheduled_temperature);
      const unit = sensor?.attributes?.unit_of_measurement;
      const scheduled = sensor?.state?.trim() ? Number(sensor.state) : NaN;
      if ((!unit || unit === this._unit()) && Number.isFinite(scheduled) && this._temp(scheduled) !== this._temp(m.target)) {
        m.scheduledText = this._t("scheduled_temperature", { temp: this._temp(scheduled) });
        m.chips.push(this._chip("calendar", m.scheduledText, "", z.scheduled_temperature));
      }
    }
    const preheating = z.preheating_active && this._st(z.preheating_active)?.state === "on";
    m.nativePreheat = preheating && m.status === this._t("st_preheating");
    if (preheating && !m.nativePreheat) {
      m.preheatingText = this._t("st_preheating");
      m.chips.push(this._chip("radiator", m.preheatingText, "notice", z.preheating_active));
    }
    // Heat measured all the same (a radiator that draws power, a fire, a burner): both are said.
    if (shed && m.heating) {
      m.shedText = this._t("supply_suspended");
      m.chips.push(this._chip("suspended", m.shedText, "notice", z.shed_entity));
    }
    // A schedule boundary during preheating is only an override if explicitly confirmed.
    if (z.override_until && (z.override_active ? this._st(z.override_active)?.state === "on" : !preheating)) {
      const raw = this._st(z.override_until)?.state;
      // Only absolute timestamps: a local date would depend on the browser's time zone.
      const end = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})$/i.test(raw) ? Date.parse(raw) : NaN;
      // Date.parse can roll 30 February into March.
      if (end > Date.now() && new Date(raw.slice(0, 10)).toISOString().startsWith(raw.slice(0, 10))) {
        this._nextOverride = Math.min(this._nextOverride ?? end, end);
        m.overrideText = this._t("override_until", { time: this._clock(end) });
        m.chips.push(this._chip("timer", m.overrideText, "notice"));
      }
    }
    // A window contact set by hand that does not read is not a closed window (#114)
    m.windowUnknown = this._windowUnknown(z);
    if (c.show_alerts && m.windowUnknown) m.chips.push(this._chip("help", this._t("window_check"), "notice", e.window));
    if (c.show_alerts && this._st(e.window)?.state === "on") m.chips.push(this._chip("window", this._t("window_open"), "warn", e.window));
    if (m.airing) m.chips.push(this._chip("help", this._t("heat_unconfirmed"), ""));
    const battery = num(e.battery);
    // The zone's other devices low on battery or offline (a tado° radiator valve): the zone itself keeps reading. With
    // a device low too, the thermostat's own low battery joins that chip (one Low battery chip per zone).
    const ownLow = battery != null && battery <= BATTERY_LOW;
    this._deviceAlerts(z, m, ownLow ? e.battery : null);
    if (ownLow && c.show_alerts && !m.batteryAlert) m.chips.push(this._chip("battery_low", `${this._t("battery_low")} · ${fmt(e.battery)}`, "warn", e.battery));
    else if (battery != null && c.show_sensors && !(ownLow && c.show_alerts)) m.chips.push(this._chip("battery", fmt(e.battery), "", e.battery));
    if (c.show_sensors) {
      if (m.valve != null) m.chips.push(this._chip("valve", `${this._t("valve")} ${fmt(e.valve)}`, "", e.valve));
      if (m.humidity != null) m.chips.push(this._chip("humidity", `${fmtNum(this._locale(), m.humidity, 0)} %`, "", e.humidity || z.id));
      const out = fmt(e.outdoor_temp);
      if (out) m.chips.push(this._chip("outdoor", `${this._t("outdoor")} ${out}`, "", e.outdoor_temp));
      const power = z.power_entity ? "" : fmt(e.power);
      if (m.power) m.chips.push(this._chip("flash", m.power.text, m.power.old ? "notice" : "", m.power.id));
      if (power && m.on) m.chips.push(this._chip("flash", power, "", e.power));
    }
    // `info`: more readings of the zone as chips (a sensor's battery, a radiator's own temperature, the setpoint in
    // force…), each an entity id or { entity, name }.
    if (c.show_sensors) for (const x of listOf(z.info)) {
      const id = typeof x === "object" ? x.entity : x;
      const st = this._st(id);
      if (!st) continue;
      const value = fmt(id) ?? this._fmtState(id);
      const name = typeof x === "object" && x.name ? `${x.name} ` : "";
      m.chips.push(this._chip(infoIcon(st), `${name}${value}`, "", id, `${typeof x === "object" && x.name ? x.name : this._label(id)} · ${value}`));
    }
    if (c.show_sensors && m.floorTemp) m.chips.push(this._chip("thermometer", `${this._t("floor_temp")} ${m.floorTemp}`, "", e.floor_temp || z.id));
    if (m.boiler && c.show_alerts) {
      if (m.boiler.pressureLow) m.chips.push(this._chip("gauge", `${this._t("pressure_low")} · ${m.boiler.pressure}`, "warn", e.pressure));
      if (m.boiler.fuelLow) m.chips.push(this._chip("fuel", this._t("fuel_low"), "warn", e.fuel));
      if (!m.stove && m.boiler.alarm) m.chips.push(this._chip("alert", m.boiler.alarm, "warn", e.stove_alarm || z.id));
    }
    if (m.stove && c.show_alerts) {
      if (m.stove.alarm) m.chips.push(this._chip("alert", m.stove.alarm, "warn", e.stove_alarm || z.id));
      if (m.stove.pelletsLow) m.chips.push(this._chip("pellets", this._t("pellets_low"), "warn", e.pellets_low || e.pellets));
    }
    if (c.show_alerts && m.batteryAlert) m.chips.push(this._chip("battery_low", m.batteryAlert.text, "warn", m.batteryAlert.entity, m.batteryAlert.title));
    if (c.show_alerts && m.offlineAlert) m.chips.push(this._chip("offline", m.offlineAlert.text, "warn", m.offlineAlert.entity, m.offlineAlert.title));
    if (!m.online) m.chips.push(this._chip("offline", this._t("offline"), "", this._mainEntity(z)));
    m.alert = m.chips.some((x) => x.includes("chip warn"));
    return m;
  }

  _windowUnknown(z) {
    return !!(z.window || z.entities?.window) && unavailable(this._st(z.ent.window));
  }

  // The entity whose graph the room temperature opens: its sensor when it is the one shown (set by hand, or the
  // thermostat's own reading the same: a valve's local sensor may differ, and a device of several thermostats has one
  // sensor for all), else the thermostat.
  _tempEntity(z, a, sensor) {
    if (sensor == null) return z.id;
    if (z.ownTemp || a.current_temperature == null) return z.ent.indoor_temp;
    const alone = !deviceEntities(this._hass, deviceOf(this._hass, z.id)).some((e) => e.entity_id !== z.id && e.entity_id.startsWith("climate."));
    return alone && Math.abs(sensor - Number(a.current_temperature)) < 0.1 ? z.ent.indoor_temp : z.id;
  }

  // The room sensors of a zone (temperature, humidity).
  _sensors(z) {
    return [z.ent.indoor_temp, z.ent.humidity].filter(Boolean);
  }

  // The entity a zone stands for: its thermostat, else its first radiator, else its first room sensor.
  _mainEntity(z) {
    return z.id || z.pilots[0] || this._sensors(z)[0];
  }

  // A zone's state icon: a thermometer for a zone of room sensors only (no device to show), else `icon`.
  _zoneIcon(m, icon) {
    if (m.airing) return "window";
    if (m.suspended) return "suspended";
    return m.sensorsOnly && !m.fireplace ? "thermometer" : icon;
  }

  // `m.batteryAlert` / `m.offlineAlert` ({ text, title, entity }): the devices of the zone with a low battery (a
  // battery binary sensor on, a level at or under BATTERY_LOW) and those offline (a connectivity sensor off, or all
  // the entities of a device beside the thermostat unavailable), one device by its name, several by their count.
  _deviceAlerts(z, m, ownLow = null) {
    const h = this._hass;
    const w = z.watch || NO_WATCH;
    const low = w.battery.filter((id) => {
      const st = this._st(id);
      if (!st || unavailable(st)) return false;
      return id.startsWith("binary_sensor.") ? st.state === "on" : numOf(st) != null && numOf(st) <= BATTERY_LOW;
    });
    const off = new Map();
    if (m.online) {
      for (const id of w.connectivity) if (this._st(id)?.state === "off") off.set(deviceOf(h, id) || id, id);
      for (const d of w.devices) if (!off.has(d.id) && d.entities.every((id) => this._st(id)?.state === "unavailable")) off.set(d.id, d.entities[0]);
    }
    const alert = (key, ids) => {
      const byDevice = new Map(ids.map((id) => [deviceOf(h, id) || id, id]));
      const list = [...byDevice.values()];
      if (!list.length) return null;
      const names = list.map((id) => this._deviceLabel(z, id));
      const what = list.length === 1 ? names[0] : this._t("n_devices", { n: list.length });
      return { text: `${this._t(key)} · ${what}`, title: `${this._t(key)}: ${names.join(", ")}`, entity: list[0], n: list.length };
    };
    m.batteryAlert = low.length ? alert("battery_low", ownLow ? [ownLow, ...low] : low) : null;
    m.offlineAlert = alert("offline", [...off.values()]);
  }

  // A device of the zone by its name, without the zone's name in front (« Living room Radiator valve » → « Radiator
  // valve »).
  _deviceLabel(z, id) {
    const full = deviceName(this._hass, id) || nameOf(this._hass, id);
    const zone = String(z.name || "").trim();
    // Only a whole word: « Bathroom Valve » loses « Bathroom », « Badezimmer Ventil » keeps its name in zone « Bad »
    const head = zone && full.toLowerCase().startsWith(zone.toLowerCase()) ? full.slice(zone.length) : null;
    const rest = head != null && /^[\s:·\-–—]/.test(head) ? head.replace(/^[\s:·\-–—]+/, "") : "";
    return rest ? rest.charAt(0).toUpperCase() + rest.slice(1) : full;
  }

  // A stove's own readings, from its device's entities, else from its climate entity's attributes (Duepi EVO and
  // others keep them there): phase, power level (a number to set), pellets, flue gas, fan, alarm and ignitions.
  _stoveModel(z, a, fmt) {
    const e = z.ent;
    const st = (id) => (id ? this._st(id) : null);
    const statusSt = st(e.stove_status);
    const statusText = statusSt && !unavailable(statusSt) ? this._fmtState(e.stove_status) : (a.burner_status ?? a.stove_status ?? a.status ?? null);
    const phase = stovePhase(statusSt?.state) ?? stovePhase(statusText);
    let power = null;
    const ps = st(e.stove_power);
    if (ps && !unavailable(ps)) {
      const pa = ps.attributes;
      power = { id: e.stove_power, value: numOf(ps), min: Number(pa.min ?? 1), max: Number(pa.max ?? 5), step: Number(pa.step ?? 1) || 1 };
    } else if (a.power_level != null && Number.isFinite(Number(a.power_level))) power = { value: Number(a.power_level) };
    const pel = st(e.pellets);
    const pelUnit = pel?.attributes.unit_of_measurement || "";
    const pellets = numOf(pel);
    const flue = fmt(e.flue_gas) || (a.flu_gas_temp != null ? `${fmtNum(this._locale(), Number(a.flu_gas_temp), 0)} ${this._unit()}` : null);
    const fs = st(e.stove_fan);
    let fan = null;
    if (fs && !unavailable(fs)) {
      const dom = e.stove_fan.split(".")[0];
      fan = dom === "fan" ? (fs.state === "off" ? this._t("st_off") : fs.attributes.percentage != null ? `${fs.attributes.percentage} %` : this._fmtState(e.stove_fan)) : dom === "number" ? fmt(e.stove_fan) : this._fmtState(e.stove_fan);
    }
    // Else the fan-only climate entities of the stove's device (a duct each on Agua IOT: their fan mode is the speed;
    // the stove's own fan mode is its power level).
    const hass = this._hass;
    const fans = fs ? [] : deviceEntities(hass, deviceOf(hass, z.id))
      .map((d) => d.entity_id)
      .filter((id) => id !== z.id && id.startsWith("climate.") && isFanOnly(this._st(id)) && !unavailable(this._st(id)))
      .map((id) => {
        const f = this._st(id).attributes;
        const options = Array.isArray(f.fan_modes) ? f.fan_modes.map(String) : [];
        const name = String(f.friendly_name || "").replace(deviceName(hass, id), "").trim();
        return { id, name, value: String(f.fan_mode), options };
      })
      .filter((f) => f.options.length >= 2 && f.options.length <= 9 && f.options.includes(f.value));
    let alarm = this._alarm(e.stove_alarm);
    if (!alarm && phase === "alarm") alarm = statusText ? `${this._t("ph_alarm")} · ${statusText}` : this._t("ph_alarm");
    return {
      phase,
      power,
      pellets: pellets != null && pelUnit === "%" ? Math.max(0, Math.min(100, pellets)) : null,
      pelletsText: pellets != null && pelUnit !== "%" ? fmt(e.pellets) : null,
      pelletsLow: st(e.pellets_low)?.state === "on" || (pellets != null && pelUnit === "%" && pellets <= 10),
      flue,
      fan,
      fans,
      alarm,
      ignitions: numOf(st(e.ignitions)),
    };
  }

  // A boiler's own readings, from its device's entities, else from its climate entity's attributes (OpenTherm Gateway
  // and others keep some there): flow and return water temperatures, the burner's modulation and flame, the water
  // pressure (flagged under PRESSURE_LOW bar), the fuel left in an oil tank (flagged at FUEL_LOW %) and an alarm.
  _boilerModel(z, a, fmt) {
    const e = z.ent;
    const st = (id) => (id ? this._st(id) : null);
    const temp = (id, attr) => fmt(id) || (a[attr] != null && Number.isFinite(Number(a[attr])) ? this._temp(Number(a[attr]), 0) : null);
    const mod = numOf(st(e.modulation)) ?? (a.relative_modulation_level != null ? Number(a.relative_modulation_level) : null);
    const bs = st(e.burner);
    const burner = bs && !unavailable(bs) ? bs.state === "on" : mod != null ? mod > 0 : null;
    const ps = st(e.pressure);
    const pv = numOf(ps);
    const unit = ps?.attributes.unit_of_measurement || "bar";
    const fuel = numOf(st(e.fuel));
    const fuelPct = fuel != null && (st(e.fuel)?.attributes.unit_of_measurement || "%") === "%";
    const alarm = this._alarm(e.stove_alarm);
    return {
      flow: temp(e.flow_temp, "flow_temperature"),
      // The sensors these two come from, for their graph: none when an attribute of the climate entity gives them.
      flowId: fmt(e.flow_temp) ? e.flow_temp : null,
      modulationId: numOf(st(e.modulation)) != null ? e.modulation : null,
      ret: temp(e.return_temp, "return_temperature"),
      modulation: mod != null ? `${fmtNum(this._locale(), mod, 0)} %` : null,
      burner,
      pressure: pv != null ? `${fmtNum(this._locale(), pv, 1)} ${unit}` : null,
      pressureLow: pv != null && unit === "bar" && pv < PRESSURE_LOW,
      fuel: fuelPct ? Math.max(0, Math.min(100, fuel)) : null,
      fuelText: fuel != null && !fuelPct ? fmt(e.fuel) : null,
      fuelLow: fuelPct && fuel <= FUEL_LOW,
      alarm,
    };
  }

  // An alarm entity's text: a binary sensor on, or a sensor saying something else than "none" / "ok"; null otherwise.
  _alarm(id) {
    const as = id ? this._st(id) : null;
    if (!as || unavailable(as)) return null;
    if (id.startsWith("binary_sensor.")) return as.state === "on" ? this._t("ph_alarm") : null;
    return /^(none|ok|0|no_?alarm|no alarm|aucune?|keine?|ninguna?|nessun[oa]?|-+|)$/i.test(String(as.state).trim()) ? null : `${this._t("ph_alarm")} · ${this._fmtState(id)}`;
  }

  // Minutes as a duration: *30 min*, *1 h 30 min*.
  _minutes(n) {
    const loc = this._locale();
    const unit = (u, v) => new Intl.NumberFormat(loc, { style: "unit", unit: u, unitDisplay: "short" }).format(v);
    const h = Math.floor(n / 60);
    const mn = Math.round(n % 60);
    return h ? (mn ? `${unit("hour", h)} ${unit("minute", mn)}` : unit("hour", h)) : unit("minute", mn);
  }

  // The pilot wire order of a radiator: the select's option, or the switch's state through switch_on / switch_off.
  _pilotState(z, id) {
    const st = this._st(id);
    if (unavailable(st)) return null;
    if (id.startsWith("switch.")) return st.state === "on" ? pilotMode(z.switch_on) || "comfort" : pilotMode(z.switch_off) || "off";
    return pilotMode(st.state);
  }

  // Today's energy of a radiator's meter (kWh), or null until it is known (or without long-term statistics): the
  // recorder's change since midnight (statistic_during_period over the calendar day, its hourly statistics and the
  // 5-minute ones of the hour going on, so up to the last 5-minute statistic compiled), plus what the meter counted
  // since that statistic (its state now less the one the statistic ended on), so that it follows the meter live.
  // Fetched again every 5 minutes (ENERGY_TTL), after midnight (Home Assistant's) and a minute after an empty answer,
  // shared by every card (ENERGY). The value drawn is kept, so that an answer redraws only a card it changes.
  _energyToday(sensor) {
    if (!sensor) return null;
    this._energyFetch(sensor);
    const v = this._energyValue(sensor);
    if (this._eToday?.has(sensor)) this._eToday.set(sensor, v);
    return v;
  }

  _energyValue(sensor) {
    const hit = ENERGY.get(sensor);
    if (hit?.kwh == null || hit.day !== dayKey(this._hass)) return null;
    const now = kwhOf(this._st(sensor));
    return hit.kwh + (now != null && hit.base != null && now > hit.base ? now - hit.base : 0);
  }

  // The meters shown are asked for again once stale (every minute while on the page).
  _energyTick() {
    for (const sensor of [...(this._eToday?.keys() || [])]) this._energyFetch(sensor);
  }

  // The card no longer shows these meters (every one by default): not told of their answers, not asked for any more.
  _energyForget(test = () => true) {
    for (const sensor of [...(this._eToday?.keys() || [])]) {
      if (!test(sensor)) continue;
      ENERGY.get(sensor)?.cards.delete(this);
      this._eToday.delete(sensor);
    }
  }

  // An answer came for a meter: the card is drawn again, once for all the answers of the moment, when what it shows
  // changed.
  _energyChanged(sensor) {
    if (this._gone || !this._eToday?.has(sensor)) return;
    if (sameEnergy(this._energyValue(sensor), this._eToday.get(sensor))) return;
    if (this._energyQueued) return;
    this._energyQueued = true;
    Promise.resolve().then(() => {
      this._energyQueued = false;
      if (!this._gone) this._refresh();
    });
  }

  // The shared statistics of a meter for today, asked for when missing or stale (never while the card is off the page).
  _energyFetch(sensor) {
    const h = this._hass;
    if (!sensor || typeof h?.callWS !== "function") return null;
    const day = dayKey(h);
    const hit = ENERGY.get(sensor);
    const today = hit?.day === day ? hit : null;
    if (this._gone) return today;
    if (!this._eToday) this._eToday = new Map();
    if (!this._eToday.has(sensor)) this._eToday.set(sensor, undefined);
    const cards = hit?.cards || new Set();
    cards.add(this);
    if (today && (today.pending || Date.now() - today.at < today.ttl)) return today;
    const entry = { day, at: Date.now(), ttl: ENERGY_TTL, kwh: today?.kwh ?? null, base: today?.base ?? null, pending: true, cards };
    ENERGY.set(sensor, entry);
    const units = { energy: "kWh" };
    const since = new Date(Date.now() - 3600000).toISOString();
    const ask = (msg) => Promise.resolve().then(() => h.callWS(msg));
    const done = (kwh, base) => {
      // An empty answer (no statistic yet today, the recorder busy) is asked again soon, not in 5 minutes.
      Object.assign(entry, { at: Date.now(), ttl: kwh == null ? ENERGY_RETRY : ENERGY_TTL, kwh, base, pending: false });
      for (const card of [...entry.cards]) card._energyChanged(sensor);
    };
    Promise.all([
      ask({ type: "recorder/statistic_during_period", statistic_id: sensor, calendar: { period: "day" }, types: ["change"], units }),
      // The meter's state at the end of its last 5-minute statistic, the base of what it counted since.
      ask({ type: "recorder/statistics_during_period", start_time: since, statistic_ids: [sensor], period: "5minute", types: ["state"], units }).catch(() => null),
    ])
      .then(([r, last]) => {
        const rows = last?.[sensor];
        const base = Number(Array.isArray(rows) && rows.length ? rows[rows.length - 1].state : Number.NaN);
        const known = Number.isFinite(base) ? base : null;
        // Just after midnight the day has no statistic yet (change null): nothing counted today but what the meter
        // counted since its last statistic.
        const kwh = Number.isFinite(r?.change) ? r.change : known != null ? 0 : null;
        done(kwh, known);
      })
      .catch(() => done(entry.kwh, entry.base));
    return entry;
  }

  // The sum of today's energy of meters, each counted once (two radiators given the same meter), or null when none is
  // known.
  _energySum(sensors) {
    const v = [...new Set(sensors.filter(Boolean))].map((s) => this._energyToday(s)).filter((x) => x != null);
    return v.length ? v.reduce((a, b) => a + b, 0) : null;
  }

  // The sum of today's energy of a zone's radiators.
  _zoneEnergy(z) {
    return this._energySum(z.pilots.map((p) => z.pilot_energy?.[p]));
  }

  _kwh(v) {
    return `${fmtNum(this._locale(), v, v < 10 ? 1 : 0)} kWh`;
  }

  // The cost of `kwh` at `price` (a number per kWh, a decimal comma accepted), in Home Assistant's currency; "" without
  // a price.
  _cost(kwh) {
    const p = priceOf(this._config.price);
    if (p == null) return "";
    const currency = this._hass.config?.currency || "EUR";
    try {
      return new Intl.NumberFormat(this._locale(), { style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(kwh * p);
    } catch {
      return `${(kwh * p).toFixed(2)} ${currency}`;
    }
  }

  // "Today 5.2 kWh · €1.30": a zone's (or the home's) energy today, with its cost when `price` is set.
  _energyText(kwh) {
    const cost = this._cost(kwh);
    return `${this._kwh(kwh)}${cost ? ` · ${cost}` : ""}`;
  }

  // The power drawn by a radiator's relay (its `power` sensor), formatted, or "" without one.
  _pilotPower(z, id) {
    const sensor = z.pilot_power?.[id];
    return sensor && !unavailable(this._st(sensor)) ? this._fmtState(sensor) : "";
  }

  // Whether a radiator heats: with a power sensor, while it draws more than `power_threshold` (5 W by default);
  // without one, while its order is a comfort one.
  _pilotHeats(z, id, mode) {
    return this._pilotDraws(z, id) ?? !!mode?.startsWith("comfort");
  }

  // Whether a radiator's relay draws more than `power_threshold` (W, a kW sensor converted), or null without a
  // readable power sensor.
  _pilotDraws(z, id) {
    const sensor = z.pilot_power?.[id];
    const st = sensor ? this._st(sensor) : null;
    if (!st || unavailable(st)) return null;
    const w = Number(st.state) * (/^kw$/i.test(st.attributes?.unit_of_measurement || "") ? 1000 : 1);
    return Number.isFinite(w) ? w > Number(this._config.power_threshold ?? 5) : null;
  }

  _pilotOptions(z, id) {
    if (id.startsWith("switch.")) {
      const on = pilotMode(z.switch_on) || "comfort";
      const off = pilotMode(z.switch_off) || "off";
      return on === off ? [on] : [on, off].sort((a, b) => PILOT_ORDER.indexOf(a) - PILOT_ORDER.indexOf(b));
    }
    const seen = new Set();
    return (this._st(id)?.attributes.options || [])
      .map(pilotMode)
      .filter((m) => m && !seen.has(m) && seen.add(m))
      .sort((a, b) => PILOT_ORDER.indexOf(a) - PILOT_ORDER.indexOf(b));
  }

  // Labels: the card's own words for heating values, then Home Assistant's translation, then the value humanized.
  _actionLabel(id, action) {
    const own = { heating: "st_heating", preheating: "st_preheating", idle: "st_idle", off: "st_off", defrosting: "st_defrosting" }[action];
    if (own) return this._t(own);
    const st = this._st(id);
    return this._hass.formatEntityAttributeValue?.(st, "hvac_action", action) || humanize(action);
  }

  _presetLabel(id, preset) {
    const k = presetWord(preset);
    if (k) return this._t(`p_${k}`);
    const st = this._st(id);
    const ha = st && this._hass.formatEntityAttributeValue?.(st, "preset_mode", preset);
    return ha && ha !== preset ? ha : humanize(preset);
  }

  // A fan or swing mode as Home Assistant translates it. A Versatile Thermostat over a climate passes its underlying
  // entity's modes through but its own strings do not translate them, so the underlying entity's translation comes next.
  // Home Assistant answers an untranslated value with the value itself: that reads as no translation.
  _attrLabel(id, key, value) {
    const fmt = (st) => {
      const t = st && this._hass.formatEntityAttributeValue?.(st, key, value);
      return t && t !== String(value) ? t : null;
    };
    const st = this._st(id);
    const under = st?.attributes?.vtherm_over_climate?.underlying_entities?.[0];
    return fmt(st) || fmt(this._st(under)) || humanize(value);
  }

  _modeLabel(id, mode) {
    if (STRINGS.en[`mode_${mode}`]) return this._t(`mode_${mode}`);
    const st = this._st(id);
    return (st && this._hass.formatEntityState?.(st, mode)) || humanize(mode);
  }

  _fmtState(id) {
    const st = this._st(id);
    return (st && this._hass.formatEntityState?.(st)) || humanize(st?.state);
  }

  _label(id) {
    const st = this._st(id);
    let name = String(st?.attributes.friendly_name || id);
    const dev = deviceName(this._hass, id);
    if (dev && name.toLowerCase().startsWith(dev.toLowerCase()) && name.length > dev.length) name = name.slice(dev.length);
    name = name.replace(/^[\s*·:-]+/, "").trim() || id;
    return name.charAt(0).toUpperCase() + name.slice(1);
  }

  // The attributes that make a reading a button opening the graph of its entity ("" without one).
  _more(entity, title) {
    return entity && this._st(entity) ? ` data-entity="${esc(entity)}"${viewOf(entity)} role="button" tabindex="0" title="${esc(title ?? this._label(entity))}"` : "";
  }

  _chip(icon, text, cls, entity, title = text) {
    // An alert opens its entity as it is, a reading its graph.
    const more = entity ? ` data-entity="${esc(entity)}"${cls ? "" : viewOf(entity)} role="button" tabindex="0"` : "";
    return `<span class="chip${cls ? ` ${cls}` : ""}"${more} title="${esc(title)}">${svgIcon(icon)}<span>${esc(text)}</span></span>`;
  }

  // ── Header: the radiator badge, tinted by the home's state, the title, and the status pill on the title's line ──
  _summary(models) {
    const any = (f) => models.some(f);
    const heating = any((m) => m.heating);
    const color = heating ? (any((m) => m.heating && m.boost) ? BOOST : HEAT) : any((m) => m.on) ? ((models.find((m) => m.on && !m.suspended) || models.find((m) => m.on)).color ?? HEAT) : IDLE;
    let status;
    if (models.length === 1) status = models[0].status;
    else if (!any((m) => m.online)) status = this._t("st_unavailable");
    else status = this._t(heating ? "st_heating" : any((m) => m.on) ? "st_idle" : "st_off");
    const n = models.filter((m) => m.heating).length;
    const sub = models.length > 1 ? (n ? this._t("zones_heating", { n, total: models.length }) : this._t("zones_none", { total: models.length })) : "";
    return { color, heating, status, sub, models };
  }

  // `focus` (the zone the banner draws) asks for the illustrated header; without it, or with `illustration: false`,
  // the classic header.
  _header(title, sub, summary, focus) {
    if (focus && this._illustrated()) return this._banner(title, sub, summary, focus);
    return (
      `<div class="header" style="--hc-color:${summary.color}"><div class="badge${summary.heating ? " heating" : ""}">${svgIcon(summary.models?.every((m) => m.sensorsOnly && !m.fireplace) ? "thermometer" : summary.heating ? "radiator" : summary.color === IDLE ? "radiator_off" : "radiator")}</div>` +
      `<div class="titles"><div class="trow"><div class="name">${esc(title)}</div>` +
      `<span class="st${summary.heating ? " heating" : ""}" title="${esc(summary.status)}" role="status"><span class="dot"></span><span class="stt">${esc(summary.status)}</span></span></div>` +
      `${sub ? `<div class="sub" title="${esc(sub)}">${esc(sub)}</div>` : ""}</div>` +
      `${this._zoomButton()}</div>`
    );
  }

  _illustrated() {
    return this._config.illustration !== false;
  }

  // Night picture: forced by illustration_theme, else Home Assistant's dark theme alone (a light theme keeps the day
  // picture after sunset).
  _isNight() {
    const theme = this._config.illustration_theme;
    if (theme === "night") return true;
    if (theme === "day") return false;
    return !!this._hass?.themes?.darkMode;
  }

  // The icon's color says the status: unavailable red, an alert (open window, low battery) amber, heating in the heat
  // (or boost) color, eco green and frost protection blue, idle or off grey.
  _iconColor(models, focus) {
    if (!models.some((m) => m.online)) return "var(--hc-crit)";
    if (models.some((m) => m.alert)) return "var(--hc-warn)";
    if (models.some((m) => m.heating)) return models.some((m) => m.heating && m.boost) ? BOOST : HEAT;
    const theme = bannerTheme(focus);
    if (theme === "heat" && !focus.suspended && focus.pilot?.startsWith("comfort")) return PILOT_COLORS[focus.pilot];
    return theme === "eco" ? PILOT_COLORS.eco : theme === "frost" ? PILOT_COLORS.frost : IDLE;
  }

  // The logo of the focused zone's integration, when the bundle has it.
  _brand(z) {
    const id = z.id || z.pilots[0];
    const platform = this._hass?.entities?.[id]?.platform;
    const logo = platform && BRAND_LOGOS[platform];
    return logo ? `<span class="brand"><img src="${esc(logo)}" alt=""></span>` : "";
  }

  _banner(title, sub, summary, m) {
    const z = m.z;
    const night = this._isNight();
    const theme = bannerTheme(m);
    const zoom = this._zoomButton();
    let dev = "";
    let room = "dial";
    // A zone of room sensors only has no device to draw: its room and its thermometer (#60).
    const drawn = !z.icon && !z.missing && (!m.sensorsOnly || m.fireplace);
    if (drawn) {
      // A pilot wire radiator without a thermostat is an electric one.
      room = variantOf(this._hass, z.id, z.illustration);
      if (room === "radiator" && m.pilot && !z.illustration) room = "heater";
      const cls = ["bdev", m.on ? "running" : "", m.heating ? "active" : "", m.boost ? "boost" : "", m.pilot ? `pw-${m.pilot}` : ""];
      if (m.pilotHeat) cls.push("active");
      dev = `class="${cls.filter(Boolean).join(" ")}" style="--hc-color:${m.color}" data-entity="${esc(this._mainEntity(z) || "")}"`;
    }
    const loc = this._locale();
    const cur = m.cur != null ? `${fmtNum(loc, m.cur)}°` : "";
    const tgt = this._showTarget(m) ? `→ ${m.range ? `${fmtNum(loc, m.range.low)}–${fmtNum(loc, m.range.high)}` : fmtNum(loc, m.target)}°` : "";
    const level = m.cur != null ? m.cur / 30 : BANNER_LEVELS[theme];
    // Another room behind the device, but for a heated floor: its tiles are the room.
    const asked = room === "floor" ? null : roomTypeOf(this._config);
    const behind = asked ? roomBackdrop(asked, night, [398, 42, 54, 46]) : "";
    const scene = bannerScene({ behind, theme, night, room, m: drawn ? m : null, dev, cur, tgt, level, active: m.heating || (m.pilot?.startsWith("comfort") && m.on && !m.suspended) });
    const color = this._iconColor(summary.models || [m], m);
    const icon = z.icon && this._zonesNow?.length === 1 ? `<ha-icon icon="${esc(z.icon)}"></ha-icon>` : svgIcon((summary.models || [m]).every((x) => x.sensorsOnly && !x.fireplace) ? "thermometer" : (summary.models || [m]).every((x) => x.airing) ? "window" : m.suspended && !summary.heating ? "suspended" : m.online && m.on ? "fire" : "radiator_off");
    const vars = `${scene.vars};--hc-zw:${zoom ? 36 : 8}px`;
    return (
      `<div class="banner${night ? " night" : ""} ${asked ? "in-room" : `w-${room}`} t-${theme}${zoom ? " zoomed" : ""}" style="${vars}">${scene.svg}<div class="bground${asked ? "" : ` g-${theme}`}"></div>` +
      `<div class="htext"><div class="badge${summary.heating ? " heating" : ""}" style="--hc-color:${color}" title="${esc(summary.status)}">${icon}${this._brand(z)}</div>` +
      `<div class="titles"><div class="trow"><div class="name">${esc(title)}</div>` +
      `<span class="st bst${summary.heating ? " heating" : ""}" style="--hc-color:${color}" title="${esc(summary.status)}" role="status"><span class="dot"></span><span class="stt">${esc(summary.status)}</span></span></div>` +
      `${sub ? `<div class="sub" title="${esc(sub)}">${esc(sub)}</div>` : ""}</div></div>` +
      `${zoom}</div>`
    );
  }

  _zoomButton() {
    return "";
  }

  _styles(color, own) {
    return `<style>${BASE_STYLE}${BANNER_STYLE}${own}</style><style>:host{--hc-color:${color};}</style>`;
  }

  _empty() {
    const c = this._config;
    const missing = c.entity || (Array.isArray(c.zones) && c.zones.length);
    return `${this._styles(IDLE, "")}<ha-card><div class="empty">${svgIcon("radiator_off")}${esc(this._t(missing ? "not_found" : "no_zone"))}</div></ha-card>`;
  }

  _picture(m) {
    const z = m.z;
    const cls = ["picture", m.on ? "running" : "", m.heating ? "active" : "", m.boost ? "boost" : "", m.pilot ? `pw-${m.pilot}` : ""];
    // A pilot wire radiator on comfort glows and gives off heat like a thermostat that heats.
    if (m.pilotHeat) cls.push("active");
    if (m.sensorsOnly && !m.fireplace && !z.icon) return "";
    if (z.icon) return `<div class="${cls.filter(Boolean).join(" ")}"><div class="iconart"><ha-icon icon="${esc(z.icon)}"></ha-icon></div></div>`;
    const variant = variantOf(this._hass, z.id, z.illustration);
    return `<div class="${cls.filter(Boolean).join(" ")}" data-entity="${esc(this._mainEntity(z) || "")}" role="button" tabindex="0" aria-label="${esc(z.name)}">${art(variant, m, `${this._uid}-${z.index}`)}</div>`;
  }

  // ── Full card ──
  _render(zones) {
    if (!zones.length) return this._empty();
    const models = zones.map((z) => this._model(z));
    if (this._zone >= zones.length) this._zone = 0;
    const m = models[this._zone];
    const summary = this._summary(models);
    const c = this._config;
    // With multiple zones the header reports the whole home, not the selected thermostat.
    if (models.length > 1 && m.nativePreheat && m.cur != null) m.chips.push(this._chip("radiator", m.status, "notice", m.z.preheating_active));
    if (models.length > 1 && m.suspended && !m.pilot && m.cur != null) m.chips.push(this._chip("suspended", m.status, "notice", m.z.shed_entity));
    const title = c.title || c.name || (zones.length === 1 ? zones[0].name : this._t("title"));
    // One zone: its name under a title of your own, and its preset (as the climate-air thermostat card's area · preset).
    // A top-level `name` is the zone's name too: the area then stands under it, never the title again.
    const z0 = zones[0];
    const place = [z0.name, areaName(this._hass, z0.id || z0.pilots[0])].find((x) => x && x !== title) || "";
    const banner = this._illustrated();
    const sub = zones.length === 1 ? [c.title || c.name ? place : "", m.radiatorHeat ? m.thermoStatus : "", m.presetText, m.fireSub].filter(Boolean).join(" · ") : summary.sub;
    return (
      `${this._styles(m.color, FULL_STYLE)}<ha-card${this._timer ? ' class="dialog-open"' : ""}>` +
      this._header(title, sub, summary, m) +
      (zones.length > 1 ? this._tabs(models) : "") +
      this._zoneBody(m) +
      this._timerHtml() +
      "</ha-card>"
    );
  }

  // The model of zone `i`, for the timed preset popup.
  _modelOf(i) {
    const z = this._zonesNow?.[i];
    return z && !z.missing && z.id ? this._model(z) : null;
  }

  _tabs(models) {
    return `<div class="zones${models.length > 3 ? " many" : ""}" role="tablist">${models
      .map((m, i) => {
        const on = i === this._zone;
        const temp = m.cur != null ? `<span class="zt">${esc(fmtNum(this._locale(), m.cur))}°</span>` : "";
        return `<button class="zone${on ? " on" : ""}" role="tab" aria-selected="${on}" data-action="zone" data-zone="${i}" style="--zc:${m.color}">${svgIcon(this._zoneIcon(m, m.heating ? "fire" : m.pilot ? PILOT_ICONS[m.pilot] : "radiator"), m.heating ? "heating" : "")}<span>${esc(m.z.name)}</span>${temp}</button>`;
      })
      .join("")}</div>`;
  }

  // `drawn`: the zone's device is in the header already.
  _zoneBody(m, drawn = this._illustrated()) {
    const z = m.z;
    if (z.missing) return `<div class="empty">${svgIcon("alert")}${esc(`${this._t("not_found")}: ${z.entity || z.pilot_wire.join(", ")}`)}</div>`;
    const c = this._config;
    // The illustrated header draws the zone's device: the hero keeps the temperatures.
    const pic = drawn ? "" : this._picture(m);
    const fires = c.show_fires !== false && m.online && (m.fireplace || (m.stove && !m.boiler && z.ent.flue_gas));
    // A fireplace's room temperature is the fires' second figure: no hero repeating it under the illustrated header.
    const hero = m.fireplace && fires && !pic && !m.chips.length ? "" : `<div class="hero" style="--hc-color:${m.color}">${pic}<div class="info">${this._heroInfo(m)}${m.chips.length ? `<div class="chips">${m.chips.join("")}</div>` : ""}</div></div>`;
    const parts = [hero];
    if (c.show_controls && m.online && z.id) parts.push(this._controls(m));
    if (m.stove && m.online) parts.push(this._stoveSection(m));
    else if (m.boiler && m.online) parts.push(this._boilerSection(m));
    if (fires) parts.push(this._fireSection(m));
    if (c.show_pilot_wire && z.pilots.length) parts.push(this._pilotSection(m));
    if (c.show_schedule && z.schedule && !this._hidden(z, "schedule")) parts.push(this._scheduleSection(m));
    if (c.show_controls && c.show_options !== false && !this._hidden(z, "options") && m.online && z.switches.length) parts.push(this._options(z));
    return parts.join("");
  }

  _heroInfo(m) {
    const loc = this._locale();
    const cur = m.cur != null ? `<span class="val">${esc(fmtNum(loc, m.cur))}<small> ${esc(this._unit())}</small></span>` : "";
    const target = this._showTarget(m) ? `<span class="arrow">→ ${esc(this._targetText(m))}</span>` : "";
    if (!cur) return `<div class="big"><span class="state-big">${esc(m.status)}</span></div>${m.presetText ? this._line(presetIcon(m.preset || (m.manual ? "manual" : "")), m.presetText) : ""}`;
    const line = m.presetText ? this._line(presetIcon(m.preset || (m.manual ? "manual" : "")), m.presetText) : m.pilot ? this._line(PILOT_ICONS[m.pilot], m.status) : "";
    return `<div class="big"${this._more(m.curId)}>${cur}${target}</div>${line}`;
  }

  // A line of text; with an `entity`, a click (or Enter / Space) opens its graph.
  _line(icon, text, entity) {
    return `<div class="line"${this._more(entity)}>${svgIcon(icon)}<span>${esc(text)}</span></div>`;
  }

  // A line of several readings, [text, entity] each, every one opening its own graph.
  _lineParts(icon, parts) {
    if (parts.length < 2) return parts.length ? this._line(icon, ...parts[0]) : "";
    return `<div class="line parts">${svgIcon(icon)}<span>${parts.map(([text, entity]) => `<span class="pt"${this._more(entity)}>${esc(text)}</span>`).join(" · ")}</span></div>`;
  }

  _showTarget(m) {
    return m.on && (m.target != null || m.range != null);
  }

  _targetText(m) {
    if (!m.range) return this._temp(m.target);
    return `${fmtNum(this._locale(), m.range.low)}–${this._temp(m.range.high)}`;
  }

  // Segmented buttons, one per option; `action` gets the option in data-value. Many options: only the selected one
  // keeps its label, the others show their icon (with their label as tooltip and for screen readers).
  _segments(action, options, current, label, icon, extra = "", color) {
    // A single preset kept by a `presets` list still gets its button (a tap on it goes back to none).
    if (!options || options.length < (action === "preset" ? 1 : 2)) return "";
    const many = options.length > 4;
    return `<div class="segments" role="group">${options
      .map((o) => {
        const on = o === current;
        const text = esc(label(o));
        const short = many && !on;
        const tint = color ? ` style="--seg-color:${color(o)}"` : "";
        // Comfort −1 / −2 share comfort's icon: a button showing its icon only keeps its −1 / −2 to tell them apart
        // (shown on a short button, and on a narrow card where the labels not selected are hidden).
        const tag = COMFORT_TAGS[presetKey(o)] ? `<span class="tag" aria-hidden="true">${COMFORT_TAGS[presetKey(o)]}</span>` : "";
        return `<button class="seg${on ? " on" : ""}${short ? " short" : ""}" data-action="${action}" data-value="${esc(o)}"${extra} aria-pressed="${on}" title="${text}" aria-label="${text}"${tint}>${svgIcon(icon(o))}${short ? tag : `<span class="sl">${text}</span>${tag}`}</button>`;
      })
      .join("")}</div>`;
  }

  _controls(m) {
    const z = m.z;
    const c = this._config;
    const st = this._st(z.id);
    const a = st.attributes;
    const f = a.supported_features || 0;
    const hvac = a.hvac_modes || [];
    // Every mode but off (heat, auto, heat_cool; cool, dry or fan_only for a heat pump set by hand), off being the power
    // button next to them.
    const modes = hvac.filter((x) => x !== "off");
    const canOff = (hvac.includes("off") || f & CLIMATE_TURN_OFF) && !this._hidden(z, "power");
    const power = canOff ? this._powerBtn(m, z.index) : "";
    const segs = this._hidden(z, "modes") ? "" : this._segments("hvac", modes, m.mode, (o) => this._modeLabel(z.id, o), (o) => MODE_ICONS[o], ` data-zone="${z.index}"`);
    // Without mode buttons, the power button sits next to the target instead of on a row of its own.
    const row = segs ? `<div class="controls-row">${segs}${power}</div>` : "";
    let stepper = "";
    if (this._hidden(z, "target")) stepper = "";
    else if (m.range && this._showTarget(m)) {
      const low = this._t("target_low");
      const high = this._t("target_high");
      stepper = `<div class="steppers">${this._stepper(m, "temp_low", m.range.low, low, low)}${this._stepper(m, "temp_high", m.range.high, high, high)}</div>`;
    } else if ((m.extTarget || f & CLIMATE_TARGET) && this._showTarget(m)) stepper = this._stepper(m, "temp", m.target, this._t("target")) + this._scale(m);
    // The presets (comfort, eco, away, boost, frost protection…) as segmented buttons; a tap on the selected one goes
    // back to none when the entity offers it.
    // `show_presets: false` hides them, a `presets` list keeps only those (an empty list hides the row too).
    const keep = Array.isArray(c.presets) ? new Set(c.presets.map(String)) : null;
    const presets = (a.preset_modes || []).filter((p) => !keep || keep.has(p) || p === "none");
    let presetHtml = "";
    if (c.show_presets !== false && !this._hidden(z, "presets") && m.on && f & CLIMATE_PRESET && presets.filter((p) => p !== "none").length >= (keep ? 1 : 2)) {
      const shown = presets.filter((p) => p !== "none");
      presetHtml =
        shown.length <= 7
          ? this._segments("preset", shown.length >= 2 || keep ? shown : presets, a.preset_mode, (o) => this._presetLabel(z.id, o), presetIcon, ` data-zone="${z.index}"`)
          : `<label class="field"><span>${esc(this._t("preset"))}</span><select data-action="preset" data-zone="${z.index}">${presets
              .map((p) => `<option value="${esc(p)}"${p === a.preset_mode ? " selected" : ""}>${esc(this._presetLabel(z.id, p))}</option>`)
              .join("")}</select></label>`;
    }
    if (!segs && power) stepper = stepper ? `<div class="controls-row"><div class="target">${stepper}</div>${power}</div>` : `<div class="controls-row"><span class="target"></span>${power}</div>`;
    // A Versatile Thermostat: the timer button beside the presets (a preset for a while, #62).
    const timer = this._timerButton(m);
    if (timer) presetHtml = `<div class="controls-row">${presetHtml || "<span></span>"}${timer}</div>`;
    return `<div class="section">${row}${stepper}${presetHtml}${m.on ? this._selects(z, a, f, m.stove) : ""}</div>`;
  }

  // The timed preset's button (#62): lit while a timed preset runs, its time left in its tooltip.
  _timerButton(m) {
    if (!m.vtherm || this._hidden(m.z, "timer") || !m.on || this._config.show_timed_preset === false || !this._timedPresets(m.z).length) return "";
    const label = m.timed ? this._t("boost_left", { time: this._minutes(m.timed.left) }) : this._t("timed_preset");
    return `<button class="round timer${m.timed ? " on" : ""}" data-action="timer" data-zone="${m.z.index}" aria-pressed="${!!m.timed}" title="${esc(label)}" aria-label="${esc(label)}">${svgIcon("timer")}</button>`;
  }

  // The presets a timed preset offers: `timed_preset_presets`, else the thermostat's (none left out).
  _timedPresets(z) {
    const all = (this._st(z.id)?.attributes.preset_modes || []).filter((p) => p && p !== "none");
    const keep = Array.isArray(this._config.timed_preset_presets) ? this._config.timed_preset_presets.map(String) : null;
    return keep ? all.filter((p) => keep.includes(p)) : all;
  }

  _timedDurations() {
    const list = [].concat(this._config.timed_preset_durations ?? TIMED_DURATIONS).map(Number).filter((n) => Number.isFinite(n) && n >= 1 && n <= 1440);
    return list.length ? list : TIMED_DURATIONS;
  }

  // The timed preset popup, at the top of the card: the preset, the duration, Start; Stop now while one runs.
  _timerHtml() {
    const t = this._timer;
    const m = t && this._modelOf?.(t.zone);
    if (!m) return "";
    const presets = this._timedPresets(m.z);
    const seg = (action, values, current, label, icon) =>
      `<div class="segments" role="group">${values
        .map((v) => `<button class="seg${String(v) === String(current) ? " on" : ""}" data-action="${action}" data-value="${esc(v)}" data-zone="${m.z.index}" aria-pressed="${String(v) === String(current)}">${icon ? svgIcon(icon(v)) : ""}<span class="sl">${esc(label(v))}</span></button>`)
        .join("")}</div>`;
    const title = this._t("timed_title", { name: m.z.name });
    return (
      `<div class="backdrop" data-action="timer_backdrop"><div class="modal timed" role="dialog" aria-modal="true" aria-label="${esc(title)}">` +
      `<div class="msg">${svgIcon("timer")}<span>${esc(title)}</span></div>` +
      `<div class="mlabel">${esc(this._t("preset"))}</div>${seg("timer_preset", presets, t.preset, (p) => this._presetLabel(m.z.id, p), presetIcon)}` +
      `<div class="mlabel">${esc(this._t("timed_for"))}</div>${seg("timer_minutes", this._timedDurations(), t.minutes, (n) => this._minutes(n))}` +
      (m.timed ? `<div class="mskip">${esc(this._t("timed_running", { preset: this._presetLabel(m.z.id, m.timed.preset), time: this._minutes(m.timed.left) }))}</div>` : "") +
      `<div class="modal-actions">${m.timed ? `<button class="btn" data-action="timer_stop" data-zone="${m.z.index}">${esc(this._t("timed_stop"))}</button>` : ""}` +
      `<button class="btn" data-action="timer_cancel">${esc(this._t("ov_cancel"))}</button>` +
      `<button class="btn primary" data-action="timer_start" data-zone="${m.z.index}">${svgIcon("timer")}<span>${esc(this._t("timed_start"))}</span></button></div></div></div>`
    );
  }

  _openTimer(m) {
    const presets = this._timedPresets(m.z);
    const durations = this._timedDurations();
    const preset = presets.find((p) => presetKey(p) === "boost") || presets[0];
    this._timer = { zone: m.z.index, preset: m.timed?.preset && presets.includes(m.timed.preset) ? m.timed.preset : preset, minutes: durations.includes(30) ? 30 : durations[0] };
    this._refresh();
  }

  _closeTimer() {
    if (!this._timer) return;
    this._timer = null;
    this._timerClosed = Date.now();
    this._refresh();
  }

  // The fan and swing modes, and the target humidity, of a thermostat that has them (as ha-climate-air-card's thermostat
  // card): dropdowns calling climate.set_fan_mode, set_swing_mode, set_swing_horizontal_mode and set_humidity.
  _selects(z, a, f, stove) {
    const field = (label, data, options, current, text) =>
      `<label class="field"><span>${esc(label)}</span><select ${data} data-zone="${z.index}">${options
        .map((o) => `<option value="${esc(o)}"${String(o) === String(current) ? " selected" : ""}>${esc(text(o))}</option>`)
        .join("")}</select></label>`;
    const attr = (flag, key, list, service) => {
      const options = a[list] || [];
      if (!(f & flag) || options.length < 2) return "";
      // An Agua IOT stove's fan modes are its power levels, shown as buttons already.
      const levels = key === "fan_mode" && stove?.power?.id && AGUA_IOT.test(this._hass.entities?.[z.id]?.platform || "") ? this._powerLevels(stove.power) : null;
      if (levels && levels.length === options.length && levels.every((l, i) => l === String(options[i]))) return "";
      const text = (o) => this._attrLabel(z.id, key, o);
      return field(this._t(key), `data-action="attr" data-service="${service}" data-attr="${key}"`, options, a[key], text);
    };
    const items = [
      attr(CLIMATE_FAN_MODE, "fan_mode", "fan_modes", "set_fan_mode"),
      attr(CLIMATE_SWING, "swing_mode", "swing_modes", "set_swing_mode"),
      attr(CLIMATE_SWING_HORIZONTAL, "swing_horizontal_mode", "swing_horizontal_modes", "set_swing_horizontal_mode"),
    ];
    if (f & CLIMATE_TARGET_HUMIDITY && a.humidity != null) {
      const lo = Number(a.min_humidity ?? 30);
      const hi = Number(a.max_humidity ?? 99);
      const cur = Math.round(Number(a.humidity));
      const opts = new Set([cur]);
      for (let v = Math.ceil(lo / 5) * 5; v <= hi; v += 5) opts.add(v);
      const sorted = [...opts].filter((v) => v === cur || (v >= lo && v <= hi)).sort((x, y) => x - y);
      items.push(field(this._t("target_humidity"), 'data-action="attr" data-service="set_humidity" data-attr="humidity"', sorted, cur, (v) => `${v} %`));
    }
    const html = items.filter(Boolean).join("");
    return html ? `<div class="grid">${html}</div>` : "";
  }

  // One − / + stepper: `action` is temp (single target), temp_low or temp_high. The value is a spin button: arrow keys
  // (and Page Up / Down, Home / End) move it from the keyboard. At the entity's minimum or maximum its button is off.
  _stepper(m, action, value, label, hint) {
    const z = m.z;
    const pending = this._pending?.entity === z.id;
    const btn = (dir, key, icon, disabled) => {
      const text = hint ? `${this._t(key)} (${hint})` : this._t(key);
      return `<button class="round" data-action="${action}" data-value="${dir}" data-zone="${z.index}" title="${esc(text)}" aria-label="${esc(text)}"${disabled ? " disabled" : ""}>${svgIcon(icon)}</button>`;
    };
    const text = this._temp(value);
    return (
      '<div class="stepper">' +
      btn("-1", "temp_down", "minus", value != null && value <= m.min) +
      `<div class="tv${pending ? " pending" : ""}" role="spinbutton" tabindex="0" data-action="${action}" data-zone="${z.index}" aria-label="${esc(label)}" aria-valuenow="${value ?? ""}" aria-valuemin="${m.min}" aria-valuemax="${m.max}" aria-valuetext="${esc(text)}"><span class="tval">${esc(fmtNum(this._locale(), value))}<small> ${esc(this._unit())}</small></span><span class="tl">${esc(label)}</span></div>` +
      btn("1", "temp_up", "plus", value != null && value >= m.max) +
      "</div>"
    );
  }

  _scale(m) {
    const pct = (v) => Math.max(0, Math.min(100, ((v - m.min) / (m.max - m.min || 1)) * 100)).toFixed(1);
    const cur = m.cur != null ? `<div class="cur" style="left:${pct(m.cur)}%" title="${esc(this._temp(m.cur))}"></div>` : "";
    const loc = this._locale();
    return `<div class="scale" aria-hidden="true"><div class="fill" style="width:${pct(m.target)}%"></div>${cur}</div><div class="scale-labels" aria-hidden="true"><span>${esc(fmtNum(loc, m.min))}°</span><span>${esc(fmtNum(loc, m.max))}°</span></div>`;
  }

  _isCollapsed(key) {
    if (this._toggled?.has(key)) return this._toggled.get(key);
    const list = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
    if (list(this._config.expanded).includes(key)) return false;
    return ALWAYS_COLLAPSED.includes(key) || list(this._config.collapsed ?? DEFAULT_COLLAPSED).includes(key);
  }

  _sectionTitle(key, icon, label) {
    const closed = this._isCollapsed(key);
    return `<div class="section-title toggle-section" role="button" tabindex="0" data-action="toggle_section" data-section="${key}" aria-expanded="${!closed}">${svgIcon(icon)}<span>${esc(label)}</span>${svgIcon("chevron", "chevron")}</div>`;
  }

  _pilotSection(m) {
    const z = m.z;
    const closed = this._isCollapsed("pilot_wire");
    const body = closed
      ? ""
      : z.pilots
          .map((id) => {
            const mode = this._pilotState(z, id);
            const st = this._st(id);
            const off = unavailable(st);
            const opts = this._pilotOptions(z, id);
            const name = deviceName(this._hass, id) || this._label(id);
            const segs = off
              ? `<div class="muted">${esc(this._t("st_unavailable"))}</div>`
              : this._segments("pilot", opts, mode, (o) => this._t(`p_${o}`), (o) => PILOT_ICONS[o], ` data-entity="${esc(id)}" data-zone="${z.index}"`, (o) => PILOT_COLORS[o]);
            const watts = this._pilotPower(z, id);
            const draw = watts ? `<span class="pw-power${this._pilotHeats(z, id, mode) && mode && mode !== "off" ? " on" : ""}"${this._more(z.pilot_power[id])}>${svgIcon("flash")}${esc(watts)}</span>` : "";
            // Its energy today, beside its power: "1.2 kWh today", "1.2 kWh" alone on a narrow card.
            const kwh = this._energyToday(z.pilot_energy?.[id]);
            const nrg = kwh != null ? `<span class="pw-power pw-energy"${this._more(z.pilot_energy[id], `${this._t("ov_energy")} · ${this._kwh(kwh)}`)}>${svgIcon("energy")}<span class="el">${esc(this._t("energy_today_v", { v: this._kwh(kwh) }))}</span><span class="es">${esc(this._kwh(kwh))}</span></span>` : "";
            return `<div class="pilot"><div class="pilot-name" style="--pc:${mode ? PILOT_COLORS[mode] : IDLE}">${svgIcon(mode ? PILOT_ICONS[mode] : "radiator")}<span>${esc(name)}</span>${draw}${nrg}</div>${segs || `<div class="muted">${esc(mode ? this._t(`p_${mode}`) : this._fmtState(id))}</div>`}</div>`;
          })
          .join("");
    return `<div class="section">${this._sectionTitle("pilot_wire", "pilot", this._t("pilot_wire"))}${body}</div>`;
  }

  // A stove: where it is in its cycle (off → ignition → burning → cooling down), its power level as segmented buttons
  // (a number entity), the pellets left as a bar, and its flue gas, fan and ignitions as tiles.
  _stoveSection(m) {
    const z = m.z;
    const sv = m.stove;
    const closed = this._isCollapsed("stove");
    let body = "";
    if (!closed) {
      const at = sv.phase === "standby" ? 0 : STOVE_STEPS.indexOf(sv.phase);
      const steps = STOVE_STEPS.map((p, i) => {
        const label = i === 0 && sv.phase === "standby" ? this._t("ph_standby") : this._t(`ph_${p}`);
        const cls = i === at ? " on" : at > 0 && i < at ? " done" : "";
        return `${i ? `<span class="pline${at > 0 && i <= at ? " done" : ""}"></span>` : ""}<span class="phase${cls}"${i === at ? ' aria-current="step"' : ""}>${esc(label)}</span>`;
      }).join("");
      const phases = sv.phase === "alarm" ? `<div class="phases alarm">${svgIcon("alert")}<span>${esc(sv.alarm || this._t("ph_alarm"))}</span></div>` : `<div class="phases" role="list">${steps}</div>`;
      let power = "";
      const p = sv.power;
      if (p?.id && p.value != null) {
        const opts = this._powerLevels(p);
        const cur = String(+Number(p.value).toFixed(2));
        power = opts
          ? this._levels(z, "stove_power", this._t("stove_power"), p.id, opts, cur)
          : this._line("flash", `${this._t("stove_power")} ${fmtNum(this._locale(), p.value)}`, p.id);
      } else if (p?.value != null) power = this._line("flash", `${this._t("stove_power")} ${fmtNum(this._locale(), p.value)}`);
      const fanSel = sv.fans.map((f) => this._levels(z, "stove_fan", sv.fans.length > 1 && f.name ? `${this._t("stove_fan")} · ${f.name}` : this._t("stove_fan"), f.id, f.options, f.value)).join("");
      const pel = this._bar("pellets", z.ent.pellets, "pellets", this._t("pellets"), sv.pellets, sv.pelletsLow);
      const tiles = [
        ...this._boilerTiles(m),
        this._statTile("thermometer", this._t("flue_gas"), sv.flue, z.ent.flue_gas),
        sv.fans.length ? "" : this._statTile("fan", this._t("stove_fan"), sv.fan, z.ent.stove_fan),
        this._statTile("pellets", this._t("pellets"), sv.pelletsText, z.ent.pellets),
        this._statTile("fire", this._t("ignitions"), sv.ignitions != null ? fmtNum(this._locale(), sv.ignitions, 0) : null, z.ent.ignitions),
      ].join("");
      body = `${phases}${power}${fanSel}${pel}${tiles ? `<div class="stiles">${tiles}</div>` : ""}`;
    }
    // A pellet boiler burns as a stove does: the same section, titled as a boiler, with its water readings.
    const boiler = !!m.boiler;
    return `<div class="section stove" style="--hc-color:${m.color}">${this._sectionTitle("stove", boiler ? "boiler" : "stove", this._t(boiler ? "sec_boiler" : "sec_stove"))}${body}</div>`;
  }

  // ── Fires (a wood stove's or a fireplace's) ──
  // The flue's statistics, kept per card and asked for again every FIRE_TTL (never while off the page): the 5-minute
  // means and maxima of the last 7 days (the recorder keeps them 10 days), of the flue and of the room's sensor, and the
  // hourly ones of the flue since the season began, for the older fires.
  _fireStats(flue, room) {
    const h = this._hass;
    if (!flue || typeof h?.callWS !== "function") return null;
    const tz = h.config?.time_zone;
    const now = Date.now();
    const week = tzDayStart(tz, now, -6);
    const from = Math.min(seasonStart(tz, now), week);
    const key = `${flue}|${room || ""}|${week}`;
    this._fires ??= new Map();
    const hit = this._fires.get(flue);
    if (this._gone || (hit?.key === key && (hit.pending || now - hit.at < FIRE_TTL))) return hit || null;
    const entry = { key, at: now, pending: true, week, five: hit?.key === key ? hit.five : null, hours: hit?.key === key ? hit.hours : null };
    this._fires.set(flue, entry);
    const ask = (msg) => Promise.resolve().then(() => h.callWS(msg)).catch(() => null);
    Promise.all([
      ask({ type: "recorder/statistics_during_period", start_time: new Date(week).toISOString(), statistic_ids: [flue, room].filter(Boolean), period: "5minute", types: ["mean", "max"] }),
      ask({ type: "recorder/statistics_during_period", start_time: new Date(from).toISOString(), statistic_ids: [flue], period: "hour", types: ["max"] }),
    ]).then(([five, hours]) => {
      Object.assign(entry, { pending: false, at: Date.now(), five: five || entry.five, hours: hours || entry.hours });
      if (!this._gone && this._fires.get(flue) === entry) this._refresh();
    });
    return entry;
  }

  // The fire now and its history: the flue now and the thresholds in its unit, whether it burns, since when, how much
  // the room warmed since, tonight's flue curve, the fires of the last 7 days and of the season, the chimney sweep.
  _fireModel(m) {
    const c = this._config;
    const z = m.z;
    const tz = this._hass.config?.time_zone;
    const now = Date.now();
    const flueId = z.ent.flue_gas;
    const flueSt = this._st(flueId);
    const unit = flueSt?.attributes.unit_of_measurement || this._unit();
    const lit = inUnit(Number(c.fire_lit ?? FIRE_LIT), unit);
    const reload = inUnit(Number(c.reload_below ?? RELOAD_BELOW), unit);
    const flue = numOf(flueSt);
    const wood = !z.ent.pellets;
    const stats = this._fireStats(flueId, z.ent.indoor_temp);
    const day = tzDayStart(tz, now);
    const week = tzDayStart(tz, now, -6);
    const curve = statRows(stats?.five?.[flueId], "mean");
    // The last 7 days from their 5-minute maxima, the older fires from the hourly ones; a wood fire's loads are the
    // times the flue rose again over the reload line after falling under it.
    const recent = fireSessions(statRows(stats?.five?.[flueId], "max"), lit).map((f) => ({ ...f, loads: wood ? loadsOf(curve, f, reload) : 0 }));
    const older = fireSessions(statRows(stats?.hours?.[flueId], "max").filter((r) => r.end <= week), lit);
    const burning = flue != null ? flue > lit : m.stove?.phase === "burning" || m.stove?.phase === "ignition";
    const fires = [...older, ...recent];
    // The fire going on: the last one, while the flue is hot and its statistics end less than 2 hours ago.
    const open = burning && fires.length > 0 && now - fires[fires.length - 1].end <= 2 * 3600000;
    const current = open ? { ...fires[fires.length - 1], end: now } : null;
    // Without statistics: lit when the stove's status or the flue sensor last changed.
    let litAt = current?.start ?? null;
    if (burning && litAt == null) litAt = Date.parse((this._st(z.ent.stove_status) || flueSt)?.last_changed) || null;
    const all = open ? [...fires.slice(0, -1), current] : fires;
    // The room when the fire was lit: its 5-minute mean then.
    const before = litAt != null ? statRows(stats?.five?.[z.ent.indoor_temp], "mean").filter((r) => r.start <= litAt).pop() : null;
    const warmed = burning && before && m.cur != null ? m.cur - before.v : null;
    // The last 7 days, today last: the fires lit that day and the time they burnt.
    const days = Array.from({ length: 7 }, (_, i) => {
      const from = tzDayStart(tz, now, i - 6);
      const to = tzDayStart(tz, now, i - 5);
      const list = all.filter((f) => f.start >= from && f.start < to);
      return { from, n: list.length, ms: burnt(list), today: i === 6 };
    });
    const season = all.filter((f) => f.start >= seasonStart(tz, now));
    // Tonight's curve starts on the hour before the first fire of the day (half an hour ahead), or at midnight.
    const first = all.find((f) => f.end > day);
    const hour = 3600000;
    const from = first ? Math.max(day, Math.floor((Math.max(first.start, day) - hour / 2 - day) / hour) * hour + day) : day;
    return {
      unit, lit, reload, flue, wood, burning, litAt, warmed, curve: curve.filter((r) => r.start >= from), from, now, days,
      known: !!(stats && (stats.five || stats.hours)) && fires.length + curve.length > 0,
      season: { n: season.length, ms: burnt(season), last: season.filter((f) => f !== current).reverse().slice(0, 2) },
      sweep: sweepDue(sweepDate(this._hass, c.chimney_sweep, tz), c.sweep_every, now, tz),
    };
  }

  // A time of day in Home Assistant's time zone, 12 or 24 hours as its profile says.
  _clock(t) {
    const tf = this._hass.locale?.time_format;
    const cycle = tf === "24" ? { hourCycle: "h23" } : tf === "12" ? { hourCycle: "h12" } : {};
    try {
      return new Intl.DateTimeFormat(this._locale(), { hour: "2-digit", minute: "2-digit", ...cycle, timeZone: this._hass.config?.time_zone || undefined }).format(t);
    } catch {
      return new Date(t).toTimeString().slice(0, 5);
    }
  }

  _dayLabel(t, opts) {
    try {
      return new Intl.DateTimeFormat(this._locale(), { ...opts, timeZone: this._hass.config?.time_zone || undefined }).format(t);
    } catch {
      return new Date(t).toDateString();
    }
  }

  // A count in words, by the language's plural rules (`key_one`, `key_few`… else `key_other`).
  _plural(key, n) {
    let cat = "other";
    try {
      cat = new Intl.PluralRules(this._locale()).select(n);
    } catch {
      // The other form.
    }
    const vars = { n: fmtNum(this._locale(), n, 0) };
    const text = this._t(`${key}_${cat}`, vars);
    return text === `${key}_${cat}` ? this._t(`${key}_other`, vars) : text;
  }

  // A burning time, short: "2 h 14", "45 min", "96 h" (whole hours from 10 hours on).
  _burnt(ms) {
    const n = Math.round(ms / 60000);
    const h = Math.floor(n / 60);
    const mn = n % 60;
    if (!h) return `${n} min`;
    return h >= 10 || !mn ? `${Math.round(n / 60)} h` : `${h} h ${String(mn).padStart(2, "0")}`;
  }

  // A figure of the fire: its label, its value (in the zone's color for the flue) and a line under it.
  _fireTile(label, value, sub, ent, hot) {
    if (value == null || value === "") return "";
    return `<div class="ftile${hot ? " hot" : ""}"${ent ? ` data-entity="${esc(ent)}" role="button" tabindex="0"` : ""}><span class="fl">${esc(label)}</span><span class="fv">${esc(value)}</span>${sub ? `<span class="fs">${esc(sub)}</span>` : ""}</div>`;
  }

  // A part of the fires' section: its title in capitals, a figure on its right.
  _fireHead(label, right) {
    return `<div class="fhead"><span>${esc(label)}</span>${right ? `<span>${esc(right)}</span>` : ""}</div>`;
  }

  // Tonight's flue, from the hour before the fire to now: its 5-minute means as an area.
  _flueCurve(f) {
    const pts = f.curve;
    if (pts.length < 2) return "";
    const W = 332;
    const H = 56;
    const span = Math.max(f.now - f.from, 3600000);
    const top = Math.max(f.lit * 4, ...pts.map((r) => r.v), f.flue ?? 0) * 1.15;
    const xy = (r) => `${(((Math.min(r.start + 150000, f.now) - f.from) / span) * W).toFixed(1)},${(H - (Math.max(0, r.v) / top) * H).toFixed(1)}`;
    const line = pts.map(xy).join(" ");
    const x0 = (((pts[0].start + 150000 - f.from) / span) * W).toFixed(1);
    const x1 = (((Math.min(pts[pts.length - 1].start + 150000, f.now) - f.from) / span) * W).toFixed(1);
    const temp = `${fmtNum(this._locale(), f.reload, 0)} ${f.unit}`;
    return `${this._fireHead(this._t("fire_today"))}<div class="fbox fcurve"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><polygon class="fa" points="${x0},${H} ${line} ${x1},${H}"/><polyline class="fln" points="${line}"/></svg>
      <div class="fx"><span>${esc(this._clock(f.from))}</span>${f.wood ? `<span>${esc(this._t("fire_reload_line", { t: temp }))}</span>` : ""}<span>${esc(this._t("fire_now"))}</span></div></div>`;
  }

  // The last 7 days: a bar a day, as long as the fires burnt, today's in the zone's color.
  _fireWeek(f) {
    const n = f.days.reduce((s, d) => s + d.n, 0);
    const ms = f.days.reduce((s, d) => s + d.ms, 0);
    const max = Math.max(...f.days.map((d) => d.ms), 3600000);
    const cols = f.days
      .map((d) => `<div class="fd${d.today ? " today" : ""}" title="${esc(`${this._dayLabel(d.from, { weekday: "long" })} · ${this._plural("fire_n", d.n)} · ${this._burnt(d.ms)}`)}"><div class="fb"><i style="height:${d.ms ? Math.max(3, Math.round((d.ms / max) * 36)) : 0}px"></i></div><span>${esc(this._dayLabel(d.from, { weekday: "short" }))}</span></div>`)
      .join("");
    return `${this._fireHead(this._t("fire_week"), `${this._plural("fire_n", n)} · ${this._burnt(ms)}`)}<div class="fweek">${cols}</div>`;
  }

  // The chimney sweep: due in N days (in the warning color within a month, overdue in red), every year or N months,
  // the bar the time gone since the last one.
  _fireSweep(f) {
    const s = f.sweep;
    if (!s) return "";
    const ent = /^[a-z_]+\.\w+$/.test(String(this._config.chimney_sweep || "")) ? this._config.chimney_sweep : "";
    let when;
    try {
      when = new Intl.RelativeTimeFormat(this._locale(), { numeric: "auto" }).format(s.days, "day");
    } catch {
      when = String(s.days);
    }
    const text = this._t(s.days < 0 ? "fire_sweep_over" : "fire_sweep_due", { when });
    const date = this._dayLabel(s.next, { day: "numeric", month: "short" });
    const sub = s.months === 12 ? this._t("fire_sweep_year", { date }) : this._t("fire_sweep_every", { n: s.months, date });
    return `${this._fireHead(this._t("fire_sweep"))}<div class="fbox fsweep${s.days <= 30 ? " low" : ""}${s.days < 0 ? " over" : ""}"${ent ? ` data-entity="${esc(ent)}" role="button" tabindex="0"` : ""}><div class="fsl"><b>${esc(text)}</b><span>${esc(sub)}</span></div><div class="ftrack"><i style="width:${Math.round(Math.min(1, s.frac) * 100)}%"></i></div></div>`;
  }

  // The season since 1 September, folded by default: its fires, hours and wood, then the last two fires.
  _fireSeason(f) {
    const loc = this._locale();
    const closed = this._isCollapsed("season");
    const sum = `${this._plural("fire_n", f.season.n)} · ${this._burnt(f.season.ms)}`;
    const head = `<div class="section-title toggle-section fseason" role="button" tabindex="0" data-action="toggle_section" data-section="season" aria-expanded="${!closed}">${svgIcon("chevron", "chevron")}<span>${esc(this._t("sec_season"))}</span><span class="fsum">${esc(sum)}</span></div>`;
    if (closed) return head;
    const per = Number(this._config.wood_per_hour);
    const amount = per > 0 ? (f.season.ms / 3600000) * per : null;
    const woodText = amount != null ? `≈ ${fmtNum(loc, amount, amount < 10 ? 1 : 0)} ${this._config.wood_unit || "kg"}` : null;
    const rows = f.season.last
      .map((s) => {
        const loads = s.loads > 1 ? ` · ${this._plural("fire_loads", s.loads)}` : "";
        return `<div class="frow"><span class="fi">${svgIcon("fire")}</span><span class="fm"><b>${esc(this._dayLabel(s.start, { weekday: "long" }))}</b><span>${esc(`${this._clock(s.start)} – ${this._clock(s.end)}${loads}`)}</span></span><b>${esc(this._burnt(s.end - s.start))}</b></div>`;
      })
      .join("");
    return `${head}<div class="ftiles">${this._fireTile(this._t("fire_s_fires"), fmtNum(loc, f.season.n, 0))}${this._fireTile(this._t("fire_s_hours"), this._burnt(f.season.ms))}${this._fireTile(this._t("fire_s_wood"), woodText)}</div>${rows ? `<div class="frows">${rows}</div>` : ""}`;
  }

  // A wood stove's or a fireplace's fires: the flue, the room and when it was lit; tonight's flue; the last 7 days; the
  // chimney sweep; and the season, folded.
  _fireSection(m) {
    const f = m.fire || this._fireModel(m);
    // A stove with a thermostat shows its fires once the recorder has some (its stove section has the flue now).
    if (!m.fireplace && !f.known) return "";
    const z = m.z;
    const loc = this._locale();
    const flueSub = !f.burning ? this._t("fire_out") : f.wood && f.flue != null && f.flue < f.reload ? this._t("fire_reload") : this._t("fire_good");
    const warmed = f.warmed != null ? this._t("fire_warmed", { t: `${f.warmed >= 0 ? "+" : "−"}${fmtNum(loc, Math.abs(f.warmed), 1)}` }) : "";
    const lastFire = !f.burning ? f.season.last[0] : null;
    const tiles = [
      this._fireTile(this._t("fire_flue"), f.flue == null ? null : `${fmtNum(loc, f.flue, 0)} ${f.unit}`, flueSub, z.ent.flue_gas, f.burning),
      this._fireTile(this._t("fire_room"), m.cur != null ? this._temp(m.cur) : null, warmed, z.ent.indoor_temp),
      f.litAt != null
        ? this._fireTile(this._t("fire_lit_at"), this._clock(f.litAt))
        : lastFire
          ? this._fireTile(this._t("fire_last"), lastFire.start >= tzDayStart(this._hass.config?.time_zone, f.now) ? this._clock(lastFire.end) : this._dayLabel(lastFire.end, { weekday: "short" }), this._burnt(lastFire.end - lastFire.start))
          : "",
    ].join("");
    const history = f.known ? `${this._flueCurve(f)}${this._fireWeek(f)}` : "";
    return `<div class="section fires" style="--hc-color:${m.color}">${tiles ? `<div class="ftiles">${tiles}</div>` : ""}${history}${this._fireSweep(f)}${f.known ? this._fireSeason(f) : ""}</div>`;
  }

  // A level pressed (a stove's power or fan speed): the button shows it is taken into account (`pending`) until the
  // entity reports the level, the call fails or LEVEL_WAIT passes, since a cloud stove takes a while to answer.
  _setLevel(entity, value, run) {
    this._clearLevel(entity);
    this._levelBusy ??= new Map();
    const timer = setTimeout(() => {
      this._clearLevel(entity);
      this._refresh();
    }, LEVEL_WAIT);
    this._levelBusy.set(entity, { value: String(value), timer });
    this._refresh();
    return run().then((ok) => {
      if (!ok && this._levelBusy?.has(entity)) {
        this._clearLevel(entity);
        this._refresh();
      }
      return ok;
    });
  }

  _clearLevel(entity) {
    clearTimeout(this._levelBusy?.get(entity)?.timer);
    this._levelBusy?.delete(entity);
  }

  // The on / off button: pending (as a pressed level) until the zone reports the state asked for.
  _powerBtn(m, zone) {
    const key = `power:${m.z.id}`;
    let wait = this._levelBusy?.get(key)?.value;
    if (wait === String(m.on)) {
      this._clearLevel(key);
      wait = null;
    }
    const label = esc(this._t("power"));
    return `<button class="round power${m.on ? " on" : ""}${wait != null ? " pending" : ""}"${wait != null ? ' aria-busy="true"' : ""} data-action="power" data-zone="${zone}" aria-pressed="${m.on}" title="${label}" aria-label="${label}">${svgIcon("power")}</button>`;
  }

  // The power levels a stove's number offers as strings (2 to 9 of them), else null.
  _powerLevels(p) {
    const n = Math.round((p.max - p.min) / p.step) + 1;
    return n >= 2 && n <= 9 ? Array.from({ length: n }, (_, i) => String(+(p.min + i * p.step).toFixed(2))) : null;
  }

  // Levels as segmented buttons (a stove's power, its fan speed): the one at `cur` is on, a press runs `action`.
  _levels(z, action, label, entity, opts, cur) {
    const id = `${action}-${this._uid}-${z.index}-${entity.replace(/\W/g, "_")}`;
    let wait = this._levelBusy?.get(entity)?.value;
    if (wait === cur) {
      this._clearLevel(entity);
      wait = null;
    }
    // A duct's fan speeds read as Home Assistant translates them (« Off », « Auto »), the raw value when it has none.
    const st = action === "stove_fan" ? this._hass?.states?.[entity] : null;
    const text = (o) => (st && this._hass.formatEntityAttributeValue?.(st, "fan_mode", o)) || o;
    const btns = opts
      .map((o) => {
        const on = o === cur;
        return `<button class="seg${on ? " on" : ""}${o === wait ? " pending" : ""}"${o === wait ? ' aria-busy="true"' : ""} data-action="${action}" data-value="${esc(o)}" data-entity="${esc(entity)}" data-zone="${z.index}" aria-pressed="${on}" aria-label="${esc(`${label} ${text(o)}`)}"><span class="sl">${esc(text(o))}</span></button>`;
      })
      .join("");
    return `<div class="field-label" id="${id}">${esc(label)}</div><div class="segments levels" role="group" aria-labelledby="${id}">${btns}</div>`;
  }

  // A level as a bar (a stove's pellets, an oil tank's fuel), in the warning color when low; "" without a level.
  _bar(cls, ent, icon, label, pct, low) {
    if (pct == null) return "";
    return `<div class="pellets ${cls}${low ? " low" : ""}" data-entity="${esc(ent || "")}" role="button" tabindex="0"><div class="pl"><span>${svgIcon(icon)}${esc(label)}</span><span>${esc(fmtNum(this._locale(), pct, 0))} %</span></div><div class="ptrack"><i style="width:${pct}%"></i></div></div>`;
  }

  // A reading as a tile, opening its entity; "" without a value.
  _statTile(icon, label, value, ent) {
    return value == null || value === "" ? "" : `<div class="stile"${ent ? ` data-entity="${esc(ent)}" role="button" tabindex="0"` : ""}><span class="sl">${svgIcon(icon)}${esc(label)}</span><span class="sv">${esc(value)}</span></div>`;
  }

  // A boiler's water readings as tiles: flow, return, the burner's modulation and the pressure.
  _boilerTiles(m) {
    const b = m.boiler;
    if (!b) return [];
    const e = m.z.ent;
    return [
      this._statTile("thermometer", this._t("flow_temp"), b.flow, e.flow_temp),
      this._statTile("thermometer", this._t("return_temp"), b.ret, e.return_temp),
      this._statTile("fire", this._t("modulation"), b.modulation, e.modulation || e.burner),
      this._statTile("gauge", this._t("pressure"), b.pressure, e.pressure),
    ];
  }

  // A gas or oil boiler: its fuel tank as a bar, its water readings as tiles, its tank's level when not a %.
  _boilerSection(m) {
    const z = m.z;
    const b = m.boiler;
    const closed = this._isCollapsed("boiler");
    let body = "";
    if (!closed) {
      const tiles = [...this._boilerTiles(m), this._statTile("fuel", this._t("fuel"), b.fuelText, z.ent.fuel)].join("");
      body = `${this._bar("fuel", z.ent.fuel, "fuel", this._t("fuel"), b.fuel, b.fuelLow)}${tiles ? `<div class="stiles">${tiles}</div>` : ""}`;
    }
    if (!body && !closed) return "";
    return `<div class="section boiler" style="--hc-color:${m.color}">${this._sectionTitle("boiler", "boiler", this._t("sec_boiler"))}${body}</div>`;
  }

  // A schedule's state: on or off, until its next change (*On until 22:00*, a weekday when it is not today).
  _scheduleState(id) {
    const st = this._st(id);
    const loc = this._locale();
    const time = new Intl.DateTimeFormat(loc, { hour: "2-digit", minute: "2-digit" });
    const next = st.attributes.next_event ? new Date(st.attributes.next_event) : null;
    const now = new Date();
    let when = "";
    if (next && !Number.isNaN(next.getTime())) {
      const sameDay = next.toDateString() === now.toDateString();
      when = sameDay ? time.format(next) : `${new Intl.DateTimeFormat(loc, { weekday: "short" }).format(next)} ${time.format(next)}`;
    }
    // A Scheduler component switch: on means enabled; on or off then comes from its slots (#54). So it is for a Schedule
    // Creator plan, and for Chauffage's sensor, unavailable while its thermostat is paused (#89).
    const chauffage = !!chauffageThermostat(this._hass, id);
    const own = ownWeek(this._hass, st) || (chauffage && { week: SCHEDULES.get(id)?.week, enabled: st.state !== "unavailable" });
    if (own) {
      if (!own.enabled) return { on: false, text: this._t("sch_disabled") };
      // A slot whose condition is not met does nothing; a week not read yet says no time.
      if (own.held) return { on: false, text: this._t("sch_off") };
      if (!own.week) return { on: st.state !== "unknown", text: this._t(st.state !== "unknown" ? "sch_on" : "sch_off") };
      const n = weekNow(own.week, now);
      when = "";
      if (n.next) when = n.next.toDateString() === now.toDateString() ? time.format(n.next) : `${new Intl.DateTimeFormat(loc, { weekday: "short" }).format(n.next)} ${time.format(n.next)}`;
      return { on: n.on, text: n.on ? (when ? this._t("sch_on_until", { time: when }) : this._t("sch_on")) : when ? this._t("sch_off_until", { time: when }) : this._t("sch_off") };
    }
    const on = st.state === "on";
    return { on, text: on ? (when ? this._t("sch_on_until", { time: when }) : this._t("sch_on")) : when ? this._t("sch_off_until", { time: when }) : this._t("sch_off") };
  }

  _scheduleSection(m) {
    const z = m.z;
    const st = this._st(z.schedule);
    const loc = this._locale();
    const now = new Date();
    const { on, text: state } = this._scheduleState(z.schedule);
    const label = `${this._t("schedule")} · ${st.attributes.friendly_name || z.schedule}`;
    const closed = this._isCollapsed("schedule");
    let body = `<div class="sched-state" role="button" tabindex="0" data-entity="${esc(z.schedule)}"><span class="dot ${on ? "on" : "off"}"></span><b>${esc(state)}</b></div>`;
    const own = closed ? null : ownWeek(this._hass, st);
    if (own) body += this._week(own.week, now, loc);
    else if (!closed) {
      const entry = SCHEDULES.get(z.schedule);
      if (!entry || (entry.week === undefined && entry.loading)) body += `<div class="muted">${esc(this._t("sch_loading"))}</div>`;
      else if (!entry.week) body += `<div class="muted">${esc(this._t("sch_none"))}</div>`;
      else body += this._week(entry.week, now, loc);
    }
    return `<div class="section">${this._sectionTitle("schedule", "calendar", label)}${body}</div>`;
  }

  // The week as seven rows (Monday first), the time slots on a 24 h track; today's row carries a "now" line.
  _week(week, now, loc) {
    const dayFmt = new Intl.DateTimeFormat(loc, { weekday: "short" });
    const today = (now.getDay() + 6) % 7;
    const minutes = now.getHours() * 60 + now.getMinutes();
    const time = new Intl.DateTimeFormat(loc, { hour: "2-digit", minute: "2-digit" });
    const at = (min) => time.format(new Date(2024, 0, 1, Math.floor(min / 60), min % 60));
    // Slots setting a temperature (a Scheduler component's) are shaded by it: the warmest strongest.
    const temps = week.flat().map((s) => s[2]).filter(Number.isFinite);
    const lo = Math.min(...temps);
    const hi = Math.max(...temps);
    // A slot setting a preset or a pilot wire order instead: comfort strong, eco and the night lighter, frost protection
    // and away the lightest.
    const level = (preset) => ({ comfort: 1, boost: 1, comfort_1: 0.85, home: 0.85, activity: 0.85, comfort_2: 0.7, eco: 0.55, sleep: 0.55, frost: 0.4, away: 0.4 })[presetKey(preset)] ?? 0.7;
    const shade = (temp, preset) => {
      if (Number.isFinite(temp)) return hi > lo ? `;opacity:${(0.4 + (0.6 * (temp - lo)) / (hi - lo)).toFixed(2)}` : "";
      return preset ? `;opacity:${level(preset).toFixed(2)}` : "";
    };
    const what = (temp, preset) => (Number.isFinite(temp) ? ` · ${this._temp(temp)}` : preset ? ` · ${this._presetLabel(null, preset)}` : "");
    const span = ([from, to, temp, preset]) => `${at(from)}–${to >= 1440 ? "24:00" : at(to)}${what(temp, preset)}`;
    const rows = week
      .map((slots, i) => {
        // 2024-01-01 was a Monday.
        const name = dayFmt.format(new Date(2024, 0, 1 + i));
        const t = i === today ? " today" : "";
        const blocks = slots
          .map((s) => `<span class="slot" style="left:${((s[0] / 1440) * 100).toFixed(2)}%;width:${(((s[1] - s[0]) / 1440) * 100).toFixed(2)}%${shade(s[2], s[3])}" title="${esc(span(s))}"></span>`)
          .join("");
        const nowLine = i === today ? `<span class="now" style="left:${((minutes / 1440) * 100).toFixed(2)}%"></span>` : "";
        const desc = slots.length ? slots.map(span).join(", ") : "—";
        return `<span class="day${t}">${esc(name)}</span><div class="track${t}" role="img" aria-label="${esc(`${name}: ${desc}`)}">${blocks}${nowLine}</div>`;
      })
      .join("");
    return `<div class="week">${rows}<div class="hours" aria-hidden="true"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div></div>`;
  }

  // The thermostat's other switches (child lock, window detection, display…) as option toggles.
  _options(z) {
    const items = z.switches
      .map((id) => {
        const st = this._st(id);
        const info = switchInfo(id, this._hass.entities?.[id]?.translation_key);
        const on = st.state === "on";
        const label = info ? this._t(`sw_${info[2]}`) : this._label(id);
        return `<button class="toggle${on ? " on" : ""}" data-action="toggle" data-entity="${esc(id)}" aria-pressed="${on}"${unavailable(st) ? " disabled" : ""}>${svgIcon(info?.[1] || "toggle")}${esc(label)}</button>`;
      })
      .join("");
    return `<div class="section"><div class="section-title">${svgIcon("tune")}<span>${esc(this._t("options"))}</span></div><div class="toggles">${items}</div></div>`;
  }

  // ── Actions ──
  _zoneAt(el) {
    const i = Number(el?.dataset?.zone);
    return this._zonesNow?.[Number.isInteger(i) ? i : this._zone];
  }

  _onClick(ev) {
    const el = ev.composedPath().find((n) => n.dataset && (n.dataset.action || n.dataset.entity));
    if (!el || el.disabled) return;
    ev.stopPropagation();
    const d = el.dataset;
    const z = this._zoneAt(el);
    switch (d.action) {
      case "zoom":
        return this._toggleZoom(ev);
      case "zone":
        return this._selectZone(Number(d.zone), ev);
      case "toggle_section":
        this._toggled = new Map(this._toggled).set(d.section, !this._isCollapsed(d.section));
        return this._refresh();
      case "hvac":
        return this._call("climate", "set_hvac_mode", { entity_id: z.id, hvac_mode: d.value });
      case "power":
        return this._power(z);
      case "timer":
        return this._openTimer(this._model(z));
      case "timer_preset":
        this._timer = { ...this._timer, preset: d.value };
        return this._refresh();
      case "timer_minutes":
        this._timer = { ...this._timer, minutes: Number(d.value) };
        return this._refresh();
      case "timer_start": {
        const { preset, minutes } = this._timer || {};
        this._closeTimer();
        if (preset && minutes) return this._call("versatile_thermostat", "set_timed_preset", { entity_id: z.id, preset, duration_minutes: minutes });
        return;
      }
      case "timer_stop":
        this._closeTimer();
        return this._call("versatile_thermostat", "cancel_timed_preset", { entity_id: z.id });
      case "timer_cancel":
        return this._closeTimer();
      case "timer_backdrop":
        if (ev.composedPath()[0] === el) this._closeTimer();
        return;
      case "attr":
        return;
      case "preset": {
        if (el.tagName === "SELECT") return;
        const st = this._st(z.id);
        // A tap on the selected preset goes back to none (manual) when the entity offers it.
        const back = st.attributes.preset_mode === d.value && (st.attributes.preset_modes || []).includes("none");
        return this._call("climate", "set_preset_mode", { entity_id: z.id, preset_mode: back ? "none" : d.value });
      }
      case "pilot":
        return this._setPilot(z, d.entity, d.value);
      case "stove_power":
        return this._setLevel(d.entity, d.value, () => this._call("number", "set_value", { entity_id: d.entity, value: Number(d.value) }));
      case "stove_fan":
        return this._setLevel(d.entity, d.value, () => this._call("climate", "set_fan_mode", { entity_id: d.entity, fan_mode: d.value }));
      case "toggle":
        return this._call("switch", "toggle", { entity_id: d.entity });
      case "temp":
      case "temp_low":
      case "temp_high":
        if (el.tagName === "BUTTON") this._step(z, Number(d.value), d.action === "temp" ? null : d.action.slice(5));
        return;
      default:
        if (d.entity) this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: d.entity, ...(d.view ? { view: d.view } : {}) }, bubbles: true, composed: true }));
    }
  }

  _onChange(ev) {
    const el = ev.target;
    const d = el?.dataset;
    if (el?.tagName !== "SELECT" || !["preset", "attr"].includes(d.action)) return;
    const z = this._zoneAt(el);
    if (d.action === "preset") this._call("climate", "set_preset_mode", { entity_id: z.id, preset_mode: el.value });
    else this._call("climate", d.service, { entity_id: z.id, [d.attr]: d.attr === "humidity" ? Number(el.value) : el.value });
    el.blur();
  }

  // Enter / Space act as a click on an element with the button role; arrows move a target spin button.
  _onKey(ev) {
    const el = ev.target;
    if (ev.key === "Escape" && this._timer) {
      ev.stopPropagation();
      return this._closeTimer();
    }
    const role = el?.getAttribute?.("role");
    if (role === "spinbutton") {
      const dirs = { ArrowUp: 1, ArrowRight: 1, PageUp: 4, ArrowDown: -1, ArrowLeft: -1, PageDown: -4, Home: -1000, End: 1000 };
      if (!(ev.key in dirs)) return;
      ev.preventDefault();
      const action = el.dataset.action;
      this._step(this._zoneAt(el), dirs[ev.key], action === "temp" ? null : action.slice(5));
      return;
    }
    if ((ev.key === "Enter" || ev.key === " ") && (role === "button" || role === "tab") && el.tagName !== "BUTTON") {
      ev.preventDefault();
      el.click();
    }
  }

  _selectZone(i) {
    this._zone = i;
    this._refresh();
  }

  // Off, or back on: set_hvac_mode with the mode it had (heat first), which every thermostat takes, unlike turn_on.
  // An entity without an off mode but with the turn off feature is turned off with climate.turn_off.
  _power(z) {
    const st = this._st(z.id);
    const modes = st.attributes.hvac_modes || [];
    // A zone paused by Versatile Thermostat's auto start/stop is turned off for good: its mode set to off.
    if (st.state === "off" && autoStopped(st.attributes)) return this._call("climate", "set_hvac_mode", { entity_id: z.id, hvac_mode: "off" });
    const key = `power:${z.id}`;
    if (st.state !== "off") {
      this._lastMode = { ...this._lastMode, [z.id]: st.state };
      if (!modes.includes("off")) return this._setLevel(key, false, () => this._call("climate", "turn_off", { entity_id: z.id }));
      return this._setLevel(key, false, () => this._call("climate", "set_hvac_mode", { entity_id: z.id, hvac_mode: "off" }));
    }
    const mode = [this._lastMode?.[z.id], "heat", "auto", "heat_cool"].find((x) => x && modes.includes(x));
    return this._setLevel(key, true, () => (mode ? this._call("climate", "set_hvac_mode", { entity_id: z.id, hvac_mode: mode }) : this._call("climate", "turn_on", { entity_id: z.id })));
  }

  // The service call that sets a pilot wire radiator to an order: [domain, service, data], or null when it has none.
  _pilotCall(z, id, mode) {
    if (id === this._config.program_entity) return null;
    if (id.startsWith("switch.")) return ["switch", (pilotMode(z.switch_on) || "comfort") === mode ? "turn_on" : "turn_off", { entity_id: id }];
    const option = (this._st(id)?.attributes.options || []).find((o) => pilotMode(o) === mode);
    return option == null ? null : ["select", "select_option", { entity_id: id, option }];
  }

  _setPilot(z, id, mode) {
    const call = this._pilotCall(z, id, mode);
    if (call) return this._call(...call);
  }

  // Each tap moves the target by one step at once on screen; the service is called once the taps stop, and the new
  // target stays shown until the entity reports it (TEMP_SETTLE at most, at once if the call is refused). `bound`
  // (low or high) moves that end of a range, which keeps at least one step between the two.
  _step(z, dir, bound) {
    if (z?.target_entity) {
      const ext = this._extTarget(z);
      if (ext && !bound) this._stepExt(z.id, ext, dir);
      return;
    }
    const st = this._st(z?.id);
    if (!st || unavailable(st)) return;
    const a = st.attributes;
    const step = Number(a.target_temp_step) || (this._unit() === "°F" ? 1 : 0.5);
    const min = Number(a.min_temp ?? 7);
    const max = Number(a.max_temp ?? 35);
    const fix = (v) => +v.toFixed(2);
    const next = (cur, lo, hi) => fix(Math.min(hi, Math.max(lo, Math.round((cur + dir * step) / step) * step)));
    let data;
    if (bound) {
      const r = this._range(st);
      if (!r) return;
      data =
        bound === "low"
          ? { target_temp_low: next(r.low, min, Math.min(max, fix(r.high - step))), target_temp_high: r.high }
          : { target_temp_low: r.low, target_temp_high: next(r.high, Math.max(min, fix(r.low + step)), max) };
    } else {
      const cur = this._target(st);
      if (cur == null) return;
      data = { temperature: next(cur, min, max) };
    }
    this._send({ climate: z.id, entity: z.id, data, sent: false });
  }

  // A new target shown at once and sent once the taps stop (TEMP_DEBOUNCE), kept on screen until the entity reports
  // it (TEMP_SETTLE at most, at once if the call is refused).
  _send(pending) {
    this._pending = pending;
    clearTimeout(this._settleTimer);
    this._refresh();
    clearTimeout(this._tempTimer);
    this._tempTimer = setTimeout(async () => {
      pending.sent = true;
      const ok = await this._sendTarget(pending);
      // Tapped again meanwhile: that newer target is the one waiting.
      if (this._pending !== pending) return;
      if (!ok) this._pending = null;
      else {
        this._settleTimer = setTimeout(() => {
          if (this._pending !== pending) return;
          this._pending = null;
          this._refresh();
        }, TEMP_SETTLE);
      }
      this._refresh();
    }, TEMP_DEBOUNCE);
  }

  // The comfort target of an external regulation (`target_entity`): the helper's value set, as the thermostat's
  // target is (shown at once, sent once the taps stop, kept on screen until the helper reports it).
  _stepExt(climate, ext, dir) {
    const fix = (v) => +v.toFixed(2);
    const value = fix(Math.min(ext.max, Math.max(ext.min, Math.round((ext.value + dir * ext.step) / ext.step) * ext.step)));
    this._send({ climate, entity: ext.entity, data: { temperature: value }, sent: false, helper: true });
  }

  _cancelTarget() {
    clearTimeout(this._tempTimer);
    clearTimeout(this._settleTimer);
    this._pending = null;
  }

  _sendTarget(p) {
    if (!p.helper) return this._call("climate", "set_temperature", { entity_id: p.entity, ...p.data });
    if (!this._extTarget({ target_entity: p.entity })) return false;
    return this._call(p.entity.split(".")[0], "set_value", { entity_id: p.entity, value: p.data.temperature });
  }

  // A target sent stays on screen until the entity reports it (then the entity's own value takes over).
  _settle() {
    const p = this._pending;
    const st = p?.sent && this._st(p.entity);
    if (!st) return;
    const a = st.attributes;
    const same = (x, y) => x != null && Math.abs(Number(x) - y) < 1e-6;
    const done = p.helper ? same(st.state, p.data.temperature) : p.data.temperature != null ? same(a.temperature, p.data.temperature) : same(a.target_temp_low, p.data.target_temp_low) && same(a.target_temp_high, p.data.target_temp_high);
    if (done) {
      clearTimeout(this._settleTimer);
      this._pending = null;
    }
  }

  _toggleZoom() {}
}

// The mini card: one zone drawn compact (the climate-air thermostat mini card: illustration, temperatures, − / + and
// power), or the overview of every zone, one row each. Its detail button (top right, `zoom: false` removes it)
// switches it to the full card and back; a click on a row unfolds the full card on that zone, and a click anywhere
// else on the page brings the compact view back.
export class HeatingMiniCard extends HeatingCard {
  static getConfigElement() {
    return document.createElement("heating-mini-card-editor");
  }

  constructor() {
    super();
    this._unzoom = watchOutside(
      (ev) => isOutside(this, ev),
      () => {
        if (this._zoomed) this._setZoom(false);
      },
    );
  }

  connectedCallback() {
    super.connectedCallback();
    this._unzoom.on();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._unzoom.off();
    // Back to the compact view once off the screen (see the full card).
    this._zoomed = false;
  }

  getCardSize() {
    return this._zoomed ? super.getCardSize() : 3;
  }

  getGridOptions() {
    return { ...(this._zoomed ? super.getGridOptions() : { columns: 6, min_columns: 6 }), rows: "auto" };
  }

  _zoomButton() {
    if (this._config.zoom === false) return "";
    const z = !!this._zoomed;
    const label = esc(this._t(z ? "zoom_out" : "zoom_in"));
    return `<button class="zoom" data-action="zoom" title="${label}" aria-label="${label}" aria-expanded="${z}">${svgIcon(z ? "collapse" : "expand")}</button>`;
  }

  _setZoom(on) {
    this._zoomed = on;
    this._refresh();
    // getCardSize()/getGridOptions() changed: the view re-measures the card.
    this.dispatchEvent(new CustomEvent("iron-resize", { bubbles: true, composed: true }));
  }

  // From the keyboard (Enter / Space: no click count), the focus follows to the button that replaced this one.
  _toggleZoom(ev) {
    this._setZoom(!this._zoomed);
    if (ev?.detail === 0) this.shadowRoot.querySelector(".zoom")?.focus({ preventScroll: true });
  }

  _selectZone(i) {
    this._zone = i;
    if (!this._zoomed) this._setZoom(true);
    else this._refresh();
  }

  _render(zones) {
    if (this._zoomed || !zones.length) return super._render(zones);
    const models = zones.map((z) => this._model(z));
    const summary = this._summary(models);
    const c = this._config;
    if (zones.length === 1) return this._single(models[0], summary);
    return (
      `${this._styles(summary.color, MINI_STYLE)}<ha-card class="mini">` +
      this._header(c.title || c.name || this._t("title"), summary.sub, summary, this._focus(models)) +
      `<div class="rows">${models.map((m, i) => this._row(m, i)).join("")}</div></ha-card>`
    );
  }

  // The zone the banner of a zone list (mini card, overview) draws: the first one heating, else the first one on,
  // else the first with a device (a zone of room sensors only has none to draw), else the first.
  _focus(models) {
    return models.find((m) => m.heating) || models.find((m) => m.on) || models.find((m) => !m.sensorsOnly) || models[0];
  }

  _row(m, i) {
    const z = m.z;
    const loc = this._locale();
    const sub = [m.status, m.shedText, m.targetNotice, m.scheduledText, m.preheatingText, m.overrideText].filter(Boolean);
    if (m.presetText && !m.pilot) sub.push(m.presetText);
    const alert = m.chips.find((x) => x.includes("chip warn"));
    const alertText = alert ? alert.match(/title="([^"]*)"/)?.[1] : "";
    const target = this._showTarget(m) ? `<small>→ ${esc(m.range ? this._targetText(m) : `${fmtNum(loc, m.target)}°`)}</small>` : "";
    const temp = m.cur != null ? `<div class="rtemp"><b>${esc(this._temp(m.cur))}</b>${target}</div>` : target ? `<div class="rtemp">${target}</div>` : "";
    const icon = this._zoneIcon(m, m.heating ? "fire" : m.pilot ? PILOT_ICONS[m.pilot] : m.on ? "radiator" : "radiator_off");
    return (
      `<div class="row" role="button" tabindex="0" data-action="zone" data-zone="${i}" style="--zc:${m.color}" aria-label="${esc(`${z.name}: ${m.status}`)}">` +
      `<div class="rbadge">${svgIcon(icon, m.heating ? "heating" : "")}</div>` +
      `<div class="rtext"><span class="rname">${esc(z.name)}</span><span class="rsub">${esc(sub.join(" · "))}${alertText ? ` · <span class="alert">${alertText}</span>` : ""}</span></div>${temp}</div>`
    );
  }

  // One zone: the climate-air thermostat mini card (illustration, temperature line, preset, alerts, − / + and power).
  _single(m, summary) {
    const z = m.z;
    const c = this._config;
    if (z.missing) return super._render(this._zonesNow);
    const lines = [];
    if (m.cur != null) {
      const target = this._showTarget(m) ? ` → ${this._targetText(m)}` : "";
      lines.push(`<div class="line"${this._more(m.curId)}>${svgIcon("thermometer")}<span><b>${esc(this._temp(m.cur))}</b>${esc(target)}</span></div>`);
    } else lines.push(`<div class="line">${svgIcon(m.pilot ? PILOT_ICONS[m.pilot] : "radiator")}<span><b>${esc(m.status)}</b></span></div>`);
    if (m.shedText) lines.push(this._line("suspended", m.shedText));
    if (m.targetNotice) lines.push(this._line("target", m.targetNotice));
    if (m.scheduledText) lines.push(this._line("calendar", m.scheduledText, z.scheduled_temperature));
    if (m.preheatingText) lines.push(this._line("radiator", m.preheatingText));
    if (m.overrideText) lines.push(this._line("timer", m.overrideText));
    if (m.presetText) lines.push(this._line(presetIcon(m.preset || (m.manual ? "manual" : "")), m.presetText));
    // The pilot wire radiators' energy today, and its cost with `price`.
    const kwh = c.show_sensors ? this._zoneEnergy(z) : null;
    // One meter: its graph; the sum of several has none.
    const meters = [...new Set(z.pilots.map((p) => z.pilot_energy?.[p]).filter(Boolean))];
    if (kwh != null) lines.push(this._line("energy", `${this._t("energy_today")} ${this._energyText(kwh)}`, meters.length === 1 ? meters[0] : null));
    if (c.show_sensors && m.valve != null) lines.push(this._line("valve", `${this._t("valve")} ${fmtNum(this._locale(), m.valve, 0)} %`, z.ent.valve));
    // A stove: its power level and the pellets left on one line (its phase is the pill, a low stock an alert chip).
    const sv = m.online ? m.stove : null;
    if (sv) {
      const loc = this._locale();
      const parts = [];
      if (sv.power?.value != null) parts.push([`${this._t("stove_power")} ${fmtNum(loc, sv.power.value)}${sv.power.max ? `/${fmtNum(loc, sv.power.max)}` : ""}`, sv.power.id]);
      if (sv.pellets != null) parts.push([`${this._t("pellets")} ${fmtNum(loc, sv.pellets, 0)} %`, z.ent.pellets]);
      else if (sv.pelletsText) parts.push([`${this._t("pellets")} ${sv.pelletsText}`, z.ent.pellets]);
      lines.push(this._lineParts("pellets", parts));
    }
    // A boiler: its flow temperature and burner, or the fuel left in its tank (a low pressure or stock is a chip).
    const bo = m.online ? m.boiler : null;
    if (bo) {
      const parts = [];
      if (bo.flow) parts.push([`${this._t("flow_temp")} ${bo.flow}`, bo.flowId]);
      if (bo.modulation) parts.push([`${this._t("modulation")} ${bo.modulation}`, bo.modulationId]);
      if (bo.fuel != null) parts.push([`${this._t("fuel")} ${fmtNum(this._locale(), bo.fuel, 0)} %`, z.ent.fuel]);
      lines.push(this._lineParts("boiler", parts));
    }
    // A zone of room sensors only keeps its sensor chips (humidity…): they are all it has to show (#60).
    const chips = m.chips.filter((x) => x.includes("chip warn") || ((!m.online || m.sensorsOnly) && !x.includes("chip notice")));
    const btns = [];
    if (m.online && c.show_controls && z.id) {
      const st = this._st(z.id);
      const a = st.attributes;
      if (!m.range && this._showTarget(m) && !this._hidden(z, "target") && (m.extTarget || (a.supported_features || 0) & CLIMATE_TARGET)) {
        for (const [v, icon, key, off] of [
          ["-1", "minus", "temp_down", m.target <= m.min],
          ["1", "plus", "temp_up", m.target >= m.max],
        ])
          btns.push(`<button class="round tint" data-action="temp" data-value="${v}" data-zone="0" title="${esc(this._t(key))}" aria-label="${esc(this._t(key))}"${off ? " disabled" : ""}>${svgIcon(icon)}</button>`);
      }
      const timer = this._timerButton(m);
      if (timer) btns.push(timer);
      if (((a.hvac_modes || []).includes("off") || (a.supported_features || 0) & CLIMATE_TURN_OFF) && !this._hidden(z, "power"))
        btns.push(this._powerBtn(m, 0));
    }
    return (
      `${this._styles(m.color, MINI_STYLE)}<ha-card class="mini${this._timer ? " dialog-open" : ""}">` +
      this._header(c.title || c.name || z.name, this._illustrated() ? [m.presetText, m.fireSub].filter(Boolean).join(" · ") : "", summary, m) +
      `<div class="content">${this._illustrated() ? "" : this._picture(m)}<div class="info">${lines.join("")}${chips.length ? `<div class="chips">${chips.join("")}</div>` : ""}</div>` +
      `${btns.length ? `<div class="mcontrols">${btns.join("")}</div>` : ""}</div>${this._timerHtml()}</ha-card>`
    );
  }
}
