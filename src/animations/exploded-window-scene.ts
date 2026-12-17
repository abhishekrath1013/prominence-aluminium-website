import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { EXRLoader } from "three/examples/jsm/loaders/EXRLoader.js";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { mergeVertices, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { gsap } from "gsap";
import { FINISH, studio, type Role } from "./part-viewer";
import { glossHandle, paintProfiles } from "./exploded-window-finish";
import { createSpotlight, markable, type Mark } from "./exploded-window-mark";

/* ==========================================================================
   The 3D of "Take the window apart" (the section is src/components/ExplodedWindow.astro, the scroll and the buttons are
   exploded-window.ts; this file only draws).

   The model is tools/export_exploded_window.py's window-exploded.glb: the artist's explode, exported as ONE animation
   clip. We never play it; we set its clock from `progress` (0 = assembled, 1 = fully exploded), so scrolling back
   re-assembles it exactly. Every part is its own mesh, named "<family>__<nnn>" (frame, handle, cleats ...).

   Once exploded, "explore" (0 -> 1) does the last explode: the fittings lift off the frame and spread a little, glow, and
   the frame parts (profiles, glass) turn translucent. The extra movement is added on top of the clip after it has been
   evaluated, so it needs no keyframes. `focus` picks one component and pulls the camera toward it: it turns solid green, is
   drawn in front of everything with a soft green halo (exploded-window-mark.ts), and the rest of the window dims.

   Smoothness: this file owns one draw call per frame, run from gsap's ticker (right after Lenis and the tweens, so scroll,
   tweens and drawing always agree). Nothing is drawn when nothing changed.
   ========================================================================== */

/** the nine components of "Inside the frame", by the family name used in the model */
export const SHOWCASE = ["stay", "valve", "handle", "receiver", "alignment", "raiser", "cleats", "safety", "gasket"] as const;
export type Family = (typeof SHOWCASE)[number];

/** components too small to find by colour alone: each piece gets a locator ring too */
const SMALL = new Set<Family>(["valve", "receiver", "alignment", "raiser", "safety"]);

/** how it looks once explored; tune here */
const LOOK = {
  frameOpacity: 0.6, // profiles while exploring ("a little bit" less than solid)
  frameOpacityFocus: 0.34, // ... and while one component is picked
  glass: 1, // closed, the pane is its own solid glass (see paneGlass), whatever is behind it
  glassOpen: 0.4, // ... and turns see-through as the window comes apart
  glassExplore: 0.2,
  glow: 0.1, // a little emissive on the green (picked or hovered) fitting, so it stays lively
  lift: 0.3, // metres the fittings come toward the viewer
  spread: 0.18, // fittings move this fraction farther from the window's centre
  recede: 0.15, // metres the frame parts move back
  focusZoom: 0.24, // the picked component pulls the camera this fraction closer
  others: 0.6, // how bright the other fittings stay while one component is picked (the background is black, so: opacity)
  yaw0: 0, // the window starts dead square, as in the product photograph ...
  pitch0: 0,
  yaw: -0.3, // ... and ends turned the other way as it explodes, so its depth shows
  pitch: 0.09,
  sway: 0.045, // slow idle turn while exploring
};
const FOV = 24;
const GLOW_COLOUR = 0x6fd674; // the site's green
/** the fittings once explored wait in grey; the picked one turns Prominence green (#429B46, the site's green); a hovered one
    previews that green, and a hovered picked one goes dark green */
const GREY = new THREE.Color("#9fa1a6");
const GREEN = new THREE.Color("#429b46");
const GREEN_DARK = new THREE.Color("#1c5a22");
/** the highlight itself, as it reaches the screen: the site's green lifted so it carries on black */
const MARK = new THREE.Color().setStyle("#4cc652", THREE.LinearSRGBColorSpace); // kept as written: used after the colour conversion
const MARK_DEEP = new THREE.Color().setStyle("#2f9438", THREE.LinearSRGBColorSpace);
/** a faint light of their own (linear) for the black seals and fittings once they are loose, or they vanish into the black */
const LOOSE_FLOOR = new THREE.Color(0.026, 0.029, 0.034);

export interface ExplodedScene {
  /** 0 assembled -> 1 exploded. Smoothed here, so it can be set from a jumpy scroll */
  setProgress(p: number): void;
  /** 0 -> 1: the last explode (fittings lift and glow, frame turns translucent). The caller tweens it */
  setExplore(e: number): void;
  /** one component, or null. Smoothed here */
  setFocus(id: Family | null): void;
  /** only draw while the section is on screen */
  setActive(on: boolean): void;
  /** turn the window by a drag, in radians */
  rotateBy(dx: number, dy: number): void;
  /** back to the starting angle, by the short way round (after any number of turns) */
  resetTurn(): void;
  /** ease a pinched-in view back to the whole picture */
  resetZoom(): void;
  /** told when the view becomes zoomed in by a pinch, and when it no longer is */
  onZoom(cb: (zoomed: boolean) => void): void;
  /** a component hovered from outside the canvas (the list), or null */
  setHover(id: Family | null): void;
  /** what is under the pointer (component hover / click), or null */
  onHover(cb: (id: Family | null, x: number, y: number) => void): void;
  onPick(cb: (id: Family | null) => void): void;
  readonly canvas: HTMLCanvasElement;
}

interface Part {
  mesh: THREE.Mesh;
  /** carries the explore move, so it never fights the clip, which owns the mesh's own transform */
  holder: THREE.Group;
  fam: string;
  role: Role;
  mat: THREE.MeshPhysicalMaterial;
  base: { color: THREE.Color; metalness: number; roughness: number; env: number };
  /** the highlight and dimming of a fitting (the frame and the glass have none) */
  mark: Mark | null;
  /** where the explore move takes it, in its parent's own units */
  delta: THREE.Vector3;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
/** frame-rate independent approach of `cur` to `target` */
const damp = (cur: number, target: number, rate: number, dt: number) => (Math.abs(target - cur) < 1e-4 ? target : cur + (target - cur) * (1 - Math.exp(-rate * dt)));

/**
 * What differs here from the finishes of "Inside the frame". The profiles are not in this list: they are painted, see
 * exploded-window-finish.ts. The handle and the seals are black, and the glass is painted too (paneGlass).
 */
const COAT = { color: "#07090b", metalness: 0.05, roughness: 0.55, clearcoat: 0, ccr: 0.4, env: 0.03, specular: 0.022 };
const OWN: Partial<Record<Role, Partial<(typeof FINISH)[Role]> & { env?: number; specular?: number; ccr?: number }>> = {
  powder: COAT,
  plastic: { ...COAT, roughness: 0.6, specular: 0.5 },
  rubber: { color: "#000000", env: 0, specular: 0 },
  /* the bare metal fittings: bright and crisp against the dark, once they come out of the frame */
  alu: { env: 1.8 },
  steel: { env: 1.8 },
  black: { env: 1.5 },
  glass: { color: "#000000", roughness: 0.03, env: 0, specular: 0 },
};

/**
 * An extrusion is made of flat faces at 0, 45 and 90 degrees, but the artist's mesh has tiny facets a few degrees off their
 * plane, which catch the light as scratchy streaks on a glossy coat. Any face within `maxDeg` of one of the 26 clean directions
 * (the axes and their 45-degree mixes) gets exactly that normal: flat faces come out perfectly flat, like machined metal. The
 * faces further off are the real fillets and keep their smooth normals.
 */
function snapNormals(geo: THREE.BufferGeometry, maxDeg = 26) {
  const dirs: THREE.Vector3[] = [];
  for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const c of [-1, 0, 1]) if (a || b || c) dirs.push(new THREE.Vector3(a, b, c).normalize());
  const pos = geo.attributes.position;
  const nor = geo.attributes.normal;
  const cos = Math.cos(THREE.MathUtils.degToRad(maxDeg));
  const A = new THREE.Vector3();
  const B = new THREE.Vector3();
  const C = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i + 2 < pos.count; i += 3) {
    A.fromBufferAttribute(pos, i);
    B.fromBufferAttribute(pos, i + 1);
    C.fromBufferAttribute(pos, i + 2);
    n.crossVectors(B.sub(A), C.sub(A));
    if (n.lengthSq() < 1e-18) continue;
    n.normalize();
    let best: THREE.Vector3 | null = null;
    let bd = cos;
    for (const d of dirs) {
      const dd = Math.abs(n.dot(d));
      if (dd > bd) (bd = dd), (best = d);
    }
    if (!best) continue;
    const sgn = n.dot(best) < 0 ? -1 : 1;
    for (let k = 0; k < 3; k++) nor.setXYZ(i + k, best.x * sgn, best.y * sgn, best.z * sgn);
  }
  nor.needsUpdate = true;
  return geo;
}

