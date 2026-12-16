/* ==========================================================================
   Window-in-a-wall configurator, seen straight on
   – the view outside is photography (rendered by Configurator.astro)
   – the wall, reveal, sill and aluminium profiles are layered DOM, drawn to
     real proportions in millimetres; styling lives in window-scene.css
   – opening: sliding leaves move as they are; leaves that swing or fold are
     drawn as solid bodies while open (open-leaves.ts)
   – frame width: every style is built around one visible width, set by the
     slider (frame-width.ts)
   ========================================================================== */

import type { OpenLeaves, SolidSpec, FinishLook } from "./open-leaves";
import { frameParts, readout, HEX_R, type FrameParts } from "./frame-width";
import { palette, drawRing, type Palette, type RingPaint } from "./studio-finish";

export interface CfgFinish {
  slug: string;
  name: string;
  tier: "natural" | "solid" | "premium";
  swatch: string;
}
type ModelKey = "sliding" | "casement" | "fold" | "bay" | "fixed" | "geo";

/** a window's overall size (mm) */
interface Size {
  w: number;
  h: number;
}

/** how a section can differ from the "showroom" defaults */
export interface CfgOptions {
  /** one overall size for the sliding, casement, fold and fixed windows, so they all fill the same opening */
  size?: Size;
  /** how many panels (sashes or leaves) each type is drawn with; the type's own default where left out */
  panels?: Partial<Record<ModelKey, number>>;
  /** the type and finish shown first */
  model?: ModelKey;
  finish?: string;
  /** draw open leaves with a smooth profile, to match a calmly shaded closed window */
  soft?: boolean;
  /** paint the profiles like the window of "Take the window apart" (studio-finish.ts) instead of shading them in CSS */
  studio?: boolean;
  /** draw a door: it stands on the floor, with a taller bottom rail and door hardware */
  door?: boolean;
}

/** Wall panel size and the centre of the window on it (mm). */
const WALL_W = 3150;
const CX = WALL_W / 2;
const CY = 1100;
/** Visible depth of the plastered recess around the frame: just the thin return of a window fitted tight in the wall. */
const REVEAL = 16;
/** Viewer distance used for the perspective of opening leaves. */
const PERSP = 3600;
/** Depths at the heaviest frames: a sash profile, the slimmer fold-and-slide profile, and the fixed frame's opening. */
const SASH_DEPTH = 68;
const FOLD_DEPTH = 40; // the Robus 40 is a slim system
const JAMB_DEPTH = 95;

type Side = "t" | "r" | "b" | "l";
type Widths = Record<Side, number>;

const rad = (deg: number) => (deg * Math.PI) / 180;
const mm = (n: number) => `calc(var(--mm) * ${+n.toFixed(2)})`;
const even = (n: number): Widths => ({ t: n, r: n, b: n, l: n });
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
/** how heavy a frame of visible width v is, 0 - 1 (full from 100 mm up): what is not part of the face - the depth of the
    profiles and of the wall's return - slims with it, so a thin frame stays thin when it opens */
const heft = (v: number) => Math.min(1, v / 100);

function el(parent: Element, cls: string) {
  const d = document.createElement("div");
  d.className = cls;
  parent.appendChild(d);
  return d;
}

/** where every drawn box sits inside its parent (mm) */
const placed = new WeakMap<Element, { x: number; y: number; w: number; h: number }>();

/** a ring of profile waiting for its painting */
interface Painted {
  canvas: HTMLCanvasElement;
  ring: HTMLElement;
  shape: Pick<RingPaint, "w" | "h" | "s" | "part">;
}
/** set while a window of the studio finish is being built: its rings are listed here to be painted */
let easel: Painted[] | null = null;

/** where an element sits on the window it belongs to, and the window's size (mm) */
function onWindow(e: Element) {
  let x = 0;
  let y = 0;
  for (let n: Element | null = e; n; n = n.parentElement) {
    const at = placed.get(n);
    if (n.classList.contains("wn-window")) return { ox: x, oy: y, W: at!.w, H: at!.h };
    x += at?.x ?? 0;
    y += at?.y ?? 0;
  }
  return null;
}

function box(parent: Element, cls: string, x: number, y: number, w: number, h: number) {
  const d = el(parent, cls);
  placed.set(d, { x, y, w, h });
  d.style.left = mm(x);
  d.style.top = mm(y);
  d.style.width = mm(w);
  d.style.height = mm(h);
  return d;
}

const poly = (pts: [number, number][]) => `polygon(${pts.map(([x, y]) => `${mm(x)} ${mm(y)}`).join(",")})`;

