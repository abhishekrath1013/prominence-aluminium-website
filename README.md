# Prominance — Aluminium Windows

Marketing site for Prominance / Uniframe aluminium window, door and facade systems. Astro 7, Tailwind CSS v4, GSAP + ScrollTrigger and Lenis smooth scroll.

## Design system

- **Type:** Poppins for headlines, Manrope for everything else (loaded through Astro fonts in `astro.config.mjs`).
- **Colour:** dark grounds, brand blue `#076EA1` for numbers and primary panels, Prominance green `#429B46` as the accent.
- **Pieces:** frosted glass cards (`.pg-glass`), blue index numbers (`.pg-num`), the blue/green button (`.btn-pg`), masked line reveals (`.ln`) — all in `src/styles/global.css`.

## Structure

```text
src/
  pages/            index (homepage), products, product pages, about-us, contact-us, insights (blog + articles), projects, ...
  components/home/  homepage sections: Hero, Unique, Promise (statement/factory/21-day), Vault, HomeNav
  components/       InnerNav, PageHero, ProductCard/List/Detail, ArticleCard, Configurator (window wall), ExplodedWindow (pinned exploded view), RobusComponents (window photo + 3D parts), ContactCta, Footer
  animations/       site.ts (smooth scroll, reveals, stacked panels), home.ts (homepage entrances), configurator.ts, open-leaves.ts (solid drawing of opening window leaves), robus-components.ts, part-viewer.ts (the 3D component), exploded-window.ts (scroll + buttons) and exploded-window-scene.ts (its 3D)
  data/             products, finishes, projects, insights + articles (blog text), company, robus-components
  assets/home/      homepage photography and cut-outs (optimised at build time)
public/
  media/robus40/    window images, fallback part photos and studio.exr (3D lighting, CC0 from Poly Haven) for "Inside the frame"
  models/robus40/   c1-c9 GLB: the 3D components (decoded by public/draco); frame.glb and manifest.json are no longer used
  models/exploded/  window-exploded.glb: the whole window as 107 named parts plus the artist's explode as one animation clip
tools/              render_robus40.py (renders the window and part stills from the Blender source) + compose_robus40.mjs (web images);
                    export_robus40.py exports the GLB models; export_exploded_window.py exports window-exploded.glb
                    from Aluminum_Window_Exploded_View.blend
```

## Homepage scroll behaviour

Each section is one screen tall; its 1326-px design stage is scaled to fit the screen height and pinned to the left/right edges. Only the hero and "Unique solutions" stack (`.uf-stack` / `data-panel`); entrances in `src/animations/home.ts` replay every time a section scrolls into view.

## "Take the window apart" (homepage, just above "Inside the frame")

`src/components/ExplodedWindow.astro`. The section is pinned. Five wheel clicks of scroll (`STEPS` x `STEP_PX` in `exploded-window.ts`) take the window from assembled to exploded, and scrolling back puts it together again. After the fifth click the list of the nine components animates in on the right (one row after another) and the window can already be dragged round, with no limit (360 degrees and more, plus some tilt), and coasts after a flick. Picking a component from the list is what starts the last explode (there is no separate button): the fittings lift off the frame and spread, turn green, and the frame and glass turn translucent. Hovering a component, on the window or in the list, turns it dark green (hovering a list row before exploring previews it in light green); clicking one shows its card, which reuses the text in `src/data/robus-components.ts`. Back to the window / Escape / scrolling back up return to the scroll state and turn the window back to the front by the short way.
- The 3D canvas sits above the copy and the card on the left; the buttons and the list sit above the canvas.
- Lighting is a product-studio rig in `exploded-window-scene.ts`: six or seven soft rectangular area lights (a large key at the top left, a long strip overhead, a cool fill, two thin rim strips and one overhead strip behind, a bounce from below; phones get only key, top and fill) that stay still while the window turns, plus a reflection map with soft diagonal strips for the glass. The finish is fitted to the window photo in "Inside the frame" as it shows on the page: satin charcoal frame and handle (`CHARCOAL`, rough 0.8, low specular) and dark green glass. With the rig as it is, the straight-on assembled window lands within about 3-4 colour levels of the photo (frame left 68,71,75 / right 71,72,76 / top 97,97,101 / bottom 62,63,68; glass centre 52,66,56). Keep the frame rough: a glossier coat makes the profiles' tiny bevel strips show as streaks. To re-fit after changing lights, render the assembled front view and compare band colours with the photo.
- The 3D is loaded only when the visitor is within 1.5 screens of the section, in its own chunk, and nothing is drawn while nothing moves. Without WebGL the section shows the window photo and its text, unpinned; with reduced motion there is no pinning and it opens exploded.
- Tunables are the `LOOK` block at the top of `exploded-window-scene.ts` (opacity of the frame, glow, how far fittings lift and spread, the turn) and `STEPS` / `STEP_PX` / `HOLD_PX` in `exploded-window.ts`.
- To change the model: edit the .blend, then `blender -b Aluminum_Window_Exploded_View.blend --python tools/export_exploded_window.py -- public/models/exploded`. Parts are grouped by the name before `__` (family names in `PREFIX_FAMILY` / `LOOSE_FAMILY` in that script); the nine components must keep the ids of `robus-components.ts`. The `fitting` family (hinge-side black metal parts, screws and caps) has no name in the file, so it glows but cannot be picked. The `safety` and `valve` groups are marked VERIFY in the .blend.

## Commands

| Command | Action |
| :-- | :-- |
| `npm install` | install dependencies |
| `npm run dev` | dev server at `localhost:4321` |
| `npm run build` | production build to `./dist` |
| `npm run preview` | preview the build |
