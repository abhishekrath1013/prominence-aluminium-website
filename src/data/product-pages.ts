// The words and headline figures of each product's page, as laid out in the client's product-page design (Robus 30):
// breadcrumb → overview with four figures → "Configure your window" → why choose → a closer look → engineered to the
// millimetre → continue exploring → quote call-to-action.
//
// Every number here is taken from the spec tables in products.ts; none is new. Copy that describes the product is drawn from
// the descriptions and applications already there.

export type StatIcon = "width" | "glass" | "size" | "wind";

export interface Stat {
  value: string;
  unit: string;
  label: string;
  icon: StatIcon;
}

export interface WhyBlock {
  title: [string, string];
  text: string;
}

/** how one panel of a typology opens, drawn as a small elevation on the product page */
export type PanelKind = "fixed" | "hingeL" | "hingeR" | "top" | "slideL" | "slideR";

export interface Panel {
  /** relative width */
  w: number;
  kind: PanelKind;
  /** the opening swings outwards: drawn dashed */
  out?: boolean;
  /** drawn as a full-height door */
  door?: boolean;
}

export interface Typology {
  name: string;
  note: string;
  panels: Panel[];
}

export interface ProductPage {
  /** breadcrumb: the family and the series */
  family: string;
  familyHref: string;
  series: string;
  /** "Casement Robus 30 windows overview" */
  overviewEyebrow: string;
  /** the two-line headline: the first line light, the second bold italic */
  headline: [string, string];
  overview: string[];
  system: string;
  madeFor: string;
  stats: Stat[];
  /** the hardware column of the table, one line each */
  hardware: string[];
  /** the performance column: label then figure */
  performance: { label: string; value: string }[];
}

const casementWhy: WhyBlock[] = [
  { title: ["Slim profiles.", "More light."], text: "A carefully balanced aluminium profile keeps sightlines narrow, so rooms fill with daylight and the view stays the focus." },
  { title: ["Quiet, comfortable", "interiors."], text: "Precision sealing improves thermal insulation and energy efficiency, and keeps rooms calm, even in busy urban settings." },
  { title: ["Built to last,", "easy to live with."], text: "Durable aluminium construction keeps its look with minimal maintenance. Quality hardware and smooth operation make everyday use reliable." },
];
const slidingWhy: WhyBlock[] = [
  { title: ["Wide views.", "Slim lines."], text: "Slender sightlines and large glass panels let the outdoors take over the room, with the frame kept quietly in the background." },
  { title: ["Smooth, quiet,", "every day."], text: "A precision sliding mechanism glides the sash with a fingertip, and a well-sealed track keeps weather and noise outside." },
  { title: ["Built to last,", "easy to live with."], text: "Durable aluminium construction keeps its look with minimal maintenance. Quality hardware and smooth operation make everyday use reliable." },
];


