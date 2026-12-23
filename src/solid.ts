import { BufferAttribute, BufferGeometry } from "three";

// Solids described by signed distance: negative inside, positive outside.
// Joining them here, before any surface exists, leaves one continuous skin.
// Overlapping meshes would show their buried ends through the glass.

export type Solid = (x: number, y: number, z: number) => number;
export type Point2 = readonly [number, number];
export type Point3 = readonly [number, number, number];

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Math.hypot guards against overflow, which costs too much in these loops. */
const length = (a: number, b: number, c = 0) => Math.sqrt(a * a + b * b + c * c);

/** Distance to a box in 2D, from offsets already measured past its sides. */
const corner = (a: number, b: number) => Math.min(Math.max(a, b), 0) + length(Math.max(a, 0), Math.max(b, 0));

export function ellipsoid([cx, cy, cz]: Point3, [rx, ry, rz]: Point3, tilt = 0): Solid {
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  return (x, y, z) => {
    const dx = x - cx;
    const dy = y - cy;
    const px = dx * cos + dy * sin;
    const py = dy * cos - dx * sin;
    const pz = z - cz;
    const near = length(px / rx, py / ry, pz / rz);
    const slope = length(px / (rx * rx), py / (ry * ry), pz / (rz * rz));
    return slope === 0 ? -Math.min(rx, ry, rz) : (near * (near - 1)) / slope;
  };
}

/** A round tube through `points`. */
export function tube(points: readonly Point3[], radius: number): Solid {
  const segments = points.slice(1).map(([bx, by, bz], index) => {
    const [ax, ay, az] = points[index];
    const [dx, dy, dz] = [bx - ax, by - ay, bz - az];
    return { ax, ay, az, dx, dy, dz, length2: dx * dx + dy * dy + dz * dz };
  });
  return (x, y, z) => {
    let nearest = Infinity;
    for (const { ax, ay, az, dx, dy, dz, length2 } of segments) {
      const t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / length2, 0, 1);
      const ex = x - ax - dx * t;
      const ey = y - ay - dy * t;
      const ez = z - az - dz * t;
      nearest = Math.min(nearest, ex * ex + ey * ey + ez * ez);
    }
    return Math.sqrt(nearest) - radius;
  };
}

export function box([cx, cy, cz]: Point3, [width, height, depth]: Point3, radius: number): Solid {
  return (x, y, z) => {
    const qx = Math.abs(x - cx) - width / 2 + radius;
    const qy = Math.abs(y - cy) - height / 2 + radius;
    const qz = Math.abs(z - cz) - depth / 2 + radius;
    const outside = length(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0));
    return outside + Math.min(Math.max(qx, qy, qz), 0) - radius;
  };
}

/** A disc with a rounded rim, `thickness` deep along `axis`. */
export function disc([cx, cy, cz]: Point3, axis: "x" | "y" | "z", outer: number, thickness: number, radius: number): Solid {
  return (x, y, z) => {
    const [px, py, pz] = [x - cx, y - cy, z - cz];
    const [along, a, b] = axis === "x" ? [px, py, pz] : axis === "y" ? [py, px, pz] : [pz, px, py];
    return corner(length(a, b) - outer + radius, Math.abs(along) - thickness / 2 + radius) - radius;
  };
}

export function ring([cx, cy, cz]: Point3, axis: "x" | "y" | "z", major: number, minor: number): Solid {
  return (x, y, z) => {
    const [px, py, pz] = [x - cx, y - cy, z - cz];
    const [along, a, b] = axis === "x" ? [px, py, pz] : axis === "y" ? [py, px, pz] : [pz, px, py];
    return length(length(a, b) - major, along) - minor;
  };
}

/** A flat outline given thickness along z, with every edge rounded. */
export function plate(outline: readonly Point2[], z0: number, depth: number, radius: number): Solid {
  return (x, y, z) => {
    let nearest = Infinity;
    let inside = false;
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const [ax, ay] = outline[i];
      const [bx, by] = outline[j];
      const [ex, ey] = [bx - ax, by - ay];
      const t = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey), 0, 1);
      nearest = Math.min(nearest, (x - ax - ex * t) ** 2 + (y - ay - ey * t) ** 2);
      if (ay > y !== by > y && x < (ex * (y - ay)) / ey + ax) inside = !inside;
    }
    const flat = Math.sqrt(nearest) * (inside ? -1 : 1);
    return corner(flat, Math.abs(z - z0) - depth / 2 + radius) - radius;
  };
}

/** Joins solids, filling the seams with a fillet about `blend` wide. */
export function join(blend: number, ...solids: Solid[]): Solid {
  return (x, y, z) => {
    let distance = solids[0](x, y, z);
    for (let i = 1; i < solids.length; i++) {
      const other = solids[i](x, y, z);
      const overlap = Math.max(blend - Math.abs(distance - other), 0) / blend;
      distance = Math.min(distance, other) - (overlap * overlap * blend) / 4;
    }
    return distance;
  };
}

