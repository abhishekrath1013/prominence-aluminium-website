import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { robusComponents as comps } from "../data/robus-components";
import type { ExplodedScene, Family } from "./exploded-window-scene";
import type { PartViewer } from "./part-viewer";

gsap.registerPlugin(ScrollTrigger);

/* ==========================================================================
   "Take the window apart" (src/components/ExplodedWindow.astro).

     scroll   the section is pinned. Five wheel clicks' worth of scroll (STEPS x STEP_PX) take the window from assembled
              to exploded; scrolling back puts it together again. Then a little more scroll is held (HOLD_PX) so the
              exploded window isn't scrolled past the moment it is complete. The list of components is on the right
              from the start (wide screens); picking one here scrolls the window apart first.
     ready    fully exploded. On phones the list animates in now, as a row of chips. The window can be dragged round,
              all the way.
     explore  the last explode (the tween E, 0 -> 1): fittings lift and the frame turns translucent; pick a component on
              the window or in the list: it turns green with a halo and the rest dims. There is no separate
              button: pressing a list item from "ready" is what explores, and picks it. "Back to the window" (or Escape, or scrolling back up) returns.

   The 3D (three.js, the model, the shaders) is a separate chunk. It is fetched and set up in a quiet moment once the page
   itself has loaded, so the window is already standing there when the visitor arrives. This file is just scroll, state and
   buttons.
   ========================================================================== */