/** Each product's own three "why choose" blocks; the figures are the ones in products.ts */
export const whyByProduct: Record<string, WhyBlock[]> = {
  "robus-30": [
    { title: ["A 44mm face.", "More daylight."], text: "Robus 30 keeps the frame face to 44mm, so the glass does the talking: rooms fill with light and the view stays the focus." },
    { title: ["Hardware that", "locks with care."], text: "Aluminium and stainless steel hardware with a single locking system, and multi-point options where a sash needs extra hold." },
    { title: ["Fixed, opening,", "top-hung."], text: "One slim system covers fixed lights, in and out opening sashes, top-hung vents and combinations, so every room gets the right ventilation." },
  ],
  "robus-40": [
    { title: ["A deeper frame.", "A sturdier build."], text: "A 40mm frame depth and double glazing support up to 28mm give Robus 40 a solid, confident presence on larger openings." },
    { title: ["Sealed at every", "corner."], text: "Injection-moulded corner and centre-seal gaskets close the gaps where weather finds its way in, for better insulation and a calmer room." },
    { title: ["Windows, doors,", "fold & slide."], text: "One system across windows, doors and a fold & slide that opens a room to the courtyard, with multi-point locking on every variant." },
  ],
  livio: [
    { title: ["Only the frame", "face shows."], text: "Livio is a concealed-frame casement: from outside you see a clean frame face and a lot of glass, with nothing else in the way." },
    { title: ["A flush handle,", "a firm lock."], text: "The handle sits flush with the sash, and multi-point locking draws it tight against the frame when you close it." },
    { title: ["Made for bays", "and long sills."], text: "Sash heights up to 1.8 metres suit bay windows, cross-ventilation and generous sills, where the view is the whole point." },
  ],
  "graf-26": [
    { title: ["Slender profiles.", "Clean lines."], text: "A 44mm frame face and a 53mm sash keep Graf 26 slim and quiet, so it sits easily in contemporary homes and offices." },
    { title: ["Glides on a", "recessed pull."], text: "A flush pull on the interlock and a precision track let a sash move with a fingertip, whether it is a window or a door." },
    { title: ["Windows and doors,", "one system."], text: "Single locking on windows and multi-point locking on doors, with 5–8mm glass and weather protection built into the track." },
  ],
  "graf-32": [
    { title: ["Concealed on", "every side."], text: "With an 80mm concealed frame and a 25mm concealed sash, Graf 32 lets the structure disappear behind the glass." },
    { title: ["Heavy glass,", "light touch."], text: "Sashes up to 3000 × 3000mm and 800kg run on a heavy-duty track, so oversized panels still move with a fingertip." },
    { title: ["Rated for", "the weather."], text: "Wind load to 2000 Pa and 450 Pa air and water tightness, with 24–40mm glass and noise reduction built into the profile." },
  ],
  "graf-45": [
    { title: ["Made for", "grand openings."], text: "Graf 45 pairs heavy-duty profiles with large glass panels for villas, penthouses and high-end commercial spaces." },
    { title: ["Smooth on a", "two-track sill."], text: "Rollers on a precision two-track sill carry sashes up to 2100 × 1000mm and 50kg, with a flush pull and multi-point lock." },
    { title: ["A minimal look,", "a solid build."], text: "A 44mm frame face and 32mm interlock keep the look minimal, while 1500 Pa wind load and 5–8mm glass keep it dependable." },
  ],
};

export const whyBlocks = { casement: casementWhy, sliding: slidingWhy };

export const closerCaptions = {
  casement: ["Seamless views and natural light for modern interiors.", "Fresh air and comfortable, peaceful indoor spaces."],
  sliding: ["Wide openings that join the room to the outdoors.", "Slim frames that keep the view the focus."],
};

