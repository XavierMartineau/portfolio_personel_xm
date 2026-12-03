import {
  Box3, DirectionalLight, FogExp2, GridHelper, HemisphereLight, IcosahedronGeometry, Mesh, MeshStandardMaterial,
  PerspectiveCamera, PointLight, Scene, SRGBColorSpace, Texture, Vector3, WebGLRenderer
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";

function countScene(root) {
  let meshes = 0;
  let triangles = 0;
  const textures = new Set();
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    meshes += 1;
    const geometry = object.geometry;
    triangles += geometry.index ? geometry.index.count / 3 : (geometry.getAttribute("position")?.count ?? 0) / 3;
    (Array.isArray(object.material) ? object.material : [object.material]).forEach((material) => {
      Object.values(material).forEach((value) => {
        if (value instanceof Texture) textures.add(value);
      });
    });
  });
  return { meshes, textures: textures.size, triangles: Math.round(triangles) };
}

export function initViewer(mount, project, onStats) {
  const scene = new Scene();
  scene.fog = new FogExp2(0x080a11, 0.045);
  const camera = new PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(4.2, 2.7, 5.6);
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = 4;
  renderer.toneMappingExposure = 1.15;
  mount.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.75;
  controls.minDistance = 2.5;
  controls.maxDistance = 12;

  scene.add(new HemisphereLight(  0xa5f3fc, 0x241044, 2.1));
    const keyLight = new DirectionalLight(0x38bdf8, 4);
  keyLight.position.set(4, 5, 3);
  scene.add(keyLight);
  const rimLight = new PointLight(0xa855f7, 22, 18);
  rimLight.position.set(-4, 1, -3);
  scene.add(rimLight);
  const grid = new GridHelper(18, 36, 0x2563eb, 0x172033);
  grid.position.y = -1.65;
  scene.add(grid);

  let current = null;
  const placeObject = (object) => {
    if (current) scene.remove(current);
    current = object;
    const box = new Box3().setFromObject(object);
    const size = box.getSize(new Vector3());
    const center = box.getCenter(new Vector3());
    const scale = 3.2 / Math.max(size.x, size.y, size.z, 1);
    object.scale.setScalar(scale);
    object.position.sub(center.multiplyScalar(scale));
    scene.add(object);
    onStats(countScene(object));
  };
  const createPlaceholder = () => {
    placeObject(new Mesh(new IcosahedronGeometry(1.55, 3), new MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x172554,
      emissiveIntensity: 0.8,
      metalness: 0.72,
      roughness: 0.24,
      wireframe: true
    })));
  };
  const loader = new GLTFLoader();
  const draco = new DRACOLoader();
  draco.setDecoderPath(new URL("./vendor/three/addons/libs/draco/", import.meta.url).href);
  loader.setDRACOLoader(draco);
  let token = 0;
  const loadModel = (src, onDone) => {
    const mine = ++token;
    if (!src) { createPlaceholder(); onDone?.(true); return; }
    loader.load(src, (gltf) => {
      if (mine !== token) return;
      placeObject(gltf.scene);
      onDone?.(true);
    }, undefined, () => {
      if (mine !== token) return;
      createPlaceholder();
      onDone?.(false);
    });
  };
  const first = project.model3d?.models?.[0]?.src ?? project.model3d?.src;
  loadModel(first ? new URL("../" + first, import.meta.url).href : null);

  const resize = () => {
    const { clientWidth, clientHeight } = mount;
    camera.aspect = clientWidth / Math.max(clientHeight, 1);
    camera.updateProjectionMatrix();
    renderer.setSize(clientWidth, clientHeight, false);
  };
  new ResizeObserver(resize).observe(mount);
  resize();
  const render = () => {
    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(render);
  };
  render();
  return { load: (src, onDone) => loadModel(new URL("../" + src, import.meta.url).href, onDone) };
}
