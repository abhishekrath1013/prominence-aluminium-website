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
  /** what the block's picture (assets/inner/why/<slug>-<n>.jpg) shows */
  alt: string;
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
  typologies: Typology[];
  /** "Windows", "Doors" or both */
  offers: string;
}

/** Each product's own three "why choose" blocks; the figures are the ones in products.ts */
export const whyByProduct: Record<string, WhyBlock[]> = {
  "robus-30": [
    { title: ["A 44mm face.", "More daylight."], text: "Robus 30 keeps the frame face to 44mm, so the glass does the talking: rooms fill with light and the view stays the focus.", alt: "A reading corner lit by slim white aluminium casement windows looking onto birch trees." },
    { title: ["Hardware that", "locks with care."], text: "Aluminium and stainless steel hardware with a single locking system, and multi-point options where a sash needs extra hold.", alt: "A hand turning the lever handle of a white aluminium casement window." },
    { title: ["Fixed, opening,", "top-hung."], text: "One slim system covers fixed lights, in and out opening sashes, top-hung vents and combinations, so every room gets the right ventilation.", alt: "A kitchen window wall with a fixed pane, an opening sash and a top-hung vent." },
  ],
  "robus-40": [
    { title: ["A deeper frame.", "A sturdier build."], text: "A 40mm frame depth and glazing up to 28mm on doors give Robus 40 a solid, confident presence on larger openings.", alt: "A bronze aluminium casement door set deep into a stone farmhouse wall." },
    { title: ["Sealed at every", "corner."], text: "Injection-moulded corner and centre-seal gaskets close the gaps where weather finds its way in, for better insulation and a calmer room.", alt: "The mitred corner of a bronze aluminium sash with its black corner and centre-seal gaskets, beaded with rain." },
    { title: ["Windows, doors,", "fold & slide."], text: "One system across windows, doors and a fold & slide that opens a room to the courtyard, with multi-point locking on every variant.", alt: "A bronze fold and slide door folded back, opening a dining room to a stone courtyard with an olive tree." },
  ],
  livio: [
    { title: ["Only the frame", "face shows."], text: "Livio is a concealed-frame casement: from outside you see a clean frame face and a lot of glass, with nothing else in the way.", alt: "A hillside house whose concealed-sash casements show only a flat frame face outside." },
    { title: ["A flush handle,", "a firm lock."], text: "The handle sits flush with the sash, and multi-point locking draws it tight against the frame when you close it.", alt: "A hand resting on the slim flush handle of a grey casement, green hills beyond." },
    { title: ["Made for bays", "and long sills."], text: "Sash heights up to 2.4 metres suit bay windows, cross-ventilation and generous sills, where the view is the whole point.", alt: "A deep bay window with open side sashes and a child reading on the long stone sill." },
  ],
  "graf-26": [
    { title: ["Slender profiles.", "Clean lines."], text: "A 44mm frame face and a 53mm window sash (63mm on doors) keep Graf 26 slim and quiet, so it sits easily in contemporary homes and offices.", alt: "A slim black sliding window above a bench in a city apartment at dusk." },
    { title: ["Glides on a", "recessed pull."], text: "A flush pull on the interlock and a precision track let a sash move with a fingertip, whether it is a window or a door.", alt: "Fingertips sliding a black sash by its recessed flush pull." },
    { title: ["Windows and doors,", "one system."], text: "Single locking on windows and multi-point locking on doors, with 5–8mm glass and weather protection built into the track.", alt: "A kitchen with a matching black sliding window over the sink and sliding door to a planted balcony." },
  ],
  "graf-73": [
    { title: ["A frame you", "barely see."], text: "Graf 73 is concealed all around, with 16mm or 25mm interlocks, so a wall of glass reads as the view and very little else.", alt: "A floor-to-ceiling wall of concealed-frame glass facing the sea at sunrise." },
    { title: ["Up to six", "metres high."], text: "Sashes up to 3000mm wide, 6000mm high and 800kg, on a multi-point locking system, for openings that run floor to ceiling.", alt: "Towering slim sliding panels in a double-height room, a person standing in the opening." },
    { title: ["A threshold that", "joins the floor."], text: "Marble and metallic threshold finishes let the track sit quietly in the floor, with a minimum 2.5mm wall thickness behind it.", alt: "A bare foot crossing a sliding track set flush into white marble." },
  ],
  "graf-32": [
    { title: ["Concealed", "on the inside."], text: "The sash is concealed from inside and meets at a slim 20mm interlock, so the glass leads and the frame stays quiet.", alt: "A silver sliding door with a slim centre interlock framing a tropical pool garden." },
    { title: ["Large glass,", "light touch."], text: "Door sashes up to 3000 × 1200mm and 110kg, and window sashes up to 1800 × 1200mm and 80kg.", alt: "A woman sliding a large glass door open with her fingertips beside a pool." },
    { title: ["Tested for", "the weather."], text: "Tested for 5500 Pa wind load, 600 Pa air permeability and 300 Pa water tightness, with 5–24mm glass.", alt: "Closed sliding doors holding back a monsoon downpour, the floor inside dry." },
  ],
  "graf-45": [
    { title: ["Made for", "grand openings."], text: "Sashes up to 4200mm high, 1800mm wide and 400kg, for villas, penthouses and high-end commercial spaces.", alt: "A penthouse with huge bronze sliding doors stacked open to the terrace at sunset." },
    { title: ["A slim frame,", "a strong sash."], text: "A 25mm frame face and 20mm interlock keep the sightline minimal, with an 85mm sash face and 45mm sash depth carrying the glass.", alt: "The narrow interlock between two large panes, city lights beyond." },
    { title: ["Ready for", "double glazing."], text: "8–32mm glass, multi-point locking and a design rating of 2000 Pa wind load.", alt: "A cut corner sample of a bronze sash holding a double glazed unit." },
  ],
};

