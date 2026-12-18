import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { DOOR_EDGE } from "./hero-door";

gsap.registerPlugin(ScrollTrigger);

/* ==========================================================================
   Homepage hero — the "Sliding" film as a scroll sequence.

   What is on screen
   - A canvas draws the film's stills for the scroll position (public/media/hero-seq/hd: all 193 frames at the film's own
     1912 x 1084; hero-seq/sm: the same 193, smaller, for phones and tablets).
   - The hero stays docked (the .uf-stack panel) while a runway (.uf-dwell) scrolls past; where the panels do not stack (phones,
     short windows) it is pinned for the length of the film instead. The door slides open with the scroll and the words are stuck to
     it, carried off to the left exactly with the glass (hero-door.ts has the door's edge in every frame). The film is finished by
     80% of the runway, its last frame holds for the rest, and then "Unique solutions" slides over it (initStack in site.ts).

   Why it is smooth
   - Nothing is decoded while you scroll: every still is fetched once (small files), and the ones around the current position are
     decoded ahead of the scroll into ImageBitmaps off the main thread (a sliding window, so memory stays small); a few spread-out
     key frames always stay decoded, so a fast fling still has something close to show.
   - One whole, sharp still at a time (the nearest to the position): no blending of neighbours, which would double-expose the
     moving door and girl. The film's own 24 frames a second is the finest step; the words follow the door's fractional position.
   - The position eases towards the scroll with a time constant (not a per-frame fraction), so it feels the same at 30, 60 or 120 Hz,
     and it is drawn once per tick from gsap's ticker, right after Lenis.
   - The canvas is never bigger than the stills (1920 px wide at most); the browser scales it to the screen.
   ========================================================================== */

type Drawable = ImageBitmap | HTMLImageElement;

const wrap = document.querySelector<HTMLElement>("[data-seq]");
const canvas = wrap?.querySelector<HTMLCanvasElement>("canvas");
const hero = document.querySelector<HTMLElement>(".hh");

