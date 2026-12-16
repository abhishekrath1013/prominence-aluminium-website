import { mountConfigurator, type CfgFinish } from "./configurator";
import { suggest, type CfgKind, type ProductConfig, type TypeConfig } from "../data/size-limits";

/* ==========================================================================
   "Configure your window" on a product page (src/components/ProductDesigner.astro): the room with the window on the left and
   the glass control panel on the right, as in the product-page design.

   The window is the one drawn by configurator.ts. Here the panel's own controls are wired:
     - windows or doors, type, finish, the number of panels, width and height, open / close and reset;
     - a door is drawn standing on the room's floor, at its own scale, with the garden behind it;
     - the window is drawn on a scale that keeps it inside its place on the wall (a bigger opening is drawn smaller, a smaller
       one a little smaller than the first), set as --k on the section;
     - once the size passes what the system is rated for (data/size-limits.ts, per panel) a notice comes up under the window,
       with the system that does cover it.
   ========================================================================== */

/** the largest window and door the drawing can hold (mm); a bigger opening is drawn proportionally smaller */
const DRAW: Record<CfgKind, { w: number; h: number }> = { window: { w: 2800, h: 1600 }, door: { w: 2800, h: 2100 } };
/** the narrowest frame face still drawn (mm) */
const FACE_MIN = 14;
/** the space a window or door has on the wall, in the design's own units (the room is 1657 across) */
const BOX: Record<CfgKind, { w: number; h: number }> = { window: { w: 633, h: 491 }, door: { w: 800, h: 610 } };
/** the largest scale (design units per real mm): smaller openings are drawn to it, bigger ones shrink to fit their box */
const SCALE: Record<CfgKind, number> = { window: 633 / 1650, door: 560 / 1900 };
/** on a narrow screen the canvas is only 700 units across */
const NARROW_DOOR_W = 640;

const metres = (mm: number) => `${(mm / 1000).toFixed(2)} m`;