/**
 * One very large, very soft light panel above and in front of the product, as in a product-shot studio. It exists only in the
 * reflections (it lights nothing): brightest at the top and fading to black toward the floor, with soft sides, so every flat
 * face of the metal carries a long, smooth gradient instead of one flat tone, and the edges still pick up crisp lines.
 */
function addSoftbox(room: THREE.Scene) {
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 256;
  const c = cv.getContext("2d")!;
  const v = c.createLinearGradient(0, 0, 0, 256);
  v.addColorStop(0, "#ffffff");
  v.addColorStop(0.5, "#b4b4b4");
  v.addColorStop(0.85, "#2c2c2c");
  v.addColorStop(1, "#000000");
  c.fillStyle = v;
  c.fillRect(0, 0, 256, 256);
  c.globalCompositeOperation = "destination-in";
  const h = c.createLinearGradient(0, 0, 256, 0);
  h.addColorStop(0, "rgba(0,0,0,0)");
  h.addColorStop(0.25, "rgba(0,0,0,1)");
  h.addColorStop(0.75, "rgba(0,0,0,1)");
  h.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = h;
  c.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 7.5),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, color: new THREE.Color(1.25, 1.25, 1.3), side: THREE.DoubleSide, toneMapped: false })
  );
  m.position.set(0.3, 1.1, 6.5);
  m.lookAt(0, 0, 0);
  room.add(m);
}

/**
 * The handle's shadow on the sash. The area lights of this rig cannot cast shadows, so it is made once from the handle itself:
 * its triangles are flattened onto the face behind it along the direction of the light from above (the farther a point stands
 * off the face, the farther its shadow falls), then softened. A tighter, fainter copy right under it grounds it on the face.
 * Call with the window assembled and unturned; the plane it returns goes into `parent`.
 */
function handleShadow(parent: THREE.Object3D, handle: THREE.Mesh[], frame: THREE.Mesh[]) {
  /** how far the shadow moves, per metre a point stands off the face: a little to the right, mostly down */
  const FALL = { x: 0.34, y: -0.7 };
  const box = new THREE.Box3();
  for (const m of handle) box.expandByObject(m);
  if (box.isEmpty()) return null;
  /* the face the handle sits on: the front-most frame surface behind it */
  const ray = new THREE.Raycaster();
  const hits: number[] = [];
  for (let i = 1; i < 6; i++)
    for (let j = 1; j < 10; j++) {
      ray.set(new THREE.Vector3(lerp(box.min.x, box.max.x, i / 6), lerp(box.min.y, box.max.y, j / 10), box.max.z + 1), new THREE.Vector3(0, 0, -1));
      const hit = ray.intersectObjects(frame, false)[0];
      if (hit) hits.push(hit.point.z);
    }
  if (!hits.length) return null;
  const face = Math.max(...hits);
  const reach = Math.max(0, box.max.z - face);
  const pad = 0.035;
  const x0 = box.min.x - pad;
  const x1 = box.max.x + reach * FALL.x + pad;
  const y0 = box.min.y + reach * FALL.y - pad;
  const y1 = box.max.y + pad;
  const scale = 768 / (y1 - y0); // pixels per metre
  const W = Math.ceil((x1 - x0) * scale);
  const H = 768;
  const canvas = () => Object.assign(document.createElement("canvas"), { width: W, height: H });
  /** the handle's outline as it lands on the face, `fall` times as far as it stands off it */
  const silhouette = (fall: number) => {
    const cv = canvas();
    const c = cv.getContext("2d")!;
    c.fillStyle = c.strokeStyle = "#000";
    c.lineWidth = 1.5; // closes the hairlines between neighbouring triangles
    const v = new THREE.Vector3();
    for (const m of handle) {
      const pos = m.geometry.attributes.position;
      const index = m.geometry.index;
      const n = index ? index.count : pos.count;
      for (let i = 0; i + 2 < n; i += 3) {
        const pts: [number, number][] = [];
        let front = false;
        for (let k = 0; k < 3; k++) {
          v.fromBufferAttribute(pos, index ? index.getX(i + k) : i + k).applyMatrix4(m.matrixWorld);
          const h = Math.max(0, v.z - face); // what is sunk into the frame casts nothing
          if (h > 0.0005) front = true;
          pts.push([(v.x + h * FALL.x * fall - x0) * scale, (y1 - (v.y + h * FALL.y * fall)) * scale]);
        }
        if (!front) continue;
        c.beginPath();
        c.moveTo(...pts[0]);
        c.lineTo(...pts[1]);
        c.lineTo(...pts[2]);
        c.closePath();
        c.fill();
        c.stroke();
      }
    }
    return cv;
  };
  const out = canvas();
  const c = out.getContext("2d")!;
  /* blur by way of the canvas's own drop shadow (canvas filters are missing in some browsers): draw the shape far off to the
     left and keep only its soft shadow */
  const soft = (shape: HTMLCanvasElement, blur: number, alpha: number) => {
    c.shadowColor = `rgba(0,0,0,${alpha})`;
    c.shadowBlur = blur * scale;
    c.shadowOffsetX = W * 2;
    c.drawImage(shape, -W * 2, 0);
  };
  soft(silhouette(1), 0.013, 0.7); // the cast shadow
  soft(silhouette(0.18), 0.006, 0.5); // contact: close and tight
  /* the origin of the plane is the middle of the canvas */
  const map = new THREE.CanvasTexture(out);
  map.anisotropy = 4;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(x1 - x0, y1 - y0),
    new THREE.MeshBasicMaterial({ map, color: 0x000000, transparent: true, depthWrite: false, toneMapped: false })
  );
  mesh.name = "handle-shadow";
  mesh.renderOrder = 2; // after the frame, which is drawn with the see-through parts
  mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, face + 0.0008);
  parent.updateMatrixWorld(true);
  parent.worldToLocal(mesh.position);
  parent.add(mesh);
  return mesh;
}

