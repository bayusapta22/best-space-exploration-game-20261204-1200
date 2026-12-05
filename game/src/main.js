// Starfall Survey — boot and loop: input, the fixed-step simulation, the screen state,
// and the ?shot= scenes the screenshots are taken from.
import { VIEW, STEP, WORLD, MISSION } from './config.js';
import { buildWorld } from './world.js';
import { makeShip, stepShip, EVENT_DISCOVERY, EVENT_OVER, EVENT_FUEL_EMPTY } from './ship.js';
import { makeLog, addDiscovery, tickLog, missionRank } from './log.js';
import { makeCamera, updateCamera, draw } from './render.js';
import { stageShot } from './shots.js';
import { makeAudio, playPing, playChime, playThud, playBlip } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const seedText = params.get('seed') ?? '1';
const seed = /^\d+$/.test(seedText) ? Number(seedText) : 1;
const shotName = params.get('shot');

const world = buildWorld(seed);
const ship = makeShip(world);
const log = makeLog();
const camera = makeCamera();
const audio = makeAudio();

const game = {
  world,
  ship,
  log,
  screen: 'title',
  camera,
  now: 0,
  rank: '—',
  notice: '',
};

const keys = {};

function screenToWorld(cx, cy) {
  const rect = canvas.getBoundingClientRect();
  const sx = (cx - rect.left) * (VIEW.width / rect.width);
  const sy = (cy - rect.top) * (VIEW.height / rect.height);
  return { x: camera.x + sx, y: camera.y + sy };
}

function launch() {
  if (game.screen === 'title') {
    game.screen = 'play';
    setStatus('Surveying. Hold E near a site to scan it.');
  }
}

function restart() {
  const fresh = buildWorld(seed);
  Object.assign(world, fresh);
  Object.assign(ship, makeShip(world));
  log.entries.length = 0;
  log.banner = null;
  log.bannerT = 0;
  game.screen = 'play';
  game.rank = '—';
  game.notice = '';
  setStatus('Surveying. Hold E near a site to scan it.');
}

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function readInput() {
  return {
    up: Boolean(keys['arrowup'] || keys['w']),
    down: Boolean(keys['arrowdown'] || keys['s']),
    left: Boolean(keys['arrowleft'] || keys['a']),
    right: Boolean(keys['arrowright'] || keys['d']),
    scan: Boolean(keys['e']),
  };
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  keys[key] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  if (key === 'enter' && game.screen === 'title') launch();
  if (key === 'r' && (game.screen === 'end' || game.screen === 'over')) restart();
  if (key === 'e') playPing(audio);
});

window.addEventListener('keyup', (event) => {
  keys[event.key.toLowerCase()] = false;
});

canvas.addEventListener('pointerdown', (event) => {
  if (game.screen === 'title') {
    launch();
    return;
  }
  if (game.screen !== 'play') return;
  const point = screenToWorld(event.clientX, event.clientY);
  ship.nav = point;
  playBlip(audio);
});

function fixedStep() {
  const input = readInput();
  const events = stepShip(ship, world, input, STEP);
  world.clock += STEP;
  tickLog(log, STEP);
  if (events.mask & EVENT_DISCOVERY) {
    const done = events.site;
    addDiscovery(log, world.clock, events.logLine, done.name, done.x, done.y);
    playChime(audio);
    if (world.scannedCount >= MISSION.target) {
      game.rank = missionRank(world.clock, ship.fuel);
      game.screen = 'end';
      setStatus(`Mission complete. Rank ${game.rank}.`);
    } else {
      setStatus(events.logLine);
    }
  }
  if (events.mask & EVENT_FUEL_EMPTY) {
    game.notice = 'FUEL EMPTY — drift to Lumen Anchorage to refuel.';
    setStatus('Fuel empty. Drift to Lumen Anchorage to refuel.');
  } else if (ship.docked) {
    game.notice = 'DOCKED at Lumen Anchorage — refuelling and repairing.';
  } else if (game.notice.startsWith('FUEL')) {
    game.notice = ship.fuel > 0 ? '' : game.notice;
  }
  if (events.mask & EVENT_OVER) {
    game.screen = 'over';
    playThud(audio);
    setStatus('Ship lost. Press R to try the survey again.');
  }
  updateCamera(camera, ship.x, ship.y);
}

let last = performance.now();
let acc = 0;

function frame(nowMs) {
  const dt = Math.min(0.1, (nowMs - last) / 1000);
  last = nowMs;
  game.now += dt;
  if (game.screen === 'play') {
    acc += dt;
    while (acc >= STEP) {
      fixedStep();
      acc -= STEP;
    }
  }
  draw(ctx, game);
  requestAnimationFrame(frame);
}

if (shotName) {
  // A screenshot scene: stage it deterministically, draw one frame, stop.
  game.screen = stageShot(shotName, game);
  if (game.screen === 'end') {
    game.rank = missionRank(world.clock, ship.fuel);
  }
  updateCamera(camera, ship.x, ship.y);
  // Let the camera settle on the ship instead of sliding in from the map centre.
  camera.x = Math.max(0, Math.min(WORLD.width - VIEW.width, ship.x - VIEW.width / 2));
  camera.y = Math.max(0, Math.min(WORLD.height - VIEW.height, ship.y - VIEW.height / 2));
  if (game.screen === 'title') {
    camera.x = WORLD.width / 2 - VIEW.width / 2;
    camera.y = WORLD.height / 2 - VIEW.height / 2;
  }
  draw(ctx, game);
  document.title = `Starfall Survey — ${shotName}`;
} else {
  setStatus('Starfall Survey. Press Enter or click to launch the survey.');
  requestAnimationFrame(frame);
}
