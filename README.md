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
  components/       InnerNav, PageHero, ProductCard/List/Detail, ArticleCard, Configurator (window wall), ConfiguratorWall (the same window on a full wall, with video views), ExplodedWindow (pinned exploded view), RobusComponents (window photo + 3D parts; hidden on the homepage for now), ContactCta, Footer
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

`src/components/ExplodedWindow.astro`. The section is pinned. Five wheel clicks of scroll (`STEPS` x `STEP_PX` in `exploded-window.ts`) take the window from assembled to exploded, and scrolling back puts it together again. After the fifth click the list of the nine components animates in on the right (one row after another) and the window can already be dragged round, with no limit (360 degrees and more, plus some tilt), and coasts after a flick. Picking a component from the list is what starts the last explode (there is no separate button): the fittings lift off the frame and spread, turn green, and the frame and glass turn translucent. Hovering a component, on the window or in the list, turns it dark green (hovering a list row before exploring previews it in light green); clicking one shows its card on the left: the component alone in 3D (the viewer of "Inside the frame", drag to turn) between its title and its description and three points, which reuse the text in `src/data/robus-components.ts`. Phones show the card as text only. Back to the window / Escape / scrolling back up return to the scroll state and turn the window back to the front by the short way.
- The 3D canvas sits above the copy and the card on the left; the buttons and the list sit above the canvas.
- Lighting is a black-product studio rig in `exploded-window-scene.ts`: soft rectangular area lights from above (a long overhead diffuser) and from behind (two large diffusers, plus soft rim strips along the sides and the top), and none in front, so faces that look at the camera stay deep black while top faces and edges catch soft light. Phones get only three of the lights. A reflection map with soft diagonal strips gives the glass its faint sheen. The finish follows the reference image: black satin frame and handle (`BLACK_COAT`: rough 0.9, low specular, no clearcoat), nearly clear dark-green glass, bright bare-metal fittings. Keep the frame rough and the rim strips soft: a glossier coat or thin, sharp lights make the profiles' tiny bevel strips show as scratchy white lines. `window.__xw` (dev only) exposes the lights and materials for tuning.
- The 3D is loaded only when the visitor is within 1.5 screens of the section, in its own chunk, and nothing is drawn while nothing moves. Without WebGL the section shows the window photo and its text, unpinned; with reduced motion there is no pinning and it opens exploded.
- Tunables are the `LOOK` block at the top of `exploded-window-scene.ts` (opacity of the frame, glow, how far fittings lift and spread, the turn) and `STEPS` / `STEP_PX` / `HOLD_PX` in `exploded-window.ts`.
- To change the model: edit the .blend, then `blender -b Aluminum_Window_Exploded_View.blend --python tools/export_exploded_window.py -- public/models/exploded`. Parts are grouped by the name before `__` (family names in `PREFIX_FAMILY` / `LOOSE_FAMILY` in that script); the nine components must keep the ids of `robus-components.ts`. The `fitting` family (hinge-side black metal parts, screws and caps) has no name in the file, so it glows but cannot be picked. The `safety` and `valve` groups are marked VERIFY in the .blend.

## Full-wall configurator (homepage, right after "Tailored to your taste")

`src/components/ConfiguratorWall.astro` + `src/animations/configurator-wall.ts`. The plaster fills the whole section and the window (same Noir finish, same frame-width slider, drawn by `configurator.ts`) sits in the middle. The view through the glass is a looping video; two buttons choose between **Mumbai** and **Mild sky**. There is no time-of-day switch and no wall light switch. The control bar sits under the window and always fits inside the screen height. Videos are in `public/media/views` (credits in `CREDITS.md`); to change a view, replace its .mp4 and .jpg or edit `views` at the top of the component. A video is fetched only near the screen and plays only while visible; with reduced motion the still picture shows instead.

## Colours of the exploded section

Backdrop and frame are elephant grey (the frame a little darker than the backdrop, lit from behind for a shine); after Explore the fittings wait in grey and the picked one turns Prominence green (#429B46). The frame's tiny bevel strips are smoothed at load with `toCreasedNormals`; without that they show as scratchy lines.

## Commands

| Command | Action |
| :-- | :-- |
| `npm install` | install dependencies |
| `npm run dev` | dev server at `localhost:4321` |
| `npm run build` | production build to `./dist` |
| `npm run preview` | preview the build |
