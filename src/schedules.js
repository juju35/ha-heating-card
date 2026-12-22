import { pilotMode } from "./presets-pilot-wire.js";

// ── Schedules ──────────────────────────────────────────────────────────────────────────────────────────────────
// The week of a `schedule` helper: schedule.get_schedule (Home Assistant 2025.1+, every schedule), else the
// schedule/list of the helpers created in the UI, matched by unique id or name. Kept per entity until its state
// object changes (it does at each start or end of a time slot, and when the schedule is edited).
export const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
export const SCHEDULES = new Map();
export const toMinutes = (s) => {
  const [h, m] = String(s || "0:0").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};
export const weekOf = (data) =>
  data && DAYS.some((d) => Array.isArray(data[d]))
    ? DAYS.map((d) =>
        (data[d] || [])
          .map((b) => {
            const from = toMinutes(b.from);
            const to = toMinutes(b.to);
            return [from, to <= from ? 1440 : to];
          })
          .sort((a, b) => a[0] - b[0]),
      )
    : null;
export async function fetchWeek(hass, id) {
  const thermostat = chauffageThermostat(hass, id);
  if (thermostat) return fetchChauffageWeek(hass, thermostat);
  try {
    const r = await hass.callWS({ type: "call_service", domain: "schedule", service: "get_schedule", target: { entity_id: id }, return_response: true });
    const week = weekOf(r?.response?.[id]);
    if (week) return week;
  } catch (_err) {
    /* older Home Assistant: no get_schedule */
  }
  try {
    const list = await hass.callWS({ type: "schedule/list" });
    let uid;
    try {
      uid = (await hass.callWS({ type: "config/entity_registry/get", entity_id: id }))?.unique_id;
    } catch (_err) {
      /* not an admin */
    }
    const name = hass.states[id]?.attributes.friendly_name;
    const item = (list || []).find((i) => uid && i.id === uid) || (list || []).find((i) => i.name === name);
    return weekOf(item);
  } catch (_err) {
    return null;
  }
}

// ── Scheduler component (nielsfaber) ──
// A `switch.schedule_*` of the Scheduler component carries its plan in its attributes: `weekdays` (daily, workday,
// weekend or mon…sun), `timeslots` ("06:30:00 - 08:30:00", a single "18:45:00", or relative to the sun:
// "sunrise+00:30:00") and `actions` (one per slot: service and data). Its state says whether it is enabled.
export const isScheduler = (st) => Array.isArray(st?.attributes?.timeslots);
export const SCHED_DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

// Sunrise and sunset of the day (minutes), from sun.sun; 07:00 and 19:00 without it.
export const sunMinutes = (hass) => {
  const a = hass?.states?.["sun.sun"]?.attributes || {};
  const at = (iso) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? null : d.getHours() * 60 + d.getMinutes();
  };
  const rise = at(a.next_rising);
  const set = at(a.next_setting);
  return rise !== null && set !== null && rise < set ? { rise, set } : { rise: 420, set: 1140 };
};

