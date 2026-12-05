// Starfall Survey — everything the eye sees: the star map, the ship, the HUD with its
// resource figures, the discovery log, the minimap, and the title/end screens.
// All art is drawn in code; no image is ever loaded.
import { VIEW, WORLD, COLORS, MISSION, SHIP } from './config.js';
import { mulberry32 } from './random.js';
import { formatClock } from './log.js';

const FONT = '"Segoe UI", system-ui, sans-serif';
const MONO = '"Cascadia Mono", Consolas, monospace';

export function makeCamera() {
  return { x: WORLD.width / 2 - VIEW.width / 2, y: WORLD.height / 2 - VIEW.height / 2 };
}

export function updateCamera(cam, fx, fy) {
  const tx = Math.max(0, Math.min(WORLD.width - VIEW.width, fx - VIEW.width / 2));
  const ty = Math.max(0, Math.min(WORLD.height - VIEW.height, fy - VIEW.height / 2));
  cam.x += (tx - cam.x) * 0.12;
  cam.y += (ty - cam.y) * 0.12;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.panel;
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, color, label, text) {
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = COLORS.ink;
  ctx.font = `600 11px ${MONO}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y - 8);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w, y - 8);
}

function siteDetails(ctx, site, now) {
  const rng = mulberry32(site.seed);
  const pulse = 0.5 + 0.5 * Math.sin(now * 1.4 + site.seed);
  ctx.save();
  ctx.translate(site.x, site.y);
  const glow = ctx.createRadialGradient(0, 0, site.radius * 0.4, 0, 0, site.radius * 1.7);
  glow.addColorStop(0, site.glow + '55');
  glow.addColorStop(1, site.glow + '00');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, site.radius * 1.7, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(-site.radius * 0.3, -site.radius * 0.3, 4, 0, 0, site.radius);
  body.addColorStop(0, site.body);
  body.addColorStop(1, site.detail);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, site.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  if (site.kind === 'giant') {
    ctx.strokeStyle = 'rgba(232,238,252,0.55)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, site.radius * 1.7, site.radius * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(232,238,252,0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, site.radius * 1.95, site.radius * 0.55, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (let i = 0; i < 3; i += 1) {
      const y = -site.radius * 0.5 + i * site.radius * 0.5;
      ctx.fillRect(-site.radius * 0.8, y, site.radius * 1.6, 5);
    }
  } else if (site.kind === 'station') {
    ctx.strokeStyle = '#ffd97a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, site.radius * 0.78, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2 + now * 0.15;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * site.radius * 0.78, Math.sin(a) * site.radius * 0.78);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    if (pulse > 0.6) {
      ctx.fillStyle = '#7dff9a';
      ctx.beginPath();
      ctx.arc(site.radius * 0.55, -site.radius * 0.55, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (site.kind === 'derelict') {
    ctx.fillStyle = 'rgba(10,14,24,0.55)';
    for (let i = 0; i < 4; i += 1) ctx.fillRect(-site.radius * 0.7 + i * site.radius * 0.36, -site.radius * 0.5, site.radius * 0.2, site.radius * 1.1);
    ctx.strokeStyle = '#c3d4e6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -site.radius);
    ctx.lineTo(site.radius * 0.4, -site.radius * 1.5);
    ctx.stroke();
    if (pulse > 0.75) {
      ctx.fillStyle = '#ff6b5e';
      ctx.beginPath();
      ctx.arc(site.radius * 0.4, -site.radius * 1.5, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (site.kind === 'crystal') {
    ctx.fillStyle = 'rgba(255,255,255,0.30)';
    for (let i = 0; i < 5; i += 1) {
      const a = rng() * Math.PI * 2;
      const r = rng() * site.radius * 0.7;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.lineTo(Math.cos(a + 0.5) * r + 12, Math.sin(a + 0.5) * r - 14);
      ctx.lineTo(Math.cos(a + 1.0) * r + 4, Math.sin(a + 1.0) * r + 12);
      ctx.closePath();
      ctx.fill();
    }
  } else if (site.kind === 'wormhole') {
    ctx.strokeStyle = site.glow;
    for (let i = 0; i < 3; i += 1) {
      ctx.lineWidth = 3 - i * 0.7;
      ctx.globalAlpha = 0.9 - i * 0.25;
      ctx.beginPath();
      ctx.arc(0, 0, site.radius * (0.35 + i * 0.25), now * 0.8 + i, now * 0.8 + i + Math.PI * 1.4);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#12061a';
    ctx.beginPath();
    ctx.arc(0, 0, site.radius * 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // ember, ice, volcanic: seeded blotches and cracks over the body.
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let i = 0; i < 6; i += 1) {
      const a = rng() * Math.PI * 2;
      const r = rng() * site.radius * 0.55;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 5 + rng() * 12, 0, Math.PI * 2);
      ctx.fill();
    }
    if (site.kind === 'volcanic') {
      ctx.strokeStyle = '#ffcf7a';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i += 1) {
        const a = rng() * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * site.radius * 0.4, Math.sin(a) * site.radius * 0.4);
        ctx.lineTo(Math.cos(a + 0.6) * site.radius * 0.9, Math.sin(a + 0.6) * site.radius * 0.9);
        ctx.stroke();
      }
    }
    if (site.kind === 'ice') {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i += 1) {
        const a = rng() * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * site.radius * 0.3, Math.sin(a) * site.radius * 0.3);
        ctx.lineTo(Math.cos(a) * site.radius * 0.95, Math.sin(a) * site.radius * 0.95);
        ctx.stroke();
      }
    }
  }

  // The scan ring: a dotted circle that fills amber as the scan holds.
  ctx.strokeStyle = site.scanned ? 'rgba(245,185,66,0.9)' : 'rgba(232,238,252,0.4)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 7]);
  ctx.beginPath();
  ctx.arc(0, 0, site.radius + 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  if (site.scanned) {
    ctx.fillStyle = COLORS.amber;
    ctx.font = `700 11px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText('✓ SURVEYED', 0, site.radius + 34);
  }
  ctx.restore();
}