/** A mitred rectangular ring as four separate bars, each shaded from its outer to its inner edge. */
function ring(parent: Element, kind: string, x: number, y: number, w: number, h: number, s: Widths, grow = 0) {
  const g = box(parent, "wn-ring", x, y, w, h);
  /* A solid backing under the four bars. Each bar is clipped on the diagonal at its corners and its edges are anti-aliased, so
     where two bars (or a bar and the glass or the wall) meet, a hairline of whatever is behind - the video - could show through.
     The backing is the whole ring in one piece, in the same colour, so there is nothing behind the seams. `grow` lets it slide a
     little under whatever the ring meets on the inside. */
  const back = (bx: number, by: number, bw: number, bh: number) => void box(g, `wn-back wn-back--${kind}`, bx, by, bw, bh);
  back(0, 0, w, s.t + grow);
  back(0, h - s.b - grow, w, s.b + grow);
  back(0, 0, s.l + grow, h);
  back(w - s.r - grow, 0, s.r + grow, h);
  if (easel && (kind === "alu" || kind === "bead")) {
    const canvas = document.createElement("canvas");
    canvas.className = "wn-paint";
    g.appendChild(canvas);
    const part = kind === "bead" ? "bead" : parent.classList.contains("wn-sash") ? "sash" : "frame";
    easel.push({ canvas, ring: g, shape: { w, h, s, part } });
    return g;
  }
  const bar = (side: Side, bx: number, by: number, bw: number, bh: number, pts: [number, number][]) => {
    box(g, `wn-bar wn-${kind} wn-bar--${side}`, bx, by, bw, bh).style.clipPath = poly(pts);
  };
  bar("t", 0, 0, w, s.t, [[0, 0], [w, 0], [w - s.r, s.t], [s.l, s.t]]);
  bar("b", 0, h - s.b, w, s.b, [[s.l, 0], [w - s.r, 0], [w, s.b], [0, s.b]]);
  bar("l", 0, 0, s.l, h, [[0, 0], [s.l, s.t], [s.l, h - s.b], [0, h]]);
  bar("r", w - s.r, 0, s.r, h, [[s.r, 0], [s.r, h], [0, h - s.b], [0, s.t]]);
  return g;
}

/** Corners of a pointy-topped hexagon of circumradius r around (cx, cy). */
const hexPts = (cx: number, cy: number, r: number): [number, number][] =>
  [0, 1, 2, 3, 4, 5].map((i) => [cx + r * Math.sin((i * Math.PI) / 3), cy - r * Math.cos((i * Math.PI) / 3)]);

/** A hexagonal ring: six top bars, each rotated into place, mitred at 60 degrees. */
function hexRing(parent: Element, kind: string, cx: number, cy: number, r: number, t: number, grow = 0) {
  const apothem = r * Math.cos(Math.PI / 6);
  const cut = t * Math.tan(Math.PI / 6);
  /* the solid backing (see ring()): six pieces cut like the bars but a little longer, so neighbours overlap at every mitre */
  const e = 2;
  for (let i = 0; i < 6; i++) {
    const b = box(parent, `wn-back wn-back--${kind}`, cx - r / 2, cy - apothem, r, t + grow);
    b.style.clipPath = poly([[-e, 0], [r + e, 0], [r - cut + e, t + grow], [cut - e, t + grow]]);
    b.style.transformOrigin = `50% ${mm(apothem)}`;
    b.style.transform = `rotate(${30 + 60 * i}deg)`;
  }
  for (let i = 0; i < 6; i++) {
    const b = box(parent, `wn-bar wn-${kind} wn-bar--t wn-bar--hex${i}`, cx - r / 2, cy - apothem, r, t);
    b.style.clipPath = poly([[0, 0], [r, 0], [r - cut, t], [cut, t]]);
    b.style.transformOrigin = `50% ${mm(apothem)}`;
    b.style.transform = `rotate(${30 + 60 * i}deg)`;
  }
}

/* ---- hardware, drawn as the brochure's "Handles / Locks" shows it ----
   lock  : the slim flush lock let into a sliding sash
   pull  : the long flush pull of a sliding door, with its key slot
   lever : the casement handle, an oval-ended backplate with the lever hanging from it
   door  : the door handle, a long backplate with a level lever and the key cylinder under it */
export type Grip = "lock" | "pull" | "lever" | "door";
/** where a handle sits on its leaf (mm): the lock's centre, or the lever's pivot */
export interface GripAt {
  x: number;
  y: number;
  /** width as a share of a 30 mm one */
  wide: number;
  long: number;
  kind: Grip;
  /** which way a door lever points: 1 right, -1 left */
  dir: number;
}

let handles = 0;