const GLASS_VERT = /* glsl */ `
  attribute vec2 face;
  varying vec2 vFace;
  void main() {
    vFace = face;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * Dark glass, painted rather than lit (this rig has nothing in front of the window for real glass to mirror): near black,
 * with the key light falling across it from the top left in one soft diagonal wedge, a dark rebate all round and the fine
 * line of the glazing inside it. All distances are metres on the face of the assembled window, and colours are written as
 * they reach the screen.
 */
const GLASS_FRAG = /* glsl */ `
  uniform vec2 lo;           // the visible opening: bottom left ...
  uniform vec2 hi;           // ... and top right
  uniform vec2 turn;         // how far the window has turned from rest
  uniform float opacity;
  varying vec2 vFace;

  void main() {
    vec2 span = hi - lo;
    vec2 g = vec2(vFace.x - lo.x, hi.y - vFace.y); // from the top left of the opening
    vec2 uv = g / span;
    vec2 in_ = min(g, span - g); // distance inside, from the sides and from top / bottom
    float d = min(in_.x, in_.y);

    /* the body: black, lifting toward the bottom right */
    vec3 col = vec3(0.030, 0.045, 0.058) * (1.0 - 0.55 * smoothstep(0.35, 0.0, uv.x));
    col += vec3(0.030, 0.037, 0.043) * smoothstep(0.25, 1.15, uv.x * 0.85 + uv.y * 0.45);
    col *= 1.0 - 0.9 * smoothstep(0.68, 1.02, uv.y) * smoothstep(0.85, 0.1, uv.x);

    /* the wedge of light above a diagonal, which drifts as the window turns */
    vec2 w = g + vec2(sin(turn.x) * 0.9, -sin(turn.y) * 0.5);
    float below = (w.y - (0.30 + 0.9 * w.x)) / 1.345;                 // across the edge of the wedge
    float along = (w.x + 0.9 * (w.y - 0.30)) / 1.345;                 // along it
    float reach = length(vec2(along / 1.35, below + 0.056));          // from the brightest spot, at its left end
    float light = 0.50 * exp(-pow(reach / 0.30, 1.7)) + 0.012 * exp(-pow(reach / 0.8, 2.0));
    light *= 1.0 - smoothstep(-0.030, 0.075, below);
    col += vec3(0.93, 0.98, 1.04) * light;

    /* the rebate shades the pane all round, and the glazing leaves a fine line just inside it, clearest along the bottom */
    col *= smoothstep(0.004, 0.013, d);
    float low = in_.y < in_.x && g.y > span.y * 0.5 ? 1.0 : 0.0;
    float side = in_.x < in_.y && g.x > span.x * 0.5 ? 1.0 : 0.0;
    float px = max(fwidth(d), 1e-5);
    float x = d - 0.0145;
    float edge = clamp((min(x + 0.5 * px, 0.0014) - max(x - 0.5 * px, -0.0014)) / px, 0.0, 1.0);
    float k = edge * (0.055 + 0.22 * low * smoothstep(0.0, 0.45, uv.x) * smoothstep(1.06, 0.6, uv.x) + 0.22 * low + 0.10 * side);
    col += vec3(0.80, 0.88, 0.94) * k;

    col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 200.0; // no banding
    gl_FragColor = vec4(col, mix(opacity, 1.0, clamp(k * 3.0, 0.0, 0.5))); // see-through once apart; the edge stays
  }
