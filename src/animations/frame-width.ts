/* ==========================================================================
   The frame-width slider of the window configurator.

   "Visible frame width" is what stands between you and the view at each edge
   and upright: aluminium plus the black gasket, in millimetres. The drawing is
   built to that figure, and the glass share below is worked out from it.
   ========================================================================== */

export const FRAME_MIN = 25;
/** the widest frame the slider offers: Prominance frames are 25 – 45 mm */
export const FRAME_MAX = 45;

/** corner radius of the hexagonal window's frame (mm) */
export const HEX_R = 850;

export interface FrameParts {
  /** the whole visible width */
  v: number;
  /** black gasket showing next to the glass */
  seal: number;
  /** face of the fixed outer frame */
  outer: number;
  /** face of a sash that sits inside the outer frame */
  inner: number;
}

export function frameParts(v: number): FrameParts {
  const seal = Math.min(9, Math.max(3, v * 0.12));
  const outer = v * 0.45;
  return { v, seal, outer, inner: v - outer - seal };
}

/** number of panels in each style; the hexagon is worked out from its own shape */
const PANELS: Record<string, number> = { sliding: 2, casement: 2, fold: 4, bay: 3, fixed: 1 };

/** share of the opening that is glass, 0 – 1 */
function glassShare(model: string, v: number) {
  if (model === "geo") {
    const flat = HEX_R * Math.cos(Math.PI / 6); // centre to the middle of a side
    return ((flat - v) / flat) ** 2;
  }
  const n = PANELS[model];
  // a bay is three separate units, each framed on both sides; the others share the uprights between panels
  const uprights = model === "bay" ? 2 * n : n + 1;
  return ((3000 - uprights * v) * (2000 - 2 * v)) / (3000 * 2000);
}

type Band = [upTo: number, name: string, kind: string];

const SLIDING: Band[] = [
  [25, "Graf 73", "concealed-frame panoramic"],
  [34, "Graf 32", "slim sliding"],
  [FRAME_MAX, "Graf 45", "sliding doors"],
];

/** the Graf names are sliding systems, so other styles are only described by weight */
const OTHER: Band[] = [
  [34, "Slimline", "minimal frame"],
  [FRAME_MAX, "Mid-weight", "balanced frame"],
];

export function readout(model: string, v: number) {
  const bands = model === "sliding" ? SLIDING : OTHER;
  // a width past FRAME_MAX reads as the heaviest band
  const [, name, kind] = bands.find(([upTo]) => v <= upTo) ?? bands[bands.length - 1];
  const n = PANELS[model];
  return {
    glass: Math.round(glassShare(model, v) * 100),
    name,
    kind,
    basis:
      model === "geo"
        ? "Glass share is for the hexagon shown, about 1.5 m across."
        : `Glass share is for a 3 m × 2 m opening with ${n === 1 ? "one panel" : `${n} panels`}.`,
  };
}
