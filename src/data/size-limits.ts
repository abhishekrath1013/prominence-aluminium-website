// How large an opening each system is rated for, used by the size sliders of the product pages' "Configure your window".
//
// Every figure comes from the spec tables in products.ts (sash height × width and sash weight), multiplied up by the number
// of sashes the configurator draws: two for a sliding or casement unit, four for fold & slide. Windows and doors are rated
// separately, as they are in the tables. When a visitor sizes past what the system is rated for, the configurator says so and
// suggests the next system that covers the size. Sash sizes are height × width.
// A fixed light is drawn with the casement limits of the same system.

export type CfgType = "sliding" | "casement" | "fold" | "fixed";
/** what is being drawn: a window in the wall, or a door standing on the floor */
export type CfgKind = "window" | "door";

export interface Capacity {
  slug: string;
  name: string;
  type: Exclude<CfgType, "fixed">;
  kind: CfgKind;
  /** the largest overall opening, in mm */
  maxW: number;
  maxH: number;
  /** what that rests on, for the notice */
  spec: string;
}

export const capacities: Capacity[] = [
  { slug: "robus-30", name: "Robus 30", type: "casement", kind: "window", maxW: 1600, maxH: 1500, spec: "sashes up to 1500 × 800 mm and 30 kg" },
  { slug: "livio", name: "Livio", type: "casement", kind: "window", maxW: 2000, maxH: 2400, spec: "sashes up to 2400 × 1000 mm and 60 kg" },
  { slug: "robus-40", name: "Robus 40", type: "casement", kind: "window", maxW: 1800, maxH: 1800, spec: "window sashes up to 1800 × 900 mm and 60 kg" },
  { slug: "robus-40", name: "Robus 40", type: "casement", kind: "door", maxW: 2000, maxH: 2700, spec: "doors up to 2700 × 1000 mm per leaf and 110 kg" },
  { slug: "robus-40", name: "Robus 40", type: "fold", kind: "door", maxW: 3600, maxH: 2700, spec: "fold & slide leaves up to 2700 × 900 mm and 80 kg" },
  { slug: "graf-26", name: "Graf 26", type: "sliding", kind: "window", maxW: 1600, maxH: 1500, spec: "window sashes up to 1500 × 800 mm and 30 kg" },
  { slug: "graf-26", name: "Graf 26", type: "sliding", kind: "door", maxW: 2000, maxH: 2100, spec: "door sashes up to 2100 × 1000 mm and 50 kg" },
  { slug: "graf-32", name: "Graf 32", type: "sliding", kind: "window", maxW: 2400, maxH: 1800, spec: "window sashes up to 1800 × 1200 mm and 80 kg" },
  { slug: "graf-32", name: "Graf 32", type: "sliding", kind: "door", maxW: 2400, maxH: 3000, spec: "door sashes up to 3000 × 1200 mm and 110 kg" },
  { slug: "graf-45", name: "Graf 45", type: "sliding", kind: "door", maxW: 3600, maxH: 4200, spec: "sashes up to 4200 × 1800 mm and 400 kg" },
  { slug: "graf-73", name: "Graf 73", type: "sliding", kind: "door", maxW: 6000, maxH: 6000, spec: "sashes up to 3000 mm wide × 6000 mm high and 800 kg" },
];

const labels: Record<CfgType, { label: string; sub: string }> = {
  sliding: { label: "Sliding", sub: "Sliding" },
  casement: { label: "Casement", sub: "Casement" },
  fold: { label: "Fold & Slide", sub: "Fold & Slide" },
  fixed: { label: "Fixed", sub: "Fixed" },
};

/** what each system's page offers, as windows and as doors, the first being shown first */
const offers: Record<string, Partial<Record<CfgKind, CfgType[]>>> = {
  "graf-26": { window: ["sliding"], door: ["sliding"] },
  "graf-32": { window: ["sliding"], door: ["sliding"] },
  "graf-45": { door: ["sliding"] },
  "graf-73": { door: ["sliding"] },
  livio: { window: ["casement", "fixed"] },
  "robus-30": { window: ["casement", "fixed"] },
  "robus-40": { window: ["casement", "fixed"], door: ["casement", "fold"] },
};

