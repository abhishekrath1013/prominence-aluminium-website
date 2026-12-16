// How large an opening each system is rated for, used by the size sliders of the product pages' "Configure your window".
//
// Every figure comes from the spec tables in products.ts (sash height × width and sash weight), multiplied up by the number
// of sashes the configurator draws: two for a sliding or casement unit, four for fold & slide. When a visitor sizes the
// window past what the system is rated for, the configurator says so and suggests the next system that covers the size.
//   · Graf 26 sliding: doors 2100 × 1000 mm sashes (50 kg)               → two sashes: 2000 wide × 2100 high
//   · Graf 32 sliding: doors 3000 × 1200 mm sashes (110 kg)              → two sashes: 2400 wide × 3000 high
//   · Graf 45 sliding: 4200 × 1800 mm sashes (400 kg)                    → two sashes: 3600 wide × 4200 high
//   · Graf 73 concealed sliding: 6000 × 3000 mm sashes (800 kg)          → two sashes: 6000 wide × 6000 high
//   · Livio casement: 2400 × 1000 mm sashes (60 kg)                      → two sashes: 2000 wide × 2400 high
//   · Robus 30 casement: 1500 × 800 mm sashes (30 kg)                    → two sashes: 1600 wide × 1500 high
//   · Robus 40 casement: windows 1800 × 900 mm; doors 2700 × 1000 mm     → two leaves: 2000 wide × 2700 high
//   · Robus 40 fold & slide: leaves 2700 × 900 mm (80 kg)                → four leaves: 3600 wide × 2700 high
// Sash sizes are height × width.
// A fixed light is drawn with the casement limits of the same system.

export type CfgType = "sliding" | "casement" | "fold" | "fixed";

export interface Capacity {
  slug: string;
  name: string;
  type: Exclude<CfgType, "fixed">;
  /** the largest overall opening, in mm */
  maxW: number;
  maxH: number;
  /** what that rests on, for the notice */
  spec: string;
}

export const capacities: Capacity[] = [
  { slug: "robus-30", name: "Robus 30", type: "casement", maxW: 1600, maxH: 1500, spec: "sashes up to 1500 × 800 mm and 30 kg" },
  { slug: "livio", name: "Livio", type: "casement", maxW: 2000, maxH: 2400, spec: "sashes up to 2400 × 1000 mm and 60 kg" },
  { slug: "robus-40", name: "Robus 40", type: "casement", maxW: 2000, maxH: 2700, spec: "doors up to 2700 × 1000 mm per leaf and 110 kg" },
  { slug: "robus-40", name: "Robus 40", type: "fold", maxW: 3600, maxH: 2700, spec: "fold & slide leaves up to 2700 × 900 mm and 80 kg" },
  { slug: "graf-26", name: "Graf 26", type: "sliding", maxW: 2000, maxH: 2100, spec: "sashes up to 2100 × 1000 mm and 50 kg" },
  { slug: "graf-45", name: "Graf 45", type: "sliding", maxW: 3600, maxH: 4200, spec: "sashes up to 4200 × 1800 mm and 400 kg" },
  { slug: "graf-32", name: "Graf 32", type: "sliding", maxW: 2400, maxH: 3000, spec: "door sashes up to 3000 × 1200 mm and 110 kg" },
  { slug: "graf-73", name: "Graf 73", type: "sliding", maxW: 6000, maxH: 6000, spec: "sashes up to 3000 mm wide × 6000 mm high and 800 kg" },
];

const labels: Record<CfgType, { label: string; sub: string }> = {
  sliding: { label: "Sliding", sub: "Sliding System" },
  casement: { label: "Casement", sub: "Casement System" },
  fold: { label: "Fold & Slide", sub: "Fold & Slide System" },
  fixed: { label: "Fixed", sub: "Fixed System" },
};

