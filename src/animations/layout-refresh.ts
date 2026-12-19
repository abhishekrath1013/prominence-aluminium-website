import { ScrollTrigger } from "gsap/ScrollTrigger";

/* ==========================================================================
   Keeps the pinned sections in step with the page.
   ScrollTrigger works out where every pin starts and ends from the layout as it was when it last measured. If the page above a pin
   then grows or shrinks (an image that loads late, a font swap, the window height crossing a breakpoint so the hero changes from the
   docked layout to the pinned one, browser zoom, dev tools opening), those numbers are stale and a pinned section such as "Take the
   window apart" starts too early and lands on top of the section above it.
   So: whenever the height of the page changes, measure again (after a short pause, once the change has settled).
   ========================================================================== */

let last = document.documentElement.scrollHeight;
let timer: ReturnType<typeof setTimeout> | undefined;

// ScrollTrigger's own measuring adds and removes pin spacers; take the height as it is after that as the new baseline
ScrollTrigger.addEventListener("refresh", () => {
  last = document.documentElement.scrollHeight;
});

const check = () => {
  if (Math.abs(document.documentElement.scrollHeight - last) <= 4) return;
  clearTimeout(timer);
  timer = setTimeout(() => ScrollTrigger.refresh(), 200);
};

if ("ResizeObserver" in window) new ResizeObserver(check).observe(document.body);
addEventListener("load", () => setTimeout(check, 600));
(document.fonts?.ready ?? Promise.resolve()).then(() => setTimeout(check, 100));
