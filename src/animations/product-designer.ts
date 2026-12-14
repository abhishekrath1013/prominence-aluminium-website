import { mountConfigurator, type CfgFinish } from "./configurator";
import { suggest, type ProductConfig, type TypeConfig } from "../data/size-limits";

/* ==========================================================================
   "Configure your window" on a product page (src/components/ProductDesigner.astro): the room with the window on the left and
   the glass control panel on the right, as in the product-page design.

   The window is the one drawn by configurator.ts. Here the panel's own controls are wired:
     - type, finish, the number of panels, width and height, open / close and reset;
     - the window is drawn on a scale that keeps it inside its place on the wall (a bigger opening is drawn smaller, a smaller
       one a little smaller than the first), set as --k on the section;
     - once the size passes what the system is rated for (data/size-limits.ts, per panel) a notice comes up under the window,
       with the system that does cover it.
   ========================================================================== */

/** the largest window the drawing can hold (mm); a bigger opening is drawn proportionally smaller */
const DRAW = { w: 2800, h: 1600 };
/** the narrowest frame face still drawn (mm) */
const FACE_MIN = 14;
/** where the window sits on the wall, in the design's own units (the room is 1657 across): its box, and the box's centre */
const BOX = { w: 640, h: 500 };
/** the size a window is first drawn at fills the box across; others are drawn to the same scale, shrinking to fit */
const REF_W = 1650;

const metres = (mm: number) => `${(mm / 1000).toFixed(2)} m`;

export function mountProductDesigner(root: HTMLElement) {
  const finishes = JSON.parse(root.dataset.finishes ?? "[]") as CfgFinish[];
  const product = JSON.parse(root.dataset.product!) as ProductConfig;
  const startFinish = "Slate";
  const first = product.types[0];

  /** how many panels each type is drawn with now */
  const counts: Record<string, number> = Object.fromEntries(product.types.map((t) => [t.key, t.panelsStart]));
  let type: TypeConfig = first;

  /** the window at an opening of w × h mm: its drawn size (mm), the frame face at that scale, and the scale */
  const draw = (t: TypeConfig, w: number, h: number) => {
    const k = Math.min(1, DRAW.w / w, DRAW.h / h);
    return { w: Math.round(w * k), h: Math.round(h * k), v: Math.max(FACE_MIN, Math.round(t.face * k)), k };
  };
  /** the scale to show it at (design units per drawn mm) */
  const fit = (w: number, h: number, k: number) => {
    const s = Math.min(BOX.w / REF_W, BOX.w / w, BOX.h / h);
    root.style.setProperty("--k", (s / k).toFixed(5));
  };

  const d0 = draw(first, first.startW, first.startH);
  fit(first.startW, first.startH, d0.k);
  const api = mountConfigurator(root, finishes, {
    size: { w: d0.w, h: d0.h },
    model: first.key,
    finish: startFinish,
    soft: true,
    studio: true,
    panels: counts,
  });

  const q = <T extends HTMLElement>(s: string) => root.querySelector<T>(s);
  const qa = <T extends HTMLElement>(s: string) => Array.from(root.querySelectorAll<T>(s));

  /* ---------- type ---------- */
  const models = qa<HTMLButtonElement>("[data-cfg-model]");
  const seg = q<HTMLElement>("[data-pd-seg]");
  const title = q<HTMLElement>("[data-pd-title]")!;
  const sub = q<HTMLElement>("[data-pd-sub]")!;
  function placeThumb() {
    if (!seg) return;
    const on = models.find((b) => b.getAttribute("aria-pressed") === "true");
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
      const mine = b.dataset.type === type.key;
      b.hidden = !mine;
      b.setAttribute("aria-pressed", String(mine && Number(b.dataset.pdPanels) === counts[type.key]));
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
  const limitW = (t: TypeConfig) => (t.panels.length ? Math.round(t.perPanelW * counts[t.key]) : t.limitW);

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
      const other = suggest(t.key, w, h, product.slug);
      const kind = t.key === "fold" ? "fold & slide" : t.key;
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
      fit(W, H, d.k);
      api.setSize(d.w, d.h, d.v);
    });
  }

  /** the sliders take the range and the first size of a type */
  function useType(t: TypeConfig, keepSize = false) {
    type = t;
    wIn.min = String(t.minW);
    wIn.max = String(t.maxW);
    hIn.min = String(t.minH);
    hIn.max = String(t.maxH);
    if (!keepSize) {
      wIn.value = String(t.startW);
      hIn.value = String(t.startH);
    }
    showConfig();
    resize();
  }

  models.forEach((b) =>
    b.addEventListener("click", () => {
      const t = product.types.find((x) => x.key === b.dataset.cfgModel);
      if (!t) return;
      title.textContent = b.dataset.title ?? "";
      sub.textContent = b.dataset.sub ?? "";
      seg?.classList.add("is-moving");
      placeThumb();
      useType(t);
    })
  );

  configBtns.forEach((b) =>
    b.addEventListener("click", () => {
      const n = Number(b.dataset.pdPanels);
      counts[type.key] = n;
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
    for (const t of product.types) counts[t.key] = t.panelsStart;
    models.find((b) => b.dataset.cfgModel === first.key)?.click();
    q<HTMLButtonElement>(`[data-cfg-finish="${finishes.findIndex((f) => f.name === startFinish)}"]`)?.click();
    for (const t of product.types) if (t.panels.length) api.setPanels(t.key, t.panelsStart);
    useType(first); // the first type's own button may already have been the pressed one
  });
}
