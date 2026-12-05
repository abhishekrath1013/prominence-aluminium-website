/* ==========================================================================
   The studio finish of the window in the wall: the same painting as the window
   in "Take the window apart" (exploded-window-finish.ts), from the same light
   tables, drawn onto 2D canvases. The closed window uses them as its profiles
   and the open leaves (open-leaves.ts) as the textures of theirs.

   Slate is that window's gunmetal exactly. Every other finish keeps the same
   light - the long gradients, the fine lines, the shadow gaps and the bright
   45-degree joints - in its own colour.
   ========================================================================== */

import { SIDE, RAIL, FACES, LINES, type Curve } from "./window-light";

type RGB = [number, number, number];

export interface Palette {
  /** a brightness of the light tables (0 - 1) in this finish's colour */
  tone(g: number, alpha?: number): string;
  /** the shadow gaps: frame to sash, sash to bead, under the bead's lip */
  gaps: [string, string, string];
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const css = ([r, g, b]: RGB, a = 1) => `rgba(${Math.round(clamp01(r) * 255)},${Math.round(clamp01(g) * 255)},${Math.round(clamp01(b) * 255)},${a})`;

/** gunmetal: a cool grey that turns neutral where it is brightest (metal() of the exploded window's shader) */
function gunmetal(g: number): RGB {
  const cool: RGB = [g - 0.027 * Math.min(g * 6, 1), g, g + 0.032 * Math.min(g * 8, 1)];
  const s = clamp01((g - 0.78) / 0.22);
  const k = s * s * (3 - 2 * s);
  return [lerp(cool[0], g, k), lerp(cool[1], g, k), lerp(cool[2], g, k)];
}

/** the brightness of the gunmetal's faces on average: where another finish shows its own colour */
const MID = 0.34;

export function palette(slug: string, swatch: string): Palette {
  if (slug === "slate") {
    return {
      tone: (g, a) => css(gunmetal(clamp01(g)), a),
      gaps: [css([0.008, 0.022, 0.036], 0.97), css([0.02, 0.032, 0.048], 0.85), css([0.006, 0.016, 0.028], 0.94)],
    };
  }
  const n = parseInt(swatch.slice(1), 16);
  const base: RGB = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  const y = 0.299 * base[0] + 0.587 * base[1] + 0.114 * base[2];
  const floor = lerp(0.2, 0.55, y); // a pale finish never falls as far into shadow
  const peak = lerp(0.74, 1, y); // and a black one never shines as white
  const mixed = (g: number): RGB => {
    const v = clamp01(g);
    if (v <= MID) return base.map((c) => c * lerp(floor, 1, v / MID)) as RGB;
    const k = Math.pow((v - MID) / (1 - MID), lerp(1.3, 0.9, y));
    return base.map((c) => lerp(c, peak, k)) as RGB;
  };
  const shade = (k: number, a: number) => css(base.map((c) => c * k) as RGB, a);
  const deep = lerp(0.1, 0.42, y);
  return {
    tone: (g, a) => css(mixed(g), a),
    gaps: [shade(deep, 0.97), shade(deep * 1.35, 0.85), shade(deep * 0.8, 0.94)],
  };
}

export interface RingPaint {
  /** the ring's size and the width of its four sides (mm) */
  w: number;
  h: number;
  s: { t: number; r: number; b: number; l: number };
  /** where its top left corner sits on the whole window, and the window's size (mm): the light is one across all leaves */
  ox: number;
  oy: number;
  W: number;
  H: number;
  /** which part of the profile stack it is: the fixed frame, a sash (with its bead) or a bead alone */
  part: "frame" | "sash" | "bead";
}

/* across the whole stack, 0 the outer edge and 1 the glass */
const SPAN = { frame: [0, 0.4655], sash: [0.4655, 1], bead: [0.752, 1] } as const;
const BANDS: [number, number][] = [[0, 0.465], [0.465, 0.765], [0.765, 1]];
/** the sides in the order of the light tables: left, right, top, bottom */
const KEYS = ["l", "r", "t", "b"] as const;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Paints one mitred ring of profile. The context's units are millimetres, its origin the ring's top left corner. */
export function paintRing(c: CanvasRenderingContext2D, ring: RingPaint, pal: Palette) {
  const { w, h, s, ox, oy, W, H, part } = ring;
  const [n0, n1] = SPAN[part];

  KEYS.forEach((key, side) => {
    const D = s[key];
    const across = side < 2 ? SIDE : RAIL;
    /** depth in from the ring's outer edge, of a place across the stack */
    const depth = (n: number) => ((n - n0) / (n1 - n0)) * D;
    /** a point `d` in from the outer edge, at the start or end of this side (on its mitre) */
    const point = (d: number, end: boolean): [number, number] => {
      if (side < 2) return [side ? w - d : d, end ? h - (d * s.b) / D : (d * s.t) / D];
      return [end ? w - (d * s.r) / D : (d * s.l) / D, side === 3 ? h - d : d];
    };
    const strip = (a: number, b: number, fill: string | CanvasGradient) => {
      const from = Math.max(0, a);
      const to = Math.min(D, b);
      if (to <= from) return;
      c.beginPath();
      c.moveTo(...point(from, false));
      c.lineTo(...point(from, true));
      c.lineTo(...point(to, true));
      c.lineTo(...point(to, false));
      c.closePath();
      c.fillStyle = fill;
      c.fill();
    };
    /** a curve of the light tables, laid along the whole window */
    const along = (curve: Curve, gain = 1, alpha: (v: number) => number = () => 1) => {
      const g = side < 2 ? c.createLinearGradient(0, -oy, 0, H - oy) : c.createLinearGradient(-ox, 0, W - ox, 0);
      for (const [t, v] of curve) g.addColorStop(t, pal.tone((v / 255) * gain, alpha(v / 255)));
      return g;
    };
    /** a gradient from one depth to another */
    const down = (a: number, b: number, stops: [number, string][]) => {
      const [x0, y0] = point(a, false);
      const [x1, y1] = point(b, false);
      const g = side < 2 ? c.createLinearGradient(x0, 0, x1, 0) : c.createLinearGradient(0, y0, 0, y1);
      for (const [at, colour] of stops) g.addColorStop(at, colour);
      return g;
    };

    c.save();
    c.beginPath();
    c.moveTo(...point(0, false));
    c.lineTo(...point(0, true));
    c.lineTo(...point(D, true));
    c.lineTo(...point(D, false));
    c.closePath();
    c.clip();

    /* the faces: each a long gradient, a little rounder than flat */
    BANDS.forEach(([from, to], k) => {
      if (to <= n0 || from >= n1) return;
      const a = depth(Math.max(from, n0));
      const b = depth(Math.min(to, n1));
      strip(a - 0.6, b + 0.6, along(FACES[side][k]));
      strip(a, b, down(a, b, [[0, "rgba(255,255,255,0.07)"], [0.5, "rgba(255,255,255,0)"], [1, "rgba(0,0,0,0.12)"]]));
    });

    /* brushed along its length */
    let seed = 17 + side;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let d = 0; d < D; d += 2.4) strip(d, d + 1.2, rnd() > 0.5 ? `rgba(255,255,255,${rnd() * 0.05})` : `rgba(0,0,0,${rnd() * 0.07})`);

    /* the shadow gaps */
    strip(depth(0.442), depth(0.489), pal.gaps[0]);
    strip(depth(0.7515), depth(0.772), pal.gaps[1]);
    strip(depth(side === 3 ? 0.962 : 0.945), depth(1.02), pal.gaps[2]);

    /* the lines of light, each with its bloom */
    for (const line of LINES[side]) {
      if (line.at < n0 || line.at > n1) continue;
      const d = depth(line.at);
      const half = Math.max(0.75, ((line.half / across) * D) / (n1 - n0));
      const bloom = along(line.curve, 1, (v) => 0.11 * v);
      strip(d - half * 3.2, d + half * 3.2, bloom);
      strip(d - half * 1.8, d + half * 1.8, bloom);
      strip(d - half, d + half, along(line.curve, 1, (v) => smooth(0, 0.12, v)));
    }
    c.restore();
  });

