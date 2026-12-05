// Starfall Survey — the screenshot scenes behind ?shot=start|play|discovery|end.
// Each one plays the real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot (seek the next waypoint, brake on arrival, hold E in range),
// so every frame is what a short game really looks like and the same seed always gives
// the same frame.
import { STEP, SCAN } from './config.js';
import { EVENT_DISCOVERY, EVENT_OVER, stepShip } from './ship.js';
import { addDiscovery, tickLog } from './log.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 16;
const END_LIMIT_SECONDS = 420;
const SAMPLE = STEP;

// The survey route the end scene flies: two surveys, a refuel stop, then the rest,
// ending at the wormhole whose chart reveals the whole map.
const END_ROUTE = ['vesper', 'virelia', 'tessel', 'anchorage', 'ossuary', 'keth', 'choir', 'cinder', 'marrow'];

/** Seek steering: an analog thrust vector toward `target`, easing off as it nears. */
function seekInput(ship, target) {
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 30) return { vec: { x: 0, y: 0 }, scan: false };
  const want = Math.min(250, dist * 1.4);
  const tvx = (dx / dist) * want;
  const tvy = (dy / dist) * want;
  let vx = (tvx - ship.vx) / 300;
  let vy = (tvy - ship.vy) / 300;
  const len = Math.hypot(vx, vy);
  if (len > 1) {
    vx /= len;
    vy /= len;
  }
  return { vec: { x: vx, y: vy }, scan: false };
}

/** One fixed step of the autopilot toward `waypoint`, scanning when in range. */
function autoStep(game, waypoint) {
  const { world, ship, log } = game;
  const site = world.sites.find((s) => s.id === waypoint);
  const inRange = site && Math.hypot(site.x - ship.x, site.y - ship.y) < site.radius + SCAN.range;
  let input;
  if (site && site.scanned && waypoint !== 'anchorage') {
    input = { vec: { x: 0, y: 0 }, scan: false };
  } else if (inRange && site && !site.scanned) {
    // Hold position and scan: brake hard, keep E held.
    input = seekInput(ship, { x: site.x, y: site.y });
    input.scan = true;
  } else if (site) {
    input = seekInput(ship, site);
  } else {
    input = { vec: { x: 0, y: 0 }, scan: false };
  }
  const events = stepShip(ship, world, input, STEP);
  world.clock += STEP;
  tickLog(log, STEP);
  if (events.mask & EVENT_DISCOVERY) {
    addDiscovery(log, world.clock, events.logLine, events.site.name, events.site.x, events.site.y);
  }
  return events;
}

function freshGame(game) {
  game.ship.x = game.world.sites[0].x - 260;
  game.ship.y = game.world.sites[0].y + 150;
  game.ship.vx = 0;
  game.ship.vy = 0;
  game.ship.angle = -Math.PI / 2;
  game.ship.nav = null;
}

/**
 * Set the game to the named scene (start, play, discovery or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, game) {
  const { world, ship } = game;
  freshGame(game);
  if (name === 'play') {
    // Fly to Virelia, survey it, then head for Tessel Reef: HUD, log and a live flight.
    for (let i = 0; i < PLAY_SECONDS / SAMPLE; i += 1) {
      const target = world.scannedCount === 0 ? 'virelia' : 'tessel';
      const ev = autoStep(game, target);
      if (ev.mask & EVENT_OVER) break;
      if (world.scannedCount >= 1 && target === 'tessel') {
        // Stop close to the second site: the frame shows the ship in flight with
        // a planet in reach, not empty space.
        const tessel = world.sites.find((s) => s.id === 'tessel');
        if (Math.hypot(tessel.x - ship.x, tessel.y - ship.y) < 260) break;
      }
    }
    return 'play';
  }
  if (name === 'discovery') {
    // Survey Ossuary Deep and freeze the frame on the fresh discovery banner.
    for (let i = 0; i < 90 / SAMPLE; i += 1) {
      const ev = autoStep(game, world.scannedCount === 0 ? 'ossuary' : 'ossuary');
      if (ev.mask & EVENT_OVER) break;
      if (world.scannedCount >= 1) break;
    }
    return 'play';
  }
  if (name === 'end') {
    // Fly the whole route: two surveys, a refuel at the Anchorage, then the rest.
    let refuelDone = false;
    for (let i = 0; i < END_LIMIT_SECONDS / SAMPLE; i += 1) {
      if (world.scannedCount >= 8) break;
      let next;
      if (!refuelDone && world.scannedCount >= 2) {
        next = 'anchorage';
      } else {
        next = END_ROUTE.find((id) => {
          const s = world.sites.find((x) => x.id === id);
          return id !== 'anchorage' && s && !s.scanned;
        }) ?? 'marrow';
      }
      const ev = autoStep(game, next);
      if (ev.mask & EVENT_OVER) break;
      if (next === 'anchorage' && ship.docked && ship.fuel > 92) refuelDone = true;
    }
    return world.scannedCount >= 8 ? 'end' : 'play';
  }
  // start: idle drift near the spawn with the title over the map.
  for (let i = 0; i < START_SECONDS / SAMPLE; i += 1) {
    stepShip(ship, world, { up: false, down: false, left: false, right: false, scan: false }, STEP);
    world.clock += STEP;
  }
  return 'title';
}