export function mountProductDesigner(root: HTMLElement) {
  const finishes = JSON.parse(root.dataset.finishes ?? "[]") as CfgFinish[];
  const product = JSON.parse(root.dataset.product!) as ProductConfig;
  const startFinish = "Slate";
  const first = product.types[0];

  /** how many panels each type is drawn with now */
  const counts: Record<string, number> = Object.fromEntries(product.types.map((t) => [t.id, t.panelsStart]));
  let type: TypeConfig = first;

  /** the drawing at an opening of w × h mm: its drawn size (mm), the frame face at that scale, and the scale */
  const draw = (t: TypeConfig, w: number, h: number) => {
    const k = Math.min(1, DRAW[t.kind].w / w, DRAW[t.kind].h / h);
    return { w: Math.round(w * k), h: Math.round(h * k), v: Math.max(FACE_MIN, Math.round(t.face * k)), k };
  };
  /** the scale to show it at (design units per drawn mm), and the drawn height, which is what stands a door on the floor */
  const fit = (t: TypeConfig, w: number, h: number, k: number) => {
    const box = BOX[t.kind];
    const boxW = t.kind === "door" && window.matchMedia("(max-width: 900px)").matches ? NARROW_DOOR_W : box.w;
    const scale = Math.min(SCALE[t.kind], boxW / w, box.h / h);
    root.style.setProperty("--k", (scale / k).toFixed(5));
    root.style.setProperty("--dw", String(Math.round(w * k)));
    root.style.setProperty("--dh", String(Math.round(h * k)));
  };

  const d0 = draw(first, first.startW, first.startH);
  fit(first, first.startW, first.startH, d0.k);
  const api = mountConfigurator(root, finishes, {
    size: { w: d0.w, h: d0.h },
    model: first.key,
    finish: startFinish,
    soft: true,
    studio: true,
    door: first.kind === "door",
    panels: { [first.key]: first.panelsStart },
  });

  const q = <T extends HTMLElement>(s: string) => root.querySelector<T>(s);
  const qa = <T extends HTMLElement>(s: string) => Array.from(root.querySelectorAll<T>(s));

  /* ---------- windows or doors, and the type ---------- */
  const models = qa<HTMLButtonElement>("[data-cfg-model]");
  const kindBtns = qa<HTMLButtonElement>("[data-pd-kind]");
  const typeBtns = qa<HTMLButtonElement>("[data-pd-type]");
  const typeBox = q<HTMLElement>("[data-pd-types]");
  const seg = q<HTMLElement>("[data-pd-seg]");
  const sub = q<HTMLElement>("[data-pd-sub]")!;
  const nouns = qa<HTMLElement>("[data-pd-noun]");
  function placeThumb() {
    if (!seg) return;
    const on = typeBtns.find((b) => b.getAttribute("aria-pressed") === "true");
    if (!on || !on.offsetWidth) return;
    seg.style.setProperty("--x", `${on.offsetLeft}px`);
    seg.style.setProperty("--w", `${on.offsetWidth}px`);
    seg.classList.add("is-live");
  }
  if (seg) {
    new ResizeObserver(() => {
      seg.classList.remove("is-moving");
      placeThumb();
    }).observe(seg);
    void document.fonts?.ready.then(placeThumb);
  }

  /* ---------- panels ---------- */
  const configBox = q<HTMLElement>("[data-pd-config]");
  const configBtns = qa<HTMLButtonElement>("[data-pd-panels]");
  function showConfig() {
    const has = type.panels.length > 0;
    if (configBox) configBox.hidden = !has;
    configBtns.forEach((b) => {
      const mine = b.dataset.type === type.id;
      b.hidden = !mine;
      b.setAttribute("aria-pressed", String(mine && Number(b.dataset.pdPanels) === counts[type.id]));
    });
  }

  /* ---------- size ---------- */
  const wIn = q<HTMLInputElement>("[data-pd-w]")!;
  const hIn = q<HTMLInputElement>("[data-pd-h]")!;
  const wOut = q<HTMLElement>("[data-pd-w-out]")!;
  const hOut = q<HTMLElement>("[data-pd-h-out]")!;
  const warn = q<HTMLElement>("[data-pd-alert]")!;
  const alertTitle = q<HTMLElement>("[data-pd-alert-title]")!;
  const alertBody = q<HTMLElement>("[data-pd-alert-body]")!;
  const alertLink = q<HTMLAnchorElement>("[data-pd-alert-link]")!;
  let queued = 0;

  /** what the current type and panel count is rated for (mm) */
  const limitW = (t: TypeConfig) => (t.panels.length ? Math.round(t.perPanelW * counts[t.id]) : t.limitW);

  function fill(input: HTMLInputElement, limit: number) {
    const min = Number(input.min);
    const max = Number(input.max);
    input.style.setProperty("--fill", `${((Number(input.value) - min) / (max - min)) * 100}%`);
    input.style.setProperty("--limit", `${Math.min(100, ((limit - min) / (max - min)) * 100)}%`);
  }

  function notice(t: TypeConfig, w: number, h: number) {
    const lw = limitW(t);
    const over = w > lw || h > t.limitH;
    const was = !warn.hidden;
    if (over) {
      const other = suggest(t.key, t.kind, w, h, product.slug);
      const kind = t.key === "fold" ? "fold & slide door" : `${t.key} ${t.kind}`;
      alertTitle.textContent = `Beyond what ${product.name} is rated for`;
      alertBody.textContent =
        `${metres(w)} × ${metres(h)} is larger than the ${product.name} ${kind} system takes (${t.spec}; up to ${metres(lw)} × ${metres(t.limitH)} overall). ` +
        (other ? `${other.name} is rated for ${other.spec}.` : "That size is beyond our standard systems, and can be made to order.");
      alertLink.textContent = other ? `View ${other.name}` : "Talk to us";
      alertLink.href = other ? `/${other.slug}/` : "/contact-us/";
    }
    warn.hidden = !over;
    if (over && !was) {
      warn.classList.remove("is-on");
      void warn.offsetWidth;
      warn.classList.add("is-on");
    }
    root.toggleAttribute("data-over", over);
  }

  function resize() {
    const w = Number(wIn.value);
    const h = Number(hIn.value);
    wOut.textContent = metres(w);
    hOut.textContent = metres(h);
    fill(wIn, limitW(type));
    fill(hIn, type.limitH);
    notice(type, w, h);
    // dragging fires faster than the screen redraws: redraw once per frame
    queued ||= requestAnimationFrame(() => {
      queued = 0;
      const W = Number(wIn.value);
      const H = Number(hIn.value);
      const d = draw(type, W, H);
      fit(type, W, H, d.k);
      api.setSize(d.w, d.h, d.v);
    });
  }

  /** the sliders take the range and the first size of a type */
  function useType(t: TypeConfig) {
    type = t;
    wIn.min = String(t.minW);
    wIn.max = String(t.maxW);
    hIn.min = String(t.minH);
    hIn.max = String(t.maxH);
    wIn.value = String(t.startW);
    hIn.value = String(t.startH);
    showConfig();
    resize();
  }

  /** show a type: the panel's buttons, the wall, the drawing (window or door) and the sliders follow it */
  function choose(t: TypeConfig) {
    const kindChanged = t.kind !== type.kind;
    // a window left open is closed before it becomes something else
    const opener = q<HTMLButtonElement>("[data-cfg-open]");
    if (kindChanged && opener?.getAttribute("aria-pressed") === "true") opener.click();
    root.dataset.kind = t.kind;
    sub.textContent = t.sub;
    for (const n of nouns) n.textContent = n.classList.contains("sr-only") ? ` ${t.kind}` : t.kind;
    for (const b of kindBtns) b.setAttribute("aria-pressed", String(b.dataset.pdKind === t.kind));
    for (const b of typeBtns) {
      b.hidden = b.dataset.kind !== t.kind;
      b.setAttribute("aria-pressed", String(b.dataset.pdType === t.id));
    }
    if (typeBox) typeBox.hidden = product.types.filter((x) => x.kind === t.kind).length < 2;
    seg?.classList.toggle("is-moving", !kindChanged);
    placeThumb();
    api.setDoor(t.kind === "door");
    api.setPanels(t.key, counts[t.id]);
    models.find((b) => b.dataset.cfgModel === t.key)?.click();
    useType(t);
  }

  typeBtns.forEach((b) => b.addEventListener("click", () => choose(product.types.find((t) => t.id === b.dataset.pdType)!)));
  kindBtns.forEach((b) =>
    b.addEventListener("click", () => {
      if (b.dataset.pdKind !== type.kind) choose(product.types.find((t) => t.kind === b.dataset.pdKind)!);
    })
  );

  configBtns.forEach((b) =>
    b.addEventListener("click", () => {
      const n = Number(b.dataset.pdPanels);
      counts[type.id] = n;
      api.setPanels(type.key, n);
      showConfig();
      resize();
    })
  );

  wIn.addEventListener("input", resize);
  hIn.addEventListener("input", resize);
  useType(first);

  /* ---------- reset ---------- */
  const openBtn = q<HTMLButtonElement>("[data-cfg-open]")!;
  q<HTMLButtonElement>("[data-pd-reset]")!.addEventListener("click", () => {
    if (openBtn.getAttribute("aria-pressed") === "true") openBtn.click();
    for (const t of product.types) counts[t.id] = t.panelsStart;
    q<HTMLButtonElement>(`[data-cfg-finish="${finishes.findIndex((f) => f.name === startFinish)}"]`)?.click();
    choose(first);
  });
}
