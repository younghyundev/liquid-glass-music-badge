import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { FLYING_ICONS } from "../src/flying-icons";
import { buildIconModel } from "../src/icon-models";

test("every flying icon has a centred model of unit size with depth", () => {
  for (const { name } of FLYING_ICONS) {
    const model = buildIconModel(name);
    model.computeBoundingBox();
    const size = model.boundingBox!.getSize(new Vector3());
    const center = model.boundingBox!.getCenter(new Vector3());

    assert.ok(Math.abs(Math.max(size.x, size.y, size.z) - 1) < 1e-4, `${name} size`);
    assert.ok(center.length() < 1e-4, `${name} centre`);
    assert.ok(size.z > 0.04, `${name} is flat`);
    assert.ok(model.getAttribute("position").array.every(Number.isFinite), `${name} has broken vertices`);
    assert.ok(model.getAttribute("position").count < 60000, `${name} is too heavy`);
  }
});

test("rejects an icon without a model", () => {
  assert.throws(() => buildIconModel("tuba"), /No 3D model/);
});

test("every model is one closed surface, with no parts buried inside", () => {
  for (const { name } of FLYING_ICONS) {
    const model = buildIconModel(name);
    const position = model.getAttribute("position");
    const index = model.getIndex()!;
    const welded = new Map<string, number>();
    const corner = (i: number) => {
      const v = index.getX(i);
      const key = [position.getX(v), position.getY(v), position.getZ(v)].map((n) => Math.round(n * 1e5)).join();
      if (!welded.has(key)) welded.set(key, welded.size);
      return welded.get(key)!;
    };

    const parent: number[] = [];
    const root = (v: number): number => {
      while ((parent[v] ??= v) !== v) v = parent[v] = parent[parent[v]];
      return v;
    };
    const open = new Map<string, number>();
    let volume = 0;
    for (let i = 0; i < index.count; i += 3) {
      const triangle = [corner(i), corner(i + 1), corner(i + 2)];
      if (new Set(triangle).size < 3) continue;
      const [a, b, c] = [0, 1, 2].map((n) => new Vector3().fromBufferAttribute(position, index.getX(i + n)));
      volume += a.dot(b.cross(c)) / 6;
      triangle.forEach((from, n) => {
        const to = triangle[(n + 1) % 3];
        parent[root(from)] = root(to);
        open.set(`${from}>${to}`, (open.get(`${from}>${to}`) ?? 0) + 1);
      });
    }

    assert.equal(new Set(parent.map((_, v) => root(v))).size, 1, `${name} is in pieces`);
    for (const [edge, count] of open) {
      assert.equal(open.get(edge.split(">").reverse().join(">")), count, `${name} has a gap`);
    }
    // Surface nets may pinch an edge in a tight crevice; more than a trace is a modelling fault.
    const pinched = [...open.values()].filter((count) => count > 1).length;
    assert.ok(pinched / open.size < 0.002, `${name} touches itself along ${pinched} edges`);
    assert.ok(volume > 0, `${name} is inside out`);
  }
});
