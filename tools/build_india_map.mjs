// Builds src/assets/home/presence-map.svg: the "Nationwide presence" map.
//
//   node tools/build_india_map.mjs <india-composite.geojson> [out.svg]
//
// The boundary is the mainland polygon of the Survey-of-India style composite outline published by DataMeet
// (https://github.com/datameet/maps, Country/india-composite.geojson). The map is a field of small dots inside that outline,
// laid on a plane that is tilted away from the viewer; the warehouses are pinned at their real latitude and longitude on it,
// and the hub is joined to each of them by an arc that rises off the surface. Everything is projected here, so the SVG is
// plain drawing (no script) and its animation is CSS inside the file, which still runs when the file is used as an <img>.
//
// To move or add a warehouse, edit PINS and run this again.
import fs from "node:fs";

const [, , src, out = "src/assets/home/presence-map.svg"] = process.argv;
if (!src) throw new Error("usage: node tools/build_india_map.mjs <india-composite.geojson> [out.svg]");

/** where Prominance ships from: [name, latitude, longitude]; the first is the hub the arcs start from */
const PINS = [
  ["Coimbatore", 11.0168, 76.9558],
  ["Delhi NCR", 28.6139, 77.209],
  ["Ahmedabad", 23.0225, 72.5714],
  ["Mumbai", 19.076, 72.8777],
  ["Kolkata", 22.5726, 88.3639],
  ["Hyderabad", 17.385, 78.4867],
  ["Chennai", 13.0827, 80.2707],
];

const TILT = (36 * Math.PI) / 180; // how far the map plane leans back
const CAM = 2.1; // camera distance, in map widths
const STEP = 0.26; // dot spacing (degrees of latitude)
const W = 1000; // output width

// ---------- the boundary ----------
const gj = JSON.parse(fs.readFileSync(src, "utf8"));
const ring = gj.features[0].geometry.coordinates[0][0]; // the mainland
const LAT_MID = 22;
const kx = Math.cos((LAT_MID * Math.PI) / 180);
const lon0 = 82.8;
// plane coordinates: x east, y north, in degrees of latitude
const plane = ([lon, lat]) => [(lon - lon0) * kx, lat];

// thin the ring (it has 240,000 points)
const pts = [];
let last = null;
for (const p of ring) {
  const q = plane(p);
  if (!last || Math.hypot(q[0] - last[0], q[1] - last[1]) > 0.03) {
    pts.push(q);
    last = q;
  }
}
let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
for (const [x, y] of pts) {
  minX = Math.min(minX, x); maxX = Math.max(maxX, x);
  minY = Math.min(minY, y); maxY = Math.max(maxY, y);
}
const inside = (x, y) => {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};

// the border itself, thinned further, drawn as a fine line under the dots
const border = [];
last = null;
for (const q of pts) {
  if (!last || Math.hypot(q[0] - last[0], q[1] - last[1]) > 0.14) {
    border.push(q);
    last = q;
  }
}

// ---------- projection ----------
const midY = (minY + maxY) / 2;
const widthDeg = maxX - minX;
/** a point of the plane (x, y in degrees), lifted h above it, to the screen (arbitrary units, y down) */
function project(x, y, h = 0) {
  const u = (y - midY) / widthDeg; // up the plane, in map widths
  const px = (x - (minX + maxX) / 2) / widthDeg;
  const hh = h / widthDeg;
  const up = u * Math.cos(TILT) + hh * Math.sin(TILT);
  const depth = u * Math.sin(TILT) - hh * Math.cos(TILT);
  const s = CAM / (CAM + depth);
  return { x: px * s, y: -up * s, s };
}

// ---------- pins ----------
const pins = PINS.map(([name, lat, lon]) => {
  const [x, y] = plane([lon, lat]);
  return { name, x, y };
});
const hub = pins[0];

// ---------- arcs ----------
const arcs = pins.slice(1).map((p) => {
  const d = Math.hypot(p.x - hub.x, p.y - hub.y);
  const peak = d * 0.55 + 1.2;
  const path = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    path.push(project(hub.x + (p.x - hub.x) * t, hub.y + (p.y - hub.y) * t, peak * Math.sin(Math.PI * t)));
  }
  return path;
});