// "07:30:00", "7:30", "sunrise+00:30:00", "sunset-01:00:00": minutes of the day, else null.
export const slotMinutes = (s, sun) => {
  const str = String(s ?? "").trim();
  const rel = /^(sunrise|sunset)([+-])(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(str);
  if (rel) {
    const off = Number(rel[3]) * 60 + Number(rel[4]);
    const base = rel[1] === "sunrise" ? sun.rise : sun.set;
    return (((base + (rel[2] === "-" ? -off : off)) % 1440) + 1440) % 1440;
  }
  const m = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(str);
  return m && Number(m[1]) <= 24 && Number(m[2]) <= 59 ? Math.min(1440, Number(m[1]) * 60 + Number(m[2])) : null;
};

// The days (0 = Monday) a schedule runs on: workdays from the Workday sensor, Monday to Friday without it.
export const schedulerDays = (weekdays, hass) => {
  const list = Array.isArray(weekdays) && weekdays.length ? weekdays : ["daily"];
  const w = hass?.states?.["binary_sensor.workday_sensor"]?.attributes?.workdays;
  const work = Array.isArray(w) && w.length ? w.map((d) => SCHED_DAYS.indexOf(String(d).toLowerCase())).filter((d) => d >= 0) : [0, 1, 2, 3, 4];
  return [0, 1, 2, 3, 4, 5, 6].filter((d) => list.some((x) => x === "daily" || (x === "workday" && work.includes(d)) || (x === "weekend" && !work.includes(d)) || SCHED_DAYS.indexOf(x) === d));
};

// Whether a slot's action stops the heating: a turn_off, an hvac mode or a pilot wire order "off".
export const offAction = (act) => {
  const service = String(act?.service || "");
  const data = act?.service_data || act?.data || {};
  if (/\.turn_off$/.test(service)) return true;
  const v = String(data.hvac_mode ?? data.option ?? data.preset_mode ?? "").toLowerCase();
  return v === "off" || /^(arr[êe]t|stop)$/.test(v);
};

// A day's slots in order, without overlap: where two meet, the earlier one wins.
export const withoutOverlaps = (slots) => {
  const out = [];
  for (const x of slots.sort((p, q) => p[0] - q[0])) {
    const end = out.length ? out[out.length - 1][1] : 0;
    if (x[1] <= end) continue;
    out.push(x[0] < end ? [end, ...x.slice(1)] : x);
  }
  return out;
};

// The week of a Scheduler switch, as the week of a schedule helper (seven lists of [from, to] in minutes), each slot
// with what it sets: [from, to, temperature] or [from, to, null, preset or pilot wire order]. A single time lasts until
// the next one of the day; the last one of the day goes on into the next day the schedule runs, until its first time
// (through the days it does not run), as the setting stays until the next trigger. A slot over midnight ends on the
// next day. Slots that stop the heating are left out; where a carried slot meets the day's own, the earlier one wins.
export const schedulerWeek = (hass, st) => {
  const a = st?.attributes || {};
  const sun = sunMinutes(hass);
  const raw = a.timeslots
    .map((ts, i) => {
      const [s, e] = String(ts).split(" - ");
      const from = slotMinutes(s, sun);
      if (from === null) return null;
      const act = (Array.isArray(a.actions) && a.actions[i]) || {};
      const data = act.service_data || act.data || {};
      const temp = Number(data.temperature ?? data.target_temp_low);
      const preset = data.preset_mode ?? data.option;
      return { from, to: e !== undefined ? slotMinutes(e, sun) : null, off: offAction(act), temp: Number.isFinite(temp) ? temp : null, preset: preset == null ? null : String(preset) };
    })
    .filter(Boolean)
    .sort((x, y) => x.from - y.from);
  const days = schedulerDays(a.weekdays, hass);
  const week = [[], [], [], [], [], [], []];
  const put = (d, from, to, s) => {
    if (to > from) week[d % 7].push(s.temp !== null ? [from, to, s.temp] : s.preset ? [from, to, null, s.preset] : [from, to]);
  };
  for (const d of days) {
    raw.forEach((s, i) => {
      if (s.off) return;
      if (s.to === null && raw[i + 1]) put(d, s.from, raw[i + 1].from, s);
      else if (s.to === null) {
        put(d, s.from, 1440, s);
        for (let k = 1; k <= 7; k++) {
          if (days.includes((d + k) % 7)) {
            put(d + k, 0, raw[0].from, s);
            break;
          }
          put(d + k, 0, 1440, s);
        }
      } else {
        const to = s.to === 0 ? 1440 : s.to;
        if (to < s.from) {
          put(d, s.from, 1440, s);
          put(d + 1, 0, to, s);
        } else put(d, s.from, to, s);
      }
    });
  }
  return week.map(withoutOverlaps);
};

// ── Schedule Creator (arozoire) ──
// Each device it schedules has a plan sensor, `sensor.schedule_creator_plan_<domain>_<object id>`: its `week` attribute
// holds the seven days of the current week (Monday first, separated by "/"), each a list of slots separated by "|":
// `<start>-<end>@<state>[:<number>]#<schedule>`, in minutes of the day (`420-540@heat:20#0`). Its state is `none` when no
// schedule of an active profile is enabled.
export const PLAN_PREFIX = "sensor.schedule_creator_plan_";
export const isPlan = (st) => typeof st?.attributes?.week === "string" && st.attributes.week_start != null;
export const planWeek = (st) => {
  const days = st.attributes.week.split("/");
  return DAYS.map((_, i) =>
    withoutOverlaps(
      (days[i] || "")
        .split("|")
        .map((token) => {
          const m = /^(\d+)-(\d+)@([^:#]*)(?::(-?[\d.]+))?/.exec(token);
          if (!m || /^(off|turn_off)$/.test(m[3]) || pilotMode(m[3]) === "off") return null;
          const [from, to] = [Number(m[1]), Number(m[2])];
          // A pilot wire order is the state itself (`Eco`); a thermostat's is its mode, with the temperature as number.
          return m[4] !== undefined ? [from, to, Number(m[4])] : pilotMode(m[3]) ? [from, to, null, m[3]] : [from, to];
        })
        .filter(Boolean),
    ),
  );
};

// The week a schedule carries in its attributes (nothing to fetch), and whether that schedule is enabled; else null.
export const ownWeek = (hass, st) =>
  isScheduler(st) ? { week: schedulerWeek(hass, st), enabled: st.state === "on" } : isPlan(st) ? { week: planWeek(st), enabled: !/^(none|unavailable|unknown)$/.test(st.state), held: st.attributes.current_blocked === "on" } : null;

// ── Chauffage (armellarcier's ha-chauffage) ──
// Each thermostat it schedules has a device of its own, identified by `<entry id>_<climate entity id>`, holding its
// *Planned preset* sensor: the zone's `schedule`. The week comes from its `chauffage.get_week` action, asked for the
// thermostat, in the active schedule. The sensor does not change when another day is edited: `chauffageKey` has the week
// asked again every five minutes, and when another schedule is activated.
export const chauffageThermostat = (hass, id) => {
  const e = hass?.entities?.[id];
  if (e?.platform !== "chauffage" || !id.startsWith("sensor.")) return null;
  for (const [domain, key] of hass.devices?.[e.device_id]?.identifiers || []) {
    const m = domain === "chauffage" && /_(climate\.[a-z0-9_]+)$/.exec(String(key));
    if (m) return m[1];
  }
  return null;
};
export const chauffageKey = (hass) => `${hass.states["select.chauffage_schedule"]?.state}|${Math.floor(Date.now() / 300000)}`;
export const chauffageWeek = (data) =>
  data && DAYS.some((d) => Array.isArray(data[d]))
    ? DAYS.map((d) =>
        (data[d] || [])
          .filter((s) => s.hvac_mode !== "off")
          .map((s) => {
            const [from, to] = [toMinutes(s.start), toMinutes(s.end)];
            return s.preset ? [from, to, null, String(s.preset)] : [from, to];
          }),
      )
    : null;
export async function fetchChauffageWeek(hass, thermostat) {
  try {
    const r = await hass.callWS({ type: "call_service", domain: "chauffage", service: "get_week", service_data: { entity_id: [thermostat] }, return_response: true });
    return chauffageWeek(r?.response?.[thermostat]);
  } catch (_err) {
    return null;
  }
}

// Whether a week is on at `now`, and its next change (a Date, within the coming week), else null.
export const weekNow = (week, now) => {
  const today = (now.getDay() + 6) % 7;
  const minutes = now.getHours() * 60 + now.getMinutes();
  const at = (days, min) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, 0, min);
  const cur = (week[today] || []).find(([f, t]) => f <= minutes && minutes < t);
  if (cur) {
    // A slot ending at midnight goes on when the next day starts with one.
    let end = cur[1];
    let days = 0;
    while (end >= 1440 && days < 7) {
      const next = (week[(today + days + 1) % 7] || []).find(([f]) => f === 0);
      if (!next) break;
      days += 1;
      end = next[1];
    }
    // Back to the same day without a gap: on all week, no change to come.
    return { on: true, next: end >= 1440 && days >= 7 ? null : at(days, end) };
  }
  for (let k = 0; k < 8; k++) {
    const s = (week[(today + k) % 7] || []).find(([f]) => k > 0 || f > minutes);
    if (s) return { on: false, next: at(k, s[0]) };
  }
  return { on: false, next: null };
};
