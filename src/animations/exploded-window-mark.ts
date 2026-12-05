import * as THREE from "three";

/* ==========================================================================
   How the picked component of "Take the window apart" is made to stand out.

     markable   patches a fitting's material: it can be painted solid green (shaded just enough to keep its form), or dimmed
                while another component is picked.
     spotlight  after the window is drawn, draws a soft green halo round the picked component and then the component itself
                again on a clear depth buffer, so the translucent frame never veils it. The halo matters for the thin parts
                (the friction stay is a few millimetres across): it is what the eye finds first. The smallest components (the
                ball valve, the safety catch ...) also get a pulsing ring round each piece.
   ========================================================================== */

export interface Mark {
  /** 0 as lit -> 1 solid highlight */
  amount: { value: number };
  /** brightness while not highlighted: 1 as lit */
  dim: { value: number };
  /** the highlight, as it reaches the screen */
  colour: { value: THREE.Color };
}

export function markable(material: THREE.MeshPhysicalMaterial): Mark {
  const mark: Mark = { amount: { value: 0 }, dim: { value: 1 }, colour: { value: new THREE.Color() } };
  const before = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.uniforms.markAmount = mark.amount;
    shader.uniforms.markDim = mark.dim;
    shader.uniforms.markColour = mark.colour;
    shader.fragmentShader =
      "uniform float markAmount;\nuniform float markDim;\nuniform vec3 markColour;\n" +
      shader.fragmentShader.replace(
        "#include <dithering_fragment>",
        /* glsl */ `#include <dithering_fragment>
        {
          float facing = abs(normal.z);
          vec3 solid = markColour * (0.66 + 0.3 * clamp(normal.y * 0.5 + 0.5, 0.0, 1.0) + 0.24 * facing) + vec3(0.22) * pow(1.0 - facing, 3.0);
          gl_FragColor.rgb = mix(gl_FragColor.rgb * markDim, solid, markAmount);
        }`
      );
  };
  material.customProgramCacheKey = () => `${key}+mark`;
  return mark;
}

/** the most locator rings at once */
const RINGS = 8;
/** the layer the picked component is drawn on by itself */
const LAYER = 1;
/** halo colour, as it reaches the screen */
const HALO = new THREE.Vector3(0.36, 0.92, 0.4);

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const BLUR = /* glsl */ `
  uniform sampler2D map;
  uniform vec2 stride;
  varying vec2 vUv;
  void main() {
    float sum = texture2D(map, vUv).r * 0.227;
    sum += (texture2D(map, vUv + stride * 1.385).r + texture2D(map, vUv - stride * 1.385).r) * 0.316;
    sum += (texture2D(map, vUv + stride * 3.231).r + texture2D(map, vUv - stride * 3.231).r) * 0.0705;
    gl_FragColor = vec4(sum, sum, sum, 1.0);
  }
`;

const COMPOSE = /* glsl */ `
  uniform sampler2D tight;
  uniform sampler2D wide;
  uniform sampler2D shape;
  uniform vec3 colour;
  uniform float strength;
  uniform vec2 size;          // the view, CSS pixels
  uniform vec3 rings[RINGS];  // the small pieces: where (CSS pixels from the bottom left) and the ring's radius
  uniform int count;
  uniform float time;
  varying vec2 vUv;
  void main() {
    float glow = min(1.0, texture2D(tight, vUv).r * 4.5) * 0.66 + min(1.0, texture2D(wide, vUv).r * 11.0) * 0.4;
    float a = clamp(glow, 0.0, 0.92) * (1.0 - texture2D(shape, vUv).r);
    for (int i = 0; i < RINGS; i++) {
      if (i >= count) break;
      float d = distance(vUv * size, rings[i].xy) - rings[i].z;
      float k = fract(time * 0.55); // a second ring leaves the first, again and again
      float still = smoothstep(1.7, 0.5, abs(d)) * 0.95;
      float going = smoothstep(1.5, 0.3, abs(d - 17.0 * k)) * 0.75 * (1.0 - k);
      a = max(a, max(still, going));
    }
    a *= strength;
    gl_FragColor = vec4(colour * a, a); // laid over the picture, premultiplied
  }
`;

