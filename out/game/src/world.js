// Starfall Survey — the star map: eight original sites worth reaching, a seeded starfield
// and the survey state itself (what has been scanned, what the scan found).
import { WORLD } from './config.js';
import { makeRng } from './random.js';

// The eight sites of the survey. Positions are hand-placed across the map so the route
// between them reads as a journey; a small seeded jitter keeps each seed's map its own.
const SITE_DEFS = [
  {
    id: 'vesper', name: 'Vesper Shallows', kind: 'comet',
    x: 0.08, y: 0.45, radius: 46,
    body: '#9fb8d8', glow: '#cfe0ff', detail: '#4a6186',
    salvage: 20, helium: 15, artifact: 0,
    blurb: 'comet shallows, old ice and older signals',
  },
  {
    id: 'virelia', name: 'Virelia', kind: 'ember',
    x: 0.24, y: 0.30, radius: 64,
    body: '#e2603a', glow: '#ff9a5c', detail: '#7a2d16',
    salvage: 40, helium: 0, artifact: 0,
    blurb: 'ancient relay, still warm',
  },
  {
    id: 'tessel', name: 'Tessel Reef', kind: 'ice',
    x: 0.52, y: 0.18, radius: 52,
    body: '#bfe6f2', glow: '#7fc4dd', detail: '#4d7f95',
    salvage: 15, helium: 30, artifact: 0,
    blurb: 'helium-3 locked in bright ice',
  },
  {
    id: 'anchorage', name: 'Lumen Anchorage', kind: 'station',
    x: 0.68, y: 0.42, radius: 46,
    body: '#f5b942', glow: '#ffd97a', detail: '#8a6420',
    salvage: 0, helium: 0, artifact: 0,
    blurb: 'fuel depot — dock to refuel and repair',
    fuelStation: true,
  },
  {
    id: 'ossuary', name: 'Ossuary Deep', kind: 'crystal',
    x: 0.82, y: 0.22, radius: 58,
    body: '#a78bfa', glow: '#c4b5fd', detail: '#5b3fa8',
    salvage: 25, helium: 0, artifact: 1,
    blurb: 'crystal caverns, one singing shard',
  },
  {
    id: 'keth', name: 'Keth-Prime', kind: 'giant',
    x: 0.38, y: 0.62, radius: 88,
    body: '#3fb8a6', glow: '#7fe0d2', detail: '#1d6f63',
    salvage: 30, helium: 20, artifact: 0,
    blurb: 'ringed giant, storm lanes to ride',
  },
  {
    id: 'choir', name: 'Hollow Choir', kind: 'derelict',
    x: 0.16, y: 0.72, radius: 50,
    body: '#8fa3b8', glow: '#c3d4e6', detail: '#46586c',
    salvage: 55, helium: 0, artifact: 1,
    blurb: 'derelict station, choir silent for a century',
  },
  {
    id: 'cinder', name: 'Cinder Spire', kind: 'volcanic',
    x: 0.62, y: 0.78, radius: 60,
    body: '#d97b2f', glow: '#f2a95c', detail: '#6e3410',
    salvage: 35, helium: 10, artifact: 0,
    blurb: 'volcanic spires over a lava sea',
  },
  {
    id: 'marrow', name: 'Marrow Gate', kind: 'wormhole',
    x: 0.88, y: 0.66, radius: 56,
    body: '#e05cd6', glow: '#f19bf0', detail: '#7a2d76',
    salvage: 0, helium: 0, artifact: 2,
    blurb: 'wormhole — its chart reveals every site',
  },
];

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < 260; i += 1) {
    stars.push({
      x: rng.range(0, WORLD.width),
      y: rng.range(0, WORLD.height),
      r: rng.range(0.6, 2.2),
      tw: rng.range(0, Math.PI * 2),
      layer: rng.pick([0, 0, 1]),
    });
  }
  const nebulae = [];
  for (let i = 0; i < 7; i += 1) {
    nebulae.push({
      x: rng.range(0, WORLD.width),
      y: rng.range(0, WORLD.height),
      r: rng.range(260, 520),
      hue: rng.pick(['217, 80%, 45%', '280, 70%, 50%', '190, 70%, 42%', '20, 80%, 45%']),
    });
  }
  const sites = SITE_DEFS.map((def) => ({
    ...def,
    x: def.x * WORLD.width + rng.range(-40, 40),
    y: def.y * WORLD.height + rng.range(-40, 40),
    scanned: false,
    scanProgress: 0,
    seed: rng.int(1, 99999),
  }));
  return {
    seed,
    stars,
    nebulae,
    sites,
    charted: false, // the Marrow Gate chart: once scanned, the minimap shows every site
    scannedCount: 0,
    salvage: 0,
    helium: 0,
    artifacts: 0,
    clock: 0,
    refuelled: 0,
  };
}

/** The nearest site the survey has not finished yet. */
export function nearestUnscanned(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const site of world.sites) {
    if (site.scanned) continue;
    const d = Math.hypot(site.x - x, site.y - y);
    if (d < bestD) {
      bestD = d;
      best = site;
    }
  }
  return best;
}

/** The site whose scan ring the ship is inside, or null. Fuel stations are for docking,
 *  never for surveying, so they are skipped here. */
export function siteInRange(world, x, y, range) {
  for (const site of world.sites) {
    if (site.scanned || site.fuelStation) continue;
    if (Math.hypot(site.x - x, site.y - y) < site.radius + range) return site;
  }
  return null;
}

/** Finish a scan: bank the yield, count it, and return the log line for it. */
export function completeScan(world, site) {
  site.scanned = true;
  site.scanProgress = 0;
  world.scannedCount += 1;
  world.salvage += site.salvage;
  world.helium += site.helium;
  world.artifacts += site.artifact;
  if (site.kind === 'wormhole') world.charted = true;
  const gains = [];
  if (site.salvage) gains.push(`+${site.salvage} salvage`);
  if (site.helium) gains.push(`+${site.helium} He-3`);
  if (site.artifact) gains.push(`+${site.artifact} artifact${site.artifact > 1 ? 's' : ''}`);
  return `Surveyed ${site.name} — ${site.blurb}${gains.length ? ` (${gains.join(', ')})` : ''}`;
}
