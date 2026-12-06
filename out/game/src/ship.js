// ship.js — the salvage ship's flight model.
// Rotate-and-thrust: the ship drifts, so every burn is a decision. Fuel is the
// real budget of the game; a dry tank leaves the ship drifting.

export const SHIP_START = { x: 2100, y: 1620, angle: -Math.PI / 2 };

export const FUEL_MAX = 100;
export const THRUST = 260;
export const TURN_RATE = 3.4;
export const BRAKE_RATE = 0.9;
export const MAX_SPEED = 420;
export const DRAG = 0.12;
export const FUEL_BURN_THRUST = 7;
export const FUEL_BURN_BRAKE = 3;
export const STRANDED_SECONDS = 12;

export function createShip() {
  return {
    x: SHIP_START.x,
    y: SHIP_START.y,
    vx: 0,
    vy: 0,
    angle: SHIP_START.angle,
    fuel: FUEL_MAX,
    thrusting: false,
    braking: false,
    drySeconds: 0,
  };
}

export function updateShip(ship, input, dt) {
  const turningLeft = input.left;
  const turningRight = input.right;
  const wantThrust = input.up;
  const wantBrake = input.down;

  if (turningLeft) ship.angle -= TURN_RATE * dt;
  if (turningRight) ship.angle += TURN_RATE * dt;

  ship.thrusting = false;
  ship.braking = false;
  if (ship.fuel > 0) {
    if (wantThrust) {
      ship.vx += Math.cos(ship.angle) * THRUST * dt;
      ship.vy += Math.sin(ship.angle) * THRUST * dt;
      ship.fuel = Math.max(0, ship.fuel - FUEL_BURN_THRUST * dt);
      ship.thrusting = true;
    }
    if (wantBrake) {
      ship.vx *= Math.max(0, 1 - BRAKE_RATE * dt);
      ship.vy *= Math.max(0, 1 - BRAKE_RATE * dt);
      ship.fuel = Math.max(0, ship.fuel - FUEL_BURN_BRAKE * dt);
      ship.braking = true;
    }
  }

  // Gentle drag keeps the ship controllable without killing the drift feel.
  const dragFactor = Math.max(0, 1 - DRAG * dt);
  ship.vx *= dragFactor;
  ship.vy *= dragFactor;

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The map has edges: bounce softly instead of letting the ship escape.
  const margin = 40;
  if (ship.x < margin) { ship.x = margin; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > 4200 - margin) { ship.x = 4200 - margin; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < margin) { ship.y = margin; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > 3000 - margin) { ship.y = 3000 - margin; ship.vy = -Math.abs(ship.vy) * 0.5; }

  if (ship.fuel <= 0) {
    ship.drySeconds += dt;
  } else {
    ship.drySeconds = 0;
  }
}

export function refuelShip(ship) {
  ship.fuel = FUEL_MAX;
  ship.drySeconds = 0;
}

export function isStranded(ship) {
  return ship.drySeconds >= STRANDED_SECONDS;
}
