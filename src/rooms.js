// ── Rooms of the illustrated header ──────────────────────────────────────────────────────────────────────────────
// Each device has its room, a 230 × 80 picture (x 200 to 430) standing on the banner's ground strip: `decor`, what fades
// behind a long title, and `device`, always whole, with the classes of `ART_STYLE` (glow, flame, heat, led…) so that it
// lives like the drawing of the card's body. Both take k(day, dark); the device also takes the zone's model.
//   therm: the thermometer's place; slide: how far it may go right on a narrow card, over the decor; left: where the
//   device starts; crop: what a narrow card may cut at the right; glow: the halo's ellipse; fx: the leaf's or the
//   snowflakes' place.
// No ids: the clips are nested pictures, so that two cards on a page never share one.
import { esc } from "./core.js";

export const roomShow = (x, y, size, s) => `<text class="bshow" x="${x}" y="${y}" font-size="${size}">${esc(s.display || "")}</text>`;
export const roomHeat = (xs, y) => `<g class="heat">${xs.map((x) => `<path d="M${x} ${y}q-3 -4 0 -8"/>`).join("")}</g>`;
// The columns of a radiator, and their glow in the zone's color.
export const roomColumns = (x, y, n, step, h, k) => {
  const col = Array.from({ length: n }, (_, i) => `x="${(x + i * step).toFixed(1)}" y="${y}" width="6" height="${h}" rx="2.5"`);
  return `<g fill="${k("#fff", "#aeb8c6")}" stroke="${k("#cbd3db", "#77818f")}" stroke-width=".8"><rect x="${x - 2}" y="${y + 1}" width="${(n - 1) * step + 10}" height="${h - 2}" rx="2"/>${col.map((c) => `<rect ${c}/>`).join("")}</g><g class="glow" fill="var(--hc-color)" fill-opacity=".42">${col.map((c) => `<rect ${c}/>`).join("")}</g>`;
};
// A brick or tiled wall behind the room.
export const roomBricks = (w, h, stroke) => {
  let p = "";
  for (let y = 0, r = 0; y < 80; y += h, r++) {
    p += `M200 ${y + 0.4}H430`;
    for (let x = 200 + (r % 2 ? w * 0.75 : w * 0.25); x < 430; x += w) p += `M${x} ${y}v${h}`;
  }
  return `<path d="${p}" stroke="${stroke}" stroke-width=".8" fill="none"/>`;
};

