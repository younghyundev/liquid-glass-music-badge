import test from "node:test";
import assert from "node:assert/strict";
import { FLYING_ICONS, PERSPECTIVE, iconTransform, stepIcon, targetPosition, type IconState } from "../src/flying-icons";

const VIEWPORT = { width: 1200, height: 800 };
const REST: IconState = { position: { x: 0, y: 0, z: 0 }, velocity: { x: 0, y: 0, z: 0 } };

function settle(stiffness: number, seconds: number, dt: number) {
  const target = { x: 400, y: -200, z: 50 };
  let state = REST;
  for (let elapsed = 0; elapsed < seconds; elapsed += dt) state = stepIcon(state, target, stiffness, dt);
  return state.position;
}

test("every icon settles on its target", () => {
  for (const icon of FLYING_ICONS) {
    const position = settle(icon.stiffness, 10, 1 / 60);
    assert.ok(Math.abs(position.x - 400) < 1 && Math.abs(position.y + 200) < 1, icon.name);
  }
});

test("stays stable after a long pause between frames", () => {
  const { position } = stepIcon(REST, { x: 1000, y: 0, z: 0 }, 21, 30);
  assert.ok(position.x > 0 && position.x < 100);
});

test("near icons react faster than far ones", () => {
  const near = settle(21, 0.25, 1 / 60);
  const far = settle(5, 0.25, 1 / 60);
  assert.ok(near.x > far.x * 1.5);
});

test("projects back onto the pointer at any depth", () => {
  for (const icon of FLYING_ICONS) {
    const target = targetPosition(icon, { x: 300, y: 120 }, 0, 1, VIEWPORT);
    assert.ok(Math.abs((target.x * PERSPECTIVE) / (PERSPECTIVE - target.z) - 300) < 0.001);
  }
});

test("the closest icon still trails well behind the pointer", () => {
  const quickest = Math.max(...FLYING_ICONS.map((icon) => icon.stiffness));
  assert.ok(settle(quickest, 0.3, 1 / 60).x < 120);
});

test("limits the tilt at extreme speed", () => {
  const fast = { position: REST.position, velocity: { x: 1e6, y: 1e6, z: 0 } };
  const degrees = [...iconTransform(FLYING_ICONS[0], fast, 0).matchAll(/(-?[\d.]+)deg/g)].map((m) => Math.abs(Number(m[1])));
  assert.ok(degrees.every((value) => value <= 62));
});