`;

/**
 * Turns the model's pane into glass (see GLASS_FRAG). Call with the window assembled and unturned: the visible opening is
 * found by looking at it from the front. Returns the per-frame update.
 */
function paneGlass(mesh: THREE.Mesh, all: THREE.Mesh[]) {
  const geo = mesh.geometry.clone();
  const pos = geo.attributes.position;
  const face = new Float32Array(pos.count * 2);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    face[i * 2] = v.x;
    face[i * 2 + 1] = v.y;
  }
  geo.setAttribute("face", new THREE.BufferAttribute(face, 2));
  mesh.geometry = geo;

  const box = new THREE.Box3().setFromObject(mesh);
  /* the frame and seals overlap the pane: walk in from each side (by halves) to where the glass is first seen */
  const ray = new THREE.Raycaster();
  const seen = (x: number, y: number) => {
    ray.set(new THREE.Vector3(x, y, box.max.z + 1), new THREE.Vector3(0, 0, -1));
    return ray.intersectObjects(all, false)[0]?.object === mesh;
  };
  const inset = (at: (d: number) => [number, number]) => {
    let a = 0;
    let b = 0.09;
    for (let i = 0; i < 8; i++) {
      const m = (a + b) / 2;
      if (seen(...at(m))) b = m;
      else a = m;
    }
    return b;
  };
  const midX = lerp(box.min.x, box.max.x, 0.6);
  const midY = lerp(box.min.y, box.max.y, 0.65);
  const opening = {
    lo: new THREE.Vector2(box.min.x + inset((d) => [box.min.x + d, midY]), box.min.y + inset((d) => [midX, box.min.y + d])),
    hi: new THREE.Vector2(box.max.x - inset((d) => [box.max.x - d, midY]), box.max.y - inset((d) => [midX, box.max.y - d])),
  };
  const whole = { lo: new THREE.Vector2(box.min.x, box.min.y), hi: new THREE.Vector2(box.max.x, box.max.y) };

  const uniforms = {
    lo: { value: opening.lo.clone() },
    hi: { value: opening.hi.clone() },
    turn: { value: new THREE.Vector2() },
    opacity: { value: 1 },
  };
  mesh.material = new THREE.ShaderMaterial({ uniforms, vertexShader: GLASS_VERT, fragmentShader: GLASS_FRAG, transparent: true, depthWrite: false });
  return (opacity: number, open: number, turnY: number, turnX: number) => {
    uniforms.opacity.value = opacity;
    uniforms.turn.value.set(turnY, turnX);
    // once apart the whole pane is out in the open, so the rim moves out to its true edges
    uniforms.lo.value.lerpVectors(opening.lo, whole.lo, open);
    uniforms.hi.value.lerpVectors(opening.hi, whole.hi, open);
  };
}

function makeMaterial(role: Role, envMap: THREE.Texture) {
  const f = { ...FINISH[role], ...OWN[role] };
  const m = new THREE.MeshPhysicalMaterial({
    color: f.color,
    metalness: f.metalness,
    roughness: f.roughness,
    clearcoat: f.clearcoat ?? 0,
    clearcoatRoughness: OWN[role]?.ccr ?? 0.35,
    side: THREE.DoubleSide,
    emissive: GLOW_COLOUR,
    emissiveIntensity: 0,
    envMap,
    envMapIntensity: OWN[role]?.env ?? 1,
    specularIntensity: OWN[role]?.specular ?? 1,
  });
  m.forceSinglePass = true; // double-sided parts that fade must not draw their back faces first
  if (role === "glass") Object.assign(m, { transparent: true, opacity: LOOK.glass, depthWrite: false, emissiveIntensity: 0 });
  return m;
}

export async function createExplodedScene(host: HTMLElement): Promise<ExplodedScene> {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(innerWidth < 900 ? Math.min(devicePixelRatio, 1.75) : Math.min(Math.max(devicePixelRatio, 2), 2.5)); // desktop draws at least twice the pixels (supersampling): the thin edge highlights stay smooth, not dotted // phones draw fewer pixels: the part count, not the pixel count, is what we want smooth
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.35;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const draco = new DRACOLoader().setDecoderPath("/draco/");
  draco.preload(); // the decoder comes down alongside the model, not after it
  const [hdr, gltf] = await Promise.all([
    new EXRLoader().loadAsync("/media/robus40/studio.exr"),
    new GLTFLoader().setDRACOLoader(draco).loadAsync("/models/exploded/window-exploded.glb"),
  ]);
  /* this is set up while the visitor is reading something else: give the page a frame between the heavy steps */
  let slice = performance.now();
  const breathe = async () => {
    if (performance.now() - slice < 12) return;
    await new Promise((done) => setTimeout(done));
    slice = performance.now();
  };
  await breathe();
  const pmrem = new THREE.PMREMGenerator(renderer);
  /* set on each material rather than on the scene: only a material's own envMap honours its envMapIntensity (three r163+) */
  const room = studio(hdr);
  addSoftbox(room);
  room.backgroundIntensity = 0.3; // the backdrop's own glow would flatten the glass into a grey wash; the soft boxes do the work
  const envMap = pmrem.fromScene(room, 0.02).texture;
  pmrem.dispose();
  hdr.dispose();
  await breathe();

  /* A black-product studio: the light comes from above and from BEHIND, through big diffusers, and almost none from the
     front. Faces that look at the camera stay deep black; every edge, bevel and top face catches a soft line of light.
     (There used to be a large key at the front left; it is now behind the window, as a diffuser.)
     The lights stay where they are while the window turns, so highlights slide across it like on a turntable.
     Position is relative to the middle of the window, in metres; size is the soft box's width x height; every light looks at
     the middle of the window. */
  RectAreaLightUniformsLib.init();
  const SIDE_LIGHTS = false; // the left and right lights are switched off: the window is lit from the top only
  const RIG = [
    { name: "top", colour: 0xffffff, intensity: 12, size: [3.8, 1.1], at: [0, 1.7, 1.3] }, // a big soft panel close above and in front: the light falls off down every bar, so each face carries a smooth gradient, as on a product page
    { name: "back-left", side: true, colour: 0xfff4e6, intensity: 30.6, size: [3, 2.6], at: [-2.4, 1.4, -2.2] }, // the former key: behind, large, diffused
    { name: "back-right", side: true, colour: 0xd8e6ff, intensity: 24.3, size: [2.4, 2.6], at: [2.4, 0.8, -2.2] }, // cool, behind
    { name: "kick-left", side: true, colour: 0xfff0dc, intensity: 1.1, size: [0.35, 3.2], at: [-2.8, 0.3, -1.6] }, // thin lines of light along the side edges
    { name: "kick-right", side: true, colour: 0xcfe0ff, intensity: 1.1, size: [0.35, 3.2], at: [2.8, 0.3, -1.6] },
    { name: "kick-top", colour: 0xffffff, intensity: 0.7, size: [3.4, 0.3], at: [0, 2.8, -1.8] }, // behind and above: a bright line along every top edge
  ];
  /* (no light in front at all: a rectangle facing the glass would be mirrored in it as a hard-edged panel) */
  /* area lights are the costly part of the drawing: phones get the ones that make the look */
  const LITE = new Set(["top", "kick-top", ...(SIDE_LIGHTS ? ["back-left", "kick-left"] : [])]);
  const rig = RIG.filter((r) => (SIDE_LIGHTS || !r.side) && (innerWidth >= 900 || LITE.has(r.name))).map((r) => {
    const l = new THREE.RectAreaLight(r.colour, r.intensity, r.size[0], r.size[1]);
    l.name = r.name;
    l.userData.at = new THREE.Vector3(...r.at);
    l.userData.i0 = r.intensity;
    scene.add(l);
    return l;
  });

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 60);

  /* The file's camera looks from Blender's +Y, which is glTF's -Z: turn the model half a circle so a camera on +Z sees it
     the way the artist framed it. `spin` turns the whole thing about the middle of the window. */
  const spin = new THREE.Group();
  const inner = new THREE.Group();
  const root = new THREE.Group();
  root.rotation.y = Math.PI;
  root.add(gltf.scene);
  inner.add(root);
  spin.add(inner);
  scene.add(spin);

  /* ---------------- parts ---------------- */
  const roleMats = new Map<Role, THREE.MeshPhysicalMaterial>();
  const handleGloss = { value: 1 };
  const parts: Part[] = [];
  const meshes: THREE.Mesh[] = [];
  gltf.scene.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh);
  });
  for (const mesh of meshes) {
    await breathe();
    let name = mesh.name;
    for (let n: THREE.Object3D | null = mesh; n && !/^[a-z]+__\d+/.test(name); n = n.parent) name = n.name;
    const fam = /^([a-z]+)__\d+/.exec(name)?.[1] ?? "fitting";
    const src = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    const r = /^rx_([a-z]+)/.exec(src.name)?.[1] as Role | undefined;
    const role: Role = r && r in FINISH ? r : "alu";
    if (!roleMats.has(role)) roleMats.set(role, makeMaterial(role, envMap));
    const mat = roleMats.get(role)!.clone(); // one each: opacity and glow differ per family
    mat.forceSinglePass = true;
    mesh.material = mat;
    /* the profiles' tiny bevel strips have normals that differ a little from strip to strip, which shows as scratchy lines:
       weld the points that coincide (so neighbouring strips really are neighbours), then smooth the normals across small
       angles (under ~35 degrees) and keep every real corner crisp */
    if (fam === "frame" && role !== "glass") {
      /* both sides stay drawn: several faces of the artist's solids wind inward, and drawing one side only would cut them out
         as slits that show the hardware hidden inside */
      const g = mesh.geometry.clone();
      g.deleteAttribute("normal");
      g.deleteAttribute("uv");
      mesh.geometry = snapNormals(toCreasedNormals(mergeVertices(g, 1e-4), 0.6));
    }
    /* the handle is pure black, darker than the frame: its body is the "powder" and "plastic" parts */
    if (fam === "handle" && (role === "powder" || role === "plastic")) {
      mat.color.set("#000000");
      mat.metalness = 0;
      mat.roughness = 0.6;
      mat.clearcoat = 0;
      mat.envMapIntensity = 0;
      mat.specularIntensity = 0;
    }
    const holder = new THREE.Group();
    mesh.parent!.add(holder);
    holder.add(mesh);
    parts.push({ mesh, holder, fam, role, mat, mark: null, base: { color: mat.color.clone(), metalness: mat.metalness, roughness: mat.roughness, env: mat.envMapIntensity }, delta: new THREE.Vector3() });
  }

  /* ---------------- the clip: set by progress, never played ---------------- */
  const clip = gltf.animations[0];
  const mixer = new THREE.AnimationMixer(gltf.scene);
  const action = mixer.clipAction(clip);
  action.play();
  const ends = clip.tracks.flatMap((t) => [t.times[0], t.times[t.times.length - 1]]);
  const t0 = Math.min(...ends);
  const t1 = Math.max(...ends);
  function pose(u: number) {
    action.time = clamp(t0 + u * (t1 - t0), t0, t1 - 1e-4);
    mixer.update(0);
  }

  /** world bounds of everything (and of each part) at one point of the clip */
  const box = new THREE.Box3();
  const tmp = new THREE.Box3();
  function measure(u: number) {
    pose(u);
    scene.updateMatrixWorld(true);
    box.makeEmpty();
    const each = parts.map((p) => {
      tmp.setFromObject(p.mesh);
      box.union(tmp);
      return tmp.clone();
    });
    return { box: box.clone(), each };
  }
  await breathe();
  const assembled = measure(0);
  const exploded = measure(1);
  const centreA = assembled.box.getCenter(new THREE.Vector3());
  const centreB = exploded.box.getCenter(new THREE.Vector3());
  const sizeA = assembled.box.getSize(new THREE.Vector3());
  const sizeB = exploded.box.getSize(new THREE.Vector3());
  inner.position.copy(centreB).negate();
  spin.position.copy(centreB);
  for (const l of rig) {
    l.layers.enable(1); // the picked component is drawn again on its own layer, under the same lights
    l.position.copy(centreB).add(l.userData.at);
    l.lookAt(centreB);
  }

  /* where each part goes in the last explode: fittings away from the window's middle and toward the viewer, frame back */
  const lin = new THREE.Matrix3();
  const inv = new THREE.Matrix4();
  const famCentre = new Map<string, THREE.Vector3>();
  const famCount = new Map<string, number>();
  parts.forEach((p, i) => {
    const c = exploded.each[i].getCenter(new THREE.Vector3());
    const d = new THREE.Vector3();
    if (p.fam === "frame") d.set(0, 0, -LOOK.recede);
    else d.set((c.x - centreB.x) * LOOK.spread, (c.y - centreB.y) * LOOK.spread, LOOK.lift);
    inv.copy(p.holder.parent!.matrixWorld).invert();
    lin.setFromMatrix4(inv);
    p.delta.copy(d).applyMatrix3(lin);
    // where the family ends up, for the camera
    const fc = famCentre.get(p.fam) ?? new THREE.Vector3();
    famCentre.set(p.fam, fc.add(c.add(d)));
    famCount.set(p.fam, (famCount.get(p.fam) ?? 0) + 1);
  });
  famCentre.forEach((v, k) => v.divideScalar(famCount.get(k)!));
  pose(0);
  scene.updateMatrixWorld(true);
  const profiles = parts.filter((p) => p.fam === "frame" && p.role !== "glass").map((p) => p.mesh);
  await breathe();
  const gunmetal = paintProfiles(profiles);
  await breathe();
  glossHandle(
    parts.filter((p) => p.fam === "handle" && (p.role === "plastic" || p.role === "powder")).map((p) => p.mesh as THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>),
    handleGloss
  );
  for (const p of parts) if (p.fam !== "frame" && p.role !== "glass") p.mark = markable(p.mat); // after the handle's gloss, which it builds on
  const spotlight = createSpotlight(renderer, scene, camera);
  /* closed, these sit inside the profiles, but slivers of them poke through the artist's faces */
  const inside = parts.filter((p) => !["frame", "handle", "gasket"].includes(p.fam)).map((p) => p.mesh);
  const shadow = handleShadow(
    spin,
    parts.filter((p) => p.fam === "handle" && (p.role === "plastic" || p.role === "powder")).map((p) => p.mesh), // the lever and its plate; the rest of the handle gear is hidden in the sash
    profiles
  );

  await breathe();
  const panes = parts.filter((p) => p.role === "glass").map((p) => paneGlass(p.mesh, parts.map((q) => q.mesh)));

  const pickables = parts.filter((p) => (SHOWCASE as readonly string[]).includes(p.fam)).map((p) => p.mesh);
  const famOf = new Map<THREE.Object3D, Family>(parts.map((p) => [p.mesh, p.fam as Family]));

  /* ---------------- state ---------------- */
  const S = { pTarget: 0, p: 0, e: 0, want: null as Family | null, focus: null as Family | null, fa: 0, yaw: 0, pitch: 0, clock: 0, hover: null as Family | null };
  /** how hovered each component is, 0 -> 1, so the colour change is a short fade, not a flick */
  const hv: Record<string, number> = Object.fromEntries(SHOWCASE.map((f) => [f, 0]));
  const tint = new THREE.Color();
  const drag = { yaw: 0, pitch: 0, vel: 0 };
  let dragging = false;
  /* pinch zoom (touch): the view is a window onto the full picture, `z` times closer, its top left corner at x, y in screen
     pixels. It is only a crop of the same camera, drawn afresh, so it stays sharp. `at` is the scroll it was made at. */
  const zoom = { z: 1, x: 0, y: 0, at: 0, home: false, told: false };
  let pinch: { d: number; z: number; px: number; py: number } | null = null;
  let zoomCb: (zoomed: boolean) => void = () => {};
  function tellZoom() {
    const on = zoom.z > 1.02 && !zoom.home;
    if (on !== zoom.told) zoomCb((zoom.told = on));
  }
  function resetZoom() {
    if (zoom.z === 1) return;
    zoom.home = true;
    tellZoom();
    dirty = true;
  }
  /** back to the start angle by the short way: whole turns are dropped first, so it never unwinds the long way */
  function resetTurn() {
    const k = Math.round(drag.yaw / (Math.PI * 2)) * Math.PI * 2;
    drag.yaw -= k;
    S.yaw -= k;
    drag.yaw = 0;
    drag.pitch = 0;
    drag.vel = 0;
    resetZoom();
    dirty = true;
  }
  /** where the camera looks while a component is picked; glides from one to the next */
  const focusPos = new THREE.Vector3();
  let active = false;
  let dirty = true;
  let W = 1;
  let H = 1;
  let distA = 4;
  let distB = 6;

  /** camera distance at which a box of this size fills this share of the view */
  function fitDist(size: THREE.Vector3, fillW: number, fillH: number) {
    const tanY = Math.tan(THREE.MathUtils.degToRad(FOV) / 2);
    const tanX = tanY * camera.aspect;
    const w = size.x * 1.05 + size.z * 0.35;
    const h = size.y * 1.04;
    return Math.max(h / 2 / (tanY * fillH), w / 2 / (tanX * fillW)) + size.z / 2;
  }
  const wide = () => W >= 900;
  /* wide screens: the window lives in the gap the page leaves between the text on its left (the introduction, then the picked
     component's card) and the list on its right. Both gaps are read from the section itself: their width, and how far their
     middle is from the middle of the screen */
  const pin = host.parentElement!;
  const column = (s: string) => pin.querySelector<HTMLElement>(s)!;
  const sides = { copy: column(".xw-copy"), card: column(".xw-card"), list: column(".xw-index") };
  function gap(left: HTMLElement) {
    const a = left.offsetLeft + left.offsetWidth;
    const b = sides.list.offsetLeft;
    return { width: b - a, mid: (a + b) / 2 - W / 2 };
  }
  let intro = { width: 0, mid: 0 };
  let explore = { width: 0, mid: 0 };
  let distE = 6;

  function resize() {
    W = Math.max(1, host.clientWidth);
    H = Math.max(1, host.clientHeight);
    renderer.setSize(W, H, false);
    spotlight.resize(W, H);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    // the window should fill the part of the screen the copy leaves free
    intro = gap(sides.copy);
    explore = gap(sides.card);
    const share = (px: number) => clamp(px / W, 0.2, 0.5);
    distA = fitDist(sizeA, wide() ? share(intro.width - 56) : 0.8, wide() ? 0.762 : 0.46);
    distB = fitDist(sizeB, wide() ? share(intro.width - 32) : 0.92, wide() ? 0.74 : 0.46);
    distE = wide() ? Math.max(distB * 1.07, fitDist(sizeB, share(explore.width - 16), 0.74)) : distB * 1.07;
    Object.assign(zoom, { z: 1, x: 0, y: 0, home: false });
    tellZoom();
    dirty = true;
  }

  /* ---------------- looks ---------------- */
  function look() {
    const { e, fa } = S;
    const open = smooth(clamp(S.p / 0.6, 0, 1));
    for (const p of parts) {
      const m = p.mat;
      if (p.fam !== "frame" && p.role !== "glass") {
        const own = p.fam === S.focus;
        const h = hv[p.fam] ?? 0;
        /* explored: grey, waiting. Picked: Prominence green. Hovered: green preview (dark green if it is the picked one) */
        const pickedAmt = own ? fa : 0;
        tint.copy(p.base.color).lerp(GREY, e);
        tint.lerp(GREEN, pickedAmt);
        tint.lerp(own && e > 0.5 ? GREEN_DARK : GREEN, h);
        m.color.copy(tint);
        const metal = lerp(p.base.metalness, 0.55, e);
        m.metalness = lerp(metal, 0.25, Math.max(pickedAmt, h));
        m.roughness = lerp(p.base.roughness, 0.4, Math.max(e, h));
        const glow = Math.max(pickedAmt, h) * (1 - (own ? h : 0)) * LOOK.glow;
        m.emissive.set(GLOW_COLOUR).multiplyScalar(glow);
        const dark = p.base.color.r + p.base.color.g + p.base.color.b < 0.05;
        if (dark) m.emissive.lerp(LOOSE_FLOOR, open * (1 - e));
        m.emissiveIntensity = 1;
        m.envMapIntensity = p.base.env + e * 0.3;
        if (p.mark) {
          /* picked: solid green whatever the light does (a deeper green while hovered). Hovered: the same, as a preview.
             Everything else steps back while one component is picked */
          const marked = Math.max(pickedAmt, h);
          p.mark.amount.value = marked;
          p.mark.colour.value.copy(MARK).lerp(MARK_DEEP, own ? h : 0);
          p.mark.dim.value = lerp(1, LOOK.others, own ? 0 : fa * (1 - h));
        }
      }
    }
  }

  const aim = new THREE.Vector3();
  function frame() {
    const u = smooth(S.p);
    const open = smooth(clamp(S.p / 0.6, 0, 1));
    for (const m of inside) m.visible = S.p > 0.004;
    // the handle's shadow belongs to the closed window: it goes as soon as it starts to come apart
    const closed = 1 - smooth(clamp(S.p / 0.06, 0, 1));
    if (shadow) {
      shadow.material.opacity = closed;
      shadow.visible = closed > 0.001;
    }
    // turn, dolly, aim
    spin.rotation.y = lerp(LOOK.yaw0, LOOK.yaw, u) + S.yaw + Math.sin(S.clock * 0.55) * LOOK.sway * S.e;
    spin.rotation.x = lerp(LOOK.pitch0, LOOK.pitch, u) + S.pitch;
    const pane = lerp(lerp(LOOK.glass, LOOK.glassOpen, open), LOOK.glassExplore, S.e);
    for (const update of panes) update(pane, open, spin.rotation.y - LOOK.yaw0, spin.rotation.x - LOOK.pitch0);
    gunmetal.update(lerp(1, lerp(LOOK.frameOpacity, LOOK.frameOpacityFocus, S.fa), S.e), open, spin.rotation.y - LOOK.yaw0, spin.rotation.x - LOOK.pitch0);
    handleGloss.value = 1 - smooth(S.e);
    aim.lerpVectors(centreA, centreB, u);
    let dist = lerp(lerp(distA, distB, u), distE, smooth(S.e)); // a little farther once exploring, so the card and the list stay clear
    if (S.fa > 0 && S.focus) {
      // gentler on wide screens, where the card and the list stand right beside the window
      aim.lerp(focusPos, (wide() ? 0.14 : 0.6) * smooth(S.fa));
      dist *= 1 - LOOK.focusZoom * (wide() ? 0.25 : 1) * smooth(S.fa);
    }
    camera.position.set(aim.x, aim.y, aim.z + dist);
    camera.lookAt(aim);
    /* clip close to the window (it is under 3 m across, however it is turned). A wide near/far range leaves the depth buffer
       too coarse to tell nearly flat surfaces apart, which shows up as streaks on the profiles. */
    camera.near = Math.max(0.05, dist - 2.6);
    camera.far = dist + 3.2;
    camera.updateProjectionMatrix();
    // slide the whole picture sideways (wide screens: out of the way of the copy, then of the list) or up (phones)
    const e = smooth(S.e);
    const sx = wide() ? lerp(intro.mid, explore.mid, e) : 0;
    // phones: below the intro text while scrolling, then up and clear of the card and the chips
    const sy = wide() ? lerp(0.049, 0.015, u) * H : lerp(-0.1, 0.13, e) * H;
    if (zoom.z > 1.0001) camera.setViewOffset(W, H, zoom.x - sx, zoom.y + sy, W / zoom.z, H / zoom.z);
    else if (sx || sy) camera.setViewOffset(W, H, -sx, sy, W, H);
    else camera.clearViewOffset();
  }

  let last = { p: -1, e: -1, fa: -1 };
  function tick(_time: number, ms: number) {
    if (!active) return;
    const dt = Math.min(0.05, ms / 1000);
    S.p = damp(S.p, S.pTarget, 9, dt);
    S.fa = damp(S.fa, S.want ? 1 : 0, 6, dt);
    if (!S.want && S.fa === 0) S.focus = null;
    if (S.focus) {
      const to = famCentre.get(S.focus) ?? centreB;
      const k = 1 - Math.exp(-6 * dt);
      if (focusPos.distanceToSquared(to) > 1e-8) {
        focusPos.lerp(to, k);
        dirty = true;
      }
    }
    // coasting after a flick
    if (!dragging && Math.abs(drag.vel) > 0.05) {
      drag.yaw += drag.vel * dt;
      drag.vel *= Math.exp(-2.6 * dt);
      dirty = true;
    } else if (!dragging) drag.vel = 0;
    // scrolling on leaves the close-up behind
    if (zoom.z > 1 && !pinch && Math.abs(S.pTarget - zoom.at) > 0.03) resetZoom();
    if (zoom.home) {
      zoom.z = damp(zoom.z, 1, 10, dt);
      zoom.x = damp(zoom.x, 0, 10, dt);
      zoom.y = damp(zoom.y, 0, 10, dt);
      zoom.home = zoom.z !== 1 || zoom.x !== 0 || zoom.y !== 0;
      dirty = true;
    }
    // folding the window back up puts the turn back too
    if (S.pTarget < 0.9 && (drag.yaw !== 0 || drag.pitch !== 0)) resetTurn();
    S.yaw = damp(S.yaw, drag.yaw, 14, dt);
    S.pitch = damp(S.pitch, drag.pitch, 14, dt);
    // hover fade
    let hoverMoved = false;
    for (const f of SHOWCASE) {
      const to = S.hover === f ? 1 : 0;
      if (hv[f] !== to) {
        hv[f] = damp(hv[f], to, 20, dt);
        hoverMoved = true;
      }
    }
    if (S.e > 0) S.clock += dt;
    const moved = S.p !== last.p || S.e !== last.e || S.fa !== last.fa || S.e > 0 || S.yaw !== drag.yaw || S.pitch !== drag.pitch || hoverMoved;
    if (!moved && !dirty) return;
    dirty = false;

    pose(smooth(S.p));
    if (S.e > 0.0005) {
      const k = smooth(S.e);
      for (const p of parts) p.holder.position.copy(p.delta).multiplyScalar(k);
    } else if (last.e > 0.0005) {
      for (const p of parts) p.holder.position.set(0, 0, 0);
    }
    if (S.p !== last.p || S.e !== last.e || S.fa !== last.fa || hoverMoved) look();
    frame();
    last = { p: S.p, e: S.e, fa: S.fa };
    renderer.render(scene, camera);
    if (S.focus && S.fa > 0.001) spotlight.draw(smooth(S.fa), S.clock);
  }
  gsap.ticker.add(tick);

  /* ---------------- pointer: drag to turn (all the way round), hover and click a component ---------------- */
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);
  new ResizeObserver(resize).observe(host);

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hoverCb: (id: Family | null, x: number, y: number) => void = () => {};
  let pickCb: (id: Family | null) => void = () => {};
  function under(ev: PointerEvent): Family | null {
    if (S.e < 0.9) return null; // only once the fittings have lifted away
    const r = canvas.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    return hit ? famOf.get(hit.object) ?? null : null;
  }
  const hoverFrom = (id: Family | null) => {
    if (S.hover !== id) {
      S.hover = id;
      dirty = true;
    }
  };

  let pointer = -1;
  let moved = 0;
  let lx = 0;
  let ly = 0;
  let lt = 0;
  /* two fingers: pinch to zoom, and move them to look around. Until every finger has lifted after a pinch, nothing else
     happens, so letting go never turns the window or picks a part */
  const fingers = new Map<number, { x: number; y: number }>();
  let settling = false;
  /** the two fingers' spread, and the point between them within the canvas */
  function grip() {
    const [a, b] = [...fingers.values()];
    const r = canvas.getBoundingClientRect();
    return { d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2 - r.left, y: (a.y + b.y) / 2 - r.top };
  }
  canvas.addEventListener("pointerdown", (ev) => {
    if (ev.pointerType === "touch") {
      fingers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (fingers.size === 2) {
        pointer = -1;
        dragging = false;
        drag.vel = 0;
        canvas.classList.remove("is-drag");
        const g = grip();
        zoom.home = false;
        zoom.at = S.pTarget;
        pinch = { d: g.d, z: zoom.z, px: zoom.x + g.x / zoom.z, py: zoom.y + g.y / zoom.z }; // the spot under the fingers
      }
      if (settling || fingers.size > 1) return;
    }
    pointer = ev.pointerId;
    moved = 0;
    lx = ev.clientX;
    ly = ev.clientY;
    lt = ev.timeStamp;
    drag.vel = 0;
  });
  canvas.addEventListener("pointermove", (ev) => {
    if (fingers.has(ev.pointerId)) {
      fingers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (pinch) {
        const g = grip();
        zoom.z = clamp((pinch.z * g.d) / pinch.d, 1, 4);
        zoom.x = clamp(pinch.px - g.x / zoom.z, 0, W - W / zoom.z); // never past the edges of the picture
        zoom.y = clamp(pinch.py - g.y / zoom.z, 0, H - H / zoom.z);
        dirty = true;
        tellZoom();
        return;
      }
    }
    if (ev.pointerId === pointer && ev.buttons) {
      const dx = ev.clientX - lx;
      const dy = ev.clientY - ly;
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 6 && S.p > 0.9) {
        if (!dragging) canvas.setPointerCapture(pointer);
        dragging = true;
        canvas.classList.add("is-drag");
        drag.yaw += dx * 0.01; // 628 px of drag is one full turn, and there is no limit
        drag.pitch = clamp(drag.pitch + dy * 0.006, -1, 1);
        const dt = Math.max(0.008, (ev.timeStamp - lt) / 1000);
        drag.vel = clamp((dx * 0.01) / dt, -9, 9) * 0.6 + drag.vel * 0.4;
        dirty = true;
      }
      lx = ev.clientX;
      ly = ev.clientY;
      lt = ev.timeStamp;
      return;
    }
    if (ev.pointerType === "mouse") {
      const id = under(ev);
      hoverFrom(id);
      hoverCb(id, ev.clientX, ev.clientY);
    }
  });
  const end = (ev: PointerEvent) => {
    if (fingers.delete(ev.pointerId) && (pinch || settling)) {
      if (pinch && fingers.size < 2) {
        pinch = null;
        settling = true;
        if (zoom.z < 1.08) resetZoom(); // barely zoomed: snap back
      }
      if (!fingers.size) settling = false;
      return;
    }
    if (ev.pointerId !== pointer) return;
    pointer = -1;
    const wasDragging = dragging;
    dragging = false;
    canvas.classList.remove("is-drag");
    if (!wasDragging) drag.vel = 0;
    if (!wasDragging && moved <= 6 && S.e > 0.9) pickCb(under(ev));
  };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  /* two fingers belong to the window: keep the browser from scrolling or zooming the page with them */
  const hold = (ev: Event) => {
    if ((ev as TouchEvent).touches?.length !== 1 && ev.cancelable) ev.preventDefault();
  };
  for (const type of ["touchstart", "touchmove", "gesturestart"]) canvas.addEventListener(type, hold, { passive: false });
  canvas.addEventListener("pointerleave", () => {
    hoverFrom(null);
    hoverCb(null, 0, 0);
  });

  if (import.meta.env.DEV) (window as any).__xw = { THREE, rig, scene, parts, renderer, camera, spin, S, LOOK, look, redraw: () => (dirty = true) };

  resize();
  pose(0);
  // build every shader now, not on the first scroll
  await renderer.compileAsync(scene, camera).catch(() => {});
  // and hand the model to the graphics card now, so the first frame seen doesn't stall
  await breathe();
  frame();
  renderer.render(scene, camera);

  return {
    canvas,
    setProgress(p) {
      S.pTarget = clamp(p, 0, 1);
    },
    setExplore(e) {
      S.e = clamp(e, 0, 1);
      dirty = true;
    },
    setFocus(id) {
      if (id !== S.want) resetZoom(); // the camera goes to the part
      if (id && !S.focus) focusPos.copy(famCentre.get(id) ?? centreB); // first pick: look straight there
      S.want = id;
      if (id) {
        S.focus = id;
        spotlight.select(parts.filter((p) => p.fam === id).map((p) => p.mesh), SMALL.has(id));
      }
      look();
      dirty = true;
    },
    setActive(on) {
      active = on;
      if (on) dirty = true;
    },
    rotateBy(dx, dy) {
      drag.yaw += dx;
      drag.pitch = clamp(drag.pitch + dy, -1, 1);
      dirty = true;
    },
    resetTurn,
    resetZoom,
    onZoom(cb) {
      zoomCb = cb;
    },
    setHover(id) {
      hoverFrom(id);
    },
    onHover(cb) {
      hoverCb = cb;
    },
    onPick(cb) {
      pickCb = cb;
    },
  };
}