/** A handle on an upright `stile` mm wide, its centre line at x and its lock or pivot at y. */
function handle(parent: Element, kind: Grip, x: number, y: number, stile: number, dir = -1): GripAt {
  const w = kind === "pull" ? clamp(stile * 0.86, 20, 34) : clamp(stile, 20, 34);
  const id = `wnh${++handles}`;
  const m = w / 2;
  const screw = (cy: number, cx = m) => `<circle class="wn-h__well" cx="${cx}" cy="${cy}" r="${w * 0.1}"/>`;
  let bx = x - m;
  let by = y;
  let bw = w;
  let bh = 0;
  let art = "";
  if (kind === "lock" || kind === "pull") {
    bh = kind === "lock" ? 170 : 390;
    by = y - bh / 2;
    const wellY = bh * (kind === "lock" ? 0.17 : 0.12);
    const wellH = bh * (kind === "lock" ? 0.66 : 0.68);
    art =
      `<rect x="0.6" y="0" width="${w - 1.2}" height="${bh}" rx="${w * 0.32}" fill="url(#${id}f)" class="wn-h__edge"/>` +
      `<rect x="${w * 0.2}" y="${wellY}" width="${w * 0.6}" height="${wellH}" rx="${w * 0.3}" fill="url(#${id}w)"/>` +
      `<path class="wn-h__lip" d="M${w * 0.77} ${wellY + w * 0.35}v${wellH - w * 0.7}"/>` +
      (kind === "lock"
        ? `<rect x="${w * 0.27}" y="${bh * 0.41}" width="${w * 0.46}" height="${bh * 0.18}" rx="${w * 0.16}" fill="url(#${id}f)" class="wn-h__edge"/>`
        : `<circle class="wn-h__well" cx="${m}" cy="${bh * 0.89}" r="${w * 0.2}"/>`) +
      screw(bh * 0.07) +
      screw(bh * (kind === "lock" ? 0.93 : 0.96));
  } else if (kind === "lever") {
    bh = 196;
    by = y - 36;
    art =
      `<rect x="0.6" y="0" width="${w - 1.2}" height="100" rx="${m - 0.6}" fill="url(#${id}f)" class="wn-h__edge"/>` +
      screw(13) +
      screw(87) +
      `<path fill="url(#${id}f)" class="wn-h__edge" d="M${w * 0.24} 36C${w * 0.22} 86 ${w * 0.16} 140 ${w * 0.12} 180Q${w * 0.1} 196 ${m} 196Q${w * 0.9} 196 ${w * 0.88} 180C${w * 0.84} 140 ${w * 0.78} 86 ${w * 0.76} 36Z"/>` +
      `<circle cx="${m}" cy="36" r="${w * 0.46}" fill="url(#${id}f)" class="wn-h__edge"/>` +
      `<circle class="wn-h__well" cx="${m}" cy="36" r="${w * 0.18}"/>`;
  } else {
    const reach = 112;
    bh = 236;
    by = y - 58;
    bw = reach + m;
    const px = dir > 0 ? 0 : reach - m; // the backplate's own left edge
    const cx = px + m;
    bx = x - cx;
    art =
      `<rect x="${px + 0.6}" y="0" width="${w - 1.2}" height="236" rx="${w * 0.44}" fill="url(#${id}f)" class="wn-h__edge"/>` +
      screw(14, cx) +
      screw(222, cx) +
      `<circle cx="${cx}" cy="162" r="${w * 0.34}" fill="url(#${id}f)" class="wn-h__edge"/>` +
      `<rect class="wn-h__well" x="${cx - w * 0.06}" y="${162 - w * 0.2}" width="${w * 0.12}" height="${w * 0.4}"/>` +
      `<rect x="${dir > 0 ? cx : cx - reach}" y="48" width="${reach}" height="20" rx="10" fill="url(#${id}b)" class="wn-h__edge"/>` +
      `<circle cx="${cx}" cy="58" r="${w * 0.42}" fill="url(#${id}f)" class="wn-h__edge"/>`;
  }
  const g = box(parent, `wn-handle wn-handle--${kind}`, bx, by, bw, bh);
  const stops = (list: [number, string][]) => list.map(([at, tone]) => `<stop offset="${at}" style="stop-color:var(${tone})"/>`).join("");
  g.innerHTML =
    `<svg viewBox="0 0 ${bw} ${bh}" preserveAspectRatio="none"><defs>` +
    `<linearGradient id="${id}f" x1="0" y1="0" x2="1" y2="0">${stops([[0, "--h-lo"], [0.3, "--h-hi"], [0.55, "--h-mid"], [1, "--h-lo"]])}</linearGradient>` +
    `<linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1">${stops([[0, "--h-hi"], [0.45, "--h-mid"], [1, "--h-lo"]])}</linearGradient>` +
    `<linearGradient id="${id}w" x1="0" y1="0" x2="1" y2="0">${stops([[0, "--h-deep"], [0.7, "--h-lo"], [1, "--h-mid"]])}</linearGradient>` +
    `</defs>${art}</svg>`;
  return { x, y, wide: w / 30, long: 1, kind, dir };
}

/** A glazed leaf: glass, EPDM gasket and the aluminium sash (widths `s`) around them. */
function sash(parent: Element, x: number, y: number, w: number, h: number, s: Widths, seal: number) {
  const g = box(parent, "wn-sash", x, y, w, h);
  const gw = w - s.l - s.r;
  const gh = h - s.t - s.b;
  box(g, "wn-glass", s.l - 2, s.t - 2, gw + 4, gh + 4);
  ring(g, "gasket", s.l - 2, s.t - 2, gw + 4, gh + 4, even(seal + 2));
  ring(g, "alu", 0, 0, w, h, s);
  return g;
}

/** A fixed pane held by a slim bead, no opening sash. */
function fixedPane(parent: Element, x: number, y: number, w: number, h: number, bead: number, seal: number) {
  box(parent, "wn-glass", x, y, w, h);
  ring(parent, "gasket", x, y, w, h, even(bead + seal));
  ring(parent, "bead", x, y, w, h, even(bead));
}

interface Opening {
  /** bounds of the hole in the wall (mm, wall coordinates) */
  x: number;
  y: number;
  w: number;
  h: number;
  clip: string;
  /** which part of the view to keep when the opening is narrower than the photo */
  focus?: string;
  /** depth of the plastered return around a rectangular frame */
  reveal?: number;
}
interface Built {
  group: HTMLElement;
  opening: Opening;
  update: (open: number) => void;
  /** leaves that swing or fold, as solid bodies */
  solid?: SolidSpec;
}

/** Plaster recess and an origin at the frame's top-left corner. */
function rectOpening(group: HTMLElement, W: number, H: number, v: number, door = false) {
  const x = CX - W / 2;
  const y = CY - H / 2;
  const r = REVEAL * Math.max(0.35, heft(v)); // beside a thin frame a deep return reads as a second frame
  const ow = W + 2 * r;
  const oh = H + (door ? r : 2 * r); // a door has no return under it: it stands on the floor
  const opening: Opening = { x: x - r, y: y - r, w: ow, h: oh, clip: "none", reveal: r };
  box(group, "wn-recess", opening.x, opening.y, ow, oh);
  ring(group, "reveal", opening.x, opening.y, ow, oh, { ...even(r), b: door ? 0 : r }, 3); // slides 3 mm under the frame
  const win = box(group, "wn-window", x, y, W, H);
  return { opening, win };
}

/** Container whose children share one vanishing point at the middle of the window. */
function perspective(parent: Element, W: number, H: number) {
  const p = box(parent, "wn-persp", 0, 0, W, H);
  p.style.perspective = mm(PERSP);
  p.style.perspectiveOrigin = "50% 50%";
  return p;
}

