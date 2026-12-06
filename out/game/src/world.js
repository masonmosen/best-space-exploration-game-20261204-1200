// world.js — the star system of Starlight Salvage.
// A fixed map: one home base, six planets worth surveying, two fuel depots.
// Planets are placed far enough apart that routing (and fuel) is a real decision.

export const MAP_WIDTH = 4200;
export const MAP_HEIGHT = 3000;

export const HOME_BASE = {
  id: 'home',
  kind: 'base',
  name: 'Meridian Station',
  x: 2100,
  y: 1500,
  radius: 64,
  color: '#ffd166',
};

export const PLANETS = [
  {
    id: 'ember', kind: 'planet', name: 'Ember',
    x: 700, y: 620, radius: 58, color: '#ff5d3b',
    salvage: 120, fuel: 15,
    blurb: 'A volcanic world. Lava rivers glow through the cracks; the survey drone pulls rare earths from the ash.',
  },
  {
    id: 'tide', kind: 'planet', name: 'Tide',
    x: 3400, y: 700, radius: 66, color: '#3ba7ff',
    salvage: 90, fuel: 15,
    blurb: 'An ocean world. The beacon picks up a drowned colony ship; its cargo holds are still sealed.',
  },
  {
    id: 'verdant', kind: 'planet', name: 'Verdant',
    x: 900, y: 2400, radius: 62, color: '#4ade80',
    salvage: 110, fuel: 15,
    blurb: 'A jungle world. Bioluminescent spores drift for kilometres; the canopy hides a crashed freighter.',
  },
  {
    id: 'frost', kind: 'planet', name: 'Frost',
    x: 3500, y: 2350, radius: 54, color: '#e8f4ff',
    salvage: 80, fuel: 15,
    blurb: 'An ice world. Frozen methane lakes crack under the scanner; a research outpost went silent here.',
  },
  {
    id: 'rust', kind: 'planet', name: 'Rust',
    x: 2100, y: 420, radius: 60, color: '#ff8c42',
    salvage: 100, fuel: 15,
    blurb: 'A desert world. Sandstorms strip paint off the hull; beneath the dunes, a buried refinery.',
  },
  {
    id: 'halo', kind: 'planet', name: 'Halo',
    x: 2100, y: 2680, radius: 78, color: '#b388ff',
    salvage: 150, fuel: 15,
    blurb: 'A ringed gas giant. Its shepherd moons herd ice into the rings; a luxury liner broke apart here.',
  },
];

export const DEPOTS = [
  {
    id: 'depot-alpha', kind: 'depot', name: 'Depot Alpha',
    x: 1250, y: 1500, radius: 40, color: '#7dd3fc',
  },
  {
    id: 'depot-beta', kind: 'depot', name: 'Depot Beta',
    x: 3050, y: 1500, radius: 40, color: '#7dd3fc',
  },
];

export const ALL_SITES = [HOME_BASE, ...PLANETS, ...DEPOTS];

export function createWorld() {
  return {
    surveyed: new Set(),
    log: [],
    salvage: 0,
    discovered: 0,
  };
}

export function surveyPlanet(world, planet, clockSeconds) {
  if (world.surveyed.has(planet.id)) return null;
  world.surveyed.add(planet.id);
  world.salvage += planet.salvage;
  world.discovered += 1;
  const entry = {
    time: clockSeconds,
    title: planet.name,
    text: planet.blurb,
    salvage: planet.salvage,
  };
  world.log.unshift(entry);
  if (world.log.length > 6) world.log.length = 6;
  return entry;
}

export function nearestSite(x, y, maxDistance) {
  let best = null;
  let bestDistance = maxDistance;
  for (const site of ALL_SITES) {
    const dx = site.x - x;
    const dy = site.y - y;
    const d = Math.hypot(dx, dy) - site.radius;
    if (d < bestDistance) {
      bestDistance = d;
      best = site;
    }
  }
  return best === null ? null : { site: best, gap: bestDistance };
}

export function missionReady(world) {
  return world.discovered >= PLANETS.length || world.salvage >= 500;
}