/** Removes `tool` from `solid`, softening the cut edge. */
export function carve(blend: number, solid: Solid, tool: Solid): Solid {
  const rest = join(blend, (x, y, z) => -solid(x, y, z), tool);
  return (x, y, z) => -rest(x, y, z);
}

const BLOCK = 4;
// Slack for distances that are only approximate (ellipsoids).
const SKIP_MARGIN = 1.4;

/** Skins a solid with one closed surface (surface nets), sampled every `step`. */
export function skin(solid: Solid, half: Point3, step: number): BufferGeometry {
  const [nx, ny, nz] = half.map((size) => (Math.ceil((size * 2) / step / BLOCK) + 1) * BLOCK);
  const [ox, oy, oz] = [nx, ny, nz].map((count) => (-(count - 1) * step) / 2);
  const values = sample(solid, [nx, ny, nz], [ox, oy, oz], step);
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);

  const cellVertex = new Int32Array(values.length).fill(-1);
  const positions: number[] = [];
  const normals: number[] = [];
  const slope = (x: number, y: number, z: number) => {
    const h = step * 0.2;
    const a = solid(x + h, y - h, z - h);
    const b = solid(x - h, y - h, z + h);
    const c = solid(x - h, y + h, z - h);
    const d = solid(x + h, y + h, z + h);
    const [gx, gy, gz] = [a - b - c + d, -a - b + c + d, -a + b - c + d];
    const size = length(gx, gy, gz) || 1;
    return { x: gx / size, y: gy / size, z: gz / size, distance: (a + b + c + d) / 4 };
  };

  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const crossing = averageCrossing(values, at, i, j, k);
        if (!crossing) continue;
        const [x, y, z] = [ox + crossing[0] * step, oy + crossing[1] * step, oz + crossing[2] * step];
        // Pull the vertex onto the true surface, so a coarse grid still looks smooth.
        const pull = slope(x, y, z);
        const move = clamp(pull.distance, -step, step);
        const [px, py, pz] = [x - pull.x * move, y - pull.y * move, z - pull.z * move];
        const normal = slope(px, py, pz);
        cellVertex[at(i, j, k)] = positions.length / 3;
        positions.push(px, py, pz);
        normals.push(normal.x, normal.y, normal.z);
      }

  const strides = [1, nx, nx * ny];
  const index: number[] = [];
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const here = at(i, j, k);
        for (let axis = 0; axis < 3; axis++) {
          const inside = values[here] < 0;
          if (inside === values[here + strides[axis]] < 0) continue;
          const u = strides[(axis + 1) % 3];
          const v = strides[(axis + 2) % 3];
          const quad = [here, here - u, here - u - v, here - v].map((cell) => cellVertex[cell]);
          const [a, b, c, d] = inside ? quad : quad.reverse();
          index.push(a, b, c, a, c, d);
        }
      }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normals), 3));
  geometry.setIndex(index);
  return geometry;
}

/** Fills the grid, settling blocks far from the surface with a single sample. */
function sample(solid: Solid, [nx, ny, nz]: number[], [ox, oy, oz]: number[], step: number) {
  const values = new Float32Array(nx * ny * nz);
  const middle = (BLOCK - 1) / 2;
  const reach = middle * Math.sqrt(3) * step * SKIP_MARGIN;

  for (let bk = 0; bk < nz; bk += BLOCK)
    for (let bj = 0; bj < ny; bj += BLOCK)
      for (let bi = 0; bi < nx; bi += BLOCK) {
        const center = solid(ox + (bi + middle) * step, oy + (bj + middle) * step, oz + (bk + middle) * step);
        const far = Math.abs(center) > reach;
        for (let k = bk; k < bk + BLOCK; k++)
          for (let j = bj; j < bj + BLOCK; j++)
            for (let i = bi; i < bi + BLOCK; i++)
              values[i + nx * (j + ny * k)] = far ? center : solid(ox + i * step, oy + j * step, oz + k * step);
      }
  return values;
}

/** Mean of the points where the surface crosses a cell's edges, in grid units. */
function averageCrossing(values: Float32Array, at: (i: number, j: number, k: number) => number, i: number, j: number, k: number) {
  const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => values[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]);
  const insideCount = corners.filter((value) => value < 0).length;
  if (insideCount === 0 || insideCount === 8) return null;

  const sum = [0, 0, 0];
  let count = 0;
  for (let c = 0; c < 8; c++)
    for (let axis = 0; axis < 3; axis++) {
      const other = c | (1 << axis);
      if (other === c || corners[c] < 0 === corners[other] < 0) continue;
      const t = corners[c] / (corners[c] - corners[other]);
      for (let a = 0; a < 3; a++) sum[a] += a === axis ? t : (c >> a) & 1;
      count++;
    }
  return [i + sum[0] / count, j + sum[1] / count, k + sum[2] / count];
}
