// main.js — Starlight Salvage: bootstrap, game loop and state machine.
// A space exploration game. Fly the salvage ship Kestrel across a star system,
// survey six planets, mind your fuel, and bring the salvage home to Meridian
// Station. Phases: title -> playing -> won / lost. R restarts any time.
//
// Screenshot mode: ?demo=1 puts the ship beside Ember with two planets already
// surveyed; ?demo=2 parks it at Depot Alpha with a fuller log; ?demo=3 shows
// the mission-complete screen. These only set up a state — the game underneath
// is the same one you play.

import { initInput, isHeld, wasPressed, endFrameInput } from './input.js';
import { createWorld, surveyPlanet, nearestSite, missionReady, HOME_BASE, PLANETS, DEPOTS } from './world.js';
import { createShip, updateShip, refuelShip, isStranded, FUEL_MAX } from './ship.js';
import { render, VIEW_WIDTH, VIEW_HEIGHT } from './render.js';
import { createLog, say, feedText, formatClock } from './log.js';
import { initAudio, toggleMute, playSurvey, playRefuel, playDock, playWin, playLose } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const INTERACT_DISTANCE = 90;
const params = new URLSearchParams(window.location.search);
const demo = params.get('demo');

function createGame() {
  const world = createWorld();
  const ship = createShip();
  const log = createLog();
  return {
    phase: 'title',
    world,
    ship,
    log,
    clock: 0,
    camera: { x: 0, y: 0 },
    nearSite: null,
    missionReady: false,
    feedText: '',
  };
}

let game = createGame();
let lastTime = performance.now();
let muted = false;

function cameraFor(ship) {
  return {
    x: Math.max(0, Math.min(4200 - VIEW_WIDTH, ship.x - VIEW_WIDTH / 2)),
    y: Math.max(0, Math.min(3000 - VIEW_HEIGHT, ship.y - VIEW_HEIGHT / 2)),
  };
}

function applyDemo() {
  if (demo === '1') {
    game.phase = 'playing';
    const ember = PLANETS[0];
    const tide = PLANETS[1];
    surveyPlanet(game.world, ember, 42);
    surveyPlanet(game.world, tide, 128);
    game.world.salvage = ember.salvage + tide.salvage;
    game.ship.x = ember.x + 150;
    game.ship.y = ember.y + 60;
    game.ship.angle = Math.PI;
    game.clock = 214;
    say(game.log, 'Surveyed Tide: +90 salvage. Two worlds mapped.', game.clock, 999);
  } else if (demo === '2') {
    game.phase = 'playing';
    for (const planet of PLANETS.slice(0, 4)) {
      surveyPlanet(game.world, planet, 60 + PLANETS.indexOf(planet) * 70);
    }
    game.world.salvage = PLANETS.slice(0, 4).reduce((sum, p) => sum + p.salvage, 0);
    const depot = DEPOTS[0];
    game.ship.x = depot.x + 90;
    game.ship.y = depot.y - 40;
    game.ship.angle = -Math.PI / 2;
    game.ship.fuel = 34;
    game.clock = 486;
    say(game.log, 'Low fuel — dock at Depot Alpha to refuel.', game.clock, 999);
  } else if (demo === '3') {
    game.phase = 'won';
    for (const planet of PLANETS) {
      surveyPlanet(game.world, planet, 60 + PLANETS.indexOf(planet) * 70);
    }
    game.world.salvage = PLANETS.reduce((sum, p) => sum + p.salvage, 0);
    game.ship.x = HOME_BASE.x + 110;
    game.ship.y = HOME_BASE.y + 40;
    game.clock = 642;
    game.missionReady = true;
  }
  game.camera = cameraFor(game.ship);
  game.missionReady = missionReady(game.world);
}

function interact() {
  const { ship, world } = game;
  const near = game.nearSite;
  if (near === null) return;
  const { site } = near;
  if (site.kind === 'planet') {
    const entry = surveyPlanet(world, site, game.clock);
    if (entry !== null) {
      ship.fuel = Math.min(FUEL_MAX, ship.fuel + site.fuel);
      playSurvey();
      say(game.log, `Surveyed ${site.name}: +${site.salvage} salvage, +${site.fuel} fuel.`, game.clock);
    } else {
      say(game.log, `${site.name} already surveyed.`, game.clock);
    }
  } else if (site.kind === 'depot') {
    refuelShip(ship);
    playRefuel();
    say(game.log, `Refuelled at ${site.name}. Tanks full.`, game.clock);
  } else if (site.kind === 'base') {
    if (game.missionReady) {
      game.phase = 'won';
      playWin();
    } else {
      playDock();
      say(game.log, `Docked at Meridian Station. Survey ${6 - world.discovered} more planet${6 - world.discovered === 1 ? '' : 's'} to finish.`, game.clock);
    }
  }
  game.missionReady = missionReady(world);
}

function restart() {
  game = createGame();
  game.camera = cameraFor(game.ship);
  applyDemo();
}

function update(dt) {
  if (game.phase === 'title') {
    game.camera = cameraFor(game.ship);
    if (wasPressed('interact')) {
      game.phase = 'playing';
      say(game.log, 'Launch confirmed. Survey the six planets, then return home.', game.clock, 5);
    }
    return;
  }
  if (game.phase === 'won' || game.phase === 'lost') {
    if (wasPressed('restart')) restart();
    return;
  }

  game.clock += dt;
  const input = {
    up: isHeld('up'),
    down: isHeld('down'),
    left: isHeld('left'),
    right: isHeld('right'),
  };
  updateShip(game.ship, input, dt);
  game.camera = cameraFor(game.ship);
  game.nearSite = nearestSite(game.ship.x, game.ship.y, INTERACT_DISTANCE);

  if (wasPressed('interact')) interact();
  if (wasPressed('restart')) restart();
  if (wasPressed('mute')) {
    muted = toggleMute();
    say(game.log, muted ? 'Sound off.' : 'Sound on.', game.clock, 2);
  }

  if (isStranded(game.ship)) {
    game.phase = 'lost';
    playLose();
  }
  game.missionReady = missionReady(game.world);
  game.feedText = feedText(game.log, game.clock);
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  render(ctx, game, now / 1000);
  endFrameInput();
  requestAnimationFrame(frame);
}

initInput();
initAudio();
applyDemo();
game.camera = cameraFor(game.ship);
requestAnimationFrame(frame);
