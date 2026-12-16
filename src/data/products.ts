// Specifications follow the printed brochure (pages 14-24), one set for each window, door or fold & slide it lists.
// ROBUS 30 is not in the brochure: its figures are from uniframe.com (Sep 2026 audit).
// Do not change a figure without checking it against those sources.
import type { ImageMetadata } from "astro";
import { images } from "../assets/images";

export interface SpecRow {
  label: string;
  value: string;
}

export type VariantKey = "window" | "door" | "fold-slide";
export type Range = "sliding" | "casement" | "fold";

/** one product as the brochure lists it: a series' window, door or fold & slide */
export interface Variant {
  key: VariantKey;
  /** which list on the Products page it belongs to */
  range: Range;
  name: string;
  /** the table's heading on the series page */
  label: string;
  headline: string;
  image: ImageMetadata;
  imageAlt: string;
  frame: SpecRow[];
  glazing: SpecRow[];
  sash: SpecRow[];
  performance: SpecRow[];
  /** how the brochure words the performance figures */
  rated?: "Designed for" | "Tested for";
  hardware: string[];
}

interface Series {
  slug: string;
  family: "sliding" | "casement";
  name: string; // e.g. "GRAF 45"
  fullTitle: string;
  category: string; // short type label
  headline: string;
  description: string;
  heroImage: ImageMetadata;
  cardImage: ImageMetadata;
  /** what the photograph shows; without it the alt text names the system */
  imageAlt?: string;
  variants: Variant[];
  applications: string;
}

/** a series, with its first variant's tables to hand for cards and "continue exploring" */
export interface Product extends Series {
  frame: SpecRow[];
  glazing: SpecRow[];
  sash: SpecRow[];
  performance: SpecRow[];
}

const rows = (list: [string, string][]): SpecRow[] => list.map(([label, value]) => ({ label, value }));

const perf = (wind: string, air: string, water: string) =>
  rows([
    ["Wind load resistance", wind],
    ["Air permeability", air],
    ["Water tightness", water],
  ]);

const hw = (locking: string, ...more: string[]) => ["Aluminium & stainless steel", locking, ...more];