/** the line beside each product's "Why choose" heading */
export const whyLead: Record<string, string> = {
  "robus-30": "Robus 30 is the light one: a 44mm face, simple hardware and the openings a home uses every day.",
  "robus-40": "Robus 40 is the sturdy one: a 40mm frame, sealed corners, and doors that fold a room open.",
  "livio": "Livio hides its sash, so the facade stays flat and the bay window becomes the best seat in the house.",
  "graf-26": "Graf 26 is the everyday slider: slim, simple to move, and the same on your windows and your doors.",
  "graf-73": "Graf 73 is made to disappear: concealed frames, very tall sashes and a threshold level with the floor.",
  "graf-32": "Graf 32 is built for weather: large panes that move easily and stay shut against wind and rain.",
  "graf-45": "Graf 45 is for the grand opening: tall, heavy sashes behind a very slim face.",
};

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
    offers: "Windows",
    stats: [
      { value: "44", unit: "mm", label: "Frame face width", icon: "width" },
      { value: "5–8", unit: "mm", label: "Glass thickness", icon: "glass" },
      { value: "1500 × 800", unit: "mm", label: "Sash — max", icon: "size" },
      { value: "1500", unit: "Pa", label: "Wind load resistance", icon: "wind" },
    ],
  },
  "robus-40": {
    family: "Casement",
    familyHref: "/casement/",
    series: "Robus series",
    overviewEyebrow: "Casement Robus 40 windows and doors overview",
    headline: ["Solid by design.", "Built up to 2.7 metres."],
    overview: [
      "Robus 40 adds sturdiness with a 40mm frame depth and injection-moulded corner and centre-seal gaskets for improved insulation.",
      "The frame face is 48.5mm on windows and 65mm on doors and fold & slide. It is designed for 2000 Pa wind load and takes 5–24mm glass in windows, 5–28mm in doors and 6–28mm in fold & slide. Multi-point locking runs across every variant.",
      "Offered as casement windows, casement doors and a fold & slide door, in a wide range of anodised, powder-coated and metallic finishes.",
    ],
    system: "A solid design for windows and doors up to 2.7 metres, with a fold & slide that opens a room to the courtyard.",
    madeFor: "Windows, doors and fold & slide systems for openings up to 2.7 metres.",
    typologies: [
      { name: "Casement window", note: "A side-hung sash, up to 1800 × 900mm.", panels: [{ w: 1, kind: "hingeL" }] },
      { name: "Double casement window", note: "Two sashes meeting at the centre.", panels: [{ w: 1, kind: "hingeL" }, { w: 1, kind: "hingeR" }] },
      { name: "Casement door", note: "A full-height door, up to 2700 × 1000mm.", panels: [{ w: 1, kind: "hingeR", door: true }] },
      { name: "French door", note: "Two door leaves for wider openings.", panels: [{ w: 1, kind: "hingeL", door: true }, { w: 1, kind: "hingeR", door: true }] },
      { name: "Fold & slide", note: "Leaves fold back to open the room to the courtyard.", panels: [{ w: 1, kind: "slideL", door: true }, { w: 1, kind: "slideL", door: true }, { w: 1, kind: "slideL", door: true }] },
    ],
    offers: "Windows & Doors",
    stats: [
      { value: "48.5", unit: "mm", label: "Window frame face", icon: "width" },
      { value: "5–28", unit: "mm", label: "Glass thickness", icon: "glass" },
      { value: "2700 × 1000", unit: "mm", label: "Door sash — max (H × W)", icon: "size" },
      { value: "2000", unit: "Pa", label: "Wind load resistance", icon: "wind" },
    ],
  },
  livio: {
    family: "Casement",
    familyHref: "/casement/",
    series: "Livio",
    overviewEyebrow: "Casement Livio minimal windows overview",
    headline: ["Seamless outside.", "Concealed within."],
    overview: [
      "Livio is a concealed-sash casement window built for a seamless external aesthetic: only the frame face is visible from outside, with multi-point locking.",
      "The frame face is 54mm wide and the minimum wall thickness is 1.5mm. It is designed for 2000 Pa wind load and takes 5–24mm glass, in sashes up to 2400 × 1000mm and 60kg.",
      "Available in a wide range of anodised, powder-coated and metallic finishes.",
    ],
    system: "Only the frame face is visible from outside, so the garden, the street or the skyline takes centre stage.",
    madeFor: "Bay-window configurations with panoramic views, cross-ventilation and extended sills.",
    typologies: [
      { name: "Single casement", note: "One concealed-frame sash with a flush handle.", panels: [{ w: 1, kind: "hingeL" }] },
      { name: "Double casement", note: "Two sashes meeting at the centre.", panels: [{ w: 1, kind: "hingeL" }, { w: 1, kind: "hingeR" }] },
      { name: "Bay window", note: "Fixed centre between two opening sashes.", panels: [{ w: 1, kind: "hingeL" }, { w: 1.6, kind: "fixed" }, { w: 1, kind: "hingeR" }] },
    ],
    offers: "Windows",
    stats: [
      { value: "54", unit: "mm", label: "Frame face width", icon: "width" },
      { value: "5–24", unit: "mm", label: "Glass thickness", icon: "glass" },
      { value: "2400 × 1000", unit: "mm", label: "Sash — max (H × W)", icon: "size" },
      { value: "2000", unit: "Pa", label: "Wind load resistance", icon: "wind" },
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
  },
  "graf-32": {
    family: "Sliding",
    familyHref: "/sliding/",
    series: "Graf series",
    overviewEyebrow: "Sliding Graf 32 doors and windows overview",
    headline: ["The art of strength", "and grace."],
    overview: [
      "Graf 32 is a sliding system for windows and doors with a sash concealed from inside and a slim 20mm interlock, tested for 5500 Pa wind load.",
      "The frame face is 44mm wide and the minimum wall thickness is 1.6mm. It takes 5–24mm glass, in window sashes up to 1800 × 1200mm and 80kg, and door sashes up to 3000 × 1200mm and 110kg.",
      "Hardware is aluminium or stainless steel, with single or multi-point locking on windows and multi-point locking on doors.",
    ],
    system: "A concealed-sash sliding system for large openings that face strong wind and rain.",
    madeFor: "Large openings in homes and commercial spaces that face strong wind and rain.",
    typologies: [
      { name: "Two-panel", note: "One fixed, one sliding panel.", panels: [{ w: 1, kind: "fixed" }, { w: 1, kind: "slideL" }] },
      { name: "Fixed and sliding", note: "A large fixed panel beside a sliding door.", panels: [{ w: 2, kind: "fixed" }, { w: 1.4, kind: "slideL", door: true }] },
      { name: "Three-panel", note: "Two sliding sashes passing in front of a fixed one.", panels: [{ w: 1, kind: "slideR" }, { w: 1, kind: "fixed" }, { w: 1, kind: "slideL" }] },
      { name: "Panoramic wall", note: "Full-height panels, each up to 3000 × 1200mm.", panels: [{ w: 1, kind: "fixed", door: true }, { w: 1, kind: "slideL", door: true }, { w: 1, kind: "slideL", door: true }] },
    ],
    offers: "Windows & Doors",
    stats: [
      { value: "44", unit: "mm", label: "Frame face width", icon: "width" },
      { value: "5–24", unit: "mm", label: "Glass thickness", icon: "glass" },
      { value: "3000 × 1200", unit: "mm", label: "Door sash — max (H × W)", icon: "size" },
      { value: "5500", unit: "Pa", label: "Wind load · tested", icon: "wind" },
    ],
  },
  "graf-73": {
    family: "Sliding",
    familyHref: "/sliding/",
    series: "Graf series",
    overviewEyebrow: "Sliding Graf 73 PD slimline doors overview",
    headline: ["Concealed all around.", "Built for the view."],
    overview: [
      "Graf 73 PD Slimline is the largest-format sliding series: concealed on every side and rated for oversized glass, so the frame recedes and the landscape takes over.",
      "The frame is 80mm across and 188mm deep (2T), with a 25mm sash face, 73mm sash depth and 16mm or 25mm interlocks; the minimum wall thickness is 2.5mm. It takes 24–40mm glass in sashes up to 3000mm wide and 6000mm high, and resists wind loads up to 2000 Pa.",
      "Available with marble and metallic threshold finishes, with multi-point locking systems.",
    ],
    system: "An all-around concealed sliding system for floor-to-ceiling openings across villas and premium developments.",
    madeFor: "Panoramic, floor-to-ceiling openings across villas and premium developments.",
    typologies: [
      { name: "Two-panel", note: "One fixed, one sliding panel, concealed on every side.", panels: [{ w: 1, kind: "fixed", door: true }, { w: 1, kind: "slideL", door: true }] },
      { name: "Three-panel", note: "Two sliding sashes beside a fixed one.", panels: [{ w: 1, kind: "slideR", door: true }, { w: 1, kind: "fixed", door: true }, { w: 1, kind: "slideL", door: true }] },
      { name: "Panoramic wall", note: "Full-height panels up to 3000mm wide each.", panels: [{ w: 1, kind: "fixed", door: true }, { w: 1, kind: "slideL", door: true }, { w: 1, kind: "slideR", door: true }, { w: 1, kind: "fixed", door: true }] },
    ],
    offers: "Doors",
    stats: [
      { value: "80", unit: "mm", label: "Frame face · concealed", icon: "width" },
      { value: "24–40", unit: "mm", label: "Glass thickness", icon: "glass" },
      { value: "6000 × 3000", unit: "mm", label: "Sash — max (H × W)", icon: "size" },
      { value: "2000", unit: "Pa", label: "Wind load resistance", icon: "wind" },
    ],
  },
  "graf-45": {
    family: "Sliding",
    familyHref: "/sliding/",
    series: "Graf series",
    overviewEyebrow: "Sliding Graf 45 doors overview",
    headline: ["The pinnacle of", "architectural ambition."],
    overview: [
      "Designed for expansive openings, Graf 45 pairs heavy-duty aluminium profiles with large glass panels and a precision sliding mechanism, for effortless operation and a minimalist aesthetic.",
      "The frame face is 25mm wide, with an 85mm sash face and a 20mm interlock, and the minimum wall thickness is 1.6mm. Sashes run from 2400 × 1200mm to 4200 × 1800mm (H × W), up to 400kg. It takes 8–32mm glass and is designed for 2000 Pa wind load.",
      "Available in a wide range of anodised, powder-coated and metallic finishes, with multi-point locking.",
    ],
    system: "Heavy-duty profiles and large glass panels for the grandest residential and commercial openings.",
    madeFor: "Luxury homes, modern villas and high-end commercial spaces requiring expansive openings.",
    typologies: [
      { name: "Two-panel", note: "One fixed, one sliding panel.", panels: [{ w: 1, kind: "fixed" }, { w: 1, kind: "slideL" }] },
      { name: "Three-panel", note: "A sliding sash between two fixed panels.", panels: [{ w: 1, kind: "fixed" }, { w: 1, kind: "slideL" }, { w: 1, kind: "fixed" }] },
      { name: "Four-panel", note: "Two sliding sashes meeting in the middle.", panels: [{ w: 1, kind: "fixed" }, { w: 1, kind: "slideR" }, { w: 1, kind: "slideL" }, { w: 1, kind: "fixed" }] },
      { name: "Sliding door", note: "Full-height sashes up to 4200 × 1800mm.", panels: [{ w: 1, kind: "fixed", door: true }, { w: 1, kind: "slideL", door: true }, { w: 1, kind: "slideL", door: true }] },
    ],
    offers: "Doors",
    stats: [
      { value: "25", unit: "mm", label: "Frame face width", icon: "width" },
      { value: "8–32", unit: "mm", label: "Glass thickness", icon: "glass" },
      { value: "4200 × 1800", unit: "mm", label: "Sash — max (H × W)", icon: "size" },
      { value: "2000", unit: "Pa", label: "Wind load resistance", icon: "wind" },
    ],
  },
};