export function createSpotlight(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
  const target = (samples = 0) => new THREE.WebGLRenderTarget(1, 1, { samples, depthBuffer: samples > 0 });
  const shape = target(4);
  const half = { a: target(), b: target() };
  const quarter = { a: target(), b: target() };
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });

  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const screen = new THREE.Scene();
  screen.add(quad);
  const blur = new THREE.ShaderMaterial({
    uniforms: { map: { value: null as THREE.Texture | null }, stride: { value: new THREE.Vector2() } },
    vertexShader: VERT,
    fragmentShader: BLUR,
    depthTest: false,
    depthWrite: false,
  });
  const compose = new THREE.ShaderMaterial({
    defines: { RINGS },
    uniforms: {
      tight: { value: half.a.texture },
      wide: { value: quarter.a.texture },
      shape: { value: shape.texture },
      colour: { value: HALO },
      strength: { value: 0 },
      size: { value: new THREE.Vector2(1, 1) },
      rings: { value: Array.from({ length: RINGS }, () => new THREE.Vector3()) },
      count: { value: 0 },
      time: { value: 0 },
    },
    vertexShader: VERT,
    fragmentShader: COMPOSE,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });

  const pass = (material: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) => {
    quad.material = material;
    renderer.setRenderTarget(to);
    renderer.render(screen, flat);
  };
  /** one soft blur of `from` into pair.a, by way of pair.b; `spread` in the pair's own pixels */
  function soften(from: THREE.Texture, pair: { a: THREE.WebGLRenderTarget; b: THREE.WebGLRenderTarget }, spread: number) {
    blur.uniforms.map.value = from;
    blur.uniforms.stride.value.set(spread / pair.b.width, 0);
    pass(blur, pair.b);
    blur.uniforms.map.value = pair.b.texture;
    blur.uniforms.stride.value.set(0, spread / pair.a.height);
    pass(blur, pair.a);
  }

  let picked: THREE.Mesh[] = [];
  const view = compose.uniforms.size.value as THREE.Vector2;
  const corner = new THREE.Vector3();
  let ringed = false;
  /** where each picked piece is on screen, pieces that nearly touch taken together: one ring round each */
  function locate() {
    compose.uniforms.count.value = 0;
    if (!ringed) return;
    const boxes: THREE.Box2[] = [];
    const point = new THREE.Vector2();
    for (const mesh of picked) {
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      const { min, max } = mesh.geometry.boundingBox!;
      let box = new THREE.Box2();
      for (let i = 0; i < 8; i++) {
        corner.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).applyMatrix4(mesh.matrixWorld).project(camera);
        box.expandByPoint(point.set(((corner.x + 1) / 2) * view.x, ((corner.y + 1) / 2) * view.y));
      }
      for (let j = boxes.length - 1; j >= 0; j--) if (box.clone().expandByScalar(30).intersectsBox(boxes[j])) box = box.union(boxes.splice(j, 1)[0]);
      boxes.push(box);
    }
    const rings = compose.uniforms.rings.value as THREE.Vector3[];
    const found = boxes.slice(0, RINGS);
    found.forEach((b, i) => {
      b.getCenter(point);
      rings[i].set(point.x, point.y, Math.max(19, Math.max(b.max.x - b.min.x, b.max.y - b.min.y) / 2 + 9));
    });
    compose.uniforms.count.value = found.length;
  }
  return {
    /** `ring`: the component is too small to find by colour alone */
    select(meshes: THREE.Mesh[], ring: boolean) {
      ringed = ring;
      for (const m of picked) m.layers.disable(LAYER);
      picked = meshes;
      for (const m of picked) m.layers.enable(LAYER);
    },
    /** `width` and `height` in CSS pixels: the halo is worked out at half and quarter of that, whatever the screen's density */
    resize(width: number, height: number) {
      view.set(width, height);
      const size = (t: THREE.WebGLRenderTarget, k: number) => t.setSize(Math.max(1, Math.round(width * k)), Math.max(1, Math.round(height * k)));
      size(shape, 0.5);
      size(half.a, 0.5);
      size(half.b, 0.5);
      size(quarter.a, 0.25);
      size(quarter.b, 0.25);
    },
    /** call straight after the window has been drawn. `amount` 0..1; `time` in seconds drives a slow breathing */
    draw(amount: number, time: number) {
      const mask = camera.layers.mask;
      const auto = renderer.autoClear;
      // the picked component's silhouette
      camera.layers.set(LAYER);
      scene.overrideMaterial = white;
      renderer.setRenderTarget(shape);
      renderer.clear();
      renderer.render(scene, camera);
      scene.overrideMaterial = null;
      // ... spread into a close halo and a wide one
      soften(shape.texture, half, 1.6);
      soften(half.a.texture, half, 2.4);
      soften(half.a.texture, quarter, 1.8);
      soften(quarter.a.texture, quarter, 3.0);
      // lay the halo over the picture, then the component itself in front of everything
      renderer.autoClear = false;
      locate();
      compose.uniforms.time.value = time;
      compose.uniforms.strength.value = amount * (0.88 + 0.12 * Math.sin(time * 2.6));
      pass(compose, null);
      renderer.clearDepth();
      if (amount > 0.35) renderer.render(scene, camera);
      renderer.autoClear = auto;
      camera.layers.mask = mask;
    },
  };
}
