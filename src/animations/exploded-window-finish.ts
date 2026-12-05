import * as THREE from "three";
import { SIDE, RAIL, FACES, LINES } from "./window-light";

/* ==========================================================================
   The gunmetal finish of the window in "Take the window apart".

   The look is a studio product photograph: a key light from the top left, long soft gradients down every face, a fine
   bright line on each step of the profile and glints along the 45-degree corner joints. None of that comes out of a
   real-time light rig reliably, so it is painted: every point of a profile knows where it sits on the front of the
   ASSEMBLED window (metres in from the left and from the top), and the shader paints that spot. Because each bar keeps
   its own coordinates, its light travels with it as the window comes apart. Faces that do not look to the front (the
   sides and ends of the bars) are shaded by their direction.

   Colours are written as they reach the screen (no tone mapping), as 0-255 brightness in the tables of window-light.ts.
   ========================================================================== */

const SAMPLES = 96;

/** every curve as one row of a small texture: rows 0-11 the faces (3 per side), rows 12-27 the lines (4 per side) */
function lightTable() {
  const rows = [...FACES.flat(), ...LINES.flat().map((l) => l.curve)];
  const data = new Uint8Array(SAMPLES * rows.length * 4);
  rows.forEach((curve, r) => {
    const raw = Array.from({ length: SAMPLES }, (_, i) => {
      const t = i / (SAMPLES - 1);
      const k = Math.max(1, curve.findIndex(([x]) => x >= t));
      const [x0, v0] = curve[k - 1];
      const [x1, v1] = curve[k] ?? curve[k - 1];
      const f = x1 > x0 ? Math.min(1, Math.max(0, (t - x0) / (x1 - x0))) : 1;
      return v0 + (v1 - v0) * f;
    });
    /* rounds off the corners of the straight pieces */
    for (let i = 0; i < SAMPLES; i++) {
      let sum = 0;
      for (let k = -3; k <= 3; k++) sum += raw[Math.min(SAMPLES - 1, Math.max(0, i + k))] * (4 - Math.abs(k));
      const o = (r * SAMPLES + i) * 4;
      data[o] = data[o + 1] = data[o + 2] = Math.round(sum / 16);
      data[o + 3] = 255;
    }
  });
  const tex = new THREE.DataTexture(data, SAMPLES, rows.length);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return { tex, rows: rows.length };
}

