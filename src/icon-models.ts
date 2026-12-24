import { BufferGeometry, CatmullRomCurve3, LatheGeometry, Vector2, Vector3 } from "three";
import { box, carve, disc, ellipsoid, join, plate, ring, skin, tube, type Point2, type Point3, type Solid } from "./solid";

// The flying icons as real geometry, each a single unbroken surface. Models
// are centred and their longest side is 1, so the scene sizes them all alike.

/** A model as plain arrays, in FLYING_ICONS order, to pass between threads. */
export type IconMesh = { position: Float32Array; normal: Float32Array; index: Uint16Array | Uint32Array };

const STEP = 1 / 72;
const FINE_STEP = 1 / 96;

function curve(points: readonly Point3[], samples: number, closed = false): Point3[] {
  const path = new CatmullRomCurve3(points.map((point) => new Vector3(...point)), closed);
  return path.getSpacedPoints(samples).map(({ x, y, z }) => [x, y, z] as const);
}

function notes() {
  const [left, right] = [-0.26, 0.31];
  const bar = 0.092;
  // Stems and beam are one outline, so their outer edges run on without a bump.
  const frame: Point2[] = [
    [left - bar / 2, -0.33], [left + bar / 2, -0.33], [left + bar / 2, 0.265], [right - bar / 2, 0.375],
    [right - bar / 2, -0.22], [right + bar / 2, -0.22], [right + bar / 2, 0.52], [left - bar / 2, 0.4]
  ];
  const head = (x: number, y: number) => ellipsoid([x - 0.115, y, 0], [0.18, 0.13, 0.115], 0.38);

  return skin(
    join(0.07, plate(frame, 0, bar, 0.0455), head(left, -0.36), head(right, -0.25)),
    [0.62, 0.62, 0.2],
    STEP
  );
}

function headphones() {
  const radius = 0.41;
  // A padded strap: a half circle that runs straight down into the cups.
  const band: Solid = (x, y, z) => {
    const across = y > 0.04 ? Math.sqrt(x * x + (y - 0.04) ** 2) - radius : Math.abs(x) - radius;
    const qx = Math.abs(across) - 0.006;
    const qz = Math.abs(z) - 0.05;
    const strap = Math.sqrt(Math.max(qx, 0) ** 2 + Math.max(qz, 0) ** 2) + Math.min(Math.max(qx, qz), 0) - 0.03;
    return Math.max(strap, -0.16 - y);
  };
  const cup = (side: number) =>
    carve(
      0.03,
      join(
        0.05,
        disc([side * 0.43, -0.22, 0], "x", 0.18, 0.12, 0.05),
        disc([side * 0.345, -0.22, 0], "x", 0.2, 0.1, 0.05)
      ),
      ellipsoid([side * 0.28, -0.22, 0], [0.07, 0.115, 0.115])
    );

  return skin(join(0.05, band, cup(-1), cup(1)), [0.6, 0.55, 0.28], STEP);
}

function vinyl() {
  const [hole, label, rim] = [0.03, 0.16, 0.49];
  const height = (radius: number) => {
    if (radius < label) return 0.02;
    const groove = Math.sin(((radius - label) / (rim - label)) * Math.PI * 18) * 0.005;
    return 0.024 + groove;
  };
  const radii = Array.from({ length: 121 }, (_, i) => hole + (i / 120) * (rim - hole));
  const top = radii.map((radius) => new Vector2(radius, height(radius)));
  const bottom = radii.map((radius) => new Vector2(radius, -height(radius))).reverse();
  const outline = [...bottom, ...top, new Vector2(0.5, 0), bottom[0].clone()];

  return new LatheGeometry(outline.reverse(), 96).rotateX(Math.PI / 2);
}

function microphone() {
  const grille = [0.06, 0.14, 0.22, 0.3, 0.38].map((y) => ring([0, y, 0], "y", 0.162, 0.02));
  const yoke = Array.from({ length: 25 }, (_, i): Point3 => {
    const angle = Math.PI + (i / 24) * Math.PI;
    return [Math.cos(angle) * 0.25, 0.14 + Math.sin(angle) * 0.25, 0];
  });

  return skin(
    join(
      0.035,
      tube([[0, 0.12, 0], [0, 0.32, 0]], 0.165),
      ...grille,
      tube([[-0.25, 0.14, 0], [0.25, 0.14, 0]], 0.026),
      tube(yoke, 0.026),
      tube([[0, -0.11, 0], [0, -0.42, 0]], 0.032),
      ellipsoid([0, -0.46, 0], [0.2, 0.06, 0.2])
    ),
    [0.32, 0.55, 0.26],
    STEP
  );
}

