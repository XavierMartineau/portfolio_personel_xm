import {
  Box3, AmbientLight, DirectionalLight, Euler, FogExp2, GridHelper, HemisphereLight, IcosahedronGeometry, Mesh, MeshStandardMaterial,
  PerspectiveCamera, PointLight, Quaternion, Scene, SRGBColorSpace, Texture, Vector3, WebGLRenderer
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

export function initViewer(mount, project, onStats, onZones) {
  const scene = new Scene();
  const fog = new FogExp2(0x080a11, 0.045);
  scene.fog = fog;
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
  const ambient = new AmbientLight(0xffffff, 0);
  scene.add(ambient);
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
  let mode = "orbit";
  let zones = [];
  const yaw = { v: 0 };
  const pitch = { v: 0 };
  const keys = new Set();
  const EYE = 3.2;
  // Terrain + dôme du ciel : masqués en vue d'ensemble, sinon ils enferment le modèle
  const OUTDOOR = "Terrain_Exterieur";
  const options = { textures: true, wireframe: false, lights: true, outdoor: true, fullbright: false, grid: true };
  const savedMaps = new WeakMap();
  const MAP_KEYS = ["map", "emissiveMap", "normalMap", "roughnessMap", "metalnessMap", "aoMap", "bumpMap", "alphaMap"];

  const applyOptions = () => {
    const walking = mode === "walk";
    scene.fog = walking ? null : fog;
    grid.visible = !walking && options.grid;
    keyLight.visible = rimLight.visible = !walking;
    ambient.intensity = options.fullbright ? 2.4 : 0;
    if (!current) return;
    const outdoor = current.object.getObjectByName(OUTDOOR);
    if (outdoor) outdoor.visible = walking && options.outdoor;
    current.object.traverse((node) => {
      if (node.isLight) node.visible = options.lights;
      if (!node.isMesh) return;
      (Array.isArray(node.material) ? node.material : [node.material]).forEach((material) => {
        if (!material || material.userData?.keep) return;
        if (!savedMaps.has(material)) savedMaps.set(material, Object.fromEntries(MAP_KEYS.map((key) => [key, material[key]])));
        const saved = savedMaps.get(material);
        let changed = false;
        MAP_KEYS.forEach((key) => {
          const next = options.textures ? saved[key] : null;
          if (key in material && material[key] !== next) { material[key] = next; changed = true; }
        });
        if ("wireframe" in material && material.wireframe !== options.wireframe) { material.wireframe = options.wireframe; changed = true; }
        if (changed) material.needsUpdate = true;
      });
    });
  };

  const applyOrbit = () => {
    mode = "orbit";
    controls.enabled = true;
    if (document.pointerLockElement) document.exitPointerLock();
    if (!current) return;
    const sky = current.object.getObjectByName(OUTDOOR);
    const skyParent = sky?.parent;
    skyParent?.remove(sky);
    current.object.scale.setScalar(1);
    current.object.position.set(0, 0, 0);
    const b = new Box3().setFromObject(current.object);
    const size = b.getSize(new Vector3());
    const center = b.getCenter(new Vector3());
    skyParent?.add(sky);
    const scale = 3.2 / Math.max(size.x, size.y, size.z, 1);
    current.object.scale.setScalar(scale);
    current.object.position.copy(center.multiplyScalar(-scale));
    camera.near = 0.1;
    camera.far = 100;
    camera.updateProjectionMatrix();
    camera.position.set(4.2, 2.7, 5.6);
    controls.target.set(0, 0, 0);
    controls.update();
    applyOptions();
  };

  const goToZone = (zone) => {
    if (!current || !zone) return;
    mode = "walk";
    controls.enabled = false;
    current.object.scale.setScalar(1);
    current.object.position.set(0, 0, 0);
    camera.near = 0.1;
    camera.far = 3000;
    camera.updateProjectionMatrix();
    camera.position.set(zone.x, zone.y + EYE, zone.z);
    yaw.v = zone.yaw;
    pitch.v = 0;
    applyOptions();
  };

  const collectZones = (object) => {
    object.updateMatrixWorld(true);
    const list = [];
    object.traverse((node) => {
      if (!/^Spawn_/i.test(node.name)) return;
      const p = node.getWorldPosition(new Vector3());
      const dir = new Vector3(0, 0, -1).applyQuaternion(node.getWorldQuaternion(new Quaternion()));
      list.push({
        id: node.name,
        label: node.name.replace(/^Spawn_/i, "").replace(/_/g, " "),
        x: p.x, y: p.y, z: p.z,
        yaw: Math.atan2(-dir.x, -dir.z)
      });
    });
    return list;
  };

  const placeObject = (object, walkable) => {
    if (current) scene.remove(current.object);
    current = { object };
    scene.add(object);
    zones = walkable ? collectZones(object) : [];
    zones.sort((a, b) => (b.id === "Spawn_Cellules_Entree") - (a.id === "Spawn_Cellules_Entree"));
    onZones?.(zones);
    onStats(countScene(object));
    if (zones.length) goToZone(zones[0]);
    else applyOrbit();
  };
  const createPlaceholder = () => {
    placeObject(new Mesh(new IcosahedronGeometry(1.55, 3), new MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x172554,
      emissiveIntensity: 0.8,
      metalness: 0.72,
      roughness: 0.24,
      wireframe: true,
      userData: { keep: true }
    })), false);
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
      placeObject(gltf.scene, true);
      onDone?.(true);
    }, undefined, () => {
      if (mine !== token) return;
      createPlaceholder();
      onDone?.(false);
    });
  };

  const canvasEl = renderer.domElement;
  canvasEl.tabIndex = 0;
  const look = (dx, dy) => {
    yaw.v -= dx * 0.0022;
    pitch.v = Math.max(-1.45, Math.min(1.45, pitch.v - dy * 0.0022));
  };
  let dragging = false;
  canvasEl.addEventListener("pointerdown", () => {
    if (mode !== "walk") return;
    dragging = true;
    canvasEl.focus();
    canvasEl.requestPointerLock?.();
  });
  window.addEventListener("pointerup", () => { dragging = false; });
  window.addEventListener("pointermove", (event) => {
    if (mode !== "walk") return;
    if (document.pointerLockElement === canvasEl || dragging) look(event.movementX, event.movementY);
  });
  window.addEventListener("keydown", (event) => { if (mode === "walk") { keys.add(event.code); if (event.code === "Space") event.preventDefault(); } });
  window.addEventListener("keyup", (event) => keys.delete(event.code));
  window.addEventListener("blur", () => keys.clear());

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

  const forward = new Vector3();
  const side = new Vector3();
  const euler = new Euler(0, 0, 0, "YXZ");
  let last = performance.now();
  const render = (now = performance.now()) => {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (mode === "walk") {
      euler.set(pitch.v, yaw.v, 0);
      camera.quaternion.setFromEuler(euler);
      forward.set(-Math.sin(yaw.v), 0, -Math.cos(yaw.v));
      side.set(Math.cos(yaw.v), 0, -Math.sin(yaw.v));
      const speed = (keys.has("ShiftLeft") || keys.has("ShiftRight") ? 36 : 14) * dt;
      if (keys.has("KeyW") || keys.has("ArrowUp")) camera.position.addScaledVector(forward, speed);
      if (keys.has("KeyS") || keys.has("ArrowDown")) camera.position.addScaledVector(forward, -speed);
      if (keys.has("KeyD") || keys.has("ArrowRight")) camera.position.addScaledVector(side, speed);
      if (keys.has("KeyA") || keys.has("ArrowLeft")) camera.position.addScaledVector(side, -speed);
      if (keys.has("Space")) camera.position.y += speed;
      if (keys.has("KeyC") || keys.has("ControlLeft")) camera.position.y -= speed;
    } else controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(render);
  };
  render();
  return {
    load: (src, onDone) => loadModel(new URL("../" + src, import.meta.url).href, onDone),
    setMode: (next) => { if (next === "orbit") applyOrbit(); else if (zones.length) goToZone(zones[0]); },
    goTo: (id) => goToZone(zones.find((zone) => zone.id === id)),
    getMode: () => mode,
    options,
    setOption: (key, value) => { options[key] = value; applyOptions(); }
  };
}
