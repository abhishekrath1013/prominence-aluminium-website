// Central import map so every content-bearing image passes through Astro's
// build-time optimizer (WebP output, responsive srcset, no layout shift).
import heroCorner from "./media/hero-corner.jpg";
import dew from "./media/dew.jpg";
import feature from "./media/feature.jpg";
import fullView from "./media/full-view.png";
import led from "./media/led.png";
import slidingDoor from "./media/sliding-door.png";
import slidingWindow from "./media/sliding-window.png";
import casementWindow from "./media/casement-window.png";
import villa from "./media/villa.jpeg";
import villa2 from "./media/villa-2.png";
import logo from "./media/uniframe-logo.png";

// HD hero photography for the inner pages (2200 px and up): the same family of images as the homepage
import homeHero from "./home/hero-bg.jpg";
import factoryAerial from "./home/factory.jpg";
import interiorGlazing from "./inner/interior-glazing.jpg";
import darkMetal from "./inner/dark-metal.jpg";
import skyline from "./inner/skyline.jpg";
// HD crops of the same photographs, one per product and residence card
import cardGraf26 from "./inner/card-graf-26.jpg";
import cardGraf32 from "./inner/card-graf-32.jpg";
import cardGraf45 from "./inner/card-graf-45.jpg";
import cardGraf73 from "./inner/card-graf-73.jpg";
// stock photography for the casement systems (see inner/stock/CREDITS.md)
import stockLivio from "./inner/stock/livio.jpg";
import cardLivio from "./inner/stock/livio-card.jpg";
import stockRobus30 from "./inner/stock/robus-30.jpg";
import cardRobus30 from "./inner/stock/robus-30-card.jpg";
import stockRobus40 from "./inner/stock/robus-40.jpg";
import cardRobus40 from "./inner/stock/robus-40-card.jpg";
// the Coimbatore factory (see inner/factory/CREDITS.md)
import factoryShopFloor from "./inner/factory/shop-floor.jpg";
import factoryDie from "./inner/factory/extrusion-die.jpg";
import factoryMixing from "./inner/factory/mixing-plant.jpg";
import factoryToolRoom from "./inner/factory/tool-room.jpg";
import factoryTesting from "./inner/factory/testing-lab.jpg";
import projInterior from "./inner/proj-interior.jpg";
import projCourtyard from "./inner/proj-courtyard.jpg";
import projCorner from "./inner/proj-corner.jpg";
import prominanceLogo from "./media/prominance-logo.png";

// Sourced from the Uniframe brand brochure (Prominance Uniframe, Nov 2025 edition).
import aboutBambooCorner from "./media/brochure/about-bamboo-corner.jpg";
import materialExtrusionMacro from "./media/brochure/material-extrusion-macro.jpg";
import facadeStructuralGlazing from "./media/brochure/facade-structural-glazing.jpg";
import lifestyleExteriorDusk from "./media/brochure/lifestyle-exterior-dusk.jpg";
import detailConcreteWoodDoor from "./media/brochure/detail-concrete-wood-door.jpg";
import lifestyleFoldslideGarden from "./media/brochure/lifestyle-foldslide-garden.jpg";
import solutionBayWindow from "./media/brochure/solution-bay-window.jpg";
import detailSkirtingRosegold from "./media/brochure/detail-skirting-rosegold.jpg";
import detailMirrorCasementDoor from "./media/brochure/detail-mirror-casement-door.jpg";
import lifestyleSofaGlasswall from "./media/brochure/lifestyle-sofa-glasswall.jpg";
import heroDuskLivingroom from "./media/brochure/hero-dusk-livingroom.jpg";
import lifestyleCasementGardenWarm from "./media/brochure/lifestyle-casement-garden-warm.jpg";
import lifestyleSlidingBrightGarden from "./media/brochure/lifestyle-sliding-bright-garden.jpg";

export const images = {
  homeHero,
  factoryAerial,
  interiorGlazing,
  darkMetal,
  skyline,
  cardGraf26,
  cardGraf32,
  cardGraf45,
  cardGraf73,
  cardLivio,
  cardRobus30,
  cardRobus40,
  stockLivio,
  stockRobus30,
  stockRobus40,
  factoryShopFloor,
  factoryDie,
  factoryMixing,
  factoryToolRoom,
  factoryTesting,
  projInterior,
  projCourtyard,
  projCorner,
  heroCorner,
  dew,
  feature,
  fullView,
  led,
  slidingDoor,
  slidingWindow,
  casementWindow,
  villa,
  villa2,
  logo,
  prominanceLogo,
  aboutBambooCorner,
  materialExtrusionMacro,
  facadeStructuralGlazing,
  lifestyleExteriorDusk,
  detailConcreteWoodDoor,
  lifestyleFoldslideGarden,
  solutionBayWindow,
  detailSkirtingRosegold,
  detailMirrorCasementDoor,
  lifestyleSofaGlasswall,
  heroDuskLivingroom,
  lifestyleCasementGardenWarm,
  lifestyleSlidingBrightGarden,
};

export type ImageKey = keyof typeof images;
