// render.js — every pixel of Starlight Salvage.
// One canvas, 1280x720. The camera follows the ship; a three-layer parallax
// starfield and two nebulae give the void depth. The HUD, the discovery log and
// the minimap are drawn on the same canvas so a screenshot shows the whole game.

import { MAP_WIDTH, MAP_HEIGHT, HOME_BASE, PLANETS, DEPOTS, ALL_SITES } from './world.js';
import { formatClock } from './log.js';

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

const LOG_PANEL_WIDTH = 300;
const MINIMAP_WIDTH = 170;
const MINIMAP_HEIGHT = 122;

// Seeded stars, three depths: far stars barely move, near stars slide past.
function makeStars(count, seed) {
  let s = seed;
  const next = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: next() * MAP_WIDTH,
      y: next() * MAP_HEIGHT,
      r: 0.6 + next() * 1.6,
      twinkle: next() * Math.PI * 2,
      bright: 0.35 + next() * 0.65,
    });
  }
  return stars;
}

const STAR_LAYERS = [
  { stars: makeStars(220, 11), parallax: 0.15, color: '#8fa3c8' },
  { stars: makeStars(160, 29), parallax: 0.35, color: '#cdd8ee' },
  { stars: makeStars(90, 47), parallax: 0.6, color: '#ffffff' },
];

