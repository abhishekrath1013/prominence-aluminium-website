// Products from the printed brochure that sit beside the window systems: corner and bay configurations (page 25),
// premium add-ons (page 26), the choices of mesh, handle and glass (page 33) and the Alumination wood finishes (page 29).
// The words follow the brochure; the pictures are generated (see assets/inner/extras/CREDITS.md), never cut from it.
import type { ImageMetadata } from "astro";
import { images } from "../assets/images";

export interface Extra {
  slug: string;
  name: string;
  eyebrow: string;
  description: string;
  points?: string[];
  image: ImageMetadata;
  /** what the picture shows */
  imageAlt: string;
}

export const cornerAndBay: Extra[] = [
  {
    slug: "corner-fixed",
    name: "Graf 32 Corner Fixed",
    eyebrow: "Corner · Glass-to-glass joint",
    description: "Two fixed panes meet glass to glass at the corner, so the view carries round it with no post in the way.",
    image: images.cornerFixed,
    imageAlt: "A room corner glazed with two fixed panes meeting glass to glass, looking onto a garden.",
  },
  {
    slug: "corner-slider",
    name: "Graf 32 Corner Slider",
    eyebrow: "Corner · Sliding",
    description: "Sliding doors on two sides of a corner that open it completely, joining the room to the outdoors.",
    points: ["Smooth 90° sliding with no mullion break", "Multi-point locking for safety and stability", "Resists heavy rain and wind"],
    image: images.cornerSlider,
    imageAlt: "A house corner with sliding doors drawn back on both sides, the living room open to a timber deck.",
  },
  {
    slug: "casement-bay",
    name: "Casement Bay Window",
    eyebrow: "Casement · Bay",
    description: "An angled bay with opening sashes, for a wider outdoor view and better cross-ventilation.",
    points: ["Fits angles from 90° to 225°", "Insulation that seals in calm and comfort", "Extended sill for storage, a seat or plants"],
    image: images.bayCasement,
    imageAlt: "A casement bay window with both side sashes open above a cushioned window seat.",
  },
  {
    slug: "slider-bay",
    name: "Sliding Bay Window",
    eyebrow: "Sliding · Bay",
    description: "The wide view of a bay with sashes that slide, so nothing swings into the room or out of it.",
    points: ["Panoramic outlook on three sides", "Operable panels for cross-ventilation", "Extended sill for storage, a seat or plants"],
    image: images.baySlider,
    imageAlt: "A three-sided bay of black sliding windows above a low ledge with a ceramic vase.",
  },
];

export const combinationSystem: Extra = {
  slug: "combination",
  name: "Combination Systems",
  eyebrow: "Sliding + casement",
  description: "Sliding and casement units made to work as one opening, or joined at any angle.",
  points: ["Graf 26 sliding with Robus 40 casement", "Graf 32 sliding with Robus 40 casement", "Any-angle windows and corner sliders"],
  image: images.combination,
  imageAlt: "A wide opening with sliding glass doors beside a side-hung casement window in one black frame.",
};

export const premiumAddOns: Extra[] = [
  {
    slug: "architrave",
    name: "Architrave & LED Lights",
    eyebrow: "Add-on",
    description:
      "A trim that frames the opening and protects it from damage and water seepage, with optional LED lighting to match your taste.",
    image: images.addonArchitrave,
    imageAlt: "A window in a stone wall framed by a dark architrave with a warm light glowing behind it.",
  },
  {
    slug: "grills",
    name: "Add-on Grills",
    eyebrow: "Add-on",
    description: "Extra protection with its own anchoring points, kept in line with the frame so the window still looks of a piece.",
    image: images.addonGrills,
    imageAlt: "A wide window fitted with slim horizontal black grill bars.",
  },
  {
    slug: "hand-rail",
    name: "Integrated Hand-Rail",
    eyebrow: "Add-on",
    description: "A glass hand-rail built into the opening, for safety on balconies and upper floors without closing off the view.",
    image: images.addonHandrail,
    imageAlt: "A high-rise sliding door open to the city, with a clear glass hand-rail across the opening.",
  },
  {
    slug: "coupler",
    name: "Coupler",
    eyebrow: "Add-on",
    description: "Coupler profiles join units into larger windows and custom shapes, with the strength to carry them and one consistent look.",
    image: images.addonCoupler,
    imageAlt: "A tall window wall made of several black-framed units joined side by side and one above another.",
  },
];

/** what can be chosen on top, listed in words */
export const fittingChoices = [
  { label: "Mesh", value: "Nylon or stainless steel" },
  { label: "Handles", value: "Flush, pull, sleek, dummy, concealed, bar and lever" },
  { label: "Glass", value: "Single, double, safety and coated" },
];

export const woodFinishes = [
  { name: "Golden Oak", image: images.woodGoldenOak },
  { name: "Oregon Pine Natur", image: images.woodOregonPine },
  { name: "Mahogany", image: images.woodMahogany },
  { name: "Black Cherry", image: images.woodBlackCherry },
  { name: "Sheffield Oak Grey", image: images.woodSheffieldOakGrey },
  { name: "Sipo", image: images.woodSipo },
];
