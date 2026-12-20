// ── Fires ──────────────────────────────────────────────────────────────────────────────────────────────────────
// A wood stove's or a fireplace's fires, from its flue temperature: a fire burns while the flue is above `fire_lit`
// (60 °C, 140 °F in a °F sensor's unit), and wants a log once it falls under `reload_below` (100 °C, 212 °F). The
// recorder's statistics of the flue give the day's curve (5-minute means) and the fires of the season (hourly
// maxima); the chimney sweep is due `sweep_every` months (12) after `chimney_sweep` (a date, or an input_datetime /
// date sensor).
export const FIRE_LIT = 60;
export const RELOAD_BELOW = 100;
export const SWEEP_EVERY = 12;
// The statistics are asked for again every 5 minutes while the card is on the page.
export const FIRE_TTL = 300000;
// The season starts on the 1st of September (month index 8).
export const SEASON_MONTH = 8;
export const DAY_MS = 86400000;

// A temperature in °C (the thresholds' unit) read in the flue sensor's unit.
export const inUnit = (c, unit) => (/F/i.test(unit || "") ? (c * 9) / 5 + 32 : c);

// The date and time at `t` where Home Assistant is (its time zone, else the browser's).
export const tzParts = (tz, t) => {
  try {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat("en-GB", { timeZone: tz || undefined, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" })
        .formatToParts(t)
        .map((x) => [x.type, x.value]),
    );
    return { y: +p.year, mo: +p.month - 1, d: +p.day, h: +p.hour % 24, mi: +p.minute };
  } catch {
    const d = new Date(t);
    return { y: d.getFullYear(), mo: d.getMonth(), d: d.getDate(), h: d.getHours(), mi: d.getMinutes() };
  }
};

// The moment of a wall-clock date and time in `tz` (months and days may overflow, as Date.UTC allows).
export const tzWall = (tz, y, mo, d, h = 0, mi = 0) => {
  const guess = Date.UTC(y, mo, d, h, mi);
  const p = tzParts(tz, guess);
  const off = Date.UTC(p.y, p.mo, p.d, p.h, p.mi) - guess;
  const t = guess - off;
  // Across a clock change the offset of `t` may differ from the guess's: corrected once.
  const q = tzParts(tz, t);
  const off2 = Date.UTC(q.y, q.mo, q.d, q.h, q.mi) - t;
  return off2 === off ? t : guess - off2;
};

// Midnight of the day `add` days from `t`'s, where Home Assistant is.
export const tzDayStart = (tz, t, add = 0) => {
  const p = tzParts(tz, t);
  return tzWall(tz, p.y, p.mo, p.d + add);
};

// The 1st of September of the heating season going on at `t` (last year's before September).
export const seasonStart = (tz, t) => {
  const p = tzParts(tz, t);
  return tzWall(tz, p.mo >= SEASON_MONTH ? p.y : p.y - 1, SEASON_MONTH, 1);
};

const ms = (v) => (typeof v === "number" ? (v < 1e11 ? v * 1000 : v) : Date.parse(v));

// The statistics' rows as { start, end, v } (v: `key`, else the mean), in time order, unknown values left out.
export const statRows = (rows, key = "max") =>
  (Array.isArray(rows) ? rows : [])
    .map((r) => ({ start: ms(r.start), end: ms(r.end), v: Number(r[key] ?? r.mean ?? r.state) }))
    .filter((r) => Number.isFinite(r.start) && Number.isFinite(r.v))
    .map((r) => ({ ...r, end: Number.isFinite(r.end) ? r.end : r.start }))
    .sort((a, b) => a.start - b.start);

// The fires in rows: each run of rows above `lit`, a gap of more than one row between two runs making two fires.
export const fireSessions = (rows, lit) => {
  const out = [];
  let cur = null;
  for (const r of rows) {
    if (r.v <= lit) {
      cur = null;
      continue;
    }
    const step = Math.max(r.end - r.start, 300000);
    if (cur && r.start - cur.end <= step) {
      cur.end = Math.max(cur.end, r.end);
      cur.peak = Math.max(cur.peak, r.v);
    } else {
      cur = { start: r.start, end: Math.max(r.end, r.start + step), peak: r.v };
      out.push(cur);
    }
  }
  return out;
};

// The sum of the fires' durations (ms).
export const burnt = (fires) => fires.reduce((s, f) => s + (f.end - f.start), 0);

// The last chimney sweep from `chimney_sweep`: a date ("2026-01-30"), else an entity (input_datetime with a date, a
// date or timestamp sensor), as a moment; null when it reads no date.
export const sweepDate = (hass, v, tz) => {
  if (!v) return null;
  const st = typeof v === "string" && /^[a-z_]+\.\w+$/.test(v) ? hass.states?.[v] : null;
  const text = st ? (st.attributes?.has_date && st.attributes.year ? `${st.attributes.year}-${String(st.attributes.month).padStart(2, "0")}-${String(st.attributes.day).padStart(2, "0")}` : st.state) : String(v);
  const m = String(text).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return tzWall(tz, +m[1], +m[2] - 1, +m[3]);
  const t = Date.parse(text);
  return Number.isFinite(t) ? t : null;
};

// The next sweep `months` after the last one, the days left (negative once overdue) and how much of the period went.
export const sweepDue = (last, months, now, tz) => {
  if (last == null) return null;
  const n = Math.max(1, Math.round(Number(months) || SWEEP_EVERY));
  const p = tzParts(tz, last);
  const next = tzWall(tz, p.y, p.mo + n, p.d);
  const today = tzDayStart(tz, now);
  return { last, next, months: n, days: Math.round((next - today) / DAY_MS), frac: Math.max(0, Math.min(1, (now - last) / (next - last || 1))) };
};

// The loads of a wood fire, from its 5-minute means: 1, plus each time the flue, once hot, rose again over `reload`
// after falling under it.
export const loadsOf = (rows, fire, reload) => {
  let n = 1;
  let hot = false;
  let low = false;
  for (const r of rows) {
    if (r.start < fire.start || r.start >= fire.end) continue;
    if (r.v >= reload) {
      if (hot && low) n++;
      hot = true;
      low = false;
    } else if (hot) low = true;
  }
  return n;
};
