// Motion for the mouse-following icon swarm. Pure functions, no DOM, so the
// flight can be tested without a browser.

export type FlyingIcon = {
  name: string;
  /** Rendered width in px, before perspective. */
  size: number;
  /** Resting depth in px. Negative is further away. */
  depth: number;
  /** Orbit radius as a fraction of the viewport. */
  orbitX: number;
  orbitY: number;
  /** Orbit speed in radians per second; the sign sets the direction. */
  speed: number;
  phase: number;
  /** Spring pull. Low values trail behind the pointer. */
  stiffness: number;
};

export type Vec3 = { x: number; y: number; z: number };
export type IconState = { position: Vec3; velocity: Vec3 };
export type Viewport = { width: number; height: number };

export const PERSPECTIVE = 1000;
const DAMPING_RATIO = 0.85;
const MAX_STEP_SECONDS = 1 / 30;
const DEPTH_SWING = 110;

export const FLYING_ICONS: FlyingIcon[] = [
  { name: "headphones", size: 190, depth: 90, orbitX: 0.36, orbitY: 0.3, speed: 0.24, phase: 3.5, stiffness: 5 },
  { name: "vinyl", size: 180, depth: 30, orbitX: 0.4, orbitY: 0.32, speed: 0.21, phase: 0.4, stiffness: 3.7 },
  { name: "notes", size: 150, depth: 130, orbitX: 0.3, orbitY: 0.36, speed: 0.29, phase: 5.3, stiffness: 7 },
  { name: "microphone", size: 170, depth: -80, orbitX: 0.42, orbitY: 0.34, speed: -0.18, phase: 2.6, stiffness: 3 },
  { name: "cassette", size: 170, depth: -140, orbitX: 0.44, orbitY: 0.36, speed: 0.17, phase: 1.5, stiffness: 2.5 },
  { name: "guitar", size: 200, depth: -40, orbitX: 0.42, orbitY: 0.38, speed: -0.2, phase: 5.9, stiffness: 3.3 },
  { name: "clef", size: 160, depth: -260, orbitX: 0.48, orbitY: 0.4, speed: -0.15, phase: 4.3, stiffness: 2 },
  { name: "play", size: 130, depth: -200, orbitX: 0.38, orbitY: 0.42, speed: 0.22, phase: 2.1, stiffness: 2.3 },
  { name: "speaker", size: 150, depth: -320, orbitX: 0.52, orbitY: 0.42, speed: 0.14, phase: 0.0, stiffness: 1.7 }
];

/**
 * Where an icon wants to be. `center` is in screen px from the viewport centre;
 * dividing out the perspective keeps far icons on the pointer, not short of it.
 */
export function targetPosition(
  icon: FlyingIcon,
  center: { x: number; y: number },
  spread: number,
  time: number,
  viewport: Viewport
): Vec3 {
  const angle = icon.phase + icon.speed * time;
  const z = icon.depth + Math.sin(angle * 1.7) * DEPTH_SWING;
  const unproject = (PERSPECTIVE - z) / PERSPECTIVE;

  return {
    x: (center.x + Math.cos(angle) * icon.orbitX * viewport.width * spread) * unproject,
    y: (center.y + Math.sin(angle) * icon.orbitY * viewport.height * spread) * unproject,
    z
  };
}

/** One damped-spring step. Slightly under-damped, so icons drift past and settle. */
export function stepIcon(state: IconState, target: Vec3, stiffness: number, seconds: number): IconState {
  const dt = Math.min(Math.max(seconds, 0), MAX_STEP_SECONDS);
  const damping = 2 * DAMPING_RATIO * Math.sqrt(stiffness);
  const axis = (key: keyof Vec3) => {
    const pull = (target[key] - state.position[key]) * stiffness - state.velocity[key] * damping;
    const velocity = state.velocity[key] + pull * dt;
    return { velocity, position: state.position[key] + velocity * dt };
  };
  const [x, y, z] = [axis("x"), axis("y"), axis("z")];

  return {
    position: { x: x.position, y: y.position, z: z.position },
    velocity: { x: x.velocity, y: y.velocity, z: z.velocity }
  };
}

/** Degrees. Icons lean into their direction of travel, over a slow idle turn. */
export function iconRotation(icon: FlyingIcon, { velocity }: IconState, time: number): Vec3 {
  const wobble = Math.sin(time * 0.6 + icon.phase * 2);

  return {
    x: clamp(-velocity.y * 0.08, 38) + wobble * 14,
    y: clamp(velocity.x * 0.08, 46) + Math.cos(time * 0.45 + icon.phase) * 38,
    z: clamp(velocity.x * 0.03, 20) + wobble * 6
  };
}

/** The same pose as a CSS transform, for the flat images used without WebGL. */
export function iconTransform(icon: FlyingIcon, state: IconState, time: number): string {
  const { x, y, z } = state.position;
  const rotation = iconRotation(icon, state, time);

  return (
    `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) ` +
    `rotateX(${rotation.x.toFixed(1)}deg) rotateY(${rotation.y.toFixed(1)}deg) rotateZ(${rotation.z.toFixed(1)}deg) ` +
    `scale(var(--icon-scale, 1))`
  );
}

function clamp(value: number, limit: number): number {
  return Math.min(limit, Math.max(-limit, value));
}