/** how much taller a door's bottom rail is than its other rails */
const KICK = 1.8;
/** the height of a door handle above the floor (mm), never below the middle of a short leaf */
const gripHeight = (h: number) => Math.max(h / 2, h - 1000);

const builders: Record<ModelKey, (group: HTMLElement, frame: FrameParts, size?: Size, panels?: number, door?: boolean) => Omit<Built, "group">> = {
  /* n sashes on two tracks, alternately behind and in front; opened, the front ones slide back over the first */
  sliding(group, { v, seal, outer: f, inner }, size, panels = 2, door = false) {
    const W = size?.w ?? 2400;
    const H = size?.h ?? 1500;
    const n = Math.max(2, panels);
    const { opening, win } = rectOpening(group, W, H, v, door);
    const iw = W - 2 * f;
    const ih = H - 2 * f;
    // where two sashes cross, their stiles sit one behind the other and show as a single upright
    const lock = v - 2 * seal;
    const sw = (iw + (n - 1) * lock) / n;
    const pitch = (iw - sw) / (n - 1);
    // sliding tracks along the bottom of the frame
    const track = Math.min(22, f * 0.6);
    box(win, "wn-track", f, H - f - track, iw, track);
    const sashes = Array.from({ length: n }, (_, i) => {
      const s: Widths = { t: inner, b: door ? inner * KICK : inner, l: i ? lock : inner, r: i < n - 1 ? lock : inner };
      const g = sash(win, f + i * pitch, f, sw, ih, s, seal);
      g.classList.add(i % 2 ? "wn-sash--front" : "wn-sash--rear");
      /* the handle goes on the stile that closes against the frame: the last sash, and the first one too once there are three */
      const kind: Grip = door ? "pull" : "lock";
      const y = door ? gripHeight(ih) : ih / 2;
      // set a little towards the glass, so the outer frame does not cover its edge
      if (i === n - 1) handle(g, kind, sw - inner * 0.68, y, inner);
      else if (i === 0 && n > 2) handle(g, kind, inner * 0.68, y, inner);
      return g;
    });
    ring(win, "alu", 0, 0, W, H, even(f), 2);
    // drain slots in the bottom of the frame
    const slot = Math.min(9, f * 0.4);
    for (const k of [0.27, 0.5, 0.73]) box(win, "wn-slot", W * k - 45, H - (f + slot) / 2, 90, slot);
    return {
      opening,
      update: (open) =>
        sashes.forEach((g, i) => {
          if (!i) return;
          // each one slides back until it is stacked just proud of the one before
          g.style.transform = `translateX(${mm(-open * (i * pitch - i * Math.min(70, pitch * 0.2)))})`;
        }),
    };
  },

  /* n leaves in a row, each hinged at the side it shares with a neighbour: they swing out in pairs */
  casement(group, { v, seal, outer: f, inner }, size, panels = 2, door = false) {
    const W = size?.w ?? 1900;
    const H = size?.h ?? 1560;
    const n = Math.max(1, panels);
    const { opening, win } = rectOpening(group, W, H, v, door);
    opening.focus = "42%";
    ring(win, "alu", 0, 0, W, H, even(f), 2);
    const p = perspective(win, W, H);
    const lw = (W - 2 * f) / n;
    const lh = H - 2 * f;
    // the two stiles that meet make up one visible width
    const meet = v / 2 - seal;
    const hingeAt = (i: number): "left" | "right" => (i % 2 ? "right" : "left");
    const widths = Array.from({ length: n }, (_, i): Widths => ({
      t: inner,
      b: door ? inner * KICK : inner,
      l: i ? meet : inner,
      r: i < n - 1 ? meet : inner,
    }));
    const barrels = door ? [180, lh / 2 - 45, lh - 270] : [200, lh - 260];
    // hinges narrow and shorten with the upright they are fixed to
    const hinge = clamp(inner * 0.7, 5, 20) / 20;
    const barrel = 90 * (0.55 + 0.45 * hinge);
    const grips: (GripAt | undefined)[] = [];
    // the leaves meet edge to edge: a clearance between them would let the view show through as a hairline
    const leaves = widths.map((s, i) => {
      const L = sash(p, f + i * lw, f, lw + (i < n - 1 ? 1.5 : 0), lh, s, seal); // 1.5 mm over the next leaf, so rounding can never open a seam
      L.style.transformOrigin = hingeAt(i) === "left" ? "0 50%" : `${mm(lw)} 50%`;
      for (const y of barrels) box(L, "wn-hinge", hingeAt(i) === "left" ? -7 * hinge : lw - 15 * hinge, y + (90 - barrel) / 2, 20 * hinge, barrel);
      /* a handle on the free edge: of every right-hung leaf (where a pair meets), and of an odd last leaf */
      const right = hingeAt(i) === "right";
      if (right || i === n - 1) {
        const stile = right ? s.l : s.r;
        grips[i] = handle(L, door ? "door" : "lever", right ? stile / 2 : lw - stile / 2, door ? gripHeight(lh) : lh / 2 + 40, stile, right ? 1 : -1);
      }
      return L;
    });
    const SWING = 64;
    const depth = SASH_DEPTH * heft(v);
    return {
      opening,
      /* flat while closed; this stand-in transform is only seen if the solid drawing can't start */
      update: (open) => {
        leaves.forEach((L, i) => {
          L.style.transform = open ? `rotateY(${(hingeAt(i) === "left" ? 1 : -1) * open * SWING}deg)` : "";
        });
      },
      solid: {
        host: p,
        w: W,
        h: H,
        jamb: { x: f, y: f, w: W - 2 * f, h: lh, depth: JAMB_DEPTH * heft(v) },
        flat: leaves,
        leaves: widths.map((s, i) => ({
          w: lw,
          h: lh,
          y: f,
          s,
          seal,
          depth,
          hinge: hingeAt(i),
          barrels,
          hingeScale: hinge,
          handle: grips[i],
        })),
        /* a leaf swinging outwards turns on its outer corner: as its depth swings sideways the hinged edge moves in by as
           much, so the leaf stays inside the fixed frame instead of covering its upright */
        pose: (open) => {
          const a = rad(open * SWING);
          const clear = depth * Math.sin(a);
          return leaves.map((_, i) =>
            hingeAt(i) === "left" ? { x: f + i * lw + clear, z: 0, turn: a } : { x: f + (i + 1) * lw - clear, z: 0, turn: -a }
          );
        },
      },
    };
  },

  /* four leaves that concertina to the left (Robus 40) */
  fold(group, { v, seal, outer: f, inner }, size, panels = 4, door = false) {
    const depth = FOLD_DEPTH * heft(v);
    const W = size?.w ?? 2400;
    const H = size?.h ?? 1580;
    const { opening, win } = rectOpening(group, W, H, v, door);
    ring(win, "alu", 0, 0, W, H, even(f), 2);
    const iw = W - 2 * f;
    const ih = H - 2 * f;
    const n = Math.max(2, panels);
    const pw = iw / n;
    const p = perspective(box(win, "wn-clear", f, f, iw, ih), iw, ih);
    // two neighbouring stiles make up one visible width
    const meet = v / 2 - seal;
    const widths = Array.from({ length: n }, (_, i): Widths => ({ t: inner, b: door ? inner * KICK : inner, l: i ? meet : inner, r: i < n - 1 ? meet : inner }));
    let grip: GripAt | undefined;
    const leaves = widths.map((s, i) => {
      const leaf = sash(p, 0, 0, pw + (i < n - 1 ? 1.5 : 0), ih, s, seal); // 1.5 mm over the next leaf, so rounding can never open a seam
      leaf.style.transformOrigin = "0 50%";
      placed.get(leaf)!.x = i * pw; // closed, it is moved there by its transform
      if (i === n - 1) grip = handle(leaf, door ? "door" : "lever", pw - inner / 2, door ? gripHeight(ih) : ih / 2 + 30, inner);
      return leaf;
    });
    return {
      opening,
      update: (open) => {
        const a = rad(open * 76);
        leaves.forEach((leaf, i) => {
          // hinge points zig-zag between the frame line and outside it
          const z = i % 2 ? -pw * Math.sin(a) : 0;
          leaf.style.transform = `translate3d(${mm(i * pw * Math.cos(a))}, 0, ${mm(z)}) rotateY(${(i % 2 ? -1 : 1) * open * 76}deg)`;
        });
      },
      solid: {
        host: p,
        w: iw,
        h: ih,
        jamb: { x: 0, y: 0, w: iw, h: ih, depth: JAMB_DEPTH * heft(v) },
        flat: leaves,
        leaves: widths.map((s, i) => ({
          w: pw,
          h: ih,
          y: 0,
          s,
          seal,
          depth,
          hinge: "left" as const,
          handle: i === n - 1 ? grip : undefined,
        })),
        pose: (open) => {
          const a = rad(open * 81);
          // the leaves have thickness: leave room for it, so the folded stack sits side by side instead of cutting through itself
          let x = depth * Math.sin(a);
          return leaves.map((_, i) => {
            // leaves hinged at the back meet edge to edge; those hinged at the front need both their depths between them
            if (i) x += pw * Math.cos(a) + (i % 2 ? 8 : 2 * depth + 6) * Math.sin(a);
            return { x, z: i % 2 ? -pw * Math.sin(a) : 0, turn: i % 2 ? -a : a };
          });
        },
      },
    };
  },

  /* a fixed centre pane with two casement leaves at 40 degrees, projecting outwards */
  bay(group, { v, seal, outer: f, inner }) {
    const W = 2400;
    const H = 1560;
    const cw = 1250;
    const ang = 40;
    const side = (W - cw) / 2;
    const uw = side / Math.cos((ang * Math.PI) / 180);
    const depth = uw * Math.sin((ang * Math.PI) / 180);
    const { opening, win } = rectOpening(group, W, H, v);
    // where the far (centre) corners land on screen: they close the head and sill of the bay
    const s = PERSP / (PERSP + depth);
    const far = (x: number, y: number): [number, number] => [W / 2 + (x - W / 2) * s, H / 2 + (y - H / 2) * s];
    box(win, "wn-soffit", 0, 0, W, H).style.clipPath = poly([[0, 0], [W, 0], far(W - side, 0), far(side, 0)]);
    box(win, "wn-board", 0, 0, W, H).style.clipPath = poly([[0, H], far(side, H), far(W - side, H), [W, H]]);
    const p = perspective(win, W, H);
    const centre = box(p, "wn-pane", side, 0, cw, H);
    // the pane tucks 2 mm under its frame
    fixedPane(centre, f - 2, f - 2, cw - 2 * f + 4, H - 2 * f + 4, v - f - seal + 2, seal);
    ring(centre, "alu", 0, 0, cw, H, even(f), 2);
    centre.style.transform = `translateZ(${mm(-depth)})`;
    const L = sash(p, 0, 0, uw, H, even(v - seal), seal);
    const R = sash(p, W - uw, 0, uw, H, even(v - seal), seal);
    L.style.transformOrigin = "0 50%";
    R.style.transformOrigin = "100% 50%";
    el(L, "wn-leafshade").style.opacity = "0.08";
    el(R, "wn-leafshade").style.opacity = "0.08";
    // each side sash opens on its own, so each has a handle, on the edge next to the centre pane
    const inset = inner / 2;
    handle(L, "lever", uw - f - inset, H / 2 + 40, inner);
    handle(R, "lever", f + inset, H / 2 + 40, inner);
    L.style.transform = `rotateY(${ang}deg)`;
    R.style.transform = `rotateY(${-ang}deg)`;
    /* open: the two angled side frames stay put, as the bay's structure, and a sash swings out of each */
    const sw = uw - 2 * f;
    const sh = H - 2 * f;
    const SWING = 38;
    const hx = f * Math.cos(rad(ang));
    const hz = -f * Math.sin(rad(ang));
    const gripY = sh / 2 + 40;
    const wide = clamp(inner * 0.92, 16, 30) / 30;
    const grip = { y: gripY, wide, long: 1, kind: "lever" as const, dir: -1 };
    return {
      opening,
      update: () => void 0,
      solid: {
        host: p,
        w: W,
        h: H,
        flat: [L, R],
        leaves: [
          { w: uw, h: H, y: 0, s: even(f), hinge: "left", frameOnly: true },
          { w: uw, h: H, y: 0, s: even(f), hinge: "right", frameOnly: true },
          { w: sw, h: sh, y: f, s: even(inner), seal, hinge: "left", handle: { x: sw - inset, ...grip } },
          { w: sw, h: sh, y: f, s: even(inner), seal, hinge: "right", handle: { x: inset, ...grip } },
        ],
        pose: (open) => [
          { x: 0, z: 0, turn: rad(ang) },
          { x: W, z: 0, turn: rad(-ang) },
          { x: hx, z: hz, turn: rad(ang + open * SWING) },
          { x: W - hx, z: hz, turn: rad(-(ang + open * SWING)) },
        ],
      },
    };
  },

  fixed(group, { v, seal, outer: f }, size) {
    const W = size?.w ?? 2400;
    const H = size?.h ?? 1560;
    const { opening, win } = rectOpening(group, W, H, v);
    fixedPane(win, f - 2, f - 2, W - 2 * f + 4, H - 2 * f + 4, v - f - seal + 2, seal);
    ring(win, "alu", 0, 0, W, H, even(f), 2);
    return { opening, update: () => void 0 };
  },

  /* a fixed hexagonal window */
  geo(group, { v, seal }) {
    const R = HEX_R;
    const Ro = R + 82;
    const halfW = Ro * Math.cos(Math.PI / 6);
    const opening: Opening = { x: CX - halfW, y: CY - Ro, w: 2 * halfW, h: 2 * Ro, clip: poly(hexPts(halfW, Ro, Ro - 12)), focus: "15%" };
    box(group, "wn-recess wn-recess--hex", opening.x, opening.y, opening.w, opening.h).style.clipPath = opening.clip;
    // widths here are measured square to each side; a hexagon's corner radius grows by 1 / cos 30°
    const metal = v - seal;
    const gr = R - (metal - 2) / Math.cos(Math.PI / 6);
    box(group, "wn-glass", CX - R, CY - R, 2 * R, 2 * R).style.clipPath = poly(hexPts(R, R, gr));
    hexRing(group, "reveal", CX, CY, Ro, 82, 3);
    hexRing(group, "gasket", CX, CY, gr, seal + 2);
    hexRing(group, "alu", CX, CY, R, metal);
    return { opening, update: () => void 0 };
  },
};