const STEPS = 5;
const STEP_PX = 100; // one notch of a mouse wheel: five clicks explode it
const HOLD_PX = 300;
/** counts as fully exploded from here (the last sliver of the explode isn't worth waiting for) */
const READY_AT = 0.985;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function mountExplodedWindow(root: HTMLElement) {
  const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const $$ = <T extends HTMLElement>(s: string) => Array.from(root.querySelectorAll<T>(s));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const pin = $("[data-xw-pin]");
  const host = $("[data-xw-3d]");
  const tip = $("[data-xw-tip]");
  const pips = $$("[data-xw-pip]");
  const items = $$("[data-xw-item]");
  const intro = $("[data-xw-intro]");
  const picks = $$<HTMLButtonElement>("[data-xw-pick]");
  const stage = $("[data-xw-stage]");
  const partHost = $("[data-xw-part]");
  const order = comps.map((c) => c.id);

  const S = { p: 0, explore: false, pick: null as Family | null };
  const E = { v: 0 }; // 0 -> 1, the last explode
  let scene: ExplodedScene | null = null;
  let loading: Promise<ExplodedScene | null> | null = null;
  let visible = false;
  let st: ScrollTrigger | null = null;
  /** picked from the list while the window was still together: explored as soon as it is apart */
  let pending: { id: Family; until: number } | null = null;

  const state = (v: "scroll" | "ready" | "explore") => (root.dataset.state = v);

  /* ---------------- the components change by themselves ---------------- */
  // Once the window is apart it opens by itself and walks through the components one by one. A click on a component (in the
  // list or on the window) shows that one and holds it for a while before the walk goes on; "Back to the window" stops it.
  const CYCLE_MS = 5500;
  const IDLE_MS = 12000;
  const START_MS = 2200;
  let autoOff = false;
  let lastUser = -IDLE_MS;
  let readyAt = Infinity;
  let nextAt = 0; // when the walk may take its next step
  const touched = () => (lastUser = performance.now());
  function autoStep() {
    if (reduce || autoOff || !scene || !visible || document.hidden || S.p < READY_AT) return;
    const now = performance.now();
    if (now - lastUser < IDLE_MS || now < nextAt) return;
    if (!S.explore) {
      if (now - readyAt < START_MS) return;
      startExplore();
      pick(order[0] as Family);
    } else {
      const i = S.pick ? order.indexOf(S.pick) : -1;
      pick(order[(i + 1) % order.length] as Family);
    }
    nextAt = now + CYCLE_MS;
  }
  window.setInterval(autoStep, 500);

  /* ---------------- the 3D, set up ahead of the visitor ---------------- */
  function load() {
    loading ??= import("./exploded-window-scene")
      .then((m) => m.createExplodedScene(host))
      .then((sc) => {
        scene = sc;
        sc.setProgress(S.p);
        sc.setExplore(E.v);
        sc.setFocus(S.pick);
        sc.setActive(visible && !document.hidden);
        sc.onHover(hover);
        sc.onPick((id) => {
          touched();
          pick(id);
        });
        sc.onZoom((zoomed) => (root.dataset.zoom = zoomed ? "on" : ""));
        root.dataset.three = "ready";
        return sc;
      })
      .catch((e) => {
        // no WebGL, or the model failed: keep the photo and the introduction, and give the scroll back
        console.warn("3D explode unavailable, showing the photo instead:", e);
        root.dataset.three = "off";
        st?.kill(true);
        st = null;
        return null;
      });
    return loading;
  }
  new IntersectionObserver(
    (en) => {
      if (en.some((e) => e.isIntersecting)) load();
    },
    { rootMargin: "150% 0px 150% 0px" }
  ).observe(root);

  /* ---------------- the picked component on its own (left side), in the viewer of "Inside the frame" ---------------- */
  const roomForPart = () => !matchMedia("(max-width: 899px)").matches;
  let partViewer: Promise<PartViewer | null> | null = null;
  function getPart() {
    partViewer ??= import("./part-viewer")
      .then((m) => m.createPartViewer(partHost, order))
      .catch((e) => {
        console.warn("3D part view unavailable:", e);
        return null;
      });
    return partViewer;
  }
  const partRuns = () => S.explore && S.pick !== null && visible && !document.hidden;

  /* Don't wait for the visitor to come close: once the page has loaded, set the window up in a quiet moment, and after it the
     viewer of the picked part. (With the browser's data saver on, both still wait until they are needed.) */
  const idle = (fn: () => void) => ("requestIdleCallback" in window ? requestIdleCallback(fn, { timeout: 1200 }) : setTimeout(fn, 200));
  const ahead = () =>
    idle(() =>
      load().then((sc) => {
        if (sc && roomForPart()) idle(() => getPart().then((v) => v?.show(0)));
      })
    );
  if (!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData) {
    if (document.readyState === "complete") ahead();
    else addEventListener("load", ahead, { once: true });
  }

  const run = () => {
    scene?.setActive(visible && !document.hidden);
    partViewer?.then((v) => v?.run(partRuns()));
  };
  new IntersectionObserver((en) => {
    visible = en.some((e) => e.isIntersecting);
    run();
  }).observe(root);
  document.addEventListener("visibilitychange", run);

  /* ---------------- scroll -> explode ---------------- */
  function setProgress(p: number) {
    const wasReady = S.p >= READY_AT;
    S.p = clamp01(p);
    if (S.p >= READY_AT && !wasReady) readyAt = performance.now();
    if (S.p < READY_AT) autoOff = false; // scrolled back up: the show can start again next time
    // the first mark is lit from the start; the other four fill over the five clicks
    pips.forEach((el, i) => el.style.setProperty("--k", String(clamp01(S.p * (STEPS - 1) + 1 - i))));
    const ready = S.p >= READY_AT;
    if (S.explore && !ready) endExplore();
    else if (!S.explore) state(ready ? "ready" : "scroll");
    scene?.setProgress(S.p);
    if (ready && pending) {
      const { id, until } = pending;
      pending = null;
      if (scene && performance.now() < until) {
        startExplore();
        pick(id);
      }
    }
  }

  const span = STEPS * STEP_PX;
  if (reduce) {
    // no pinning, no scrubbing: the window is already apart
    setProgress(1);
  } else {
    st = ScrollTrigger.create({
      trigger: root,
      start: "top top",
      end: `+=${span + HOLD_PX}`,
      pin,
      pinSpacing: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => setProgress((self.progress * (span + HOLD_PX)) / span),
    });
    // a pin added after other triggers were made moves everything below it: let them all measure again
    requestAnimationFrame(() => {
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    });
  }

  /* ---------------- explore ---------------- */
  const dur = (s: number) => (reduce ? 0.01 : s);
  function tweenExplore(to: number, seconds: number) {
    gsap.to(E, { v: to, duration: dur(seconds), ease: "power3.inOut", overwrite: true, onUpdate: () => scene?.setExplore(E.v) });
  }
  function startExplore() {
    if (S.explore || !scene || S.p < READY_AT) return;
    S.explore = true;
    state("explore");
    tweenExplore(1, 1.7);
  }
  function endExplore() {
    if (!S.explore) return;
    S.explore = false;
    pick(null);
    hover(null, 0, 0);
    scene?.resetTurn();
    tweenExplore(0, 1.2);
    state(S.p >= READY_AT ? "ready" : "scroll");
  }
  $("[data-xw-back]").addEventListener("click", () => {
    autoOff = true; // the visitor asked for the closed window: no more walking through the parts
    endExplore();
  });
  $("[data-xw-unzoom]").addEventListener("click", () => scene?.resetZoom());
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !S.explore) return;
    if (S.pick) {
      touched();
      pick(null);
    } else {
      autoOff = true;
      endExplore();
    }
  });

  /* ---------------- picking a component ---------------- */
  function pick(id: Family | null) {
    S.pick = id;
    scene?.setFocus(id);
    intro.hidden = id !== null;
    stage.hidden = id === null || !roomForPart();
    stage.classList.remove("is-ready");
    if (id !== null && roomForPart()) {
      getPart().then(async (v) => {
        if (!v || S.pick !== id) return;
        await v.show(order.indexOf(id)); // resolves once the part is on screen
        if (S.pick === id) stage.classList.add("is-ready");
        v.run(partRuns());
      });
    } else partViewer?.then((v) => v?.run(false));
    items.forEach((el) => (el.hidden = el.dataset.xwItem !== id));
    picks.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.xwPick === id)));
  }
  /** picked while the window is still together: scroll to where it is fully apart */
  function takeApart(id: Family) {
    if (!st || !scene) return;
    pending = { id, until: performance.now() + 6000 };
    const y = st.start + span + HOLD_PX * 0.35;
    const lenis = (window as any).__lenis;
    if (lenis) lenis.scrollTo(y, { duration: 1.5 });
    else scrollTo({ top: y, behavior: "smooth" });
  }
  picks.forEach((b) => {
    const id = b.dataset.xwPick as Family;
    b.addEventListener("click", () => {
      touched();
      if (S.explore) pick(id);
      else if (S.p >= READY_AT && scene) {
        startExplore();
        pick(id);
      } else takeApart(id);
    });
    // the same dark-green hover as on the window itself
    const over = () => scene?.setHover(id);
    const out = () => scene?.setHover(null);
    b.addEventListener("pointerenter", over);
    b.addEventListener("pointerleave", out);
    b.addEventListener("focus", over);
    b.addEventListener("blur", out);
  });

  function hover(id: Family | null, x: number, y: number) {
    host.classList.toggle("is-over", id !== null);
    picks.forEach((b) => b.classList.toggle("is-hover", b.dataset.xwPick === id));
    const c = id && comps.find((k) => k.id === id);
    if (!c) {
      tip.hidden = true;
      return;
    }
    const r = pin.getBoundingClientRect(); // the tip sits inside the pinned stage
    tip.textContent = c.name;
    tip.style.left = `${x - r.left}px`;
    tip.style.top = `${y - r.top}px`;
    tip.hidden = false;
  }
}
