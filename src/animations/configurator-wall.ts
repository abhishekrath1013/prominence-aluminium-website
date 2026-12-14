import { mountConfigurator, type CfgFinish } from "./configurator";
import { suggest, type ProductConfig, type TypeConfig } from "../data/size-limits";

/* ==========================================================================
   The window-in-a-wall section (src/components/ConfiguratorWall.astro).

   The window, its finish, the frame width and opening it are the same code as
   the "Tailored to your taste" section (configurator.ts); this file adds what
   belongs to the glass panel in front of the room:
     - the system's name follows the chosen type;
     - the dark capsule slides along the type control;
     - reset puts the window back as it was first shown;
     - the view drifts a little against the frame as the pointer moves, and a
       highlight on the panel follows it (not with prefers-reduced-motion);
     - the panel rises into place when the section is first reached.

   On a product page (data-product on the section) the panel also has a width
   and a height slider instead of the frame-width one. The window is drawn at the
   chosen size (scaled down only when it would no longer fit the wall), and once
   the size passes what that system is rated for (data/size-limits.ts) a notice
   comes up above the panel, with the system that does cover it.
   ========================================================================== */

/** how the window is first shown, and what "Reset" returns to */
export const WALL_START = { model: "fold", finish: "Slate", width: 33 } as const;

/** the largest window the wall can show at scale (mm); a bigger opening is drawn proportionally smaller */
const DRAW = { w: 2800, h: 1600 };
/** the narrowest frame face still drawn (mm), so a very large opening keeps a visible frame */
const FACE_MIN = 14;

const metres = (mm: number) => `${(mm / 1000).toFixed(2)} m`;