export const productPages: Record<string, ProductPage> = {
  "robus-30": {
    family: "Casement",
    familyHref: "/casement/",
    series: "Robus series",
    overviewEyebrow: "Casement Robus 30 windows overview",
    headline: ["Minimalist design.", "Robust performance."],
    overview: [
      "Robus 30 has slim sightlines that maximise natural light while holding structural integrity. It suits contemporary homes and commercial projects built around clean, linear aesthetics.",
      "The frame face is 44mm wide and the minimum wall thickness is 1.2mm. It resists wind loads up to 1500 Pa and takes 5–8mm glass. It is made for fixed, in/out opening, top-hung and combined typologies, with hardware in aluminium or stainless steel and single locking with multi-point options.",
      "Available in a wide range of anodised, powder-coated and metallic finishes.",
    ],
    system: "Slim sightlines keep views open and interiors bright, for contemporary homes and commercial projects with clean, linear lines.",
    madeFor: "Fixed, in/out opening, top-hung and combined typologies.",
    typologies: [
      { name: "Fixed", note: "A fixed light for views and daylight.", panels: [{ w: 1, kind: "fixed" }] },
      { name: "Side-hung, opening in", note: "Hinged at the side, opening into the room.", panels: [{ w: 1, kind: "hingeL" }] },
      { name: "Side-hung, opening out", note: "Hinged at the side, opening outwards.", panels: [{ w: 1, kind: "hingeL", out: true }] },
      { name: "Top-hung", note: "Hinged at the top for ventilation in any weather.", panels: [{ w: 1, kind: "top" }] },
      { name: "Combined", note: "Fixed light with an opening sash beside it, or a vent above.", panels: [{ w: 1, kind: "fixed" }, { w: 1, kind: "hingeR" }] },
    ],
    offers: "Windows & Doors",
    stats: [
      { value: "44", unit: "mm", label: "Frame face width", icon: "width" },
      { value: "5–8", unit: "mm", label: "Glass thickness", icon: "glass" },
      { value: "1500 × 800", unit: "mm", label: "Sash — max", icon: "size" },
      { value: "1500", unit: "Pa", label: "Wind load resistance", icon: "wind" },
    ],
    hardware: ["Aluminium & Steel", "Single locking system", "Multi-point options"],
    performance: [
      { label: "Wind load", value: "1500 Pa" },
      { label: "Air permeability", value: "300 Pa" },
      { label: "Water tightness", value: "200 Pa" },
    ],
  },
  "robus-40": {
    family: "Casement",
    familyHref: "/casement/",
    series: "Robus series",
    overviewEyebrow: "Casement Robus 40 windows and doors overview",
    headline: ["Solid by design.", "Built up to 2.4 metres."],
    overview: [
      "Robus 40 keeps a visible frame and adds sturdiness: a 40mm frame depth, double glazing support up to 28mm, and injection-moulded corner and centre-seal gaskets for improved insulation.",
      "The frame face is 44mm wide (65mm on fold & slide) and the minimum wall thickness is 1.2mm (1.5mm on fold & slide). It resists wind loads up to 1500 Pa, or 2000 Pa as fold & slide, and takes 5–8mm glass, or 6–28mm on fold & slide. Multi-point locking runs across every variant.",
      "Offered as casement windows, casement doors and a fold & slide configuration, in a wide range of anodised, powder-coated and metallic finishes.",
    ],
    system: "A solid design for windows and doors up to 2.4 metres, with a fold & slide that opens a room to the courtyard.",
    madeFor: "Windows, doors and fold & slide systems for openings up to 2.4 metres.",
    typologies: [
      { name: "Casement window", note: "A side-hung sash, up to 1500 × 800mm.", panels: [{ w: 1, kind: "hingeL" }] },
      { name: "Double casement window", note: "Two sashes meeting at the centre.", panels: [{ w: 1, kind: "hingeL" }, { w: 1, kind: "hingeR" }] },
      { name: "Casement door", note: "A full-height door, up to 2100 × 1000mm.", panels: [{ w: 1, kind: "hingeR", door: true }] },
      { name: "French door", note: "Two door leaves for wider openings.", panels: [{ w: 1, kind: "hingeL", door: true }, { w: 1, kind: "hingeR", door: true }] },
      { name: "Fold & slide", note: "Leaves fold back to open the room to the courtyard.", panels: [{ w: 1, kind: "slideL", door: true }, { w: 1, kind: "slideL", door: true }, { w: 1, kind: "slideL", door: true }] },
    ],
    offers: "Windows & Doors",
    stats: [
      { value: "44", unit: "mm", label: "Frame face · 65 mm on fold & slide", icon: "width" },
      { value: "5–8", unit: "mm", label: "Glass · 6–28 mm on fold & slide", icon: "glass" },
      { value: "2700 × 900", unit: "mm", label: "Fold & slide leaf — max", icon: "size" },
      { value: "1500", unit: "Pa", label: "Wind load · 2000 Pa fold & slide", icon: "wind" },
    ],
    hardware: ["Aluminium & Steel", "Multi-point locking", "On every variant"],
    performance: [
      { label: "Wind load", value: "1500 Pa (2000 Pa fold & slide)" },
      { label: "Air permeability", value: "300 Pa (600 Pa fold & slide)" },
      { label: "Water tightness", value: "200 Pa (300 Pa fold & slide)" },
    ],
  },
  livio: {
    family: "Casement",
    familyHref: "/casement/",
    series: "Livio",
    overviewEyebrow: "Casement Livio windows and doors overview",
    headline: ["Seamless outside.", "Concealed within."],
    overview: [
      "Livio is a concealed-frame casement system built for a seamless external aesthetic: only the frame face is visible from outside, with a flush handle and multi-point locking.",
      "The frame face is 44mm wide and the minimum wall thickness is 1.2mm. It resists wind loads up to 1500 Pa and takes 5–8mm glass, with hardware in aluminium and stainless steel and a single locking system.",
      "Available in a wide range of anodised, powder-coated and metallic finishes.",
    ],
    system: "Only the frame face is visible from outside, so the garden, the street or the skyline takes centre stage.",
    madeFor: "Bay-window configurations with panoramic views, cross-ventilation and extended sills.",
    typologies: [
      { name: "Single casement", note: "One concealed-frame sash with a flush handle.", panels: [{ w: 1, kind: "hingeL" }] },
      { name: "Double casement", note: "Two sashes meeting at the centre.", panels: [{ w: 1, kind: "hingeL" }, { w: 1, kind: "hingeR" }] },
      { name: "Bay window", note: "Fixed centre between two opening sashes.", panels: [{ w: 1, kind: "hingeL" }, { w: 1.6, kind: "fixed" }, { w: 1, kind: "hingeR" }] },
      { name: "Casement door", note: "A full-height door in the same concealed frame.", panels: [{ w: 1, kind: "hingeR", door: true }] },
    ],
    offers: "Windows & Doors",
    stats: [
      { value: "44", unit: "mm", label: "Frame face width", icon: "width" },
      { value: "5–8", unit: "mm", label: "Glass thickness", icon: "glass" },
      { value: "1500 × 800", unit: "mm", label: "Sash — max", icon: "size" },
      { value: "1500", unit: "Pa", label: "Wind load resistance", icon: "wind" },
    ],
    hardware: ["Aluminium & Steel", "Single locking system", "Flush handle"],
    performance: [
      { label: "Wind load", value: "1500 Pa" },
      { label: "Air permeability", value: "300 Pa" },
      { label: "Water tightness", value: "200 Pa" },
    ],
  },
  "graf-26": {
    family: "Sliding",
    familyHref: "/sliding/",
    series: "Graf series",
    overviewEyebrow: "Sliding Graf 26 doors and windows overview",
    headline: ["Minimal design.", "Modern functionality."],
    overview: [
      "Graf 26 pairs slender aluminium profiles with clean lines for contemporary architectural styles. It is built for smooth operation, superior thermal insulation and weather protection in residential and commercial settings.",
      "The frame face is 44mm wide, with a 53mm sash face and a 32mm interlock, and the minimum wall thickness is 1.2mm. It resists wind loads up to 1500 Pa and takes 5–8mm glass, with single locking on windows and multi-point locking on doors.",
      "Available in a wide range of anodised, powder-coated and metallic finishes.",
    ],
    system: "Slender profiles and clean lines for residential and commercial openings that need a minimal sightline.",
    madeFor: "Residential and commercial openings requiring a slender, minimal sightline.",
    typologies: [
      { name: "Two-panel", note: "One fixed, one sliding panel.", panels: [{ w: 1, kind: "fixed" }, { w: 1, kind: "slideL" }] },
      { name: "Three-panel", note: "A sliding sash between two fixed panels.", panels: [{ w: 1, kind: "fixed" }, { w: 1, kind: "slideL" }, { w: 1, kind: "fixed" }] },
      { name: "Four-panel", note: "Two sliding sashes meeting in the middle.", panels: [{ w: 1, kind: "fixed" }, { w: 1, kind: "slideR" }, { w: 1, kind: "slideL" }, { w: 1, kind: "fixed" }] },
      { name: "Sliding door", note: "Full-height sashes with a flush pull.", panels: [{ w: 1, kind: "fixed", door: true }, { w: 1, kind: "slideL", door: true }] },
    ],
    offers: "Windows & Doors",
    stats: [
      { value: "44", unit: "mm", label: "Frame face width", icon: "width" },
      { value: "5–8", unit: "mm", label: "Glass thickness", icon: "glass" },
      { value: "2100 × 1000", unit: "mm", label: "Door sash — max", icon: "size" },
      { value: "1500", unit: "Pa", label: "Wind load resistance", icon: "wind" },
    ],
    hardware: ["Aluminium & Steel", "Single locking · windows", "Multi-point · doors"],
    performance: [
      { label: "Wind load", value: "1500 Pa" },
      { label: "Air permeability", value: "300 Pa" },
      { label: "Water tightness", value: "200 Pa" },
    ],
  },
  "graf-32": {
    family: "Sliding",
    familyHref: "/sliding/",
    series: "Graf series",
    overviewEyebrow: "Sliding Graf 32 doors and windows overview",
    headline: ["The art of strength", "and grace."],
    overview: [
      "Graf 32 is a concealed heavy sliding system engineered for oversized glass and effortless operation, with thermal insulation, weather resistance and noise reduction built into every profile.",
      "The frame is concealed, 80mm across and 188mm deep (2T), with a 25mm concealed sash and 16mm or 25mm interlocks; the minimum wall thickness is 2.5mm. It takes 24–40mm glass in sashes up to 3000 × 3000mm and 800kg, and resists wind loads up to 2000 Pa.",
      "Available in marble and metallic finishes, with multi-point locking systems.",
    ],
    system: "A concealed heavy sliding system for large-format openings where the structure disappears behind the glass.",
    madeFor: "Large-format openings where structure disappears behind the glass.",
    typologies: [
      { name: "Two-panel", note: "One fixed, one sliding panel, concealed on every side.", panels: [{ w: 1, kind: "fixed" }, { w: 1, kind: "slideL" }] },
      { name: "Fixed and sliding", note: "A large fixed panel beside a sliding door.", panels: [{ w: 2, kind: "fixed" }, { w: 1.4, kind: "slideL", door: true }] },
      { name: "Three-panel", note: "Two sliding sashes passing in front of a fixed one.", panels: [{ w: 1, kind: "slideR" }, { w: 1, kind: "fixed" }, { w: 1, kind: "slideL" }] },
      { name: "Panoramic wall", note: "Oversized full-height panels up to 3000 × 3000mm.", panels: [{ w: 1, kind: "fixed", door: true }, { w: 1, kind: "slideL", door: true }, { w: 1, kind: "slideL", door: true }] },
    ],
    offers: "Windows & Doors",
    stats: [
      { value: "80", unit: "mm", label: "Frame face · concealed", icon: "width" },
      { value: "24–40", unit: "mm", label: "Glass thickness", icon: "glass" },
      { value: "3000 × 3000", unit: "mm", label: "Sash — max", icon: "size" },
      { value: "2000", unit: "Pa", label: "Wind load resistance", icon: "wind" },
    ],
    hardware: ["Aluminium & Steel", "Multi-point locking", "Marble & metallic finishes"],
    performance: [
      { label: "Wind load", value: "2000 Pa" },
      { label: "Air permeability", value: "450 Pa" },
      { label: "Water tightness", value: "450 Pa" },
    ],
  },
  "graf-45": {
    family: "Sliding",
    familyHref: "/sliding/",
    series: "Graf series",
    overviewEyebrow: "Sliding Graf 45 doors and windows overview",
    headline: ["The pinnacle of", "architectural ambition."],
    overview: [
      "Designed for expansive openings, Graf 45 pairs heavy-duty aluminium profiles with large glass panels and a precision sliding mechanism, for effortless operation and a minimalist aesthetic.",
      "The frame face is 44mm wide, with a 53mm sash face and a 32mm interlock, and the minimum wall thickness is 1.2mm. Sashes run from 600 to 2100mm high and 500 to 1000mm wide, up to 50kg. It resists wind loads up to 1500 Pa and takes 5–8mm glass.",
      "Available in a wide range of anodised, powder-coated and metallic finishes, with multi-point locking systems.",
    ],
    system: "Heavy-duty profiles and large glass panels for the grandest residential and commercial openings.",
    madeFor: "Luxury homes, modern villas and high-end commercial spaces requiring expansive openings.",
    typologies: [
      { name: "Two-panel", note: "One fixed, one sliding panel.", panels: [{ w: 1, kind: "fixed" }, { w: 1, kind: "slideL" }] },
      { name: "Three-panel", note: "A sliding sash between two fixed panels.", panels: [{ w: 1, kind: "fixed" }, { w: 1, kind: "slideL" }, { w: 1, kind: "fixed" }] },
      { name: "Four-panel", note: "Two sliding sashes meeting in the middle.", panels: [{ w: 1, kind: "fixed" }, { w: 1, kind: "slideR" }, { w: 1, kind: "slideL" }, { w: 1, kind: "fixed" }] },
      { name: "Sliding door", note: "Full-height sashes up to 2100 × 1000mm.", panels: [{ w: 1, kind: "fixed", door: true }, { w: 1, kind: "slideL", door: true }, { w: 1, kind: "slideL", door: true }] },
    ],
    offers: "Windows & Doors",
    stats: [
      { value: "44", unit: "mm", label: "Frame face width", icon: "width" },
      { value: "5–8", unit: "mm", label: "Glass thickness", icon: "glass" },
      { value: "2100 × 1000", unit: "mm", label: "Sash — max", icon: "size" },
      { value: "1500", unit: "Pa", label: "Wind load resistance", icon: "wind" },
    ],
    hardware: ["Aluminium & Steel", "Multi-point locking", "Non-concealed"],
    performance: [
      { label: "Wind load", value: "1500 Pa" },
      { label: "Air permeability", value: "300 Pa" },
      { label: "Water tightness", value: "200 Pa" },
    ],
  },
};
