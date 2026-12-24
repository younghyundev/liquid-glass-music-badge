import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PMREMGenerator,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SphereGeometry,
  WebGLRenderer
} from "three";
import { FLYING_ICONS, PERSPECTIVE, iconRotation, type FlyingIcon, type IconState, type Viewport } from "./flying-icons";
import type { IconMesh } from "./icon-models";

export type IconPainter = {
  resize: (viewport: Viewport) => void;
  draw: (states: IconState[], time: number) => void;
  dispose: () => void;
};

const MAX_PIXEL_RATIO = 2;
const SMALL_SCREEN = 720;
const SMALL_SCREEN_SCALE = 0.62;
const RADIANS = Math.PI / 180;

/** Draws the icons as real glass meshes. Throws when WebGL is unavailable. */
export function createIconScene(canvas: HTMLCanvasElement, models: IconMesh[], onLost: () => void): IconPainter {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  let failed = false;
  // three.js only logs shader failures. Hand over once the current render ends.
  renderer.debug.onShaderError = () => {
    if (failed) return;
    failed = true;
    console.error("The 3D icon shader failed to compile; using images instead.");
    queueMicrotask(onLost);
  };
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));

  const scene = new Scene();
  const environment = studioLight(renderer);
  scene.environment = environment.texture;

  // One scene unit is one CSS pixel at z = 0, so the flight maths carries over.
  const camera = new PerspectiveCamera(50, 1, 100, PERSPECTIVE * 3);
  camera.position.z = PERSPECTIVE;

  const meshes = FLYING_ICONS.map((icon, index) => new Mesh(geometry(models[index]), glass(icon)));
  scene.add(...meshes);

  canvas.addEventListener("webglcontextlost", onLost);
  let size = { width: 0, height: 0 };
  let placed = false;

  return {
    resize({ width, height }) {
      if (width === size.width && height === size.height) return;
      size = { width, height };
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.fov = (2 * Math.atan(height / 2 / PERSPECTIVE)) / RADIANS;
      camera.updateProjectionMatrix();
      const fit = width <= SMALL_SCREEN ? SMALL_SCREEN_SCALE : 1;
      meshes.forEach((mesh, index) => mesh.scale.setScalar(FLYING_ICONS[index].size * fit));
      // Resizing clears the canvas, so repaint before the browser shows it.
      if (placed) renderer.render(scene, camera);
    },
    draw(states, time) {
      states.forEach((state, index) => {
        const { x, y, z } = iconRotation(FLYING_ICONS[index], state, time);
        // The flight maths uses screen axes, where y points down.
        meshes[index].position.set(state.position.x, -state.position.y, state.position.z);
        meshes[index].rotation.set(-x * RADIANS, y * RADIANS, -z * RADIANS);
      });
      placed = true;
      renderer.render(scene, camera);
    },
    dispose() {
      canvas.removeEventListener("webglcontextlost", onLost);
      meshes.forEach((mesh) => {
        mesh.geometry.dispose();
        mesh.material.dispose();
      });
      environment.dispose();
      renderer.dispose();
    }
  };
}

function geometry({ position, normal, index }: IconMesh): BufferGeometry {
  return new BufferGeometry()
    .setAttribute("position", new BufferAttribute(position, 3))
    .setAttribute("normal", new BufferAttribute(normal, 3))
    .setIndex(new BufferAttribute(index, 1));
}

// The page's pastel spectrum as one endless loop, in linear light.
const HOLOGRAM = `
uniform float uNearness;
uniform float uHueShift;
varying vec3 vModel;
vec3 hologram(float t) {
  vec3 stops[5] = vec3[5](
    vec3(0.16, 0.50, 1.00), vec3(0.40, 0.24, 1.00), vec3(1.00, 0.26, 0.66), vec3(1.00, 0.46, 0.18), vec3(0.74, 0.40, 0.98)
  );
  float place = fract(t) * 5.0;
  int from = int(place) % 5;
  return mix(stops[from], stops[(from + 1) % 5], smoothstep(0.0, 1.0, fract(place)));
}`;