export const ROOMS = {
  // A hallway: a sideboard and, on the wall, the round thermostat.
  dial: {
    therm: [230, 20],
    slide: 74,
    left: 358,
    crop: 14,
    glow: [384, 39, 36, 33],
    fx: [346, 58],
    decor: (k) => `<rect x="286" y="48" width="60" height="4" fill="${k("#c99a68", "#7a5a40")}" rx="1"/>
      <path d="M291 52v28M341 52v28" stroke="${k("#a57a4e", "#5b4130")}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="296" y="63" width="40" height="3" fill="${k("#c99a68", "#7a5a40")}" rx="1"/>
      <rect x="300" y="56" width="10" height="7" fill="#4f86c6" rx="1"/>
      <rect x="312" y="54" width="8" height="9" fill="#e2574c" rx="1"/>
      <g transform="translate(330 48) scale(0.85)"><path d="M0 -10Q-9 -16 -10 -27Q-1 -22 0 -10M0 -10Q9 -15 11 -25Q2 -21 0 -10M0 -10Q-3 -22 1 -33Q5 -22 0 -10M0 -10Q-10 -10 -14 -17Q-5 -18 0 -10M0 -10Q9 -9 14 -15Q6 -17 0 -10" fill="${k("#4aa564", "#2f7a4e")}"/><path d="M0 -10Q-5 -18 -9 -25M0 -10Q5 -17 10 -24M0 -10Q0 -22 1 -31" stroke="${k("#2f8048", "#235e3b")}" stroke-width=".8" fill="none"/><path d="M-7 -11H7L5 0H-5Z" fill="${k("#d0744a", "#8a4a2c")}"/><rect x="-8" y="-13" width="16" height="3.2" rx="1" fill="${k("#e08a5e", "#9b5635")}"/></g>
      <rect x="296" y="8" width="26" height="30" fill="${k("#fff", "#8b95a6")}" rx="1" stroke="#c99a68" stroke-width="1.8"/>
      <circle cx="309" cy="20" r="6" fill="#ffc78a"/>
      <path d="M298 36l8 -10l6 6l4 -4l5 8Z" fill="#6bb78a"/>
      <path d="M302 40h9v5q0 3 -3 3h-3q-3 0 -3 -3Z" fill="#ef7a5a"/>
      <path d="M311 41.5q3.5 0 0 4" stroke="#ef7a5a" stroke-width="1.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
    device: (k, s) => {
      const len = 2 * Math.PI * 20;
      const part = len * 0.75;
      const ring = (c, l) => `<circle ${c} cx="384" cy="39" r="20" fill="none" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="${l.toFixed(2)} ${len.toFixed(2)}" transform="rotate(135 384 39)"/>`;
      return `<circle cx="384" cy="39" r="25" fill="${k("#fff", "#c4cdd8")}" stroke="#b3bfca" stroke-width="1.2"/>
        <circle cx="384" cy="39" r="22" fill="#1b2430"/>
        ${ring('stroke="#3b4654"', part)}${ring('class="arc"', Math.max(0.01, part * Math.max(0, Math.min(1, s.level ?? 0))))}
        ${roomShow(384, 42, 11.5, s)}
        <path class="flame" d="M384 45c3 2.6 4 4.6 4 6.500a4 4 0 0 1 -8 0c0 -1.5 .8 -2.7 1.7 -3.500c.1 1.2 .7 1.8 1.5 1.800c.8 -1.5 .8 -3.2 .8 -4.800Z"/>
        <circle class="led" cx="384" cy="61.5" r="1.3"/>`;
    },
  },
  // A child's bedroom: the radiator under its window, with its valve.
  radiator: {
    therm: [230, 6],
    slide: 62,
    left: 286,
    crop: 46,
    glow: [324, 62, 46, 20],
    fx: [368, 34],
    decor: (k, night) => `<path d="M286 16Q308 15 330 10T430 12" stroke="${k("#8fb2cc", "#5b7390")}" stroke-width="0.9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M294 13h9l-4.5 8Z" fill="#6bb04f"/>
      <path d="M318 11h9l-4.5 8Z" fill="#ff7a90"/>
      <path d="M342 11h9l-4.5 8Z" fill="#ffc531"/>
      <path d="M366 12h9l-4.5 8Z" fill="#3fb8e8"/>
      <path d="M390 12h9l-4.5 8Z" fill="#6bb04f"/>
      <path d="M414 12h9l-4.5 8Z" fill="#ff7a90"/>
      <rect x="293.5" y="19.5" width="57" height="31" rx="1.5" fill="${k("#fff", "#8b95a6")}"/>
      <rect x="296" y="22" width="52" height="26" fill="${k("#b7dff8", "#1f3255")}"/>
      <svg x="296" y="22" width="52" height="26" viewBox="296 22 52 26">${night ? `<circle cx="332.4" cy="29.28" r="9.6" fill="${k("#ffdf70", "#dfe8ff")}" opacity="${k(".26", ".14")}"/><circle cx="332.4" cy="29.28" r="3.2" fill="#f1ecd2"/><g fill="#d6cfae" opacity=".8"><circle cx="330.4" cy="27.78" r="0.77"/><circle cx="334.6" cy="30.68" r="0.96"/><circle cx="331.8" cy="32.68" r="0.48"/></g>` : `<circle cx="333.44" cy="29.8" r="10.8" fill="${k("#ffdf70", "#dfe8ff")}" opacity="${k(".26", ".14")}"/><circle cx="333.44" cy="29.8" r="3.6" fill="#ffb400"/>`}<g transform="translate(311.6 32.92) scale(0.32)"><g fill="${k("#e7f0f9", "#485c7e")}"><circle cx="-17" cy="0" r="7.5"/><circle cx="-8" cy="-7" r="9.5"/><circle cx="5" cy="-10" r="12"/><circle cx="17" cy="-3" r="9"/><circle cx="25" cy="2" r="5.6"/><rect x="-25" y="-2" width="56" height="9.6" rx="4.8"/></g><path d="M-15 -6a9 9 0 0 1 9 -7M-1 -17a11 11 0 0 1 9 -2.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="${k("1", "0.22")}"/><path d="M-7 3a7 7 0 0 1 9 -5M9 4a8 8 0 0 1 9 -6" stroke="${k("#b7cfe6", "#2c3c5b")}" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".75"/></g><path d="M296 43.32q15.6 -4.68 31.2 -1.3t26 0V48H296Z" fill="${k("#8ccb6d", "#1f4a3a")}"/></svg>
      <path d="M322 22V48M296 35H348" stroke="${k("#fff", "#8b95a6")}" stroke-width="1.7"/>
      <rect x="291.5" y="50" width="61" height="2.4" rx="1" fill="${k("#e6e9ee", "#717b8c")}"/>
      <rect x="287" y="16" width="70" height="1.8" rx=".9" fill="${k("#9a7650", "#6b5a48")}"/>
      <path d="M289 17.5h10q-1 15.6 -5 35h-5Z" fill="${k("#ffd98a", "#8a7440")}"/>
      <path d="M292 18v34M295 18q0 13 -2 33" stroke="#000" stroke-width=".7" opacity=".14" fill="none"/>
      <path d="M355 17.5h-10q1 15.6 5 35h5Z" fill="${k("#ffd98a", "#8a7440")}"/>
      <path d="M352 18v34M349 18q0 13 2 33" stroke="#000" stroke-width=".7" opacity=".14" fill="none"/>
      <circle cx="400" cy="63" r="8" fill="#c98850"/>
      <circle cx="393" cy="56" r="3.5" fill="#c98850"/>
      <circle cx="407" cy="56" r="3.5" fill="#c98850"/>
      <circle cx="400" cy="66" r="3.6" fill="#f3d9b8"/>
      <circle cx="397" cy="61" r="1" fill="#33261a"/>
      <circle cx="403" cy="61" r="1" fill="#33261a"/>
      <path d="M392 70h16l3 10h-22Z" fill="#c98850"/>
      <rect x="414" y="68" width="12" height="12" fill="#3fb8e8" rx="1.5"/>
      <text x="420" y="77.5" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">A</text>
      <rect x="416" y="57" width="11" height="11" fill="#ff7a90" rx="1.5"/>
      <text x="421.5" y="66" text-anchor="middle" font-size="8" font-weight="700" fill="#fff">B</text>`,
    device: (k, s) => `${roomColumns(290, 53, 9, 7.8, 24, k)}
      <path d="M292 77v3M356 77v3" stroke="${k("#cbd3db", "#77818f")}" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="362" y="64" width="8" height="5" fill="#c0703a" rx="1"/>
      <rect x="369" y="58" width="9" height="17" fill="#fff" rx="3" stroke="#b9c5d1"/>
      <text class="bshow dark" x="373.5" y="67" font-size="4.6">${esc(s.display || "")}</text>
      <path d="M366 69v11" stroke="#c0703a" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle class="led" cx="373.5" cy="71.5" r="1.2"/>
      ${roomHeat([300, 322, 344], 51)}`,
  },
  // An electric radiator on a pilot wire: the living room, its armchair under a sheet and snow at the window in frost protection.
  heater: {
    therm: [230, 20],
    slide: 60,
    left: 344,
    crop: 16,
    glow: [378, 47, 44, 28],
    fx: [340, 58],
    decor: (k, night, theme) => `<rect x="286" y="10" width="50" height="36" fill="${k("#fff", "#8b95a6")}" rx="1"/>
      <rect x="289" y="13" width="44" height="30" fill="${k("#d0e2f1", "#1f3255")}"/>
      ${
        theme === "frost"
          ? `<svg x="289" y="13" width="44" height="30" viewBox="289 13 44 30"><path d="M289 38q10 -6 22 -2t22 -2V43H289Z" fill="#fff"/><path d="M300 38l6 -16l6 16Z" fill="${k("#4f8a72", "#2f5a48")}"/><path d="M302 30l4 -8l4 8q-4 -2 -8 0Z" fill="#fff"/><circle cx="292" cy="15" r="1" fill="#fff"/><circle cx="309" cy="26" r="1" fill="#fff"/><circle cx="326" cy="15" r="1" fill="#fff"/><circle cx="303" cy="26" r="1" fill="#fff"/><circle cx="320" cy="15" r="1" fill="#fff"/><circle cx="297" cy="26" r="1" fill="#fff"/><circle cx="314" cy="15" r="1" fill="#fff"/><circle cx="331" cy="26" r="1" fill="#fff"/><circle cx="308" cy="15" r="1" fill="#fff"/></svg>`
          : `<svg x="289" y="13" width="44" height="30" viewBox="289 13 44 30"><circle cx="323" cy="21" r="4" fill="${k("#ffb400", "#f1ecd2")}"/><path d="M289 37q12 -6 24 -2t22 -1V43H289Z" fill="${k("#8ccb6d", "#1f4a3a")}"/><path d="M300 38l5 -13l5 13Z" fill="${k("#4f8a72", "#2f5a48")}"/></svg>`
      }
      <path d="M311 13V43" stroke="${k("#fff", "#8b95a6")}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      ${
        theme === "frost"
          ? `<path d="M284 46q8 -4 16 -1t18 -1t20 1v3H284Z" fill="#fff"/><path d="M290 80q-1 -22 4 -22h34q5 0 4 22Z" fill="${k("#fff", "#a9b4c2")}" opacity=".95" stroke="#c3ccd6" stroke-width=".8"/>
<path d="M300 80q2 -12 0 -21M315 80q-2 -12 1 -21" stroke="${k("#cfd8e0", "#7f8b9b")}" stroke-width="1" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
          : `<rect x="284" y="45" width="54" height="2.4" rx="1" fill="${k("#fff", "#717b8c")}"/><path d="M296 58h30q4 0 4 4v10h-38v-10q0 -4 4 -4Z" fill="${k("#5d8fc9", "#3d5f8a")}"/><rect x="287" y="65" width="8" height="12" rx="3" fill="${k("#4a7ab3", "#345277")}"/><rect x="327" y="65" width="8" height="12" rx="3" fill="${k("#4a7ab3", "#345277")}"/><rect x="293" y="69" width="36" height="7" rx="2" fill="${k("#7aa8dc", "#4b70a0")}"/><path d="M292 77v3M330 77v3" stroke="#8a6038" stroke-width="2.4" stroke-linecap="round"/>`
      }`,
    device: (k, s) => `<rect x="346" y="30" width="64" height="34" fill="${k("#ecf0f3", "#97a2b1")}" rx="4" stroke="#aab7c3"/><rect class="glow" x="347" y="31" width="62" height="32" rx="4" fill="var(--hc-color)" fill-opacity=".3"/>
      <rect x="351" y="35" width="54" height="3" fill="#8b98a8" rx="1.5" opacity=".55"/>
      <rect x="351" y="57" width="54" height="3" fill="#8b98a8" rx="1.5" opacity=".55"/>
      <rect x="382" y="42" width="22" height="12" fill="#1b2430" rx="2"/>
      ${roomShow(393, 51, 8, s)}<circle class="led" cx="359" cy="48" r="1.8"/>
      <rect x="352" y="64" width="4" height="9" fill="#8b98a8"/>
      <rect x="400" y="64" width="4" height="9" fill="#8b98a8"/>
      ${roomHeat([358, 378, 398], 28)}`,
  },
  // A bedroom: the radiator under the window and its valve in close-up.
  valve: {
    therm: [230, 6],
    slide: 62,
    left: 284,
    crop: 22,
    glow: [336, 58, 58, 24],
    fx: [388, 14],
    decor: (k, night, theme) => `<rect x="289.5" y="7.5" width="51" height="37" rx="1.5" fill="${k("#fff", "#8b95a6")}"/>
      <rect x="292" y="10" width="46" height="32" fill="${k("#b7dff8", "#1f3255")}"/>
      <svg x="292" y="10" width="46" height="32" viewBox="292 10 46 32">${night ? `<circle cx="324.2" cy="18.96" r="9.6" fill="${k("#ffdf70", "#dfe8ff")}" opacity="${k(".26", ".14")}"/><circle cx="324.2" cy="18.96" r="3.2" fill="#f1ecd2"/><g fill="#d6cfae" opacity=".8"><circle cx="322.2" cy="17.46" r="0.77"/><circle cx="326.4" cy="20.36" r="0.96"/><circle cx="323.6" cy="22.36" r="0.48"/></g>` : `<circle cx="325.12" cy="19.6" r="10.8" fill="${k("#ffdf70", "#dfe8ff")}" opacity="${k(".26", ".14")}"/><circle cx="325.12" cy="19.6" r="3.6" fill="#ffb400"/>`}<g transform="translate(305.8 23.44) scale(0.32)"><g fill="${k("#e7f0f9", "#485c7e")}"><circle cx="-17" cy="0" r="7.5"/><circle cx="-8" cy="-7" r="9.5"/><circle cx="5" cy="-10" r="12"/><circle cx="17" cy="-3" r="9"/><circle cx="25" cy="2" r="5.6"/><rect x="-25" y="-2" width="56" height="9.6" rx="4.8"/></g><path d="M-15 -6a9 9 0 0 1 9 -7M-1 -17a11 11 0 0 1 9 -2.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="${k("1", "0.22")}"/><path d="M-7 3a7 7 0 0 1 9 -5M9 4a8 8 0 0 1 9 -6" stroke="${k("#b7cfe6", "#2c3c5b")}" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".75"/></g><path d="M292 36.24q13.8 -5.76 27.6 -1.6t23 0V42H292Z" fill="${k("#8ccb6d", "#1f4a3a")}"/></svg>
      <path d="M315 10V42M292 26H338" stroke="${k("#fff", "#8b95a6")}" stroke-width="1.7"/>
      <rect x="287.5" y="44" width="55" height="2.4" rx="1" fill="${k("#e6e9ee", "#717b8c")}"/>
      ${theme === "off" ? `<path d="M338 8l13 -5V50l-13 -6Z" fill="${k("#dff2fd", "#4d6a92")}" fill-opacity=".8" stroke="${k("#fff", "#8b95a6")}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M286 20q-8 -5 -14 0M288 30q-8 -5 -14 0" stroke="${k("#5fb4ea", "#a9d5ff")}" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` : ""}`,
    device: (k, s) => `${roomColumns(288, 51, 9, 8, 25, k)}
      <path d="M292 76v4M354 76v4" stroke="${k("#cbd3db", "#77818f")}" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M360 69h16" stroke="#c0703a" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M369 69v11" stroke="#c0703a" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="374" y="38" width="32" height="36" fill="${k("#eff3f6", "#aeb9c6")}" rx="9" stroke="#aab7c3"/>
      <rect x="378" y="43" width="24" height="15" fill="#1b2430" rx="2.5"/>
      ${roomShow(390, 53.5, 8.5, s)}
      <rect x="378" y="62" width="24" height="7" fill="#8b98a8" rx="3" opacity=".55"/>
      <path d="M383 62v7M388 62v7M393 62v7M398 62v7" stroke="#fff" stroke-width="1" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="370" y="62" width="6" height="13" fill="#8b98a8" rx="1.5"/><circle class="led" cx="390" cy="60" r="1.2"/>
      ${roomHeat([300, 324, 348], 49)}`,
  },
  // A chalet: the stove on its stone wall, the logs.
  stove: {
    therm: [276, 18],
    slide: 20,
    left: 352,
    crop: 30,
    glow: [374, 56, 46, 34],
    fx: [344, 58],
    decor: (k, night) => `<rect x="225.5" y="13.5" width="41" height="37" rx="1.5" fill="${k("#fff", "#8b95a6")}"/>
      <rect x="228" y="16" width="36" height="32" fill="${k("#b7dff8", "#1f3255")}"/>
      <svg x="228" y="16" width="36" height="32" viewBox="228 16 36 32">${night ? `<circle cx="253.2" cy="24.96" r="9.6" fill="${k("#ffdf70", "#dfe8ff")}" opacity="${k(".26", ".14")}"/><circle cx="253.2" cy="24.96" r="3.2" fill="#f1ecd2"/><g fill="#d6cfae" opacity=".8"><circle cx="251.2" cy="23.46" r="0.77"/><circle cx="255.4" cy="26.36" r="0.96"/><circle cx="252.6" cy="28.36" r="0.48"/></g>` : `<circle cx="253.92" cy="25.6" r="10.8" fill="${k("#ffdf70", "#dfe8ff")}" opacity="${k(".26", ".14")}"/><circle cx="253.92" cy="25.6" r="3.6" fill="#ffb400"/>`}<g transform="translate(238.8 29.44) scale(0.32)"><g fill="${k("#e7f0f9", "#485c7e")}"><circle cx="-17" cy="0" r="7.5"/><circle cx="-8" cy="-7" r="9.5"/><circle cx="5" cy="-10" r="12"/><circle cx="17" cy="-3" r="9"/><circle cx="25" cy="2" r="5.6"/><rect x="-25" y="-2" width="56" height="9.6" rx="4.8"/></g><path d="M-15 -6a9 9 0 0 1 9 -7M-1 -17a11 11 0 0 1 9 -2.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="${k("1", "0.22")}"/><path d="M-7 3a7 7 0 0 1 9 -5M9 4a8 8 0 0 1 9 -6" stroke="${k("#b7cfe6", "#2c3c5b")}" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".75"/></g><path d="M228 42.24q10.8 -5.76 21.6 -1.6t18 0V48H228Z" fill="${k("#8ccb6d", "#1f4a3a")}"/></svg>
      <path d="M246 16V48M228 32H264" stroke="${k("#fff", "#8b95a6")}" stroke-width="1.7"/>
      <rect x="223.5" y="50" width="45" height="2.4" rx="1" fill="${k("#e6e9ee", "#717b8c")}"/>
      <path d="M226 48q10 -5 20 -1t20 0v4H226Z" fill="#fff"/>
      <rect x="334" y="0" width="80" height="80" fill="${k("#a7a195", "#4d4a44")}"/>
      <rect x="335" y="3" width="24" height="11" fill="${k("#cbc5ba", "#69645c")}" rx="3"/>
      <rect x="363" y="1" width="22" height="14" fill="${k("#b5aea2", "#57534c")}" rx="3"/>
      <rect x="389" y="4" width="24" height="10" fill="${k("#a59e92", "#4c4842")}" rx="3"/>
      <rect x="335" y="19" width="16" height="14" fill="${k("#cbc5ba", "#69645c")}" rx="3"/>
      <rect x="355" y="20" width="28" height="11" fill="${k("#b5aea2", "#57534c")}" rx="3"/>
      <rect x="387" y="19" width="26" height="15" fill="${k("#a59e92", "#4c4842")}" rx="3"/>
      <rect x="335" y="38" width="26" height="12" fill="${k("#cbc5ba", "#69645c")}" rx="3"/>
      <rect x="365" y="36" width="18" height="15" fill="${k("#b5aea2", "#57534c")}" rx="3"/>
      <rect x="387" y="39" width="26" height="12" fill="${k("#a59e92", "#4c4842")}" rx="3"/>
      <rect x="335" y="55" width="18" height="11" fill="${k("#cbc5ba", "#69645c")}" rx="3"/>
      <rect x="357" y="56" width="28" height="10" fill="${k("#b5aea2", "#57534c")}" rx="3"/>
      <rect x="389" y="56" width="24" height="10" fill="${k("#a59e92", "#4c4842")}" rx="3"/>
      <rect x="335" y="70" width="28" height="9" fill="${k("#cbc5ba", "#69645c")}" rx="3"/>
      <rect x="367" y="70" width="20" height="9" fill="${k("#b5aea2", "#57534c")}" rx="3"/>
      <rect x="391" y="70" width="22" height="9" fill="${k("#a59e92", "#4c4842")}" rx="3"/>
      <rect x="370" y="0" width="9" height="18" fill="#2c3642"/>
      <circle cx="416" cy="76" r="4.2" fill="#b57a45"/>
      <circle cx="416" cy="76" r="2.6" fill="#e0b27c"/>
      <circle cx="416" cy="76" r="1" fill="#b57a45"/>
      <circle cx="425" cy="76" r="4.2" fill="#b57a45"/>
      <circle cx="425" cy="76" r="2.6" fill="#e0b27c"/>
      <circle cx="425" cy="76" r="1" fill="#b57a45"/>
      <circle cx="420.5" cy="69" r="4.2" fill="#b57a45"/>
      <circle cx="420.5" cy="69" r="2.6" fill="#e0b27c"/>
      <circle cx="420.5" cy="69" r="1" fill="#b57a45"/>`,
    device: (k, s) => `<rect x="354" y="18" width="41" height="5" fill="#3d4854" rx="1.5"/>
      <rect x="356" y="23" width="37" height="50" fill="#2f3842" rx="2"/>
      <rect x="361" y="30" width="27" height="26" fill="#120d0a" rx="2"/>
      <rect class="glow ember" x="363" y="50" width="23" height="5" rx="2" fill="var(--hc-color)" fill-opacity=".7"/>
      <path class="flame" style="fill:#ff7a1a" d="M365 56q-2 -9 5 -15q0 5 3 6q0 -8 5 -12q-1 7 4 10q3 4 1 11Z"/>
      <path class="flame f2" style="fill:#ffd257" d="M369 56q-1 -5 3 -8q1 3 3 3q0 -4 2 -6q1 5 3 7q1 2 0 4Z"/>
      <rect x="363" y="61" width="23" height="7" fill="#14191f" rx="1"/>${roomShow(373, 66.8, 6, s)}<circle class="led" cx="390" cy="64.5" r="1.2"/>
      <rect x="358" y="73" width="5" height="7" fill="#20272f"/>
      <rect x="386" y="73" width="5" height="7" fill="#20272f"/>`,
  },
  // A dining room cut through: the table on its tiles, the water loop in the screed under them.
  floor: {
    therm: [228, 8],
    slide: 24,
    left: 300,
    crop: 8,
    glow: [320, 62, 110, 12],
    fx: [336, 12],
    decor: (k) => `<rect x="292" y="8" width="26" height="20" fill="${k("#fff", "#8b95a6")}" rx="1" stroke="#c99a68" stroke-width="1.6"/>
      <path d="M294 26l7 -9l5 5l4 -4l6 8Z" fill="#e8a07a"/>
      <path d="M362 0V12" stroke="#5a6674" stroke-width="1.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M347 22q0 -11 15 -11t15 11Z" fill="#2f7a68"/>
      <ellipse cx="362" cy="26" rx="34" ry="22" fill="#ffd257" opacity="${k("0.10", "0.17")}"/>
      <ellipse cx="362" cy="38" rx="42" ry="3" fill="${k("#c99a68", "#7a5a40")}"/>
      <path d="M330 40l-4 20M394 40l4 20" stroke="${k("#a57a4e", "#5b4130")}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M306 26V60M306 45h14V60" stroke="${k("#8a6038", "#5b4130")}" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M418 26V60M418 45h-14V60" stroke="${k("#8a6038", "#5b4130")}" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="362" cy="31" r="5" fill="#ef4b3a"/>
      <circle cx="369" cy="33" r="4" fill="#59b548"/>
      <path d="M352 35h22q-2 3 -5 3h-12q-3 0 -5 -3Z" fill="#fff"/>`,
    device: (k) => {
      const pipes = Array.from({ length: 12 }, (_, i) => 218 + i * 18);
      return `<path d="M206 70.500H424" stroke="${k("#b9a488", "#3a2f24")}" stroke-width="7" stroke-linecap="round"/>${pipes.map((x) => `<circle cx="${x}" cy="70.5" r="4" fill="${k("#8b98a8", "#6b7682")}"/><circle cx="${x}" cy="70.5" r="2" fill="${k("#dfe5ea", "#aeb8c6")}"/>`).join("")}
      <g class="glow" fill="var(--hc-color)"><path d="M206 67H424V74H206Z" fill-opacity=".35"/>${pipes.map((x) => `<circle cx="${x}" cy="70.5" r="4"/><circle cx="${x}" cy="70.5" r="2" fill="#fff" fill-opacity=".6"/>`).join("")}</g>
      <g class="heat floorheat"><path d="M340 57q-3 -4 0 -8"/><path d="M362 57q-3 -4 0 -8"/><path d="M384 57q-3 -4 0 -8"/></g>`;
    },
  },
  // A bathroom: the bath, the towel rail.
  towel: {
    therm: [230, 20],
    slide: 78,
    left: 362,
    crop: 18,
    glow: [386, 42, 40, 40],
    fx: [354, 58],
    decor: (k, night) => `${roomBricks(18, 6.2, night ? "#1a2d33" : "#ffffff")}
      <path d="M286 58h62v8q0 12 -11 12h-40q-11 0 -11 -12Z" fill="${k("#fff", "#aeb8c6")}" stroke="#c3ccd6"/>
      <rect x="282" y="55" width="70" height="5" fill="${k("#fff", "#c4cdd8")}" rx="2.5" stroke="#c3ccd6" stroke-width=".8"/>
      <path d="M294 78v2M340 78v2" stroke="#8b98a8" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M292 55V36q0 -5 6 -5h3" stroke="#8b98a8" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="306" cy="53" r="5" fill="#fff" opacity=".92" stroke="#cfe6f2" stroke-width=".6"/>
      <circle cx="315" cy="51" r="6" fill="#fff" opacity=".92" stroke="#cfe6f2" stroke-width=".6"/>
      <circle cx="325" cy="52" r="5" fill="#fff" opacity=".92" stroke="#cfe6f2" stroke-width=".6"/>
      <circle cx="333" cy="54" r="4" fill="#fff" opacity=".92" stroke="#cfe6f2" stroke-width=".6"/>
      <rect x="318" y="10" width="26" height="18" fill="${k("#cfeafb", "#3c5678")}" rx="1" stroke="#fff" stroke-width="1.5"/>`,
    device: (k) => {
      const bars = [13, 19, 25, 38, 44, 50, 62, 68].map((y) => `<rect x="366" y="${y}" width="40" height="3" rx="1.5"/>`).join("");
      return `<rect x="364" y="8" width="4" height="66" fill="${k("#eef2f5", "#c4cdd8")}" rx="2" stroke="#aab7c3" stroke-width=".7"/>
      <rect x="404" y="8" width="4" height="66" fill="${k("#eef2f5", "#c4cdd8")}" rx="2" stroke="#aab7c3" stroke-width=".7"/><g fill="${k("#dfe5ea", "#aeb8c6")}" stroke="#aab7c3" stroke-width=".4">${bars}</g><g class="glow" fill="var(--hc-color)">${bars}</g>
      <rect x="369" y="33" width="22" height="31" fill="#4dacc6" rx="1.5"/>
      <rect x="369" y="57" width="22" height="2.5" fill="#fff" opacity=".7"/>
      <rect x="369" y="33" width="22" height="4" fill="#fff" rx="1.5" opacity=".25"/>
      <rect x="393" y="48" width="11" height="20" fill="#ff8aa6" rx="1"/>
      <rect x="382" y="72" width="10" height="6" fill="#1b2430" rx="1"/><circle class="led" cx="387" cy="75" r="1.4"/>
      ${roomHeat([374, 388, 402], 9)}`;
    },
  },
  // A boiler room: bags of pellets, the boiler and its hopper, filled to the pellets left.
  pellet_boiler: {
    therm: [230, 14],
    slide: 44,
    left: 326,
    crop: 6,
    glow: [348, 50, 32, 28],
    fx: [321, 58],
    decor: (k) => `${roomBricks(18, 7, k("#c9b795", "#26211b"))}
      <path d="M282 69q-1.5 6 0 11h20q1.5 -6 0 -11q-10 -3 -20 0Z" fill="${k("#e8d3ad", "#8f7a58")}" stroke="#b8976a" stroke-width=".7"/>
      <rect x="286" y="71" width="12" height="5" fill="#4f9d62" rx="0.8"/>
      <path d="M304 69q-1.5 6 0 11h20q1.5 -6 0 -11q-10 -3 -20 0Z" fill="${k("#e8d3ad", "#8f7a58")}" stroke="#b8976a" stroke-width=".7"/>
      <rect x="308" y="71" width="12" height="5" fill="#4f9d62" rx="0.8"/>
      <path d="M293 57q-1.5 6 0 11h20q1.5 -6 0 -11q-10 -3 -20 0Z" fill="${k("#e8d3ad", "#8f7a58")}" stroke="#b8976a" stroke-width=".7"/>
      <rect x="297" y="59" width="12" height="5" fill="#4f9d62" rx="0.8"/>`,
    device: (k, s) => {
      const left = s.stove?.pellets;
      const top = 66 - (50 * Math.max(0, Math.min(100, left ?? 60))) / 100;
      const slope = Math.max(0, top - 53) * 1.05;
      const pile = `M${(376 + slope).toFixed(1)} ${top.toFixed(1)}H${(418 - slope).toFixed(1)}${top < 53 ? "V53" : ""}L404 66.500H390${top < 53 ? "L376 53Z" : "Z"}`;
      return `<rect x="344" y="0" width="8" height="16" fill="#8b98a8"/><rect x="328" y="16" width="40" height="64" fill="#38424e" rx="3"/><rect x="333" y="21" width="30" height="10" fill="#10161d" rx="1.5"/>
      ${roomShow(348, 28.8, 7.5, s)}<rect x="334" y="36" width="28" height="28" fill="#120d0a" rx="2"/>
      <rect class="glow ember" x="337" y="57" width="22" height="6" rx="2" fill="var(--hc-color)" fill-opacity=".7"/>
      <path class="flame" style="fill:#ff7a1a" d="M339 64q-2 -10 5 -16q0 5 3 6q0 -9 5 -14q-1 8 4 12q3 5 1 12Z"/>
      <path class="flame f2" style="fill:#ffd257" d="M343 64q-1 -6 3 -9q1 3 3 3q0 -4 2 -6q1 5 3 8q1 2 0 4Z"/>
      <rect x="334" y="68" width="28" height="5" fill="#10161d" rx="1"/><circle class="led" cx="363" cy="75.5" r="1.3"/>
      <path d="M374 14h46v40l-15 14h-16l-15 -14Z" fill="${k("#eef2f5", "#9aa6b4")}" stroke="#8b98a8" stroke-width="1.4"/><path d="${pile}" fill="#c98a4b"/><path d="${pile}" fill="none" stroke="#a8692f" stroke-width=".8" stroke-dasharray="3 2"/>
      ${left == null ? "" : `<text class="bnote" x="397" y="26" font-size="7">${Math.round(left)}%</text>`}
      <path d="M389 68L372 76" stroke="#8b98a8" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M378 58v22M416 58v22" stroke="#59636f" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="372" y="11" width="50" height="4" fill="#59636f" rx="1.5"/>`;
    },
  },
  // A kitchen: the units, the wall-hung boiler over its pipes.
  gas_boiler: {
    therm: [230, 20],
    slide: 80,
    left: 364,
    crop: 14,
    glow: [389, 38, 36, 32],
    fx: [356, 60],
    decor: (k, night) => `${roomBricks(18, 6.2, night ? "#202d26" : "#ffffff")}
      <rect x="286" y="50" width="66" height="4" fill="${k("#c99a68", "#7a5a40")}" rx="1"/>
      <rect x="289" y="54" width="60" height="26" fill="${k("#f7faf8", "#59675f")}" rx="1"/>
      <path d="M309 54v26M329 54v26" stroke="${k("#cfd8d2", "#414d47")}" stroke-width="1" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M297 60h5M317 60h5M337 60h5" stroke="#8b98a8" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="296" y="46" width="22" height="4" fill="#8b98a8" rx="1"/>
      <path d="M307 46V36q0 -4 5 -4t5 4" stroke="#8b98a8" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="330" y="38" width="10" height="12" fill="#e8705a" rx="1"/>
      <rect x="341" y="41" width="6" height="9" fill="#4f86c6" rx="1"/>
      <rect x="292" y="8" width="44" height="3" fill="${k("#c99a68", "#7a5a40")}" rx="1"/>
      <rect x="295" y="-1" width="8" height="9" fill="#e2574c" rx="1"/>
      <rect x="305" y="-1" width="8" height="9" fill="#f2b03d" rx="1"/>
      <rect x="315" y="-1" width="8" height="9" fill="#6bb04f" rx="1"/>`,
    device: (k, s) => `<path d="M373 60V80" stroke="#c0703a" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M381 60V80" stroke="#c0703a" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M389 60V80" stroke="#f0c94e" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M397 60V80" stroke="#c0703a" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M405 60V80" stroke="#c0703a" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="386" y="67" width="6" height="4" fill="#e0a82b" rx="1"/>
      <rect x="366" y="8" width="46" height="52" fill="${k("#edf1f5", "#aab4c2")}" rx="4" stroke="#aab7c3"/>
      <rect x="382" y="0" width="12" height="8" fill="#8b98a8"/>
      <rect x="371" y="13" width="36" height="11" fill="#1b2430" rx="2"/>
      ${roomShow(389, 21.3, 7.5, s)}<rect x="376" y="29" width="26" height="20" fill="#0f151c" rx="2.5"/>
      <path class="flame gas" d="M383 36q5 6 3 11q-3 4 -6 0q-2 -5 3 -11"/>
      <path class="flame gas" d="M383 41.5q2 3 1 5q-1 1.5 -2 0q-1 -2 1 -5" style="fill:#d8f0ff"/>
      <path class="flame gas f2" d="M389 33q5 6 3 11q-3 4 -6 0q-2 -5 3 -11"/>
      <path class="flame gas f2" d="M389 40q2 3 1 5q-1 1.5 -2 0q-1 -2 1 -5" style="fill:#d8f0ff"/>
      <path class="flame gas" d="M395 36q5 6 3 11q-3 4 -6 0q-2 -5 3 -11"/>
      <path class="flame gas" d="M395 41.5q2 3 1 5q-1 1.5 -2 0q-1 -2 1 -5" style="fill:#d8f0ff"/>
      <circle cx="378" cy="54.5" r="2.2" fill="#8b98a8"/>
      <circle cx="400" cy="54.5" r="2.2" fill="#8b98a8"/>
      <rect x="385" y="53" width="8" height="3" class="led" rx="1.5"/>`,
  },
  // A basement: the oil boiler, its burner behind the round window, and the tank with its gauge at the fuel left.
  oil_boiler: {
    therm: [230, 14],
    slide: 28,
    left: 306,
    crop: 8,
    glow: [331, 57, 28, 24],
    fx: [298, 58],
    decor: (k) => roomBricks(20, 8, k("#bcae94", "#23201b")),
    device: (k, s) => {
      const lvl = Math.max(0, Math.min(100, s.boiler?.fuel ?? 60)) / 100;
      const y = 72 - 46 * lvl;
      return `<g transform="translate(64.5 12) scale(.85)"><rect x="308" y="0" width="10" height="22" fill="#8b98a8"/><rect x="286" y="22" width="56" height="58" fill="#c54230" rx="4"/><rect x="291" y="27" width="46" height="11" fill="#1b2430" rx="2"/>
      ${roomShow(314, 35.3, 7.5, s)}<circle cx="314" cy="57" r="14" fill="#59636f"/>
      <circle cx="314" cy="57" r="11" fill="#120d0a"/>
      <rect class="glow ember" x="306" y="60" width="16" height="6" rx="3" fill="var(--hc-color)" fill-opacity=".7"/>
      <path class="flame" style="fill:#ff7a1a" d="M307 66q-2 -8 4 -12q0 4 2.5 4q0 -6 4 -9q0 6 3 8q3 4 1 9Z"/><path class="flame f2" style="fill:#ffd257" d="M311 66q-.5 -5 2 -7q1 2.5 2.5 2q1 -2.5 2 -3.500q1.5 4 2 8.500Z"/>
      <rect x="334" y="60" width="10" height="10" fill="#24303d" rx="1"/>
      <rect x="362" y="74" width="5" height="6" fill="#59636f"/>
      <rect x="405" y="74" width="5" height="6" fill="#59636f"/>
      <rect x="356" y="24" width="60" height="50" fill="${k("#eef3f7", "#aeb8c6")}" rx="7" stroke="#8b98a8" stroke-width="2"/>
      <svg x="358" y="26" width="56" height="46" viewBox="358 26 56 46"><path d="M350 ${y.toFixed(1)}q8 -3 16 0t16 0t16 0t20 0V80H350Z" fill="#e08a2b"/><path d="M350 ${y.toFixed(1)}q8 -3 16 0t16 0t16 0t20 0v4H350Z" fill="#f5a94e"/></svg>
      <rect x="380" y="19" width="12" height="6" fill="#59636f" rx="1.5"/>
      <circle cx="386" cy="47" r="9" fill="#fff" stroke="#8b98a8" stroke-width="1.3"/><path d="M386 47V40.5" transform="rotate(${Math.round(lvl * 180 - 90)} 386 47)" stroke="#e5484d" stroke-width="1.9" stroke-linecap="round"/>
      <path d="M356 68H344" stroke="#c0703a" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle class="led" cx="334" cy="75" r="1.5"/></g>`;
    },
  },
};