export function mountConfiguratorWall(root: HTMLElement) {
  const finishes = JSON.parse(root.dataset.finishes ?? "[]") as CfgFinish[];
  const product = root.dataset.product ? (JSON.parse(root.dataset.product) as ProductConfig) : null;
  const startFinish = product ? "Slate" : WALL_START.finish;

  /** the window at an opening of w × h mm: its drawn size, and the frame face at that scale */
  const draw = (t: TypeConfig, w: number, h: number) => {
    const k = Math.min(1, DRAW.w / w, DRAW.h / h);
    return { w: Math.round(w * k), h: Math.round(h * k), v: Math.max(FACE_MIN, Math.round(t.face * k)) };
  };
  const first = product?.types[0];
  const firstDraw = first ? draw(first, first.startW, first.startH) : null;

  const api = mountConfigurator(root, finishes, {
    size: firstDraw ? { w: firstDraw.w, h: firstDraw.h } : { w: 2800, h: 1600 },
    model: first ? first.key : WALL_START.model,
    finish: startFinish,
    soft: true,
    studio: true,
  });

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const models = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-cfg-model]"));
  const seg = root.querySelector<HTMLElement>("[data-cw-seg]");
  const title = root.querySelector<HTMLElement>("[data-cw-title]")!;
  const sub = root.querySelector<HTMLElement>("[data-cw-sub]")!;
  const bar = root.querySelector<HTMLElement>(".cw__bar")!;

  /* ---------- type ---------- */
  function placeThumb() {
    if (!seg) return;
    const on = models.find((b) => b.getAttribute("aria-pressed") === "true");
    if (!on || !on.offsetWidth) return;
    seg.style.setProperty("--x", `${on.offsetLeft}px`);
    seg.style.setProperty("--w", `${on.offsetWidth}px`);
    seg.classList.add("is-live");
  }
  models.forEach((b) =>
    b.addEventListener("click", () => {
      title.textContent = b.dataset.title ?? "";
      sub.textContent = b.dataset.sub ?? "";
      seg?.classList.add("is-moving");
      placeThumb();
    })
  );
  if (seg) {
    // a resize moves the buttons: follow them at once, without the slide
    new ResizeObserver(() => {
      seg.classList.remove("is-moving");
      placeThumb();
    }).observe(seg);
    void document.fonts?.ready.then(placeThumb);
  }

  /* ---------- size (product pages) ---------- */
  const wIn = root.querySelector<HTMLInputElement>("[data-cw-w]");
  const hIn = root.querySelector<HTMLInputElement>("[data-cw-h]");
  const wOut = root.querySelector<HTMLElement>("[data-cw-w-out]");
  const hOut = root.querySelector<HTMLElement>("[data-cw-h-out]");
  const warn = root.querySelector<HTMLElement>("[data-cw-alert]");
  const alertTitle = root.querySelector<HTMLElement>("[data-cw-alert-title]");
  const alertBody = root.querySelector<HTMLElement>("[data-cw-alert-body]");
  const alertLink = root.querySelector<HTMLAnchorElement>("[data-cw-alert-link]");
  let type: TypeConfig | undefined = first;
  let queued = 0;

  function fill(input: HTMLInputElement, limit: number) {
    const min = Number(input.min);
    const max = Number(input.max);
    input.style.setProperty("--fill", `${((Number(input.value) - min) / (max - min)) * 100}%`);
    input.style.setProperty("--limit", `${((limit - min) / (max - min)) * 100}%`);
  }

  function notice(t: TypeConfig, w: number, h: number) {
    if (!warn || !product) return;
    const over = w > t.limitW || h > t.limitH;
    const was = !warn.hidden;
    if (over) {
      const other = suggest(t.key, w, h, product.slug);
      const kind = t.key === "fold" ? "fold & slide" : t.key;
      alertTitle!.textContent = `Beyond what ${product.name} is rated for`;
      alertBody!.textContent =
        `${metres(w)} × ${metres(h)} is larger than the ${product.name} ${kind} system takes (${t.spec}; up to ${metres(t.limitW)} × ${metres(t.limitH)} overall). ` +
        (other ? `${other.name} is rated for ${other.spec}.` : "That size is beyond our standard systems, and can be made to order.");
      alertLink!.textContent = other ? `View ${other.name}` : "Talk to us";
      alertLink!.href = other ? `/${other.slug}/` : "/contact-us/";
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
    if (!type || !wIn || !hIn) return;
    const w = Number(wIn.value);
    const h = Number(hIn.value);
    wOut!.textContent = metres(w);
    hOut!.textContent = metres(h);
    fill(wIn, type.limitW);
    fill(hIn, type.limitH);
    notice(type, w, h);
    // dragging fires faster than the screen redraws: redraw once per frame
    queued ||= requestAnimationFrame(() => {
      queued = 0;
      const d = draw(type!, Number(wIn.value), Number(hIn.value));
      api.setSize(d.w, d.h, d.v);
    });
  }

  /** the sliders take the range and the first size of a type */
  function useType(t: TypeConfig) {
    type = t;
    if (!wIn || !hIn) return;
    wIn.min = String(t.minW);
    wIn.max = String(t.maxW);
    hIn.min = String(t.minH);
    hIn.max = String(t.maxH);
    wIn.value = String(t.startW);
    hIn.value = String(t.startH);
    resize();
  }

  if (product && wIn && hIn) {
    useType(product.types[0]);
    wIn.addEventListener("input", resize);
    hIn.addEventListener("input", resize);
    models.forEach((b) =>
      b.addEventListener("click", () => {
        const t = product.types.find((x) => x.key === b.dataset.cfgModel);
        if (t) useType(t);
      })
    );
  }

  /* ---------- reset ---------- */
  const openBtn = root.querySelector<HTMLButtonElement>("[data-cfg-open]")!;
  const slider = root.querySelector<HTMLInputElement>("[data-cfg-frame]")!;
  root.querySelector<HTMLButtonElement>("[data-cw-reset]")!.addEventListener("click", () => {
    if (openBtn.getAttribute("aria-pressed") === "true") openBtn.click();
    const startModel = product ? product.types[0].key : WALL_START.model;
    models.find((b) => b.dataset.cfgModel === startModel)?.click();
    root.querySelector<HTMLButtonElement>(`[data-cfg-finish="${finishes.findIndex((f) => f.name === startFinish)}"]`)?.click();
    if (product) {
      useType(product.types[0]); // the type's own button may already have been the pressed one
      return;
    }
    slider.value = String(WALL_START.width);
    slider.dispatchEvent(new Event("input"));
  });

  if (reduce) return;

  /* ---------- the panel arrives ---------- */
  root.dataset.anim = "";
  const seen = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      root.dataset.seen = "";
      seen.disconnect();
    },
    { threshold: 0.4 }
  );
  seen.observe(root);

  /* ---------- depth: the view and the highlight follow the pointer ---------- */
  const target = { x: 0, y: 0 };
  const now = { x: 0, y: 0 };
  let raf = 0;
  function drift() {
    now.x += (target.x - now.x) * 0.07;
    now.y += (target.y - now.y) * 0.07;
    root.style.setProperty("--lx", now.x.toFixed(4));
    root.style.setProperty("--ly", now.y.toFixed(4));
    raf = Math.abs(target.x - now.x) + Math.abs(target.y - now.y) > 0.002 ? requestAnimationFrame(drift) : 0;
  }
  const aim = (x: number, y: number) => {
    target.x = x;
    target.y = y;
    raf ||= requestAnimationFrame(drift);
  };
  root.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const r = root.getBoundingClientRect();
    aim(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
    const p = bar.getBoundingClientRect();
    bar.style.setProperty("--mx", `${e.clientX - p.left}px`);
    bar.style.setProperty("--my", `${e.clientY - p.top}px`);
  });
  root.addEventListener("pointerleave", () => aim(0, 0));
}