function clef() {
  const path: Point3[] = [
    [-0.085, -0.16, 0.05], [-0.075, -0.06, 0.05], [0.03, 0.01, 0.05], [0.14, -0.08, 0.04], [0.14, -0.2, 0.03],
    [0.03, -0.28, 0.02], [-0.12, -0.24, 0.01], [-0.2, -0.1, 0], [-0.14, 0.06, -0.02], [0, 0.2, -0.03],
    [0.1, 0.34, -0.03], [0.08, 0.47, -0.02], [0.02, 0.5, 0], [-0.04, 0.4, 0.02], [-0.03, 0.25, 0.02],
    [0.02, -0.05, 0], [0.06, -0.35, 0], [0.04, -0.47, 0], [-0.05, -0.5, 0], [-0.1, -0.44, 0]
  ];

  // Shallow enough that crossing strokes fuse instead of grazing each other.
  const flat = path.map(([x, y, z]): Point3 => [x, y, z * 0.4]);

  return skin(
    join(0.05, tube(curve(flat, 150), 0.034), ellipsoid([-0.1, -0.43, 0], [0.056, 0.056, 0.056])),
    [0.3, 0.62, 0.14],
    STEP
  );
}

function cassette() {
  const foot: Point2[] = [[-0.27, -0.31], [0.27, -0.31], [0.22, -0.19], [-0.22, -0.19]];
  const shell = join(0.025, box([0, 0, 0], [1, 0.64, 0.13], 0.05), plate(foot, 0, 0.18, 0.03));
  const window = box([0, 0.05, 0.075], [0.64, 0.25, 0.06], 0.025);
  const reels = [-0.18, 0.18].map((x) => disc([x, 0.05, 0], "z", 0.055, 0.4, 0.01));
  const hubs = [-0.18, 0.18].map((x) => ring([x, 0.05, 0.045], "z", 0.08, 0.017));

  return skin(
    reels.reduce((solid, reel) => carve(0.015, solid, reel), join(0.012, carve(0.02, shell, window), ...hubs)),
    [0.56, 0.4, 0.16],
    STEP
  );
}

function guitar() {
  const outline: Point3[] = [
    [0, -0.5, 0], [0.15, -0.47, 0], [0.21, -0.36, 0], [0.17, -0.23, 0], [0.145, -0.14, 0], [0.175, -0.04, 0],
    [0.15, 0.03, 0], [0.1, 0.01, 0], [0.06, -0.06, 0], [0, -0.08, 0], [-0.06, -0.06, 0], [-0.1, 0.03, 0],
    [-0.15, 0.08, 0], [-0.185, 0.02, 0], [-0.15, -0.13, 0], [-0.17, -0.23, 0], [-0.21, -0.36, 0], [-0.15, -0.47, 0]
  ];
  const body = curve(outline, 72, true).slice(0, -1).map(([x, y]): Point2 => [x, y]);
  const headstock: Point2[] = [[-0.03, 0.4], [0.03, 0.4], [0.045, 0.45], [0.03, 0.6], [-0.05, 0.57], [-0.06, 0.46]];
  const pegs = [0, 1, 2].map((i) => ellipsoid([-0.082, 0.465 + i * 0.045, 0.03], [0.022, 0.015, 0.015]));
  const pickup = (y: number) => box([0, y, 0.055], [0.14, 0.04, 0.05], 0.016);

  return skin(
    join(
      0.022,
      plate(body, 0, 0.1, 0.035),
      box([0, 0.17, 0.045], [0.058, 0.56, 0.05], 0.02),
      plate(headstock, 0.035, 0.045, 0.018),
      ...pegs,
      pickup(-0.18),
      pickup(-0.28),
      box([0, -0.38, 0.055], [0.11, 0.032, 0.05], 0.014)
    ),
    [0.3, 0.68, 0.14],
    FINE_STEP
  ).rotateZ(-0.6);
}

function play() {
  const triangle: Point2[] = [[-0.12, -0.19], [0.2, 0], [-0.12, 0.19]];
  return skin(
    join(0.03, box([0, 0, 0], [0.96, 0.96, 0.22], 0.105), plate(triangle, 0.13, 0.17, 0.05)),
    [0.55, 0.55, 0.25],
    STEP
  );
}

function speaker() {
  const front = 0.2;
  const driver = (solid: Solid, y: number, radius: number) => {
    const bowl = ellipsoid([0, y, front], [radius, radius, radius * 0.6]);
    const dome = ellipsoid([0, y, front - radius * 0.6], [radius * 0.38, radius * 0.38, radius * 0.3]);
    return join(0.03, carve(0.02, solid, bowl), ring([0, y, front], "z", radius * 1.08, 0.022), dome);
  };

  return skin(driver(driver(box([0, 0, 0], [0.64, 1, 0.4], 0.07), -0.17, 0.2), 0.27, 0.11), [0.38, 0.56, 0.28], STEP);
}

const BUILDERS: Record<string, () => BufferGeometry> = {
  notes, headphones, vinyl, microphone, clef, cassette, guitar, play, speaker
};

export function buildIconModel(name: string): BufferGeometry {
  const build = BUILDERS[name];
  if (!build) throw new Error(`No 3D model for icon "${name}"`);

  const model = build();
  model.center();
  model.computeBoundingBox();
  const size = model.boundingBox!.getSize(new Vector3());
  const scale = 1 / Math.max(size.x, size.y, size.z);
  return model.scale(scale, scale, scale);
}
