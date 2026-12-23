import { FLYING_ICONS } from "./flying-icons";
import { buildIconModel, type IconMesh } from "./icon-models";

// Meshing takes a few hundred milliseconds, so it stays off the page's thread.
const meshes: IconMesh[] = FLYING_ICONS.map(({ name }) => {
  const model = buildIconModel(name);
  return {
    position: model.getAttribute("position").array as Float32Array,
    normal: model.getAttribute("normal").array as Float32Array,
    index: Uint32Array.from(model.getIndex()!.array)
  };
});

const scope = self as unknown as { postMessage(message: IconMesh[], transfer: Transferable[]): void };
scope.postMessage(meshes, meshes.flatMap(({ position, normal, index }) => [position.buffer, normal.buffer, index.buffer] as ArrayBuffer[]));
