// Central import map so every content-bearing image passes through Astro's
// build-time optimizer (WebP output, responsive srcset, no layout shift).
//
// The inner pages are illustrated with images generated in Magnific (see inner/magnific/CREDITS.md). The exceptions
// are the photographs of the real factory and the logo.

// each system: the photograph on its own page (16:9) ...
import heroGraf26 from "./inner/magnific/graf-26.jpg";
import heroGraf32 from "./inner/magnific/graf-32.jpg";
import heroGraf45 from "./inner/magnific/graf-45.jpg";
import heroGraf73 from "./inner/magnific/graf-73.jpg";
import heroLivio from "./inner/magnific/livio.jpg";
import heroRobus30 from "./inner/magnific/robus-30.jpg";
import heroRobus40 from "./inner/magnific/robus-40.jpg";

// ... and the 4:3 cut of it on its card
import cardGraf26 from "./inner/magnific/graf-26-card.jpg";
import cardGraf32 from "./inner/magnific/graf-32-card.jpg";
import cardGraf45 from "./inner/magnific/graf-45-card.jpg";
import cardGraf73 from "./inner/magnific/graf-73-card.jpg";
import cardLivio from "./inner/magnific/livio-card.jpg";
import cardRobus30 from "./inner/magnific/robus-30-card.jpg";
import cardRobus40 from "./inner/magnific/robus-40-card.jpg";

// heroes and backgrounds of the other pages
import pageProducts from "./inner/magnific/page-products.jpg";
import pageSliding from "./inner/magnific/page-sliding.jpg";
import pageCasement from "./inner/magnific/page-casement.jpg";
import pageFacade from "./inner/magnific/page-facade.jpg";
import pageProfiles from "./inner/magnific/page-profiles.jpg";
import pageContact from "./inner/magnific/page-contact.jpg";
import pageArchitects from "./inner/magnific/page-architects.jpg";
import pageProjects from "./inner/magnific/page-projects.jpg";
import pageBlog from "./inner/magnific/page-blog.jpg";
import pageAbout from "./inner/magnific/page-about.jpg";

// architectural solutions
import solFacade from "./inner/magnific/sol-facade.jpg";
import solSkirting from "./inner/magnific/sol-skirting.jpg";
import solShrouds from "./inner/magnific/sol-shrouds.jpg";
import solGeometric from "./inner/magnific/sol-geometric.jpg";

// corner and bay windows, premium add-ons and wood finishes (see inner/extras/CREDITS.md)
import cornerFixed from "./inner/extras/corner-fixed.jpg";
import cornerSlider from "./inner/extras/corner-slider.jpg";
import bayCasement from "./inner/extras/bay-casement.jpg";
import baySlider from "./inner/extras/bay-slider.jpg";
import addonArchitrave from "./inner/extras/addon-architrave.jpg";
import addonGrills from "./inner/extras/addon-grills.jpg";
import addonHandrail from "./inner/extras/addon-handrail.jpg";
import addonCoupler from "./inner/extras/addon-coupler.jpg";
import woodGoldenOak from "./inner/extras/wood-golden-oak.jpg";
import woodOregonPine from "./inner/extras/wood-oregon-pine.jpg";
import woodMahogany from "./inner/extras/wood-mahogany.jpg";
import woodBlackCherry from "./inner/extras/wood-black-cherry.jpg";
import woodSheffieldOakGrey from "./inner/extras/wood-sheffield-oak-grey.jpg";
import woodSipo from "./inner/extras/wood-sipo.jpg";

// one window or door each, where the series photograph shows the other (see inner/extras/CREDITS.md)
import varGraf26Window from "./inner/extras/graf-26-window.jpg";
import varGraf32Window from "./inner/extras/graf-32-window.jpg";
import varRobus40Window from "./inner/extras/robus-40-window.jpg";
import varRobus40Door from "./inner/extras/robus-40-door.jpg";
import combination from "./inner/extras/combination.jpg";

// residences
import projHillside from "./inner/magnific/proj-hillside.jpg";
import projCliffside from "./inner/magnific/proj-cliffside.jpg";
import projSkyline from "./inner/magnific/proj-skyline.jpg";
import projCourtyard from "./inner/magnific/proj-courtyard.jpg";
import projFacade from "./inner/magnific/proj-facade.jpg";
import projCorner from "./inner/magnific/proj-corner.jpg";
import projLed from "./inner/magnific/proj-led.jpg";

// blog
import blogDurability from "./inner/magnific/blog-durability.jpg";
import blogQuality from "./inner/magnific/blog-quality.jpg";
import blogCasement from "./inner/magnific/blog-casement.jpg";

// the Coimbatore factory: real photographs (see inner/factory/CREDITS.md)
import factoryAerial from "./home/factory.jpg";
import factoryShopFloor from "./inner/factory/shop-floor.jpg";
import factoryDie from "./inner/factory/extrusion-die.jpg";
import factoryMixing from "./inner/factory/mixing-plant.jpg";
import factoryToolRoom from "./inner/factory/tool-room.jpg";
import factoryTesting from "./inner/factory/testing-lab.jpg";

import prominanceLogo from "./media/prominance-logo.png";

export const images = {
  heroGraf26,
  heroGraf32,
  heroGraf45,
  heroGraf73,
  heroLivio,
  heroRobus30,
  heroRobus40,
  cardGraf26,
  cardGraf32,
  cardGraf45,
  cardGraf73,
  cardLivio,
  cardRobus30,
  cardRobus40,
  pageProducts,
  pageSliding,
  pageCasement,
  pageFacade,
  pageProfiles,
  pageContact,
  pageArchitects,
  pageProjects,
  pageBlog,
  pageAbout,
  solFacade,
  solSkirting,
  solShrouds,
  solGeometric,
  cornerFixed,
  cornerSlider,
  bayCasement,
  baySlider,
  addonArchitrave,
  addonGrills,
  addonHandrail,
  addonCoupler,
  woodGoldenOak,
  woodOregonPine,
  woodMahogany,
  woodBlackCherry,
  woodSheffieldOakGrey,
  woodSipo,
  varGraf26Window,
  varGraf32Window,
  varRobus40Window,
  varRobus40Door,
  combination,
  projHillside,
  projCliffside,
  projSkyline,
  projCourtyard,
  projFacade,
  projCorner,
  projLed,
  blogDurability,
  blogQuality,
  blogCasement,
  factoryAerial,
  factoryShopFloor,
  factoryDie,
  factoryMixing,
  factoryToolRoom,
  factoryTesting,
  prominanceLogo,
};

export type ImageKey = keyof typeof images;