if (wrap && canvas && hero) {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (ctx) ctx.imageSmoothingQuality = "high";
  const hd = matchMedia("(min-width: 1024px)").matches;
  const N = Number(hd ? wrap.dataset.seqHdFrames : wrap.dataset.seqSmFrames) || 193;
  const base = (hd ? wrap.dataset.seqHd : wrap.dataset.seqSm) || "/media/hero-seq/sm/f";
  const RUN = 0.8; // the film finishes at this share of the runway; its last frame holds for the rest
  const KEY = 24; // every 24th still stays decoded for good
  const BEHIND = 6; // stills kept decoded behind / ahead of the position (the side the scroll is heading to gets more)
  const AHEAD = 18;
  const TAU = 70; // ms: how quickly the picture catches up with the scroll
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const blobs: (Blob | null)[] = new Array(N).fill(null);
  const decoded: (Drawable | undefined)[] = new Array(N);
  const pending = new Set<number>();
  let follower: HTMLElement | null = null; // the hero's words, carried along with the door while the sequence runs
  let cw = 0;
  let ch = 0;
  let target = 0; // where the scroll wants to be (0 … N-1)
  let current = 0; // where we are, easing to the target
  let drawn = -1; // the position last drawn
  let dirty = true; // something changed that needs a redraw (a still arrived, the canvas was resized)

  const size = () => {
    const r = canvas.getBoundingClientRect();
    const k = Math.min(1, 1920 / Math.max(1, r.width * (devicePixelRatio || 1)));
    const dpr = (devicePixelRatio || 1) * k;
    cw = Math.max(2, Math.round(r.width * dpr));
    ch = Math.max(2, Math.round(r.height * dpr));
    canvas.width = cw;
    canvas.height = ch;
    if (ctx) ctx.imageSmoothingQuality = "high";
    dirty = true;
  };

  /** object-fit: cover, anchored like the still behind it */
  const cover = (img: Drawable, alpha: number) => {
    if (!ctx) return;
    const iw = "naturalWidth" in img ? img.naturalWidth : img.width;
    const ih = "naturalHeight" in img ? img.naturalHeight : img.height;
    const ax = cw / ch < 1 ? 0.62 : 0.5;
    const s = Math.max(cw / iw, ch / ih);
    const w = iw * s;
    const h = ih * s;
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, (cw - w) * ax, (ch - h) / 2, w, h);
    ctx.globalAlpha = 1;
  };

  const down = (i: number) => {
    for (let k = Math.min(N - 1, i); k >= 0; k--) if (decoded[k]) return k;
    return -1;
  };
  const up = (i: number) => {
    for (let k = Math.max(0, i); k < N; k++) if (decoded[k]) return k;
    return -1;
  };

  /** draws the nearest decoded still to the position: one whole, sharp frame */
  const render = (f: number) => {
    const r = Math.max(0, Math.min(N - 1, Math.round(f)));
    const lo = down(r);
    const hi = up(r);
    const k = lo < 0 ? hi : hi < 0 ? lo : r - lo <= hi - r ? lo : hi;
    if (k < 0) return false;
    cover(decoded[k]!, 1);
    wrap.classList.add("is-live");
    return true;
  };

  const make = async (blob: Blob): Promise<Drawable> => {
    if (typeof createImageBitmap === "function") return createImageBitmap(blob);
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.src = url;
    try {
      await img.decode();
    } finally {
      URL.revokeObjectURL(url);
    }
    return img;
  };

  const decode = (i: number) => {
    const b = blobs[i];
    if (!b || decoded[i] || pending.has(i)) return;
    pending.add(i);
    make(b)
      .then((d) => {
        decoded[i] = d;
        dirty = true;
      })
      .catch(() => {})
      .finally(() => pending.delete(i));
  };

  const release = (i: number) => {
    const d = decoded[i];
    if (d && "close" in d) d.close();
    decoded[i] = undefined;
  };

  /** keeps the stills around the position decoded, nearest first, and lets go of the ones left far behind */
  const keepWindow = () => {
    const c = Math.round(current);
    const fwd = target >= current;
    const lo = c - (fwd ? BEHIND : AHEAD);
    const hi = c + (fwd ? AHEAD : BEHIND);
    for (let d = 0; d <= Math.max(AHEAD, BEHIND) && pending.size < 4; d++) {
      for (const i of [c + d, c - d]) if (i >= lo && i <= hi && i >= 0 && i < N) decode(i);
    }
    for (let i = 0; i < N; i++) {
      if (decoded[i] && i % KEY !== 0 && i !== N - 1 && (i < lo - 4 || i > hi + 4)) release(i);
    }
  };

  const fetchBlob = async (i: number) => {
    if (blobs[i]) return;
    try {
      const r = await fetch(`${base}${String(i).padStart(3, "0")}.webp`);
      if (r.ok) blobs[i] = await r.blob();
    } catch {
      /* a missing still is simply skipped; the nearest ones are shown */
    }
  };

  // first still at once, then the key frames, then sparse → dense so any position has something close by
  const order: number[] = [];
  const seen = new Set<number>();
  for (const step of [KEY, 8, 4, 2, 1]) for (let i = 0; i < N; i += step) if (!seen.has(i)) (seen.add(i), order.push(i));
  if (!seen.has(N - 1)) order.splice(1, 0, N - 1);

  const run = async () => {
    await fetchBlob(0);
    decode(0);
    let next = 1;
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        while (next < order.length) {
          const i = order[next++];
          await fetchBlob(i);
          // the key frames stay decoded for good; the rest are decoded by keepWindow() when the position comes near
          if (i % KEY === 0 || i === N - 1) decode(i);
        }
      })
    );
  };

  size();
  addEventListener("resize", size);
  run();

  if (!reduce) {
    const mm = gsap.matchMedia();

    // the layouts where the hero docks while the runway scrolls past (same breakpoint as global.css / initStack)
    mm.add("(min-width: 1024px) and (min-height: 760px)", () => {
      const dwell = document.querySelector<HTMLElement>(".uf-dwell");
      if (!dwell) return;
      const copy = hero.querySelector<HTMLElement>(".hh__copy");
      const shade = hero.querySelector<HTMLElement>(".hh__shade");
      const st = ScrollTrigger.create({
        trigger: dwell,
        start: "top bottom",
        end: "bottom bottom",
        onUpdate: (self) => {
          target = Math.min(1, self.progress / RUN) * (N - 1);
        },
      });
      // the words are stuck to the glass: they travel with the door (see the ticker below) and back again when you scroll up;
      // the dark overlay lightens as the door clears
      const len = () => dwell.offsetHeight * RUN;
      const fade = gsap.timeline({
        scrollTrigger: { trigger: dwell, start: "top bottom", end: () => `top bottom-=${len() * 0.3}`, scrub: true, invalidateOnRefresh: true },
      });
      if (shade) fade.to(shade, { opacity: 0.22, ease: "none" }, 0);
      follower = copy;
      return () => {
        st.kill();
        fade.scrollTrigger?.kill();
        fade.kill();
        follower = null;
        gsap.set([copy, shade], { clearProps: "opacity,transform" });
        target = 0;
      };
    });

    // the layouts where the panels do not stack (phones, short windows): the hero is pinned for the length of the film instead,
    // then the page carries on to the next section as usual
    mm.add("(max-width: 1023px), (max-height: 759px)", () => {
      const copy = hero.querySelector<HTMLElement>(".hh__copy");
      const shade = hero.querySelector<HTMLElement>(".hh__shade");
      const pin = (hero.closest("[data-panel]") as HTMLElement | null) ?? hero;
      const len = () => Math.round(innerHeight * 1.6);
      const st = ScrollTrigger.create({
        trigger: pin,
        start: "top top",
        end: () => `+=${len()}`,
        pin: true,
        pinSpacing: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          target = Math.min(1, self.progress / RUN) * (N - 1);
        },
      });
      const fade = gsap.timeline({
        scrollTrigger: { trigger: pin, start: "top top", end: () => `+=${Math.round(len() * RUN * 0.3)}`, scrub: true, invalidateOnRefresh: true },
      });
      if (shade) fade.to(shade, { opacity: 0.22, ease: "none" }, 0);
      follower = copy;
      return () => {
        st.kill();
        fade.scrollTrigger?.kill();
        fade.kill();
        follower = null;
        gsap.set([copy, shade], { clearProps: "opacity,transform" });
        target = 0;
      };
    });

    /** the door's edge at a (fractional) still, as a share of the frame width */
    const edgeAt = (f: number) => {
      const t = (f / Math.max(1, N - 1)) * (DOOR_EDGE.length - 1);
      const a = Math.floor(t);
      const b = Math.min(DOOR_EDGE.length - 1, a + 1);
      return DOOR_EDGE[a] + (DOOR_EDGE[b] - DOOR_EDGE[a]) * (t - a);
    };
    /** how far the door has slid since the first still, in screen px, for the picture as drawn (cover) */
    const doorShift = (f: number) => {
      const dispW = Math.max(canvas.clientWidth / 1912, canvas.clientHeight / 1084) * 1912;
      return (edgeAt(f) - edgeAt(0)) * dispW;
    };

    gsap.ticker.add((_time, deltaTime) => {
      // time-based easing: the same feel at any refresh rate
      const k = 1 - Math.exp(-Math.min(100, deltaTime || 16.7) / TAU);
      current += (target - current) * k;
      if (Math.abs(target - current) < 0.002) current = target;
      keepWindow();
      if (dirty || Math.round(current) !== drawn) {
        if (render(current)) {
          drawn = Math.round(current);
          dirty = false;
        }
      }
      // the words ride on the glass at exactly the position drawn
      if (follower) gsap.set(follower, { x: doorShift(current) });
    });
  } else {
    // reduced motion: the first still, no scrubbing
    const t = setInterval(() => {
      if (decoded[0]) {
        render(0);
        clearInterval(t);
      }
    }, 100);
  }
}