// ---------- dots ----------
const dots = [];
for (let row = 0, y = minY; y <= maxY; row++, y += STEP * 0.866) {
  for (let x = minX + (row % 2 ? STEP / 2 : 0); x <= maxX; x += STEP) {
    if (!inside(x, y)) continue;
    const p = project(x, y);
    // brighter near a warehouse
    let glow = 0;
    for (const [i, pin] of pins.entries()) {
      const d = Math.hypot(x - pin.x, y - pin.y);
      glow = Math.max(glow, Math.exp(-((d / (i === 0 ? 3.2 : 1.9)) ** 2)) * (i === 0 ? 1 : 0.75));
    }
    dots.push({ ...p, glow });
  }
}

// ---------- fit to the canvas ----------
const all = [];
dots.forEach((d) => all.push(d));
const borderProj = border.map(([x, y]) => project(x, y));
arcs.forEach((a) => a.forEach((p) => all.push(p)));
pins.forEach((p) => all.push(project(p.x, p.y)));
let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9;
for (const p of all) {
  bx0 = Math.min(bx0, p.x); bx1 = Math.max(bx1, p.x);
  by0 = Math.min(by0, p.y); by1 = Math.max(by1, p.y);
}
const PAD = 0.045;
const scale = (W * (1 - 2 * PAD)) / (bx1 - bx0);
const pad = W * PAD;
const H = Math.round((by1 - by0) * scale + 2 * pad + 40 + 70); // a little head room for the pins on the far edge
const X = (p) => +((p.x - bx0) * scale + pad).toFixed(1);
const Y = (p) => +((p.y - by0) * scale + pad + 40).toFixed(1);

// ---------- draw ----------
// the dots go into a few size / brightness groups, one path each (a zero-length segment with a round cap is a dot)
const groups = new Map();
for (const d of dots) {
  const near = Math.min(4, Math.floor(d.glow * 5));
  const depth = Math.min(2, Math.max(0, Math.round((d.s - 0.78) * 7))); // 0 far .. 2 near
  const key = `${near}-${depth}`;
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(d);
}
// the land is a field of grey dots (lighter near a warehouse), so the green of the arcs and pins is what stands out
const palette = ["#6f757e", "#868c96", "#9ea4ad", "#bcc1c9", "#eceff2"];
let dotSvg = "";
for (const [key, list] of [...groups].sort()) {
  const [near, depth] = key.split("-").map(Number);
  const w = 2.5 + depth * 0.5 + near * 0.35;
  const op = Math.min(1, 0.78 + depth * 0.08 + near * 0.08);
  dotSvg += `<path d="${list.map((d) => `M${X(d)} ${Y(d)}h0`).join("")}" stroke="${palette[near]}" stroke-width="${w.toFixed(2)}" stroke-opacity="${op.toFixed(2)}"/>`;
}

const borderPath = `M${borderProj.map((p) => `${X(p)} ${Y(p)}`).join("L")}Z`;

const arcPaths = arcs
  .map((a) => `M${a.map((p) => `${X(p)} ${Y(p)}`).join("L")}`)
  .map((d, i) => `<path d="${d}" pathLength="100" style="--i:${i}"/>`)
  .join("");

const pinSvg = pins
  .map((p, i) => {
    const at = project(p.x, p.y);
    const x = X(at);
    const y = Y(at);
    const k = (i === 0 ? 17 : 10.5) * at.s;
    const rx = (i === 0 ? 44 : 26) * at.s;
    const ry = rx * Math.cos(TILT) * 0.9;
    return (
      `<g class="${i === 0 ? "hub" : "node"}" style="--d:${(i * 0.55).toFixed(2)}s">` +
      `<ellipse class="ring r1" cx="${x}" cy="${y}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}"/>` +
      `<ellipse class="ring r2" cx="${x}" cy="${y}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}"/>` +
      `<ellipse cx="${x}" cy="${y}" rx="${(rx * 0.22).toFixed(1)}" ry="${(ry * 0.22).toFixed(1)}" fill="#d8ffe4" opacity=".95"/>` +
      `<use href="#pin" transform="translate(${x} ${y}) scale(${k.toFixed(2)})"><title>${p.name}</title></use></g>`
    );
  })
  .join("");

