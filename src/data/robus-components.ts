/* ==========================================================================
   Robus 40 — "Inside the frame" showcase.

   Source: Robus40_Website_Transparent_Components_11.blend.
   The photos are path-traced stills made by tools/render_robus40.py + tools/compose_robus40.mjs into
   /public/media/robus40; their positions are in robus40-layout.json.
   Names and one-line descriptions come from the Prominance "Engineered Heroes" brochure graphic.
   The three selling points under each describe what that kind of part does; the Robus 40 facts in them
   (multi-point locking, moulded corner and centre-seal gaskets) are as listed in products.ts, and the cycle
   test is the figure used across the site. Add no test figures or material grades without a source.
   ========================================================================== */

export interface RobusComponent {
  /** names the part's images and its entry in robus40-layout.json */
  id: string;
  name: string;
  kicker: string;
  /** one-line description, as in the brochure */
  description: string;
  /** selling points shown under the description */
  features: { title: string; text: string }[];
}

export const robusComponents: RobusComponent[] = [
  {
    id: "stay",
    name: "Easy clean friction stay",
    kicker: "Openable sash",
    description: "Smooth and effortless operation.",
    features: [
      { title: "Easier cleaning", text: "Moves the sash clear of the frame, so you can reach the outer glass from indoors." },
      { title: "Stays where you set it", text: "Friction holds the open sash in position, so you choose how much air comes in." },
      { title: "Neatly concealed", text: "Sits between sash and frame, out of sight once the window is shut." },
    ],
  },
  {
    id: "valve",
    name: "Ball non-return valve",
    kicker: "Drainage",
    description: "Blocks wind and insects from coming in, lets collected water flow out.",
    features: [
      { title: "One-way drainage", text: "Gives water that collects in the frame a way out, not a way back in." },
      { title: "Wind and insect barrier", text: "The ball closes the opening against gusts and small insects." },
      { title: "Works on its own", text: "A free-moving ball does the job, with nothing to switch on or adjust." },
    ],
  },
  {
    id: "handle",
    name: "Handles / locks",
    kicker: "Touch point",
    description: "Robust quality security with single / multi-point locking systems.",
    features: [
      { title: "Multi-point locking", text: "One turn of the handle can secure the sash at several points around the frame." },
      { title: "Cycle tested", text: "Hardware is tested up to 1,00,000 cycles for smooth, reliable operation." },
      { title: "A closer seal", text: "Holding the sash at more than one point helps press it evenly onto the gaskets." },
    ],
  },
  {
    id: "receiver",
    name: "Locking receiver",
    kicker: "Frame side",
    description: "Ensures security and peace of mind.",
    features: [
      { title: "Firm engagement", text: "Gives the locking point on the sash a solid seat in the frame." },
      { title: "Snug closing", text: "Helps draw the sash tight against the frame as you turn the handle." },
      { title: "Hidden when shut", text: "The closed sash covers it, so the frame keeps its clean lines." },
    ],
  },
  {
    id: "alignment",
    name: "Corner alignment",
    kicker: "Fabrication",
    description: "Aligns frame, supports corners, boosts stability and strength.",
    features: [
      { title: "Flush joints", text: "Keeps the two cut faces level where they meet at each corner." },
      { title: "Crisp finish", text: "Helps the mitre close neatly, for a clean corner line." },
      { title: "Holds its shape", text: "Supports the corner so that frame and sash stay square." },
    ],
  },
  {
    id: "raiser",
    name: "Frame & sash raiser",
    kicker: "Fit",
    description: "Exact fit, stable grip to avoid sagging over time.",
    features: [
      { title: "Guided closing", text: "Lifts the sash into line as it meets the frame." },
      { title: "Shared load", text: "Helps carry the closed sash, easing the strain on the hinge side." },
      { title: "Lasting fit", text: "Helps the window keep closing cleanly through years of use." },
    ],
  },
  {
    id: "cleats",
    name: "Corner cleats",
    kicker: "Fabrication",
    description: "Enhances the overall durability and structural integrity.",
    features: [
      { title: "Locked corners", text: "Sits inside the profiles and ties the two sides of each corner together." },
      { title: "Strength within", text: "The reinforcement stays inside, leaving the outside of the corner clean." },
      { title: "Rigid frame", text: "Firm corners help the frame carry the glass and resist twisting." },
    ],
  },
  {
    id: "safety",
    name: "Safety catch",
    kicker: "Ventilation, with a limit",
    description: "Secures the sash to prevent accidental falls if loose.",
    features: [
      { title: "Backup restraint", text: "Gives the sash a second hold, in addition to its hinges." },
      { title: "Added reassurance", text: "Extra peace of mind, especially for windows on upper floors." },
      { title: "Out of the way", text: "Tucks into the gap between sash and frame, hidden when closed." },
    ],
  },
  {
    id: "gasket",
    name: "Gaskets",
    kicker: "Weather seal",
    description: "Seals tightly, keeping the outer environment out.",
    features: [
      { title: "Moulded corners", text: "Injection-moulded corner gaskets give a continuous seal where the profiles meet." },
      { title: "Centre seal", text: "A seal between sash and frame adds a further barrier and improves insulation." },
      { title: "Calmer interiors", text: "A tight seal helps keep out rain, dust and draughts." },
    ],
  },
];