/** Wood-grain laminate as a tileable image, in the finish's own colour. */
function woodGrain(base: string, vertical: boolean) {
  const w = 1024;
  const h = 256;
  const cv = document.createElement("canvas");
  cv.width = vertical ? h : w;
  cv.height = vertical ? w : h;
  const c = cv.getContext("2d")!;
  if (vertical) c.transform(0, 1, 1, 0, 0, 0);
  c.fillStyle = base;
  c.fillRect(0, 0, w, h);
  // seeded, so both directions show the same board
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 320; i++) {
    const y = rnd() * h;
    const amp = 0.6 + rnd() * 3;
    const phase = rnd() * 6.28;
    // whole number of waves across the tile, so it repeats without a seam
    const freq = (1 + Math.floor(rnd() * 3)) * ((2 * Math.PI) / w);
    c.beginPath();
    for (let x = 0; x <= w; x += 16) c.lineTo(x, y + Math.sin(x * freq + phase) * amp);
    c.strokeStyle = rnd() > 0.45 ? `rgba(0,0,0,${0.08 + rnd() * 0.24})` : `rgba(255,226,190,${0.04 + rnd() * 0.13})`;
    c.lineWidth = 0.6 + rnd() * 2.2;
    c.stroke();
  }
  return { canvas: cv, url: `url(${cv.toDataURL("image/jpeg", 0.85)})` };
}

