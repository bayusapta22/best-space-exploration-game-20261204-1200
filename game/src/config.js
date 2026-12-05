// Starfall Survey — tuning numbers and palette. One job: every magic number lives here,
// so the world, the ship and the renderer all agree on the same game.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 3400, height: 2200 };
export const STEP = 1 / 60;

export const SHIP = {
  radius: 13,
  thrust: 300, // px/s^2 at full burn
  cruise: 250, // px/s, the autopilot's travelling speed
  maxSpeed: 330,
  drag: 0.22, // velocity retained per second: v *= exp(-drag * dt)
  turn: 6.0, // rad/s the nose chases the thrust direction
  fuelBurn: 1.7, // fuel per second at full thrust
  fuelStart: 100,
  fuelMax: 100,
  hullStart: 100,
  hullMax: 100,
  hardImpactSpeed: 240, // hitting a world faster than this costs hull
  impactDamage: 12,
  repairRate: 12, // hull per second while docked at the Anchorage
};

export const SCAN = {
  range: 110, // extra px beyond a site's radius in which a scan holds
  seconds: 1.2, // holding E this long completes a survey
};

export const FUEL = {
  stationRate: 26, // fuel per second while inside the Anchorage dock ring
};

export const MISSION = {
  target: 8, // sites to survey before the mission is complete
  rankS: { time: 170, fuel: 25 },
  rankA: { time: 230, fuel: 0 },
};

export const SCREENS = { title: 'title', play: 'play', over: 'over', end: 'end' };

export const COLORS = {
  spaceTop: '#0a1230',
  spaceBottom: '#04060f',
  panel: 'rgba(6, 12, 28, 0.78)',
  panelEdge: 'rgba(245, 185, 66, 0.45)',
  amber: '#f5b942',
  amberDim: '#c98f2e',
  ink: '#e8eefc',
  inkDim: '#9fb0d0',
  teal: '#5fd3c9',
  danger: '#ff6b5e',
  fuel: '#f5b942',
  hull: '#5fd3c9',
  logText: '#cfe0ff',
  navLine: 'rgba(245, 185, 66, 0.85)',
};