const NEBULAE = [
  { x: 900, y: 800, r: 620, color: 'rgba(88, 60, 180, 0.20)' },
  { x: 3300, y: 2200, r: 700, color: 'rgba(20, 120, 140, 0.16)' },
  { x: 2100, y: 1500, r: 500, color: 'rgba(200, 90, 60, 0.10)' },
];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, camera, time) {
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  for (const nebula of NEBULAE) {
    const sx = nebula.x - camera.x * 0.25;
    const sy = nebula.y - camera.y * 0.25;
    const gradient = ctx.createRadialGradient(sx, sy, 0, sx, sy, nebula.r);
    gradient.addColorStop(0, nebula.color);
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(sx - nebula.r, sy - nebula.r, nebula.r * 2, nebula.r * 2);
  }

  for (const layer of STAR_LAYERS) {
    ctx.fillStyle = layer.color;
    for (const star of layer.stars) {
      const sx = star.x - camera.x * layer.parallax;
      const sy = star.y - camera.y * layer.parallax;
      if (sx < -4 || sx > VIEW_WIDTH + 4 || sy < -4 || sy > VIEW_HEIGHT + 4) continue;
      const twinkle = 0.75 + 0.25 * Math.sin(time * 1.7 + star.twinkle);
      ctx.globalAlpha = star.bright * twinkle;
      ctx.beginPath();
      ctx.arc(sx, sy, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawPlanet(ctx, planet, camera, surveyed, time) {
  const sx = planet.x - camera.x;
  const sy = planet.y - camera.y;
  if (sx < -160 || sx > VIEW_WIDTH + 160 || sy < -160 || sy > VIEW_HEIGHT + 160) return;

  // Atmosphere glow.
  const glow = ctx.createRadialGradient(sx, sy, planet.radius * 0.8, sx, sy, planet.radius * 1.9);
  glow.addColorStop(0, planet.color + '44');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - planet.radius * 2, sy - planet.radius * 2, planet.radius * 4, planet.radius * 4);

  // Body.
  const body = ctx.createRadialGradient(
    sx - planet.radius * 0.35, sy - planet.radius * 0.4, planet.radius * 0.1,
    sx, sy, planet.radius,
  );
  body.addColorStop(0, '#ffffff');
  body.addColorStop(0.25, planet.color);
  body.addColorStop(1, '#0a0a18');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(sx, sy, planet.radius, 0, Math.PI * 2);
  ctx.fill();

  // Surface marks: a few darker patches, fixed per planet.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  const patches = [
    [0.3, 0.2, 0.28], [-0.35, 0.3, 0.2], [0.1, -0.45, 0.22], [-0.15, -0.1, 0.16],
  ];
  for (const [px, py, pr] of patches) {
    ctx.beginPath();
    ctx.arc(sx + px * planet.radius, sy + py * planet.radius, pr * planet.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Halo's ring.
  if (planet.id === 'halo') {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-0.35);
    ctx.strokeStyle = 'rgba(220, 200, 255, 0.75)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, planet.radius * 1.7, planet.radius * 0.42, 0, Math.PI * 0.15, Math.PI * 0.85, true);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(220, 200, 255, 0.4)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, planet.radius * 1.85, planet.radius * 0.5, 0, Math.PI * 1.05, Math.PI * 1.95, true);
    ctx.stroke();
    ctx.restore();
  }

  // Name tag.
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.fillText(planet.name, sx, sy + planet.radius + 24);
  if (surveyed) {
    ctx.fillStyle = '#4ade80';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText('SURVEYED', sx, sy + planet.radius + 42);
  } else {
    ctx.fillStyle = '#ffd166';
    ctx.font = '600 12px system-ui, sans-serif';
    const pulse = 0.6 + 0.4 * Math.sin(time * 3);
    ctx.globalAlpha = pulse;
    ctx.fillText('◆ UNSURVEYED', sx, sy + planet.radius + 42);
    ctx.globalAlpha = 1;
  }
}

function drawStation(ctx, station, camera, time) {
  const sx = station.x - camera.x;
  const sy = station.y - camera.y;
  if (sx < -120 || sx > VIEW_WIDTH + 120 || sy < -120 || sy > VIEW_HEIGHT + 120) return;
  const isBase = station.kind === 'base';
  const size = isBase ? 64 : 40;

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(Math.sin(time * 0.4) * 0.05);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(-size / 2, -8, size, 16);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(-6, -size / 2, 12, size);
  ctx.fillStyle = station.color;
  ctx.fillRect(-size / 2 - 6, -4, 8, 8);
  ctx.fillRect(size / 2 - 2, -4, 8, 8);
  const blink = Math.sin(time * 4) > 0;
  ctx.fillStyle = blink ? '#ff5d5d' : '#7f1d1d';
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  if (isBase) {
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, size + 14, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  ctx.font = '600 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.fillText(station.name, sx, sy + size + 22);
  ctx.fillStyle = isBase ? '#ffd166' : '#7dd3fc';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText(isBase ? 'HOME BASE' : 'FUEL DEPOT', sx, sy + size + 38);
}

function drawShip(ctx, ship, camera, time) {
  const sx = ship.x - camera.x;
  const sy = ship.y - camera.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle + Math.PI / 2);

  // Engine flame while thrusting.
  if (ship.thrusting) {
    const flicker = 14 + Math.random() * 10;
    const flame = ctx.createLinearGradient(0, 10, 0, 10 + flicker + 14);
    flame.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    flame.addColorStop(0.5, 'rgba(255, 120, 40, 0.8)');
    flame.addColorStop(1, 'rgba(255, 60, 20, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-6, 10);
    ctx.lineTo(0, 10 + flicker + 14);
    ctx.lineTo(6, 10);
    ctx.closePath();
    ctx.fill();
  }

  // Hull.
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(11, 12);
  ctx.lineTo(5, 8);
  ctx.lineTo(-5, 8);
  ctx.lineTo(-11, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Cockpit.
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(0, -4, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Salvage stripe.
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(-8, 4, 16, 3);
  ctx.restore();

  // Low-fuel warning ring.
  if (ship.fuel <= 20 && ship.fuel > 0) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 6);
    ctx.strokeStyle = `rgba(255, 93, 93, ${pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, 26, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawHud(ctx, game, time) {
  const { ship, world } = game;
  ctx.textAlign = 'left';

  // Top-left status block.
  ctx.fillStyle = 'rgba(4, 8, 20, 0.62)';
  roundRect(ctx, 16, 14, 250, 108, 10);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText('STARLIGHT SALVAGE', 30, 40);

  // Fuel bar.
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('FUEL', 30, 64);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  roundRect(ctx, 78, 54, 160, 12, 6);
  ctx.fill();
  const fuelFraction = ship.fuel / 100;
  ctx.fillStyle = fuelFraction > 0.35 ? '#4ade80' : fuelFraction > 0.15 ? '#ffd166' : '#ff5d5d';
  if (fuelFraction > 0) {
    roundRect(ctx, 78, 54, 160 * fuelFraction, 12, 6);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${Math.ceil(ship.fuel)}`, 244, 64);

  ctx.fillStyle = '#94a3b8';
  ctx.fillText('SALVAGE', 30, 88);
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText(`${world.salvage}`, 92, 88);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText(`PLANETS  ${world.discovered}/6`, 168, 88);

  ctx.fillStyle = '#94a3b8';
  ctx.fillText('TIME', 30, 110);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(formatClock(game.clock), 78, 110);
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(game.missionReady ? '◈ RETURN TO MERIDIAN' : '◈ SURVEY ALL PLANETS', 130, 110);

  // Interaction prompt.
  if (game.nearSite !== null && game.phase === 'playing') {
    const { site } = game.nearSite;
    let label = '';
    if (site.kind === 'planet') label = world.surveyed.has(site.id) ? `${site.name} already surveyed` : `Press E — Survey ${site.name}`;
    if (site.kind === 'depot') label = 'Press E — Refuel';
    if (site.kind === 'base') label = game.missionReady ? 'Press E — Complete the mission' : 'Press E — Dock at Meridian Station';
    ctx.font = '700 16px system-ui, sans-serif';
    const width = ctx.measureText(label).width + 32;
    ctx.fillStyle = 'rgba(4, 8, 20, 0.72)';
    roundRect(ctx, (VIEW_WIDTH - width) / 2, VIEW_HEIGHT - 96, width, 38, 19);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.textAlign = 'center';
    ctx.fillText(label, VIEW_WIDTH / 2, VIEW_HEIGHT - 71);
    ctx.textAlign = 'left';
  }

  // Feed line.
  const feed = game.feedText;
  if (feed !== '') {
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.textAlign = 'center';
    ctx.fillText(feed, VIEW_WIDTH / 2, VIEW_HEIGHT - 116);
    ctx.textAlign = 'left';
  }

  // Controls hint.
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fillText('↑ thrust    ← → steer    ↓ brake    E interact    R restart    M mute', 16, VIEW_HEIGHT - 16);

  // Stranded countdown.
  if (ship.fuel <= 0 && game.phase === 'playing') {
    const left = Math.max(0, 12 - ship.drySeconds);
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillStyle = '#ff5d5d';
    ctx.textAlign = 'center';
    ctx.fillText(`OUT OF FUEL — stranded in ${Math.ceil(left)}s unless you reach a depot`, VIEW_WIDTH / 2, 48);
    ctx.textAlign = 'left';
  }
}

function drawLogPanel(ctx, game) {
  const { world } = game;
  const x = VIEW_WIDTH - LOG_PANEL_WIDTH - 14;
  const y = 14;
  const height = 350;
  ctx.fillStyle = 'rgba(4, 8, 20, 0.62)';
  roundRect(ctx, x, y, LOG_PANEL_WIDTH, height, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, LOG_PANEL_WIDTH, height, 10);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', x + 16, y + 26);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText(`${world.discovered} of 6 planets surveyed`, x + 16, y + 44);

  if (world.log.length === 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('No discoveries yet.', x + 16, y + 74);
    ctx.fillText('Fly to a planet and', x + 16, y + 94);
    ctx.fillText('press E to survey it.', x + 16, y + 114);
  } else {
    let lineY = y + 68;
    for (const entry of world.log) {
      ctx.fillStyle = '#ffd166';
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.fillText(`◆ ${entry.title}  +${entry.salvage}`, x + 16, lineY);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.font = '12px system-ui, sans-serif';
      const words = entry.text.split(' ');
      let line = '';
      for (const word of words) {
        const test = line === '' ? word : `${line} ${word}`;
        if (ctx.measureText(test).width > LOG_PANEL_WIDTH - 32 && line !== '') {
          ctx.fillText(line, x + 16, lineY + 16);
          lineY += 16;
          line = word;
        } else {
          line = test;
        }
      }
      if (line !== '') {
        ctx.fillText(line, x + 16, lineY + 16);
        lineY += 16;
      }
      lineY += 22;
      if (lineY > y + height - 8) break;
    }
  }
}

function drawMinimap(ctx, game) {
  const x = VIEW_WIDTH - MINIMAP_WIDTH - 14;
  const y = VIEW_HEIGHT - MINIMAP_HEIGHT - 14;
  ctx.fillStyle = 'rgba(4, 8, 20, 0.62)';
  roundRect(ctx, x, y, MINIMAP_WIDTH, MINIMAP_HEIGHT, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, MINIMAP_WIDTH, MINIMAP_HEIGHT, 8);
  ctx.stroke();

  const scaleX = (MINIMAP_WIDTH - 16) / MAP_WIDTH;
  const scaleY = (MINIMAP_HEIGHT - 16) / MAP_HEIGHT;
  const toMap = (wx, wy) => [x + 8 + wx * scaleX, y + 8 + wy * scaleY];

  for (const site of ALL_SITES) {
    const [mx, my] = toMap(site.x, site.y);
    if (site.kind === 'planet') {
      ctx.fillStyle = game.world.surveyed.has(site.id) ? '#4ade80' : site.color;
      ctx.beginPath();
      ctx.arc(mx, my, site.kind === 'planet' ? 4 : 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (site.kind === 'depot') {
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(mx - 3, my - 3, 6, 6);
    } else {
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(mx, my, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const [shipX, shipY] = toMap(game.ship.x, game.ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(shipX, shipY, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.beginPath();
  ctx.arc(shipX, shipY, 6, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('STAR CHART', x + 8, y + 12);
}

function drawTitle(ctx, time) {
  ctx.fillStyle = 'rgba(2, 4, 12, 0.78)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 54px system-ui, sans-serif';
  ctx.fillText('STARLIGHT SALVAGE', VIEW_WIDTH / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = '400 20px system-ui, sans-serif';
  ctx.fillText('Survey six worlds. Bring the salvage home.', VIEW_WIDTH / 2, 292);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.font = '400 15px system-ui, sans-serif';
  ctx.fillText('Fly with ↑ ← → ↓ or WASD  ·  Press E near a planet to survey it, near a depot to refuel', VIEW_WIDTH / 2, 330);
  ctx.fillText('Survey every planet, then dock at Meridian Station to finish the mission.', VIEW_WIDTH / 2, 354);
  const pulse = 0.6 + 0.4 * Math.sin(time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('Press E to launch', VIEW_WIDTH / 2, 420);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawEndScreen(ctx, game) {
  const won = game.phase === 'won';
  ctx.fillStyle = 'rgba(2, 4, 12, 0.82)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#4ade80' : '#ff5d5d';
  ctx.font = '700 46px system-ui, sans-serif';
  ctx.fillText(won ? 'MISSION COMPLETE' : 'STRANDED IN THE DARK', VIEW_WIDTH / 2, 260);
  ctx.fillStyle = '#ffffff';
  ctx.font = '400 19px system-ui, sans-serif';
  ctx.fillText(
    won
      ? `All six worlds surveyed. ${game.world.salvage} salvage delivered to Meridian Station.`
      : 'Your tanks ran dry far from any depot. The Kestrel drifts, waiting for rescue.',
    VIEW_WIDTH / 2, 304,
  );
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.font = '400 16px system-ui, sans-serif';
  ctx.fillText(`Salvage ${game.world.salvage}  ·  Planets ${game.world.discovered}/6  ·  Time ${formatClock(game.clock)}`, VIEW_WIDTH / 2, 342);
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText('Press R to fly again', VIEW_WIDTH / 2, 400);
  ctx.textAlign = 'left';
}

export function render(ctx, game, time) {
  const camera = game.camera;
  drawBackground(ctx, camera, time);
  for (const planet of PLANETS) {
    drawPlanet(ctx, planet, camera, game.world.surveyed.has(planet.id), time);
  }
  for (const depot of DEPOTS) {
    drawStation(ctx, depot, camera, time);
  }
  drawStation(ctx, HOME_BASE, camera, time);
  drawShip(ctx, game.ship, camera, time);
  drawHud(ctx, game, time);
  drawLogPanel(ctx, game);
  drawMinimap(ctx, game);
  if (game.phase === 'title') drawTitle(ctx, time);
  if (game.phase === 'won' || game.phase === 'lost') drawEndScreen(ctx, game);
}