const VERT = /* glsl */ `
  attribute vec4 spot;       // metres in from the left, from the top, from the front, and how squarely it faces front or back
  varying vec4 vSpot;
  varying vec3 vNormal_;
  void main() {
    vSpot = spot;
    vNormal_ = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAG = /* glsl */ `
  uniform sampler2D table;
  uniform float rows;
  uniform vec2 size;          // the assembled window, metres
  uniform float deep;         // its depth
  uniform vec2 lineSpec[16];  // where each line runs and half its width
  uniform vec2 turn;          // how far the window has turned from rest
  uniform float open;         // 0 assembled -> 1 apart
  uniform float opacity;
  varying vec4 vSpot;
  varying vec3 vNormal_;

  float curveAt(float row, float t) {
    return texture2D(table, vec2((clamp(t, 0.0, 1.0) * ${SAMPLES - 1}.0 + 0.5) / ${SAMPLES}.0, (row + 0.5) / rows)).r;
  }
  /* how much of a pixel a line of half width h covers, x away from its middle: fine lines stay even, never dotted */
  float cover(float x, float h) {
    float w = max(fwidth(x), 1e-5);
    return clamp((min(x + 0.5 * w, h) - max(x - 0.5 * w, -h)) / w, 0.0, 1.0);
  }
  float hash(float n) { return fract(sin(n * 91.345) * 43758.5453); }
  /* gunmetal: a cool grey that turns neutral where it is brightest */
  vec3 metal(float g) {
    vec3 cool = vec3(g - 0.027 * min(g * 6.0, 1.0), g, g + 0.032 * min(g * 8.0, 1.0));
    return mix(cool, vec3(g), smoothstep(0.78, 1.0, g));
  }

  void main() {
    float u = vSpot.x;
    float v = vSpot.y;
    vec4 d = vec4(u / ${SIDE}, (size.x - u) / ${SIDE}, v / ${RAIL}, (size.y - v) / ${RAIL});
    float n = min(min(d.x, d.y), min(d.z, d.w)); // across the stack: 0 outer edge, 1 glass
    int side = n == d.x ? 0 : n == d.y ? 1 : n == d.z ? 2 : 3;
    float across = side < 2 ? ${SIDE} : ${RAIL};
    /* along the side; the light slides as the window turns */
    float t = side < 2 ? v / size.y - turn.y * 0.55 : u / size.x + turn.x * 0.55;
    float c = clamp(n, 0.0, 0.999);
    vec3 col;

    /* the face under this point: outer frame, sash or bead */
    int ring = c < 0.465 ? 0 : c < 0.765 ? 1 : 2;
    float from = ring == 0 ? 0.0 : ring == 1 ? 0.489 : 0.772;
    float to = ring == 0 ? 0.4415 : ring == 1 ? 0.752 : 0.96;
    float g = curveAt(float(side * 3 + ring), t);
    g *= 1.07 - 0.14 * clamp((c - from) / (to - from), 0.0, 1.0); // a little rounder than flat

    bool front = vSpot.w > 0.55 && (vSpot.z < 0.0095 || vSpot.z > deep - 0.0095);
    if (front) {

      /* brushed along its length */
      float grain = (n * across) / 0.0013;
      float fine = clamp(1.6 - fwidth(grain) * 1.4, 0.0, 1.0);
      float streak = mix(hash(floor(grain)), hash(floor(grain) + 1.0), smoothstep(0.2, 0.8, fract(grain)));
      g *= 1.0 + (streak - 0.5) * 0.1 * fine;
      col = metal(g);

      /* the shadow gaps: between frame and sash, between sash and bead, and under the bead's lip */
      float w = max(fwidth(n), 1e-5);
      float joint = cover((n - 0.4655) * across, 0.0235 * across);
      float groove = cover((n - 0.7615) * across, 0.0105 * across);
      float lip = side == 3 ? smoothstep(0.962 - w, 0.962 + w, n) : smoothstep(0.945 - w, 0.945 + w, n);
      col = mix(col, vec3(0.008, 0.022, 0.036), joint * 0.97);
      col = mix(col, vec3(0.020, 0.032, 0.048), groove * 0.85);
      col = mix(col, vec3(0.006, 0.016, 0.028), lip * 0.94);

      /* the lines of light */
      for (int i = 0; i < 4; i++) {
        vec2 spec = lineSpec[side * 4 + i];
        float x = (n - spec.x) * across;
        float k = curveAt(float(12 + side * 4 + i), t);
        float a = cover(x, spec.y);
        col = mix(col, metal(k), a * smoothstep(0.0, 0.12, k));
        col += metal(k) * exp(-abs(x) / (spec.y * 2.2)) * 0.09 * k * (1.0 - a); // its bloom
      }

      /* the corner joints, cut at 45 degrees: two bright edges with a hair of shadow between */
      vec2 q = vec2(min(u, size.x - u), min(v, size.y - v));
      float m = (q.x * ${RAIL} - q.y * ${SIDE}) / length(vec2(${SIDE}, ${RAIL}));
      bool rightHalf = u > size.x * 0.5;
      bool lowHalf = v > size.y * 0.5;
      float glint = lowHalf ? (rightHalf ? 0.56 : 0.86) : (rightHalf ? 0.93 : 0.98);
      float inStack = (1.0 - smoothstep(0.93, 0.965, n)) * (1.0 - 0.8 * joint);
      float pair = max(cover(m - 0.0033, 0.0018), cover(m + 0.0030, 0.0013) * 0.85);
      col = mix(col, vec3(0.012, 0.022, 0.035), cover(m, 0.0015) * inStack * 0.8);
      col = mix(col, vec3(glint), pair * inStack * (0.98 - 0.14 * n));
      col += vec3(glint * glint) * exp(-abs(m) / 0.009) * 0.17 * inStack;

      /* top left: the key light blooms on the corner */
      if (!lowHalf && !rightHalf) col += vec3(0.80, 0.86, 0.92) * exp(-length(q) / 0.075) * 0.16 * (1.0 - joint) * (1.0 - lip);

      if (vSpot.z > deep * 0.5) col *= 0.7; // the back of the window
    } else {
      /* sides, ends and returns */
      vec3 nn = normalize(vNormal_);
      if (!gl_FrontFacing) nn = -nn;
      float key = pow(max(dot(nn, normalize(vec3(-0.55, 0.74, 0.38))), 0.0), 2.2);
      float fall = 1.0 - 0.55 * clamp(v / size.y, 0.0, 1.0);
      col = metal(0.085 + 0.50 * key * fall + 0.05 * abs(nn.x));
      /* closed, these are only the hair-fine grooves in the faces: keep them a shade under the face around them */
      col = mix(metal(g * 0.8), col, smoothstep(0.0, 0.25, max(open, abs(turn.x) + abs(turn.y))));
    }

    col = max(col, vec3(0.075, 0.090, 0.108) * open); // loose bars must not sink into the black
    col += (hash(dot(gl_FragCoord.xy, vec2(0.1299, 0.7823))) - 0.5) / 200.0; // no banding
    gl_FragColor = vec4(col, opacity);
  }
