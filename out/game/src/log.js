// Starfall Survey — the discovery log: every survey lands here with its mission time,
// and the mission reads its count to know when the survey is complete.
import { MISSION } from './config.js';

export function makeLog() {
  return { entries: [], banner: null, bannerT: 0 };
}

/** Stamp a survey line into the log and raise the discovery banner over the game. */
export function addDiscovery(log, clock, line, siteName, x, y) {
  log.entries.push({ t: clock, text: line });
  if (log.entries.length > 7) log.entries.shift();
  log.banner = { title: 'DISCOVERY', site: siteName, line, x, y };
  log.bannerT = 3.2;
}

export function tickLog(log, dt) {
  if (log.bannerT > 0) log.bannerT -= dt;
}

/** mm:ss for the mission clock and the log's timestamps. */
export function formatClock(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** The mission rank: fast and fuel-rich earns S, steady earns A, finished earns B. */
export function missionRank(clock, fuelLeft) {
  if (clock <= MISSION.rankS.time && fuelLeft >= MISSION.rankS.fuel) return 'S';
  if (clock <= MISSION.rankA.time) return 'A';
  return 'B';
}
