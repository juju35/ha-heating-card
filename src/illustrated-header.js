// ── Illustrated header ─────────────────────────────────────────────────────────────────────────────────────────
// A 90 px banner: the title on the wall at the left, the zone's own device at the right in its room (see rooms.js), a
// thermometer with the current → target temperature, and a 10 px ground strip edge to edge, in the zone's theme:
// heating (orange, heat rising and a halo while it heats), eco (green, a leaf), frost protection (blue, snowflakes)
// or off (grey). Night colors with Home Assistant's dark theme, forced by `illustration_theme`.
import { esc } from "./core.js";
import { presetKey } from "./presets-pilot-wire.js";
import { ROOMS } from "./rooms.js";

// Brand logos, by integration (the entity's platform), embedded by the build from images/badges/<platform>.png.
export const BRAND_LOGOS = {} /* __BRAND_LOGOS__ */;

// The thermometer's level when no room temperature is known.
export const BANNER_LEVELS = { heat: 0.62, eco: 0.5, frost: 0.15, off: 0.08 };
// The banner's theme from a zone's model: off, frost protection (its preset, order or a target of 10° or less), eco
// (eco, away and sleep presets, eco order) or heating.
export const bannerTheme = (m) => {
  if (!m.online || !m.on) return "off";
  if (m.pilot) return m.pilot === "eco" ? "eco" : m.pilot === "frost" ? "frost" : "heat";
  const k = presetKey(m.preset);
  if (k === "frost" || (m.target != null && m.target <= 10)) return "frost";
  if (k === "eco" || k === "away" || k === "sleep") return "eco";
  return "heat";
};

export const flake = (x, y, i) =>
  `<g transform="translate(${x.toFixed(1)} ${y})"><g class="bflake f${i}"><path d="M0-3.2V3.2M-2.8-1.6L2.8 1.6M-2.8 1.6L2.8-1.6"/></g></g>`;

// The scene, 230 × 80 drawn 1:1 in two layers: the room, which fades in after the title, and in front, always whole, the
// thermometer with its readout (`cur` / `tgt`) and the device. `room`: a key of ROOMS, `m`: the zone's model, null for a
// zone without a device (its room and thermometer alone); `dev`: the classes and the attributes of the device's group.
// `behind`: another room behind the device (see room-scene.js), in place of its own decor.
// Returns the markup and the style variables of its layout (see BANNER_STYLE).
export const bannerScene = ({ theme, night, room, behind = "", m, dev, cur, tgt, level, active }) => {
  const k = (day, dark) => (night ? dark : day);
  const r = ROOMS[room];
  const [tx, ty] = r.therm;
  const lvl = Math.max(0.06, Math.min(1, level));
  const [gx, gy, rx, ry] = r.glow;
  const [fx, fy] = r.fx;
  const effect =
    theme === "eco"
      ? `<g transform="translate(${fx} ${fy})"><path class="bleaf" d="M0 8q-10-5-5-16q11 0 10 12q-1 4-5 4z"/></g>`
      : theme === "frost"
        ? `<g class="bflakes">${flake(fx, fy, 0) + flake(fx - 10, fy + 13, 1) + flake(fx - 19, fy - 2, 2)}</g>`
        : "";
  const halo = m && theme === "heat" && active ? `<ellipse class="bhalo" cx="${gx}" cy="${gy}" rx="${rx}" ry="${ry}" fill="#ff9a52"/>` : "";
  const readout = cur || tgt ? `<text class="bcur" x="${tx + 13}" y="${ty + 17}">${esc(cur)}</text>${tgt ? `<text class="btgt" x="${tx + 14}" y="${ty + 28}">${esc(tgt)}</text>` : ""}` : "";
  const box = 'viewBox="200 0 230 80" preserveAspectRatio="xMaxYMax slice"';
  const svg =
    behind + `<svg class="bscene" ${box} aria-hidden="true" focusable="false">${behind ? "" : r.decor(k, night, theme)}</svg>` +
    `<svg class="bfront" ${box} aria-hidden="true" focusable="false">${halo}${m ? `<g ${dev}>${r.device(k, m)}</g>` : ""}${effect}` +
    `<g class="bthermo"><rect class="btube" x="${tx}" y="${ty}" width="9" height="40" rx="4.5"/>` +
    `<rect class="bmerc${theme === "heat" && active ? " rise" : ""}" x="${tx + 2.8}" y="${(ty + 4 + 30 * (1 - lvl)).toFixed(1)}" width="3.4" height="${(30 * lvl + 2).toFixed(1)}" rx="1.7"/>` +
    `<circle class="bbulb" cx="${tx + 4.5}" cy="${ty + 37}" r="5.5"/>${readout}</g></svg>`;
  // Without a device, the thermometer may go up to the right edge.
  const slide = m ? r.slide : Math.max(r.slide, 422 - tx - 52);
  return { svg, vars: `--hc-t:${430 - tx + 2}px;--hc-d:${m ? 430 - r.left : 0}px;--hc-c:${m ? r.crop : 0}px;--hc-s:${slide}px` };
};

// The picture fades in right of the header's text, whatever its length and the card's width: --sf0 and --sf1 are where
// the fade starts and ends in the picture. `limit`: the share of the picture the text may cover at most.
export const fitScene = (root, text, limit) => {
  const banner = root?.querySelector?.(".banner");
  const box = banner?.querySelector?.(".bscene")?.getBoundingClientRect?.();
  if (!box?.width || !banner.style?.setProperty) return;
  let end = 0;
  for (const n of banner.querySelectorAll(text)) {
    const range = document.createRange();
    range.selectNodeContents(n);
    end = Math.max(end, Math.min(n.getBoundingClientRect().right, range.getBoundingClientRect().right));
  }
  const from = Math.round(Math.min(Math.max(end - box.left - 4, 0), box.width * limit));
  banner.style.setProperty("--sf0", `${from}px`);
  banner.style.setProperty("--sf1", `${from + Math.round(box.width * 0.15)}px`);
};