// a small name beside each pin: [dx, dy, anchor]
const SIDE = { Coimbatore: [-36, 22, "end"], "Delhi NCR": [30, -8, "start"], Ahmedabad: [-30, -8, "end"], Mumbai: [-30, 4, "end"], Kolkata: [30, -8, "start"], Hyderabad: [30, -6, "start"], Chennai: [30, 0, "start"] };
const labels = pins
  .map((p) => {
    const at = project(p.x, p.y);
    const [dx, dy, a] = SIDE[p.name] ?? [18, 5, "start"];
    return `<text x="${(X(at) + dx).toFixed(1)}" y="${(Y(at) + dy).toFixed(1)}" text-anchor="${a}">${p.name}</text>`;
  })
  .join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Map of India with Prominance's warehouses: ${PINS.map((p) => p[0]).join(", ")}">
<defs>
<radialGradient id="g" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#34d06b" stop-opacity=".14"/><stop offset=".5" stop-color="#34d06b" stop-opacity=".04"/><stop offset="1" stop-color="#34d06b" stop-opacity="0"/></radialGradient>
<linearGradient id="a" x1="0" x2="1"><stop offset="0" stop-color="#7dffa6"/><stop offset="1" stop-color="#2bd168"/></linearGradient>
<filter id="b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>
<symbol id="pin" overflow="visible"><path d="M0 0C-.4-.7-1.15-1.1-1.15-1.95a1.15 1.15 0 1 1 2.3 0C1.15-1.1.4-.7 0 0Z" fill="#2fbf5b" stroke="#b6f5c8" stroke-width=".1"/><path d="M-.55-1.35v-.75l.55-.4.55.4v.75zM-.2-1.35v-.45h.4v.45" fill="none" stroke="#fff" stroke-width=".13" stroke-linejoin="round"/></symbol>
</defs>
<style>
.arcs path{fill:none;stroke:url(#a);stroke-width:3.8;stroke-linecap:round;stroke-dasharray:11 89;animation:flow 4.8s linear infinite;animation-delay:calc(var(--i)*-.8s)}
.arcs .base path{stroke-dasharray:none;stroke-opacity:.85;stroke-width:2;animation:none}
.edge{fill:none;stroke:#8b919a;stroke-opacity:.28;stroke-width:1.1;stroke-linejoin:round}
.lbl text{font:600 15px Inter,Segoe UI,Arial,sans-serif;fill:#e9ecef;paint-order:stroke;stroke:#0d0f10;stroke-width:4;stroke-linejoin:round;letter-spacing:.02em}
.ring{fill:none;stroke:#4ae27f;stroke-width:1.3;opacity:0;transform-box:fill-box;transform-origin:center;animation:ring 3.2s ease-out infinite;animation-delay:var(--d)}
.r2{animation-delay:calc(var(--d) + 1.6s)}
@keyframes flow{from{stroke-dashoffset:0}to{stroke-dashoffset:-100}}
@keyframes ring{0%{opacity:.75;transform:scale(.2)}100%{opacity:0;transform:scale(1)}}
@media (prefers-reduced-motion:reduce){.arcs path,.ring{animation:none}.ring{opacity:.25}}
</style>
<ellipse cx="${X(project(hub.x, hub.y))}" cy="${Y(project(hub.x, hub.y))}" rx="${W * 0.3}" ry="${W * 0.15}" fill="url(#g)"/>
<path class="edge" d="${borderPath}"/>
<g fill="none" stroke-linecap="round">${dotSvg}</g>
<g class="arcs" filter="url(#b)" opacity=".95">${arcPaths}</g>
<g class="arcs"><g class="base">${arcPaths}</g>${arcPaths}</g>
${pinSvg}
<g class="lbl">${labels}</g>
</svg>
`;
fs.writeFileSync(out, svg);
console.log(`${out}: ${W}x${H}, ${dots.length} dots, ${(svg.length / 1024).toFixed(0)} KB`);