const allProducts: Series[] = [
  {
    slug: "graf-26",
    family: "sliding",
    name: "GRAF 26",
    fullTitle: "Graf 26 Sliding Door & Windows",
    category: "Sliding System",
    headline: "Minimal design meeting modern functionality.",
    description:
      "Slender aluminium profiles and clean lines for contemporary architectural styles — built for smooth operation, superior thermal insulation and weather protection in residential and commercial settings.",
    heroImage: images.heroGraf26,
    cardImage: images.cardGraf26,
    imageAlt: "A stone villa pavilion with slim dark aluminium sliding doors, one panel open, beside a still pool at golden hour.",
    variants: [
      {
        key: "window",
        range: "sliding",
        name: "Graf 26 Sliding Window",
        label: "Sliding window",
        headline: "A slim two-track window with a 53mm sash.",
        image: images.varGraf26Window,
        imageAlt: "A slim black two-sash sliding window above a kitchen counter, looking onto a garden.",
        frame: rows([
          ["Frame face width", "44mm"],
          ["Frame depth", "48mm / 74mm / 84mm"],
          ["Sash face width", "53mm"],
          ["Sash depth", "26mm"],
          ["Interlock face width", "32mm"],
          ["Wall thickness", "Min. 1.2mm"],
        ]),
        glazing: rows([
          ["Glass thickness", "5–8mm"],
        ]),
        sash: rows([
          ["Sash min (H × W)", "600 × 500mm"],
          ["Sash max (H × W)", "1500 × 800mm"],
          ["Max sash weight", "30kg"],
          ["Concealed", "No"],
        ]),
        performance: perf("1500 Pa", "300 Pa", "200 Pa"),
        rated: "Designed for",
        hardware: hw("Single locking"),
      },
      {
        key: "door",
        range: "sliding",
        name: "Graf 26 Sliding Door",
        label: "Sliding door",
        headline: "Full-height sliding doors with multi-point locking.",
        image: images.cardGraf26,
        imageAlt: "A stone villa pavilion with slim dark aluminium sliding doors, one panel open, beside a still pool at golden hour.",
        frame: rows([
          ["Frame face width", "44mm"],
          ["Frame depth", "48mm / 74mm / 84mm"],
          ["Sash face width", "63mm"],
          ["Sash depth", "26mm"],
          ["Interlock face width", "32mm"],
          ["Wall thickness", "Min. 1.2mm"],
        ]),
        glazing: rows([
          ["Glass thickness", "5–8mm"],
        ]),
        sash: rows([
          ["Sash min (H × W)", "600 × 500mm"],
          ["Sash max (H × W)", "2100 × 1000mm"],
          ["Max sash weight", "50kg"],
          ["Concealed", "No"],
        ]),
        performance: perf("1500 Pa", "300 Pa", "200 Pa"),
        rated: "Designed for",
        hardware: hw("Multi-point locking"),
      },
    ],
    applications: "Residential and commercial openings requiring a slender, minimal sightline.",
  },
  {
    slug: "graf-32",
    family: "sliding",
    name: "GRAF 32",
    fullTitle: "Graf 32 Sliding Doors and Windows",
    category: "Sliding System",
    headline: "The art of strength and grace.",
    description:
      "A sliding system with a concealed inner sash and a slim 20mm interlock, tested for 5500 Pa wind load, for windows and for doors up to 3 metres high.",
    heroImage: images.heroGraf32,
    cardImage: images.cardGraf32,
    imageAlt: "A double-height living room with oversized sliding glass drawn open to an infinity pool and misty hills at dusk.",
    variants: [
      {
        key: "window",
        range: "sliding",
        name: "Graf 32 Sliding Window",
        label: "Sliding window",
        headline: "A concealed-sash window tested for 5500 Pa.",
        image: images.varGraf32Window,
        imageAlt: "A wide dark-framed sliding window with slim interlocks above a low sill in a bedroom.",
        frame: rows([
          ["Frame face width", "44mm"],
          ["Frame depth", "83.5mm / 131mm"],
          ["Sash face width", "55mm"],
          ["Sash depth", "32mm"],
          ["Interlock face width", "20mm"],
          ["Wall thickness", "Min. 1.6mm"],
        ]),
        glazing: rows([
          ["Glass thickness", "5–24mm"],
        ]),
        sash: rows([
          ["Sash min (H × W)", "650 × 500mm"],
          ["Sash max (H × W)", "1800 × 1200mm"],
          ["Max sash weight", "80kg"],
          ["Concealed", "Yes (inside)"],
        ]),
        performance: perf("5500 Pa", "600 Pa", "300 Pa"),
        rated: "Tested for",
        hardware: hw("Single or multi-point locking"),
      },
      {
        key: "door",
        range: "sliding",
        name: "Graf 32 Sliding Door",
        label: "Sliding door",
        headline: "Doors up to 3 metres high, tested for 5500 Pa.",
        image: images.cardGraf32,
        imageAlt: "A double-height living room with oversized sliding glass drawn open to an infinity pool and misty hills at dusk.",
        frame: rows([
          ["Frame face width", "44mm"],
          ["Frame depth", "83.5mm / 131mm"],
          ["Sash face width", "65mm"],
          ["Sash depth", "32mm"],
          ["Interlock face width", "20mm"],
          ["Wall thickness", "Min. 1.6mm"],
        ]),
        glazing: rows([
          ["Glass thickness", "5–24mm"],
        ]),
        sash: rows([
          ["Sash min (H × W)", "1200 × 800mm"],
          ["Sash max (H × W)", "3000 × 1200mm"],
          ["Max sash weight", "110kg"],
          ["Concealed", "Yes (inside)"],
        ]),
        performance: perf("5500 Pa", "600 Pa", "300 Pa"),
        rated: "Tested for",
        hardware: hw("Multi-point locking"),
      },
    ],
    applications: "Large openings in homes and commercial spaces that face strong wind and rain.",
  },
  {
    slug: "graf-45",
    family: "sliding",
    name: "GRAF 45",
    fullTitle: "Graf 45 Sliding Door",
    category: "Sliding System",
    headline: "The pinnacle of architectural ambition.",
    description:
      "Designed for expansive openings, Graf 45 pairs heavy-duty aluminium profiles with large glass panels and a precision sliding mechanism for effortless operation and a minimalist aesthetic.",
    heroImage: images.heroGraf45,
    cardImage: images.cardGraf45,
    imageAlt: "A garden elevation at dusk with tall slim-framed sliding glass opening onto a warmly lit dining room.",
    variants: [
      {
        key: "door",
        range: "sliding",
        name: "Graf 45 Sliding Door",
        label: "Sliding door",
        headline: "Sashes up to 4.2 metres high with a 25mm frame face.",
        image: images.cardGraf45,
        imageAlt: "A garden elevation at dusk with tall slim-framed sliding glass opening onto a warmly lit dining room.",
        frame: rows([
          ["Frame face width", "25mm"],
          ["Frame depth", "132mm / 195mm"],
          ["Sash face width", "85mm"],
          ["Sash depth", "45mm"],
          ["Interlock face width", "20mm"],
          ["Wall thickness", "Min. 1.6mm"],
        ]),
        glazing: rows([
          ["Glass thickness", "8–32mm"],
        ]),
        sash: rows([
          ["Sash min (H × W)", "2400 × 1200mm"],
          ["Sash max (H × W)", "4200 × 1800mm"],
          ["Max sash weight", "400kg"],
          ["Concealed", "Yes"],
        ]),
        performance: perf("2000 Pa", "300 Pa", "200 Pa"),
        rated: "Designed for",
        hardware: hw("Multi-point locking"),
      },
    ],
    applications: "Luxury homes, modern villas and high-end commercial spaces requiring expansive openings.",
  },
  {
    slug: "graf-73",
    family: "sliding",
    name: "GRAF 73",
    fullTitle: "Graf 73 PD Slimline Panoramic Sliding Series",
    category: "Panoramic Sliding",
    headline: "All-around concealed, built for the panoramic view.",
    description:
      "Our largest-format sliding series — concealed on every side and rated for oversized glass, so the frame recedes entirely and the landscape takes over.",
    heroImage: images.heroGraf73,
    cardImage: images.cardGraf73,
    imageAlt: "A floor-to-ceiling concealed-frame sliding wall looking over misty tea slopes and blue mountains at sunrise.",
    variants: [
      {
        key: "door",
        range: "sliding",
        name: "Graf 73 PD Slimline Sliding Door",
        label: "Sliding door",
        headline: "All-around concealed, up to 6 metres high.",
        image: images.cardGraf73,
        imageAlt: "A floor-to-ceiling concealed-frame sliding wall looking over misty tea slopes and blue mountains at sunrise.",
        frame: rows([
          ["Frame face width", "80mm (concealed)"],
          ["Frame depth", "188mm (2T)"],
          ["Sash face width", "25mm"],
          ["Sash depth", "73mm"],
          ["Interlock face width", "16mm / 25mm"],
          ["Wall thickness", "Min. 2.5mm"],
          ["Depth below FFL: gutter", "106mm"],
          ["Top", "108mm"],
          ["Bottom", "98mm"],
          ["Left and right", "75mm"],
        ]),
        glazing: rows([
          ["Glass thickness", "24–40mm"],
          ["Threshold finish", "Marble & metallic"],
        ]),
        sash: rows([
          ["Sash max (H × W)", "6000 × 3000mm"],
          ["Max sash weight", "800kg"],
          ["Concealed", "Yes (all around)"],
        ]),
        performance: perf("2000 Pa", "450 Pa", "450 Pa"),
        rated: "Designed for",
        hardware: hw("Multi-point locking"),
      },
    ],
    applications: "Panoramic, floor-to-ceiling openings across villas and premium developments.",
  },
  {
    slug: "livio",
    family: "casement",
    name: "LIVIO",
    fullTitle: "Livio Minimal Casement Window",
    category: "Casement System",
    headline: "Only the frame face is visible externally.",
    description:
      "A concealed-sash casement window built for a seamless external aesthetic, with multi-point locking, glazing up to 24mm and sash heights up to 2.4 metres.",
    heroImage: images.heroLivio,
    cardImage: images.cardLivio,
    imageAlt: "A bay of slim black casement windows with two sashes open above a linen window seat and a rain-washed garden.",
    variants: [
      {
        key: "window",
        range: "casement",
        name: "Livio Minimal Casement Window",
        label: "Casement window",
        headline: "Only the frame face is visible externally.",
        image: images.cardLivio,
        imageAlt: "A bay of slim black casement windows with two sashes open above a linen window seat and a rain-washed garden.",
        frame: rows([
          ["Frame face width", "54mm"],
          ["Frame depth", "67mm"],
          ["Sash face width", "52mm"],
          ["Sash depth", "68mm"],
          ["Wall thickness", "Min. 1.5mm"],
        ]),
        glazing: rows([
          ["Glass thickness", "5–24mm"],
        ]),
        sash: rows([
          ["Sash min (H × W)", "800 × 550mm"],
          ["Sash max (H × W)", "2400 × 1000mm"],
          ["Max sash weight", "60kg"],
          ["Concealed", "Yes (inside)"],
        ]),
        performance: perf("2000 Pa", "600 Pa", "450 Pa"),
        rated: "Designed for",
        hardware: hw("Multi-point locking"),
      },
    ],
    applications: "Bay-window configurations with panoramic views, cross-ventilation and extended sills.",
  },
  {
    slug: "robus-30",
    family: "casement",
    name: "ROBUS 30",
    fullTitle: "Robus 30 Aluminium Casement Windows",
    category: "Casement System",
    headline: "A perfect union of minimalist design and robust performance.",
    description:
      "Slim sightlines that maximise natural light while holding structural integrity — suited to contemporary homes and commercial projects built around clean, linear aesthetics.",
    heroImage: images.heroRobus30,
    cardImage: images.cardRobus30,
    imageAlt: "A bedroom with three tall slender casement windows, the middle one open to palms and still water.",
    variants: [
      {
        key: "window",
        range: "casement",
        name: "Robus 30 Casement Window",
        label: "Casement window",
        headline: "Slim sightlines, more daylight.",
        image: images.cardRobus30,
        imageAlt: "A bedroom with three tall slender casement windows, the middle one open to palms and still water.",
        frame: rows([
          ["Frame face width", "44mm"],
          ["Frame depth", "48mm / 74mm / 84mm"],
          ["Sash face width", "53mm"],
          ["Sash depth", "26mm"],
          ["Interlock face width", "32mm"],
          ["Wall thickness", "Min. 1.2mm"],
        ]),
        glazing: rows([
          ["Glass thickness", "5–8mm"],
        ]),
        sash: rows([
          ["Sash — min", "600 × 500mm"],
          ["Sash — max", "1500 × 800mm"],
          ["Max sash weight", "30kg (non-concealed)"],
        ]),
        performance: perf("1500 Pa", "300 Pa", "200 Pa"),
        hardware: hw("Single locking", "Multi-point options"),
      },
    ],
    applications: "Fixed, in/out opening, top-hung and combined typologies.",
  },
  {
    slug: "robus-40",
    family: "casement",
    name: "ROBUS 40",
    fullTitle: "Robus 40 Aluminium Casement Windows & Doors",
    category: "Casement System",
    headline: "A solid design for windows and doors up to 2.7 metres.",
    description:
      "A sturdy casement platform with a 40mm frame depth, glazing up to 28mm on doors, and injection-moulded corner and centre-seal gaskets for improved insulation. Offered as casement windows, casement doors and a fold & slide door.",
    heroImage: images.heroRobus40,
    cardImage: images.cardRobus40,
    imageAlt: "A living room with a dark aluminium fold and slide door folded back to a stone courtyard with an olive tree.",
    variants: [
      {
        key: "window",
        range: "casement",
        name: "Robus 40 Casement Window",
        label: "Casement window",
        headline: "A concealed-sash window with multi-point locking.",
        image: images.varRobus40Window,
        imageAlt: "A tall black casement window swung open beside a fixed pane, with greenery outside.",
        frame: rows([
          ["Frame face width", "48.5mm"],
          ["Frame depth", "40mm"],
          ["Sash face width", "84mm / 70.5mm (TT)"],
          ["Sash depth", "48mm"],
          ["Wall thickness", "1.5mm"],
        ]),
        glazing: rows([
          ["Glass thickness", "5–24mm"],
        ]),
        sash: rows([
          ["Sash min (H × W)", "800 × 600mm"],
          ["Sash max (H × W)", "1800 × 900mm"],
          ["Max sash weight", "60kg"],
          ["Concealed", "Yes"],
        ]),
        performance: perf("2000 Pa", "450 Pa", "450 Pa"),
        rated: "Designed for",
        hardware: hw("Multi-point locking"),
      },
      {
        key: "door",
        range: "casement",
        name: "Robus 40 Casement Door",
        label: "Casement door",
        headline: "Hinged doors up to 2.7 metres high.",
        image: images.varRobus40Door,
        imageAlt: "A full-height black casement door standing half open onto a garden patio.",
        frame: rows([
          ["Frame face width", "65mm"],
          ["Frame depth", "40mm"],
          ["Sash face width", "96mm"],
          ["Sash depth", "48mm"],
          ["Wall thickness", "Min. 1.6mm"],
        ]),
        glazing: rows([
          ["Glass thickness", "5–28mm"],
        ]),
        sash: rows([
          ["Sash min (H × W)", "1800 × 750mm"],
          ["Sash max (H × W)", "2700 × 1000mm"],
          ["Max sash weight", "110kg"],
          ["Concealed", "Yes (inside)"],
        ]),
        performance: perf("2000 Pa", "600 Pa", "450 Pa"),
        rated: "Designed for",
        hardware: hw("Multi-point locking", "Add-ons: concealed overhead closer, low threshold, biometric lock, pleated mesh"),
      },
      {
        key: "fold-slide",
        range: "fold",
        name: "Robus 40 Fold & Slide Door",
        label: "Fold & slide door",
        headline: "Leaves fold back to open the room completely.",
        image: images.cardRobus40,
        imageAlt: "A living room with a dark aluminium fold and slide door folded back to a stone courtyard with an olive tree.",
        frame: rows([
          ["Frame face width", "65mm"],
          ["Frame depth", "40mm / 140mm (low threshold)"],
          ["Sash face width", "96mm / 197mm (folding sash)"],
          ["Sash depth", "48mm"],
          ["Wall thickness", "Min. 1.5mm"],
        ]),
        glazing: rows([
          ["Glass thickness", "6–28mm"],
        ]),
        sash: rows([
          ["Sash min (H × W)", "1800 × 600mm"],
          ["Sash max (H × W)", "2700 × 900mm"],
          ["Max sash weight", "80kg"],
          ["Concealed", "Yes (one side)"],
        ]),
        performance: perf("2000 Pa", "600 Pa", "300 Pa"),
        rated: "Designed for",
        hardware: hw("Multi-point locking"),
      },
    ],
    applications: "Windows, doors and fold & slide systems for openings up to 2.7 metres.",
  },
];