/** the window types each system's page offers, the first being shown first */
const offers: Record<string, CfgType[]> = {
  "graf-26": ["sliding"],
  "graf-32": ["sliding"],
  "graf-45": ["sliding"],
  "graf-73": ["sliding"],
  livio: ["casement", "fixed"],
  "robus-30": ["casement", "fixed"],
  "robus-40": ["fold", "casement", "fixed"],
};

/** the opening each type is first drawn at (mm), inside its system's limit */
const starts: Record<string, Partial<Record<CfgType, [number, number]>>> = {
  "graf-26": { sliding: [1800, 1400] },
  "graf-32": { sliding: [2200, 2400] },
  "graf-45": { sliding: [3200, 2800] },
  "graf-73": { sliding: [4000, 3000] },
  livio: { casement: [1600, 1250], fixed: [1600, 1250] },
  "robus-30": { casement: [1600, 1250], fixed: [1600, 1250] },
  "robus-40": { fold: [3000, 2200], casement: [1900, 1500], fixed: [1900, 1500] },
};

/** how many panels each type can be drawn with (the "Configuration" row), and how many it is first drawn with */
const counts: Record<CfgType, { list: number[]; start: number }> = {
  sliding: { list: [2, 3, 4], start: 2 },
  casement: { list: [1, 2, 3, 4], start: 2 },
  fold: { list: [3, 4, 5, 6], start: 4 },
  fixed: { list: [], start: 1 },
};

/** the face of the frame as drawn (mm), from the spec tables; fold & slide on Robus 40 has the wider 65 mm frame */
const faces: Record<string, number> = { "graf-45": 25, "graf-73": 25, livio: 54, "robus-40": 48.5 };
function face(slug: string, type: CfgType) {
  return slug === "robus-40" && type === "fold" ? 65 : (faces[slug] ?? 44);
}

export interface TypeConfig {
  key: CfgType;
  label: string;
  sub: string;
  startW: number;
  startH: number;
  minW: number;
  minH: number;
  /** how far the sliders go, past the limit, so the notice can be seen */
  maxW: number;
  maxH: number;
  limitW: number;
  limitH: number;
  spec: string;
  face: number;
  /** the panel counts the "Configuration" row offers (none: the type has no such choice), and the one drawn first */
  panels: number[];
  panelsStart: number;
  /** the rated width of one panel (mm): the width limit is this times the panel count */
  perPanelW: number;
}

export interface ProductConfig {
  slug: string;
  name: string;
  types: TypeConfig[];
}

const round = (n: number, to: number) => Math.round(n / to) * to;

export function productConfig(slug: string, name: string): ProductConfig {
  const types = (offers[slug] ?? ["casement"]).map((key): TypeConfig => {
    const cap = capacities.find((c) => c.slug === slug && c.type === (key === "fixed" ? "casement" : key))!;
    const [startW, startH] = starts[slug]![key]!;
    const choice = counts[key];
    const panelsStart = choice.start;
    // the capacities above are for the panel count first drawn; each panel takes its share of the width
    const perPanelW = cap.maxW / panelsStart;
    const most = Math.max(...(choice.list.length ? choice.list : [panelsStart]));
    return {
      key,
      ...labels[key],
      startW,
      startH,
      minW: 600,
      minH: 600,
      maxW: round(perPanelW * most * 1.35, 100),
      maxH: round(cap.maxH * 1.5, 100),
      limitW: cap.maxW,
      limitH: cap.maxH,
      spec: cap.spec,
      face: face(slug, key),
      panels: choice.list,
      panelsStart,
      perPanelW,
    };
  });
  return { slug, name, types };
}

/** the first other system of this window type that covers the size, or none */
export function suggest(type: CfgType, w: number, h: number, current: string) {
  const kind = type === "fixed" ? "casement" : type;
  return (
    capacities
      .filter((c) => c.type === kind && c.slug !== current && c.maxW >= w && c.maxH >= h)
      .sort((a, b) => a.maxW * a.maxH - b.maxW * b.maxH)[0] ?? null
  );
}
