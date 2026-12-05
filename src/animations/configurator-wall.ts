import { mountConfigurator, type CfgFinish } from "./configurator";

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
   ========================================================================== */

/** how the window is first shown, and what "Reset" returns to */
export const WALL_START = { model: "fold", finish: "Slate", width: 100 } as const;

export function mountConfiguratorWall(root: HTMLElement) {
  const finishes = JSON.parse(root.dataset.finishes ?? "[]") as CfgFinish[];
  mountConfigurator(root, finishes, {
    size: { w: 2800, h: 1600 },
    model: WALL_START.model,
    finish: WALL_START.finish,
    soft: true,
    studio: true,
  });

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const models = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-cfg-model]"));
  const seg = root.querySelector<HTMLElement>("[data-cw-seg]")!;
  const title = root.querySelector<HTMLElement>("[data-cw-title]")!;
  const sub = root.querySelector<HTMLElement>("[data-cw-sub]")!;
  const bar = root.querySelector<HTMLElement>(".cw__bar")!;

  /* ---------- type ---------- */
  function placeThumb() {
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
      seg.classList.add("is-moving");
      placeThumb();
    })
  );
  // a resize moves the buttons: follow them at once, without the slide
  new ResizeObserver(() => {
    seg.classList.remove("is-moving");
    placeThumb();
  }).observe(seg);
  void document.fonts?.ready.then(placeThumb);

  /* ---------- reset ---------- */
  const openBtn = root.querySelector<HTMLButtonElement>("[data-cfg-open]")!;
  const slider = root.querySelector<HTMLInputElement>("[data-cfg-frame]")!;
  root.querySelector<HTMLButtonElement>("[data-cw-reset]")!.addEventListener("click", () => {
    if (openBtn.getAttribute("aria-pressed") === "true") openBtn.click();
    models.find((b) => b.dataset.cfgModel === WALL_START.model)?.click();
    root.querySelector<HTMLButtonElement>(`[data-cfg-finish="${finishes.findIndex((f) => f.name === WALL_START.finish)}"]`)?.click();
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