/** Systems kept in the data but not shown anywhere on the site for now (no page, card, project or readout). Remove a slug to bring it back. */
export const hiddenSlugs: string[] = [];

export const products: Product[] = allProducts
  .filter((p) => !hiddenSlugs.includes(p.slug))
  .map((p) => {
    const { frame, glazing, sash, performance } = p.variants[0];
    return { ...p, frame, glazing, sash, performance };
  });

export interface Listing {
  product: Product;
  variant: Variant;
}

/** every window and door of one range, in the order the brochure lists them */
export function listing(...ranges: Range[]): Listing[] {
  return ranges.flatMap((range) =>
    products.flatMap((product) => product.variants.filter((v) => v.range === range).map((variant) => ({ product, variant })))
  );
}

export const productFamilies = {
  sliding: {
    name: "Sliding",
    href: "/sliding/",
    description: "Panoramic openings engineered to disappear — from slender residential frames to all-around concealed panoramic glazing.",
  },
  casement: {
    name: "Casement",
    href: "/casement/",
    description: "Precision-hinged systems built for airtight seals, concealed hardware and uncompromising sightlines.",
  },
} as const;

export function getProduct(slug: string) {
  return products.find((p) => p.slug === slug);
}

export function relatedProducts(slug: string, count = 3) {
  const current = getProduct(slug);
  if (!current) return [];
  const sameFamily = products.filter((p) => p.slug !== slug && p.family === current.family);
  const rest = products.filter((p) => p.slug !== slug && p.family !== current.family);
  return [...sameFamily, ...rest].slice(0, count);
}
