import {
  ACESFilmicToneMapping,
  Box3,
  DirectionalLight,
  MathUtils,
  Mesh,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  Sphere,
  Texture,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
  type Object3D,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

export type CadScene = {
  load: (url: string, signal: AbortSignal) => Promise<void>;
  reset: () => void;
  dispose: () => void;
};

export type OrbitLimits = {
  azimuth: readonly [minimum: number, maximum: number];
  polar: readonly [minimum: number, maximum: number];
};

export function createCadScene(
  host: HTMLDivElement,
  onContextLost: () => void,
  viewDirection: readonly [number, number, number] = [1.1, 0.72, 1.5],
  orbitLimits?: OrbitLimits,
): CadScene {
  const view = new Vector3(...viewDirection).normalize();
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.domElement.tabIndex = 0;
  renderer.domElement.setAttribute("aria-label", "Interactive CAD model. Use the arrow keys to pan.");

  const scene = new Scene();

  const studio = new RoomEnvironment();
  const pmrem = new PMREMGenerator(renderer);
  const environment = pmrem.fromScene(studio, 0.04);
  studio.dispose();
  pmrem.dispose();
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.72;
  const pageBackground = getComputedStyle(host).getPropertyValue("--bg").trim() || "#080808";
  renderer.autoClearColor = false;

  const key = new DirectionalLight(0xffffff, 1.25);
  key.position.set(3, 6, 4);
  scene.add(key);

  const camera = new PerspectiveCamera(35);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.listenToKeyEvents(renderer.domElement);
  if (orbitLimits) {
    controls.minAzimuthAngle = MathUtils.degToRad(orbitLimits.azimuth[0]);
    controls.maxAzimuthAngle = MathUtils.degToRad(orbitLimits.azimuth[1]);
    controls.minPolarAngle = MathUtils.degToRad(orbitLimits.polar[0]);
    controls.maxPolarAngle = MathUtils.degToRad(orbitLimits.polar[1]);
  }

  // Wheel scrolling should keep moving the page until a mouse user focuses the canvas.
  const touch = matchMedia("(pointer: coarse)");
  function syncZoom() {
    controls.enableZoom = touch.matches || document.activeElement === renderer.domElement;
  }
  renderer.domElement.addEventListener("focus", syncZoom);
  renderer.domElement.addEventListener("blur", syncZoom);
  touch.addEventListener("change", syncZoom);
  syncZoom();

  let model: Object3D | undefined;
  let bounds: Sphere | undefined;

  function draw() {
    if (!model) return;
    // Keep the canvas transparent while giving Three.js's glass pass the page color.
    renderer.setClearAlpha(0);
    renderer.clearColor();
    renderer.setClearColor(pageBackground, 1);
    renderer.render(scene, camera);
  }

  function reset() {
    if (!bounds) return;
    const { center, radius } = bounds;
    const verticalHalfFov = (camera.fov * Math.PI) / 360;
    const horizontalHalfFov = Math.atan(Math.tan(verticalHalfFov) * camera.aspect);
    const halfFov = Math.min(verticalHalfFov, horizontalHalfFov);
    const distance = (1.12 * radius) / Math.sin(halfFov);

    controls.target.copy(center);
    controls.minDistance = radius * (orbitLimits ? 1.25 : 0.18);
    if (orbitLimits) {
      controls.cursor.copy(center);
      controls.maxTargetRadius = radius * 0.2;
    }
    controls.maxDistance = distance * 5;
    camera.near = radius / 500;
    camera.far = controls.maxDistance + radius * 8;
    camera.position.copy(center).addScaledVector(view, distance);
    camera.updateProjectionMatrix();
    controls.update();
    draw();
  }

  function resize() {
    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);
    renderer.setSize(width, height, false);
    const aspect = width / height;
    if (aspect !== camera.aspect) {
      camera.aspect = aspect;
      reset();
    } else {
      draw();
    }
  }

  const observer = new ResizeObserver(resize);
  host.append(renderer.domElement);
  observer.observe(host);
  resize();
  controls.addEventListener("change", draw);
  renderer.domElement.addEventListener("webglcontextlost", onContextLost);

  return {
    async load(url, signal) {
      const response = await fetch(url, { signal });
      if (!response.ok) throw new Error(`CAD request failed (${response.status})`);

      const buffer = await response.arrayBuffer();
      signal.throwIfAborted();

      const root = new URL(".", response.url || new URL(url, window.location.href)).href;
      const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buffer, root);
      const loaded = gltf.scene;
      if (signal.aborted) {
        disposeModel(loaded);
        return;
      }

      const sphere = new Box3().setFromObject(loaded).getBoundingSphere(new Sphere());
      if (!Number.isFinite(sphere.radius) || sphere.radius <= 0) {
        disposeModel(loaded);
        throw new Error("CAD asset has no visible geometry");
      }

      model = loaded;
      bounds = sphere;
      scene.add(model);
      reset();
    },

    reset,

    dispose() {
      observer.disconnect();
      controls.removeEventListener("change", draw);
      controls.dispose();
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener("focus", syncZoom);
      renderer.domElement.removeEventListener("blur", syncZoom);
      touch.removeEventListener("change", syncZoom);
      if (model) {
        scene.remove(model);
        disposeModel(model);
        model = undefined;
      }
      environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}

function disposeModel(model: Object3D) {
  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  const textures = new Set<Texture>();
  const bitmaps = new Set<ImageBitmap>();

  model.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    geometries.add(node.geometry);
    for (const material of [node.material].flat()) {
      materials.add(material);
      for (const value of Object.values(material)) {
        if (value instanceof Texture) {
          textures.add(value);
          if (value.image instanceof ImageBitmap) bitmaps.add(value.image);
        }
      }
    }
  });

  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
  for (const texture of textures) texture.dispose();
  for (const bitmap of bitmaps) bitmap.close();
}