`;

export interface Gunmetal {
  /** per frame: how solid, how far apart (0..1), and how far the window has turned from rest */
  update(opacity: number, open: number, turnY: number, turnX: number): void;
}

/**
 * Puts the finish on the profiles. Call with the window assembled and unturned: where each point sits on the closed window
 * is written into its geometry here.
 */
export function paintProfiles(meshes: THREE.Mesh[]): Gunmetal {
  const box = new THREE.Box3();
  for (const m of meshes) box.expandByObject(m);
  const { tex, rows } = lightTable();
  const uniforms = {
    table: { value: tex },
    rows: { value: rows },
    size: { value: new THREE.Vector2(box.max.x - box.min.x, box.max.y - box.min.y) },
    deep: { value: box.max.z - box.min.z },
    lineSpec: { value: LINES.flat().map((l) => new THREE.Vector2(l.at, l.half)) },
    turn: { value: new THREE.Vector2() },
    open: { value: 0 },
    opacity: { value: 1 },
  };
  /* one material for every bar; present from the start as see-through, so fading later needs no new shader */
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: true });
  material.forceSinglePass = true;

  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const normalMatrix = new THREE.Matrix3();
  for (const mesh of meshes) {
    const geo = mesh.geometry;
    const pos = geo.attributes.position;
    const nor = geo.attributes.normal;
    const spot = new Float32Array(pos.count * 4);
    normalMatrix.getNormalMatrix(mesh.matrixWorld);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      n.fromBufferAttribute(nor, i).applyMatrix3(normalMatrix).normalize();
      spot.set([v.x - box.min.x, box.max.y - v.y, box.max.z - v.z, Math.abs(n.z)], i * 4);
    }
    geo.setAttribute("spot", new THREE.BufferAttribute(spot, 4));
    mesh.material = material;
  }

  return {
    update(opacity, open, turnY, turnX) {
      uniforms.opacity.value = opacity;
      uniforms.open.value = open;
      uniforms.turn.value.set(turnY, turnX);
      material.depthWrite = opacity > 0.995; // see-through bars must not hide what is behind them
    },
  };
}

/**
 * The black lever and its plate: the highlight the key light leaves on the rounded top of the lever, a fine one down its
 * left side and another round the top of the plate. Added on top of the materials, so the parts can still be recoloured
 * once explored. `amount` is shared: 1 closed, 0 explored. Call with the window assembled and unturned.
 */
export function glossHandle(meshes: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>[], amount: { value: number }) {
  const boxes = meshes.map((m) => new THREE.Box3().setFromObject(m));
  const front = Math.max(...boxes.map((b) => b.max.z));
  const lever = boxes.find((b) => b.max.z === front);
  if (!lever) return;
  const v = new THREE.Vector3();
  for (const mesh of meshes) {
    const geo = mesh.geometry.clone();
    const pos = geo.attributes.position;
    const at = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      /* from the lever's left edge, down from its top, and behind its front */
      at.set([v.x - lever.min.x, lever.max.y - v.y, front - v.z], i * 3);
    }
    geo.setAttribute("lever", new THREE.BufferAttribute(at, 3));
    mesh.geometry = geo;
    const size = new THREE.Vector2(lever.max.x - lever.min.x, lever.max.y - lever.min.y);
    mesh.material.onBeforeCompile = (shader) => {
      shader.uniforms.gloss = amount;
      shader.uniforms.leverSize = { value: size };
      shader.vertexShader = "attribute vec3 lever;\nvarying vec3 vLever;\n" + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  vLever = lever;");
      shader.fragmentShader =
        "uniform float gloss;\nuniform vec2 leverSize;\nvarying vec3 vLever;\n" +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          /* glsl */ `
          {
            vec3 at = vLever;
            float onLever = 1.0 - smoothstep(0.030, 0.040, at.z);
            float x = at.x / leverSize.x;
            float cap = exp(-pow((at.y - 0.0085) / 0.0055, 2.0)) * exp(-pow((x - 0.38) / 0.34, 2.0));
            float stripe = exp(-pow((x - 0.30) / 0.085, 2.0)) * smoothstep(0.010, 0.030, at.y) * (1.0 - 0.8 * smoothstep(0.03, leverSize.y, at.y));
            float graze = pow(1.0 - clamp(abs(normal.z), 0.0, 1.0), 2.0);
            float above = pow(max(dot(normal, normalize(vec3(-0.3, 0.9, 0.32))), 0.0), 6.0);
            outgoingLight += gloss * vec3(0.84, 0.92, 1.0) * (onLever * (cap * 0.8 + stripe * 0.095) + graze * 0.03 + above * 0.32 + 0.0016);
          }
          #include <opaque_fragment>`
        );
    };
    mesh.material.customProgramCacheKey = () => "handle-gloss";
    mesh.material.needsUpdate = true;
  }
}
