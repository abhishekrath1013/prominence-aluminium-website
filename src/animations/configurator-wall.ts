import { mountConfigurator, type CfgFinish } from "./configurator";

/* ==========================================================================
   The full-wall configurator (src/components/ConfiguratorWall.astro).

   The window, its finish and the frame-width slider are the same code as the "Tailored to your taste" section
   (configurator.ts); this file only adds the view outside, which is a looping video:
     - the two buttons choose which video shows (the other one fades out and is paused);
     - a video is fetched only when the section is close to the screen, and plays only while it is on screen;
     - with prefers-reduced-motion the still picture (the video's poster) is shown instead of playing.
   ========================================================================== */

export function mountConfiguratorWall(root: HTMLElement) {
  mountConfigurator(root, JSON.parse(root.dataset.finishes ?? "[]") as CfgFinish[]);

  const wall = root.querySelector<HTMLElement>("[data-wn]")!;
  const videos = new Map(Array.from(root.querySelectorAll<HTMLVideoElement>("[data-wn-vid]")).map((v) => [v.dataset.wnVid!, v]));
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-cw-view]"));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let current = wall.dataset.view ?? "";
  let near = false;
  let visible = false;

  function fetchVideo(v: HTMLVideoElement) {
    if (v.getAttribute("src") || !v.dataset.src) return;
    v.preload = "auto";
    v.src = v.dataset.src;
  }

  /** the shown video plays (while the section is on screen); the others stop */
  function sync() {
    videos.forEach((v, key) => {
      if (key === current && near) fetchVideo(v);
      if (reduce) return;
      if (key === current && visible && !document.hidden) void v.play().catch(() => void 0);
      else if (key !== current) setTimeout(() => key !== current && v.pause(), 1200); // after it has faded out
      else v.pause();
    });
  }

  function choose(key: string) {
    current = key;
    wall.dataset.view = key;
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cwView === key)));
    const v = videos.get(key);
    if (v) fetchVideo(v);
    sync();
  }
  buttons.forEach((b) => {
    // start fetching the other video as soon as the visitor shows interest in it
    for (const type of ["pointerenter", "focus", "touchstart"]) b.addEventListener(type, () => { const v = videos.get(b.dataset.cwView!); if (v) fetchVideo(v); }, { once: true, passive: true });
    b.addEventListener("click", () => choose(b.dataset.cwView!));
  });

  new IntersectionObserver(
    (en) => {
      near = en.some((e) => e.isIntersecting);
      sync();
    },
    { rootMargin: "100% 0px 100% 0px" }
  ).observe(root);
  new IntersectionObserver((en) => {
    visible = en.some((e) => e.isIntersecting);
    sync();
  }).observe(root);
  document.addEventListener("visibilitychange", sync);
}
