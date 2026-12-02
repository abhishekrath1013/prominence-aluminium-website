import { mountConfigurator, type CfgFinish } from "./configurator";

/* ==========================================================================
   The full-wall configurator (src/components/ConfiguratorWall.astro).

   The window, its colour and the frame-width slider are the same code as the "Tailored to your taste" section
   (configurator.ts); this file only adds the view outside, which is one looping video:
     - it is fetched only when the section is close to the screen, and plays only while it is on screen;
     - with prefers-reduced-motion the still picture (the video's poster) is shown instead of playing.
   ========================================================================== */

export function mountConfiguratorWall(root: HTMLElement) {
  mountConfigurator(root, JSON.parse(root.dataset.finishes ?? "[]") as CfgFinish[]);

  const video = root.querySelector<HTMLVideoElement>("[data-wn-vid]");
  if (!video) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let visible = false;

  function fetchVideo() {
    if (!video || video.getAttribute("src") || !video.dataset.src) return;
    video.preload = "auto";
    video.src = video.dataset.src;
  }
  function sync() {
    if (!video || reduce) return;
    if (visible && !document.hidden) void video.play().catch(() => void 0);
    else video.pause();
  }

  new IntersectionObserver(
    (en) => {
      if (en.some((e) => e.isIntersecting)) fetchVideo();
    },
    { rootMargin: "100% 0px 100% 0px" }
  ).observe(root);
  new IntersectionObserver((en) => {
    visible = en.some((e) => e.isIntersecting);
    sync();
  }).observe(root);
  document.addEventListener("visibilitychange", sync);
}
