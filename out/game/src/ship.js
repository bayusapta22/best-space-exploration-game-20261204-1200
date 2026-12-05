// Starfall Survey — the survey ship SS Lumen: thrust with drift and inertia, fuel that
// burns on every burn, a hull that minds hard impacts, and a scan that needs holding still.
import { SHIP, SCAN, FUEL, WORLD } from './config.js';
import { siteInRange, completeScan } from './world.js';

export const EVENT_NONE = 0;
export const EVENT_DISCOVERY = 1;
export const EVENT_OVER = 2;
export const EVENT_FUEL_EMPTY = 4;

export function makeShip(world) {
  return {
    x: WORLD.width * 0.5,
    y: WORLD.height * 0.52,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: SHIP.fuelStart,
    hull: SHIP.hullStart,
    nav: null, // {x, y} set by a mouse click; the ship steers itself there
    thrusting: false,
    thrustAngle: -Math.PI / 2,
    scanSite: null,
    scanProgress: 0,
    docked: false,
    shake: 0,
    invulnerable: 0,
    fuelEmptyAnnounced: false,
  };
}

/**
 * One fixed step. `input` is { up, down, left, right, scan, nav } where nav is a world
 * point set by a click (or null); keyboard thrust always wins over a nav target.
 * Returns an event bitmask and, on a discovery, the log line in `events.logLine`.
 */
export function stepShip(ship, world, input, dt) {
  const events = { mask: EVENT_NONE, logLine: null, site: null };
  const keys = input.up || input.down || input.left || input.right;

  // --- steering: keyboard thrust, else steer toward the clicked nav target ---
  // `input.vec` is an analog thrust vector (-1..1 each way, used by the autopilot);
  // keyboard input is four booleans, normalized so a diagonal burns like a straight line.
  let ax = 0;
  let ay = 0;
  if (input.vec) {
    ax = Math.max(-1, Math.min(1, input.vec.x));
    ay = Math.max(-1, Math.min(1, input.vec.y));
    ship.nav = null;
  } else if (keys) {
    if (input.up) ay -= 1;
    if (input.down) ay += 1;
    if (input.left) ax -= 1;
    if (input.right) ax += 1;
    const klen = Math.hypot(ax, ay);
    if (klen > 1) {
      ax /= klen;
      ay /= klen;
    }
    ship.nav = null;
  } else if (ship.nav) {
    const dx = ship.nav.x - ship.x;
    const dy = ship.nav.y - ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 26) {
      ship.nav = null;
    } else {
      // Ease off as the target nears, so the ship arrives instead of orbiting it.
      const want = Math.min(SHIP.cruise, dist * 1.4);
      const tvx = (dx / dist) * want;
      const tvy = (dy / dist) * want;
      ax = (tvx - ship.vx) / SHIP.thrust;
      ay = (tvy - ship.vy) / SHIP.thrust;
      const len = Math.hypot(ax, ay);
      if (len > 1) {
        ax /= len;
        ay /= len;
      }
    }
  }
  const thrustLen = Math.hypot(ax, ay);
  ship.thrusting = thrustLen > 0.05 && ship.fuel > 0;
  if (ship.thrusting) {
    const nx = ax / thrustLen;
    const ny = ay / thrustLen;
    ship.vx += nx * SHIP.thrust * dt;
    ship.vy += ny * SHIP.thrust * dt;
    ship.thrustAngle = Math.atan2(ny, nx);
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * thrustLen * dt);
    if (ship.fuel === 0 && !ship.fuelEmptyAnnounced) {
      ship.fuelEmptyAnnounced = true;
      events.mask |= EVENT_FUEL_EMPTY;
    }
  }

  // --- drift: a little drag, a hard speed cap, then move ---
  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // --- the nose chases the direction of thrust ---
  let want = ship.thrusting ? ship.thrustAngle : Math.atan2(ship.vy, ship.vx);
  if (!ship.thrusting && speed < 12) want = ship.angle;
  let diff = want - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const turn = Math.max(-SHIP.turn * dt, Math.min(SHIP.turn * dt, diff));
  ship.angle += turn;

  // --- world bounds: a soft bounce, never a trap ---
  if (ship.x < SHIP.radius) { ship.x = SHIP.radius; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD.width - SHIP.radius) { ship.x = WORLD.width - SHIP.radius; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < SHIP.radius) { ship.y = SHIP.radius; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD.height - SHIP.radius) { ship.y = WORLD.height - SHIP.radius; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // --- planets are solid: a gentle touch bounces, a fast one costs hull ---
  ship.docked = false;
  for (const site of world.sites) {
    const dx = ship.x - site.x;
    const dy = ship.y - site.y;
    const dist = Math.hypot(dx, dy);
    const min = site.radius + SHIP.radius;
    if (dist < min && dist > 0.01) {
      const nx = dx / dist;
      const ny = dy / dist;
      ship.x = site.x + nx * min;
      ship.y = site.y + ny * min;
      const into = ship.vx * nx + ship.vy * ny;
      if (into < 0) {
        if (-into > SHIP.hardImpactSpeed && ship.invulnerable <= 0) {
          ship.hull = Math.max(0, ship.hull - SHIP.impactDamage);
          ship.invulnerable = 1.0;
          ship.shake = 0.45;
          if (ship.hull === 0) events.mask |= EVENT_OVER;
        }
        ship.vx -= 1.6 * into * nx;
        ship.vy -= 1.6 * into * ny;
      }
    }
    if (site.fuelStation && dist < site.radius + 70) {
      ship.docked = true;
      const before = ship.fuel;
      ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + FUEL.stationRate * dt);
      world.refuelled += ship.fuel - before;
      ship.hull = Math.min(SHIP.hullMax, ship.hull + SHIP.repairRate * dt);
    }
  }

  // --- scanning: hold E inside a site's ring; the ring fills, then the survey lands ---
  const near = siteInRange(world, ship.x, ship.y, SCAN.range);
  if (input.scan && near) {
    ship.scanSite = near;
    ship.scanProgress += dt / SCAN.seconds;
    if (ship.scanProgress >= 1) {
      ship.scanProgress = 0;
      ship.scanSite = null;
      events.logLine = completeScan(world, near);
      events.site = near;
      events.mask |= EVENT_DISCOVERY;
    }
  } else {
    ship.scanSite = null;
    ship.scanProgress = 0;
  }

  if (ship.invulnerable > 0) ship.invulnerable -= dt;
  if (ship.shake > 0) ship.shake -= dt;
  return events;
}