/** the opening each type is first drawn at (mm), inside its system's limit */
const starts: Record<string, Partial<Record<`${CfgKind}-${CfgType}`, [number, number]>>> = {
  "graf-26": { "window-sliding": [1500, 1200], "door-sliding": [1800, 2100] },
  "graf-32": { "window-sliding": [2200, 1500], "door-sliding": [2200, 2400] },
  "graf-45": { "door-sliding": [3200, 2800] },
  "graf-73": { "door-sliding": [4000, 3000] },
  livio: { "window-casement": [1600, 1250], "window-fixed": [1600, 1250] },
  "robus-30": { "window-casement": [1500, 1250], "window-fixed": [1500, 1250] },
  "robus-40": { "window-casement": [1600, 1400], "window-fixed": [1600, 1400], "door-casement": [1800, 2300], "door-fold": [3000, 2300] },
};

/** how many panels each type can be drawn with (the "Configuration" row), and how many it is first drawn with */
function counts(type: CfgType, kind: CfgKind): { list: number[]; start: number } {
  if (type === "sliding") return { list: [2, 3, 4], start: 2 };
  if (type === "fold") return { list: [3, 4, 5, 6], start: 4 };
  if (type === "fixed") return { list: [], start: 1 };
  return { list: kind === "door" ? [1, 2] : [1, 2, 3, 4], start: 2 };
}

/** the face of the frame as drawn (mm), from the spec tables; Robus 40 doors and fold & slide have the wider 65 mm frame */
const faces: Record<string, number> = { "graf-45": 25, "graf-73": 25, livio: 54, "robus-40": 48.5 };
function face(slug: string, kind: CfgKind) {
  return slug === "robus-40" && kind === "door" ? 65 : (faces[slug] ?? 44);
}

export interface TypeConfig {
  /** kind and type together: what tells the buttons apart */
  id: string;
  kind: CfgKind;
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
  /** "window", "door" or both, in that order */
  kinds: CfgKind[];
  types: TypeConfig[];
}

const round = (n: number, to: number) => Math.round(n / to) * to;

export function productConfig(slug: string, name: string): ProductConfig {
  const offered = offers[slug] ?? { window: ["casement"] };
  const kinds = (["window", "door"] as const).filter((k) => offered[k]);
  const types = kinds.flatMap((kind) =>
    offered[kind]!.map((key): TypeConfig => {
      const cap = capacities.find((c) => c.slug === slug && c.kind === kind && c.type === (key === "fixed" ? "casement" : key))!;
      const [startW, startH] = starts[slug]![`${kind}-${key}`]!;
      const choice = counts(key, kind);
      const panelsStart = choice.start;
      // the capacities above are for the panel count first drawn; each panel takes its share of the width
      const perPanelW = cap.maxW / panelsStart;
      const most = Math.max(...(choice.list.length ? choice.list : [panelsStart]));
      return {
        id: `${kind}-${key}`,
        kind,
        key,
        label: labels[key].label,
        sub: `${labels[key].sub} ${kind === "door" ? "Door" : "Window"}`,
        startW,
        startH,
        minW: 600,
        minH: kind === "door" ? 1800 : 600,
        maxW: round(perPanelW * most * 1.35, 100),
        maxH: round(cap.maxH * (kind === "door" ? 1.25 : 1.5), 100),
        limitW: cap.maxW,
        limitH: cap.maxH,
        spec: cap.spec,
        face: face(slug, kind),
        panels: choice.list,
        panelsStart,
        perPanelW,
      };
    })
  );
  return { slug, name, kinds, types };
}

/** the first other system of this window or door type that covers the size, or none */
export function suggest(type: CfgType, kind: CfgKind, w: number, h: number, current: string) {
  const as = type === "fixed" ? "casement" : type;
  return (
    capacities
      .filter((c) => c.type === as && c.kind === kind && c.slug !== current && c.maxW >= w && c.maxH >= h)
      .sort((a, b) => a.maxW * a.maxH - b.maxW * b.maxH)[0] ?? null
  );
}