  /* the corner joints, cut at 45 degrees: two bright edges with a hair of shadow between */
  const to = (Math.min(n1, 0.945) - n0) / (n1 - n0);
  const gapFrom = (0.442 - n0) / (n1 - n0);
  const corners: [x: number, y: number, dx: number, dy: number][] = [
    [0, 0, s.l, s.t],
    [w, 0, -s.r, s.t],
    [0, h, s.l, -s.b],
    [w, h, -s.r, -s.b],
  ];
  for (const [x, y, dx, dy] of corners) {
    const right = clamp01((ox + x) / W);
    const low = (oy + y) / H > 0.5;
    const glint = low ? lerp(0.86, 0.56, right) : lerp(0.98, 0.93, right);
    const len = Math.hypot(dx, dy);
    /* square to the joint */
    const px = -dy / len;
    const py = dx / len;
    const k = Math.min(1.2, len / 70);
    const end = part === "frame" ? Math.min(to, gapFrom) : to;
    const draw = (off: number, width: number, colour: string) => {
      c.beginPath();
      c.moveTo(x + px * off, y + py * off);
      c.lineTo(x + dx * end + px * off, y + dy * end + py * off);
      c.lineWidth = width;
      c.strokeStyle = colour;
      c.stroke();
    };
    c.save();
    c.beginPath();
    c.rect(0, 0, w, h);
    c.clip();
    draw(0, 11 * k, pal.tone(glint, 0.1));
    draw(0, 1.8 * k, pal.tone(0.05, 0.8));
    draw(2.3 * k, Math.max(1.3, 2.1 * k), pal.tone(glint, 0.96));
    draw(-2.1 * k, Math.max(1.1, 1.6 * k), pal.tone(glint * 0.92, 0.88));
    c.restore();
  }

  /* top left of the window: the key light blooms on the corner */
  const reach = 330;
  if (ox < reach && oy < reach) {
    c.save();
    c.beginPath();
    c.rect(0, 0, w, h);
    c.rect(s.l, s.t, w - s.l - s.r, h - s.t - s.b);
    c.clip("evenodd");
    const g = c.createRadialGradient(-ox, -oy, 0, -ox, -oy, reach);
    g.addColorStop(0, "rgba(204,219,235,0.24)");
    g.addColorStop(0.35, "rgba(204,219,235,0.09)");
    g.addColorStop(1, "rgba(204,219,235,0)");
    c.globalCompositeOperation = "lighter";
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.restore();
  }
}

/** A ring painted onto a canvas of its own, `scale` pixels to the millimetre. */
export function drawRing(canvas: HTMLCanvasElement, ring: RingPaint, pal: Palette, scale: number) {
  canvas.width = Math.max(1, Math.round(ring.w * scale));
  canvas.height = Math.max(1, Math.round(ring.h * scale));
  const c = canvas.getContext("2d")!;
  c.setTransform(canvas.width / ring.w, 0, 0, canvas.height / ring.h, 0, 0);
  paintRing(c, ring, pal);
}