// Colour slides with the surface angle, so it flows as an icon turns, and with
// the position on the model, so flat faces carry a gradient too.
const GLASS_SURFACE = `
vec3 n = normalize(normal);
float facing = abs(dot(n, normalize(vViewPosition)));
float edge = pow(max(1.0 - facing, 0.0), 1.9);
float hue = uHueShift + n.x * 0.24 + n.y * 0.3 + (vModel.x + vModel.y * 1.3) * 0.38 + edge * 0.3;
vec3 tint = hologram(hue);
// Ease the colour toward a pale lilac of similar brightness.
tint = mix(tint, vec3(0.6, 0.56, 0.72), 0.25);
// Soft bright and dark bands, the way polished chrome mirrors a studio.
vec3 bounce = reflect(-normalize(vViewPosition), n);
float band = 0.5 + 0.5 * sin(bounce.y * 4.2 + bounce.x * 2.2 + 0.6);
float light = mix(0.38, 1.05, band * band);
outgoingLight = tint * light + totalSpecular * 0.85 + mix(tint, vec3(1.0), 0.5) * edge * 0.8;
float shine = dot(totalSpecular, vec3(0.3, 0.5, 0.2));
diffuseColor.a = clamp(0.46 + edge * 0.5 + shine * 0.7, 0.0, 0.96) * uNearness;`;

/** Tinted where you look straight through it, bright where it curves away. */
function glass(icon: FlyingIcon): MeshPhysicalMaterial {
  const material = new MeshPhysicalMaterial({
    color: new Color("#cfc6ff"),
    roughness: 0.06,
    metalness: 0,
    ior: 1.5,
    iridescence: 1,
    iridescenceIOR: 1.6,
    iridescenceThicknessMinimum: 180,
    iridescenceThicknessMaximum: 420,
    envMapIntensity: 2.4,
    transparent: true,
    depthWrite: false,
    side: DoubleSide
  });
  const nearness = Math.min(1, Math.max(0.5, 1 + icon.depth / 640));

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNearness = { value: nearness };
    shader.uniforms.uHueShift = { value: icon.phase * 0.16 };
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "varying vec3 vModel;\nvoid main() {")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvModel = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", `${HOLOGRAM}\nvoid main() {`)
      .replace("#include <opaque_fragment>", `${GLASS_SURFACE}\n#include <opaque_fragment>`);
  };
  return material;
}

/** Softboxes in the page's violet, peach and ice blue, for the glass to reflect. */
function studioLight(renderer: WebGLRenderer) {
  const studio = new Scene();
  const room = new Mesh(new SphereGeometry(20, 24, 16), new MeshBasicMaterial({ color: "#0c0916", side: BackSide }));
  const panels: [string, number, number, number, number, number, number][] = [
    ["#ffffff", 10, -7, 8, 7, 9, 3.5],
    ["#b994ff", 6, 10, 4, 4, 6, 11],
    ["#ffd1a3", 6, -10, -4, 5, 6, 9],
    ["#9ec8ff", 6, 5, -8, 7, 11, 4],
    ["#ffffff", 7, 4, 6, 11, 3, 6],
    ["#d6b8ff", 5, -4, 3, -11, 10, 8],
    ["#9ec8ff", 4, 7, -2, -9, 5, 9]
  ];
  const lights = panels.map(([color, intensity, x, y, z, width, height]) => {
    const material = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(intensity), side: DoubleSide });
    const panel = new Mesh(new PlaneGeometry(width, height), material);
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    return panel;
  });
  studio.add(room, ...lights);

  const generator = new PMREMGenerator(renderer);
  const target = generator.fromScene(studio, 0.015);
  generator.dispose();
  [room, ...lights].forEach((mesh) => {
    mesh.geometry.dispose();
    mesh.material.dispose();
  });
  return target;
}