function drawShip(ctx, ship, now) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  if (ship.shake > 0) ctx.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 14 + Math.sin(now * 40) * 5;
    const flame = ctx.createLinearGradient(-10, 0, -10 - flick, 0);
    flame.addColorStop(0, '#ffd97a');
    flame.addColorStop(1, 'rgba(255,107,94,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-9, 5);
    ctx.lineTo(-10 - flick, 0);
    ctx.lineTo(-9, -5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = ship.invulnerable > 0 && Math.floor(now * 12) % 2 === 0 ? '#8fb4ff' : '#e8eefc';
  ctx.strokeStyle = COLORS.amber;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(17, 0);
  ctx.lineTo(-11, 10);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-11, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.amber;
  ctx.beginPath();
  ctx.arc(4, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, game) {
  const { world, ship } = game;
  panel(ctx, 16, 14, 296, 128);
  ctx.textBaseline = 'alphabetic';
  bar(ctx, 30, 48, 268, 10, ship.fuel / SHIP.fuelMax, COLORS.fuel, 'FUEL', `${Math.round(ship.fuel)}%`);
  bar(ctx, 30, 76, 268, 10, ship.hull / SHIP.hullMax, COLORS.hull, 'HULL', `${Math.round(ship.hull)}%`);
  ctx.fillStyle = COLORS.ink;
  ctx.font = `600 13px ${MONO}`;
  ctx.textAlign = 'left';
  ctx.fillText(`SALVAGE ${world.salvage}   HE-3 ${world.helium}   ◈ ${world.artifacts}`, 30, 108);
  ctx.fillStyle = COLORS.inkDim;
  ctx.font = `600 12px ${MONO}`;
  ctx.fillText(`CLOCK ${formatClock(world.clock)}    SURVEYED ${world.scannedCount}/${MISSION.target}`, 30, 130);
  ctx.fillStyle = COLORS.amber;
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText('Objective: survey 8 sites — hold E near a site to scan. Click a planet to plot a course.', 16, 162);
}

function drawLog(ctx, game) {
  const { log, world } = game;
  panel(ctx, VIEW.width - 316, 14, 300, 218);
  ctx.fillStyle = COLORS.amber;
  ctx.font = `700 12px ${MONO}`;
  ctx.textAlign = 'left';
  ctx.fillText('SURVEY LOG — SS LUMEN', VIEW.width - 300, 36);
  ctx.font = `11px ${MONO}`;
  let y = 60;
  if (log.entries.length === 0) {
    ctx.fillStyle = COLORS.logText;
    ctx.fillText('No surveys yet. Fly to a site', VIEW.width - 300, y);
    ctx.fillText('and hold E to scan it.', VIEW.width - 300, y + 16);
  }
  // One line per entry, truncated to the panel: the log stays readable at a glance
  // however many surveys have landed.
  const shown = log.entries.slice(-6);
  for (const entry of shown) {
    const line = `${formatClock(entry.t)}  ${entry.text}`;
    ctx.fillStyle = COLORS.amberDim;
    ctx.fillText(formatClock(entry.t), VIEW.width - 300, y);
    ctx.fillStyle = COLORS.logText;
    let text = entry.text;
    while (text.length > 4 && ctx.measureText(text).width > 218) text = text.slice(0, -2);
    if (text.length < entry.text.length) text = `${text.trimEnd()}…`;
    ctx.fillText(text, VIEW.width - 252, y);
    y += 18;
  }
  if (world.charted) {
    ctx.fillStyle = COLORS.teal;
    ctx.font = `700 11px ${MONO}`;
    ctx.fillText('◆ WORMHOLE CHART ACTIVE', VIEW.width - 300, 204);
  }
}

function drawMinimap(ctx, game) {
  const { world, ship, camera } = game;
  const mw = 230;
  const mh = 150;
  const mx = 16;
  const my = VIEW.height - mh - 16;
  panel(ctx, mx, my, mw, mh);
  const sx = mw / WORLD.width;
  const sy = mh / WORLD.height;
  for (const site of world.sites) {
    const known = site.scanned || world.charted;
    ctx.fillStyle = site.scanned ? COLORS.amber : known ? 'rgba(232,238,252,0.85)' : 'rgba(232,238,252,0.25)';
    ctx.beginPath();
    ctx.arc(mx + site.x * sx, my + site.y * sy, site.scanned ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(245,185,66,0.7)';
  ctx.lineWidth = 1;
  ctx.strokeRect(mx + camera.x * sx, my + camera.y * sy, VIEW.width * sx, VIEW.height * sy);
  ctx.fillStyle = '#ffffff';
  ctx.save();
  ctx.translate(mx + ship.x * sx, my + ship.y * sy);
  ctx.rotate(ship.angle);
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(-4, 3.5);
  ctx.lineTo(-4, -3.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = COLORS.inkDim;
  ctx.font = `600 10px ${MONO}`;
  ctx.textAlign = 'left';
  ctx.fillText('STAR MAP', mx + 6, my + 13);
}

function drawBanner(ctx, game) {
  const { log } = game;
  if (!log.banner || log.bannerT <= 0) return;
  const alpha = Math.min(1, log.bannerT / 0.8);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(6,12,28,0.72)';
  const w = 700;
  ctx.beginPath();
  ctx.roundRect(VIEW.width / 2 - w / 2, 190, w, 92, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.amber;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = COLORS.amber;
  ctx.font = `700 26px ${FONT}`;
  ctx.fillText('✦ DISCOVERY ✦', VIEW.width / 2, 226);
  ctx.fillStyle = COLORS.ink;
  ctx.font = `700 19px ${FONT}`;
  ctx.fillText(log.banner.site, VIEW.width / 2, 254);
  ctx.fillStyle = COLORS.inkDim;
  ctx.font = `12px ${FONT}`;
  ctx.fillText(log.banner.line, VIEW.width / 2, 274);
  ctx.restore();
}

function overlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(3,5,12,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = `800 44px ${FONT}`;
  ctx.fillText(title, VIEW.width / 2, 218);
  ctx.fillStyle = COLORS.ink;
  ctx.font = `16px ${FONT}`;
  let y = 262;
  for (const line of lines) {
    ctx.fillText(line, VIEW.width / 2, y);
    y += 26;
  }
}

/** Draw one frame. `game` carries world, ship, log, screen, camera, now, rank, notice. */
export function draw(ctx, game) {
  const { world, ship, camera, now } = game;
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  bg.addColorStop(0, COLORS.spaceTop);
  bg.addColorStop(1, COLORS.spaceBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  ctx.save();
  const shakeX = ship.shake > 0 ? (Math.random() - 0.5) * 5 : 0;
  const shakeY = ship.shake > 0 ? (Math.random() - 0.5) * 5 : 0;
  ctx.translate(-camera.x + shakeX, -camera.y + shakeY);

  for (const neb of world.nebulae) {
    const g = ctx.createRadialGradient(neb.x, neb.y, 10, neb.x, neb.y, neb.r);
    g.addColorStop(0, `hsla(${neb.hue}, 0.16)`);
    g.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(neb.x - neb.r, neb.y - neb.r, neb.r * 2, neb.r * 2);
  }
  for (const star of world.stars) {
    const par = star.layer === 0 ? 0.35 : 0.7;
    const x = star.x * par + camera.x * (1 - par);
    const y = star.y * par + camera.y * (1 - par);
    const tw = 0.55 + 0.45 * Math.sin(now * 1.2 + star.tw);
    ctx.fillStyle = `rgba(232,238,252,${(tw * 0.9).toFixed(2)})`;
    ctx.fillRect(x, y, star.r, star.r);
  }

  for (const site of world.sites) siteDetails(ctx, site, now);

  // The nav line: a dashed amber thread from the ship to its plotted course.
  if (ship.nav) {
    ctx.strokeStyle = COLORS.navLine;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(ship.nav.x, ship.nav.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = COLORS.amber;
    ctx.beginPath();
    ctx.arc(ship.nav.x, ship.nav.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // The scan in progress: a filling amber ring around the site being surveyed.
  if (ship.scanSite) {
    const site = ship.scanSite;
    ctx.strokeStyle = COLORS.amber;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.radius + 26, -Math.PI / 2, -Math.PI / 2 + ship.scanProgress * Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = COLORS.amber;
    ctx.font = `700 13px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText('SCANNING…', site.x, site.y - site.radius - 34);
  }

  // The discovery reveal: an expanding ring where the last survey landed.
  if (game.log.banner && game.log.bannerT > 2.2 && game.log.banner.x !== undefined) {
    const t = (3.2 - game.log.bannerT) / 1.0;
    ctx.strokeStyle = `rgba(245,185,66,${(0.9 - t * 0.8).toFixed(2)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(game.log.banner.x, game.log.banner.y, 40 + t * 160, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawShip(ctx, ship, now);
  ctx.restore();

  // --- screen-space layers: HUD, log, minimap, banner, screens ---
  if (game.screen !== 'title') {
    drawHud(ctx, game);
    drawLog(ctx, game);
    drawMinimap(ctx, game);
    // The banner is a play-screen moment: the end/over screens carry their own text,
    // and the two would print over each other.
    if (game.screen === 'play') drawBanner(ctx, game);
  }
  if (game.notice) {
    ctx.fillStyle = COLORS.danger;
    ctx.font = `700 14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(game.notice, VIEW.width / 2, VIEW.height - 24);
  }
  if (game.screen === 'title') {
    overlay(ctx, 'STARFALL SURVEY', [
      'Pilot the survey ship SS Lumen across a seeded star map.',
      'Survey all 8 sites — planets, a derelict, a wormhole — and mind your fuel.',
      '',
      'WASD / arrows — thrust    ·    Mouse click — plot a course    ·    E — scan a site',
      'Dock at Lumen Anchorage to refuel and repair.',
      '',
      'Press ENTER or click to launch the survey.',
    ], COLORS.amber);
  } else if (game.screen === 'end') {
    overlay(ctx, 'MISSION COMPLETE', [
      `Survey rank ${game.rank} — all ${MISSION.target} sites charted in ${formatClock(world.clock)}.`,
      `Salvage ${world.salvage}  ·  Helium-3 ${world.helium}  ·  Artifacts ${world.artifacts}  ·  Fuel left ${Math.round(ship.fuel)}%`,
      `Refuelled ${Math.round(world.refuelled)} units at Lumen Anchorage.`,
      '',
      'The survey is filed. Press R to fly the map again.',
    ], COLORS.teal);
  } else if (game.screen === 'over') {
    overlay(ctx, 'SHIP LOST', [
      'The SS Lumen broke apart on a hard impact. The survey ends here.',
      `${world.scannedCount} of ${MISSION.target} sites surveyed before the loss.`,
      '',
      'Press R to try the survey again.',
    ], COLORS.danger);
  }
}