export function mountConfigurator(root: HTMLElement, finishes: CfgFinish[], options: CfgOptions = {}) {
  const wall = root.querySelector<HTMLElement>("[data-wn]")!;
  const view = wall.querySelector<HTMLElement>("[data-wn-view]")!;
  const layer = wall.querySelector<HTMLElement>("[data-wn-windows]")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- leaves drawn as solid bodies while open ---- */
  let leaves: OpenLeaves | null = null;
  let loading: Promise<void> | null = null;
  let look: FinishLook | null = null;
  /** fetched when the visitor first shows interest in opening, so the 3D library doesn't slow the page down */
  const loadLeaves = () =>
    (loading ??= import("./open-leaves")
      .then((m) => {
        leaves = m.createOpenLeaves();
        if (look) leaves.setFinish(look);
      })
      .catch((e) => console.warn("Solid window drawing unavailable, using the flat one:", e)));

  /** show the current window this far open */
  function paint() {
    const b = built.get(current);
    if (!b) return;
    b.update(openCur);
    if (!b.solid || !leaves) return;
    if (openCur > 0) leaves.draw(b.solid, openCur);
    else leaves.release(b.solid);
  }

  /* ---- opening tween ---- */
  let current: ModelKey = options.model ?? "sliding";
  let openTarget = 0;
  let openCur = 0;
  let raf = 0;
  let last = 0;

  const slider = root.querySelector<HTMLInputElement>("[data-cfg-frame]")!;
  let frame = frameParts(Number(slider.value));

  const built = new Map<ModelKey, Built>();

  /* ---- the studio painting of the profiles ---- */
  let pal: Palette | null = null;
  let finishKey = "";
  const easels = new Map<Built, { rings: Painted[]; done: string }>();
  /** canvas pixels to the millimetre: a little finer than the screen, so the fine lines stay even */
  const fineness = () => Math.min(1.3, Math.max(0.35, (wall.clientWidth / WALL_W) * Math.min(devicePixelRatio, 2) * 1.25));
  function varnish() {
    const b = built.get(current);
    const e = b && easels.get(b);
    if (!e || !pal) return;
    const scale = fineness();
    const key = `${finishKey}@${scale.toFixed(1)}`;
    if (e.done === key) return;
    e.done = key;
    for (const p of e.rings) {
      const at = onWindow(p.ring);
      if (at) drawRing(p.canvas, { ...p.shape, ...at }, pal, scale);
    }
  }

  function show(key: ModelKey) {
    let b = built.get(key);
    if (!b) {
      const group = el(layer, "wn-model");
      const rings: Painted[] = [];
      easel = options.studio ? rings : null;
      b = { group, ...builders[key](group, frame, options.size, options.panels?.[key], options.door) };
      easel = null;
      built.set(key, b);
      if (options.studio) {
        easels.set(b, { rings, done: "" });
        const at = b.solid && onWindow(b.solid.host);
        if (b.solid && at) b.solid.origin = { x: at.ox, y: at.oy, W: at.W, H: at.H };
      }
    }
    built.forEach((x) => {
      x.group.hidden = x !== b;
      if (x !== b && x.solid) leaves?.release(x.solid);
    });
    const o = b.opening;
    /* the view stops a little inside the plaster return, so no sliver of it shows past the return's anti-aliased outer edge */
    const k = o.clip === "none" ? (o.reveal ?? REVEAL) * 0.6 : 0;
    Object.assign(view.style, { left: mm(o.x + k), top: mm(o.y + k), width: mm(o.w - 2 * k), height: mm(o.h - 2 * k), clipPath: o.clip });
    view.style.setProperty("--focus", o.focus ?? "50%");
    current = key;
    varnish();
    paint();
  }

  /* ---- frame width ---- */
  /* a section that leaves a figure out (the full-wall one shows only the width) just gets a detached element to write into */
  const out = (name: string) => root.querySelector<HTMLElement>(`[data-cfg-out="${name}"]`) ?? document.createElement("span");
  /** the figures under the slider */
  function report() {
    const v = Number(slider.value);
    const r = readout(current, v);
    out("width").textContent = out("gap").textContent = `${v} mm`;
    out("glass").textContent = `${r.glass}%`;
    out("system").textContent = r.name;
    out("kind").textContent = r.kind;
    out("basis").textContent = r.basis;
    slider.setAttribute("aria-valuetext", `${v} millimetres`);
    slider.style.setProperty("--fill", `${((v - Number(slider.min)) / (Number(slider.max) - Number(slider.min))) * 100}%`);
  }
  function rebuild() {
    built.forEach((b) => {
      if (b.solid) leaves?.dispose(b.solid);
      b.group.remove();
    });
    built.clear();
    easels.clear();
    show(current);
  }
  let queued = 0;
  slider.addEventListener("input", () => {
    report();
    // dragging fires faster than the screen redraws: rebuild once per frame
    queued ||= requestAnimationFrame(() => {
      queued = 0;
      const v = Number(slider.value);
      if (v === frame.v) return;
      frame = frameParts(v);
      wall.style.setProperty("--slim", Math.min(1, v / 70).toFixed(3));
      rebuild();
    });
  });

  function step(now: number) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    openCur += (openTarget - openCur) * (1 - Math.exp(-dt * 4.5));
    if (reduced || Math.abs(openTarget - openCur) < 0.001) openCur = openTarget;
    paint();
    raf = openCur === openTarget ? 0 : requestAnimationFrame(step);
  }
  function animate() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(step);
  }

  /* ---- finishes ---- */
  const grains = new Map<string, ReturnType<typeof woodGrain>[]>();
  function applyFinish(f: CfgFinish) {
    wall.dataset.tier = f.tier;
    let board: HTMLCanvasElement | undefined;
    pal = options.studio ? palette(f.slug, f.swatch) : null;
    finishKey = f.slug;
    // behind the painted rings, a shade of the profile that no seam can show up against
    wall.style.setProperty("--frame", pal ? pal.tone(0.16) : f.swatch);
    if (f.tier === "natural") {
      if (!grains.has(f.slug)) grains.set(f.slug, [woodGrain(f.swatch, false), woodGrain(f.swatch, true)]);
      const [h, v] = grains.get(f.slug)!.map((g) => g.url);
      board = grains.get(f.slug)![0].canvas;
      wall.style.setProperty("--grain-h", h);
      wall.style.setProperty("--grain-v", v);
    }
    look = { colour: f.swatch, tier: f.tier, grain: board, soft: options.soft, studio: pal ?? undefined };
    leaves?.setFinish(look);
    varnish();
    if (openCur > 0) paint();
  }

  /* ---- UI wiring ---- */
  const qa = <T extends HTMLElement>(s: string) => Array.from(root.querySelectorAll<T>(s));
  const press = (all: HTMLElement[], on: HTMLElement) => all.forEach((x) => x.setAttribute("aria-pressed", String(x === on)));
  const finishName = root.querySelector<HTMLElement>("[data-cfg-finish-name]");
  const modelName = root.querySelector<HTMLElement>("[data-cfg-model-name]");
  const timeName = root.querySelector<HTMLElement>("[data-cfg-time-name]");
  const tierName = { natural: "Wood-grain", premium: "Metallic", solid: "Matte solid" } as const;
  const names: Record<ModelKey, string> = { sliding: "Graf · Sliding", casement: "Livio · Casement", fold: "Robus 40 · Fold & Slide", bay: "Livio · Bay", fixed: "Full View · Fixed", geo: "Geometrical · Hexagon" };
  const openBtn = root.querySelector<HTMLButtonElement>("[data-cfg-open]");
  const openLabel = openBtn?.querySelector<HTMLElement>("[data-cfg-open-label]");
  const setOpen = (v: number) => {
    openTarget = v;
    if (openLabel) openLabel.textContent = v ? (openBtn?.dataset.closeText ?? "Close window") : (openBtn?.dataset.openText ?? "Open window");
    openBtn?.setAttribute("aria-pressed", String(!!v));
  };

  const modelBtns = qa<HTMLButtonElement>("[data-cfg-model]");
  modelBtns.forEach((b) =>
    b.addEventListener("click", () => {
      const key = b.dataset.cfgModel as ModelKey;
      press(modelBtns, b);
      if (modelName) modelName.textContent = names[key];
      const canOpen = key !== "fixed" && key !== "geo";
      if (openBtn) openBtn.disabled = !canOpen;
      if (!canOpen) {
        setOpen(0);
        openCur = 0;
      }
      show(key);
      report();
    })
  );

  const finishBtns = qa<HTMLButtonElement>("[data-cfg-finish]");
  const pickFinish = (i: number) => {
    const f = finishes[i];
    press(finishBtns, finishBtns[i]);
    if (finishName) finishName.textContent = `${f.name} · ${tierName[f.tier]}`;
    applyFinish(f);
  };
  finishBtns.forEach((b) => b.addEventListener("click", () => pickFinish(Number(b.dataset.cfgFinish))));

  /* ---- time of day ---- */
  /** Fetches a view the first time it is wanted; resolves once it can be painted. */
  function loadView(key: string) {
    const img = view.querySelector<HTMLImageElement>(`[data-wn-img="${key}"]`)!;
    if (!img.getAttribute("src")) {
      img.loading = "eager";
      img.src = img.dataset.src!;
    }
    return img.decode().catch(() => void 0);
  }
  const timeBtns = qa<HTMLButtonElement>("[data-cfg-time]");
  let wanted = "day";
  timeBtns.forEach((b) => {
    const key = b.dataset.cfgTime!;
    for (const type of ["pointerenter", "focus"]) b.addEventListener(type, () => void loadView(key), { once: true });
    b.addEventListener("click", async () => {
      wanted = key;
      press(timeBtns, b);
      if (timeName) timeName.textContent = b.textContent?.trim() ?? "";
      // hold the current scene until the new photo is ready, so the pane never goes blank
      await loadView(key);
      if (wanted === key) wall.dataset.time = key;
    });
  });

  const lightSwitch = wall.querySelector<HTMLButtonElement>("[data-wn-switch]"); // not every section has the wall switch
  lightSwitch?.addEventListener("click", () => {
    const on = wall.dataset.light !== "on";
    wall.dataset.light = on ? "on" : "off";
    lightSwitch.setAttribute("aria-checked", String(on));
  });

  for (const type of ["pointerenter", "focus", "touchstart"]) openBtn?.addEventListener(type, () => void loadLeaves(), { once: true, passive: true });
  openBtn?.addEventListener("click", async () => {
    setOpen(openTarget ? 0 : 1);
    await loadLeaves(); // start moving only once the leaves can be drawn properly
    animate();
  });
  // a window is repainted, and an open one redrawn, when the wall changes size
  new ResizeObserver(() => {
    varnish();
    if (openCur > 0) paint();
  }).observe(wall);

  // initial state
  pickFinish(Math.max(0, finishes.findIndex((f) => f.name === (options.finish ?? "Noir"))));
  wall.style.setProperty("--slim", Math.min(1, frame.v / 70).toFixed(3));
  show(current);
  report();
  root.dataset.cfgReady = "1";

  /** redraw the window at another overall size (mm), and at another visible frame width if one is given; callers should
      batch this to one call per frame, since it rebuilds the drawing */
  return {
    setSize(w: number, h: number, v?: number) {
      options.size = { w, h };
      if (v !== undefined && v !== frame.v) {
        slider.value = String(v);
        frame = frameParts(v);
        wall.style.setProperty("--slim", Math.min(1, v / 70).toFixed(3));
      }
      rebuild();
    },
    /** draw windows or doors (the drawing is rebuilt) */
    setDoor(door: boolean) {
      options.door = door;
      rebuild();
    },
    /** draw a type with another number of panels (the drawing is rebuilt) */
    setPanels(key: ModelKey, n: number) {
      options.panels = { ...options.panels, [key]: n };
      rebuild();
    },
  };
}
