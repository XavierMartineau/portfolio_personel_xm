/*
 * ============================================================================
 *  viewer.js — Visionneuse 3D (three.js) du portfolio
 * ============================================================================
 *  Charge un modèle .glb (compressé Draco) et propose deux modes :
 *    - "orbit" : vue d'ensemble, le modèle tourne autour d'un point (OrbitControls)
 *    - "walk"  : visite à la première personne, on se déplace dans le modèle
 *                (ZQSD / flèches, Espace/C = monter/descendre, Maj = courir,
 *                clic + souris = regarder). Pas de collisions : vol libre.
 *
 *  Les "zones" sont des points de départ lus dans le fichier .glb :
 *  tous les noeuds dont le nom commence par "Spawn_".
 *
 *  Utilisation (depuis app.js) :
 *    const api = initViewer(element, projet, onStats, onZones);
 *    api.load(src) / api.setMode("walk"|"orbit") / api.goTo(idZone)
 *    api.setOption("textures", false) ...
 * ============================================================================
 */

// --- Imports three.js (résolus via l'importmap de html/projet-3d.html) -------
import {
  Box3, AmbientLight, DirectionalLight, Euler, FogExp2, GridHelper, HemisphereLight, IcosahedronGeometry, Mesh, MeshStandardMaterial,
  PerspectiveCamera, PointLight, Quaternion, Scene, SRGBColorSpace, Texture, Vector3, WebGLRenderer
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
// DRACOLoader : décompresse les géométries Draco (nos .glb en ont besoin)
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";

/**
 * Compte les statistiques d'un modèle pour l'affichage (en haut à gauche).
 * @param {Object3D} root Racine du modèle chargé
 * @returns {{meshes:number, textures:number, triangles:number}}
 */
function countScene(root) {
  let meshes = 0;
  let triangles = 0;
  // Set : une texture partagée par plusieurs matériaux n'est comptée qu'une fois
  const textures = new Set();
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    meshes += 1;
    const geometry = object.geometry;
    // Géométrie indexée : 3 indices = 1 triangle ; sinon 3 sommets = 1 triangle
    triangles += geometry.index ? geometry.index.count / 3 : (geometry.getAttribute("position")?.count ?? 0) / 3;
    (Array.isArray(object.material) ? object.material : [object.material]).forEach((material) => {
      // Toute propriété du matériau qui est une Texture (map, normalMap, ...)
      Object.values(material).forEach((value) => {
        if (value instanceof Texture) textures.add(value);
      });
    });
  });
  return { meshes, textures: textures.size, triangles: Math.round(triangles) };
}

/**
 * Crée la scène 3D dans l'élément `mount` et lance la boucle de rendu.
 * @param {HTMLElement} mount   Conteneur dans lequel le <canvas> est ajouté
 * @param {Object} project      Projet (data/projects.json) ; lit project.model3d.models[0].src
 * @param {Function} onStats    Callback({meshes, textures, triangles}) après chaque chargement
 * @param {Function} onZones    Callback(zones[]) : liste des zones de visite trouvées
 * @param {Function} onProgress Callback(ratio 0..1) : avancement du téléchargement du .glb
 * @returns {Object} API : load, setMode, goTo, getMode, options, setOption
 */
export function initViewer(mount, project, onStats, onZones, onProgress) {
  // --- Scène, brouillard et caméra ------------------------------------------
  const scene = new Scene();
  // Brouillard sombre : utilisé seulement en vue d'ensemble (retiré en visite)
  const fog = new FogExp2(0x080a11, 0.045);
  scene.fog = fog;
  const camera = new PerspectiveCamera(42, 1, 0.1, 100); // ratio corrigé par resize()
  camera.position.set(4.2, 2.7, 5.6);

  // --- Moteur de rendu WebGL -------------------------------------------------
  // alpha:true = fond transparent, le dégradé CSS de la page reste visible
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // limite pour les perfs
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = 4;            // 4 = ACESFilmic (rendu cinéma)
  renderer.toneMappingExposure = 1.15;
  mount.appendChild(renderer.domElement);

  // --- Contrôles orbitaux (vue d'ensemble) ----------------------------------
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.75;
  controls.minDistance = 2.5;
  controls.maxDistance = 12;

  // --- Éclairage de base ------------------------------------------------------
  // Hémisphérique : lumière douce ciel (cyan) / sol (violet)
  scene.add(new HemisphereLight(  0xa5f3fc, 0x241044, 2.1));
  // Ambiante à 0 par défaut ; l'option "Pleine lumière" la monte pour tout éclairer
  const ambient = new AmbientLight(0xffffff, 0);
  scene.add(ambient);
  // Lumière principale + lumière de contour (ambiance néon, vue d'ensemble seulement)
  const keyLight = new DirectionalLight(0x38bdf8, 4);
  keyLight.position.set(4, 5, 3);
  scene.add(keyLight);
  const rimLight = new PointLight(0xa855f7, 22, 18);
  rimLight.position.set(-4, 1, -3);
  scene.add(rimLight);
  // Grille au sol (vue d'ensemble, option "Grille")
  const grid = new GridHelper(18, 36, 0x2563eb, 0x172033);
  grid.position.y = -1.65;
  scene.add(grid);

  // --- État interne -------------------------------------------------------------
  let current = null;      // { object } : le modèle actuellement affiché
  let mode = "orbit";      // "orbit" (vue d'ensemble) ou "walk" (visite)
  let zones = [];          // zones de visite du modèle courant
  const yaw = { v: 0 };    // rotation horizontale de la caméra en visite (radians)
  const pitch = { v: 0 };  // inclinaison verticale (radians, bornée)
  const keys = new Set();  // touches actuellement enfoncées (event.code)
  const EYE = 3.2;         // hauteur des yeux ajoutée à la position d'un Spawn
  // Terrain + dôme du ciel : masqués en vue d'ensemble, sinon ils enferment le modèle
  const OUTDOOR = "Terrain_Exterieur";
  // Options d'affichage modifiables depuis le panneau (voir setOption)
  const options = { textures: true, wireframe: false, lights: true, outdoor: true, fullbright: false, grid: true };
  // Mémorise les textures d'origine de chaque matériau pour pouvoir les remettre
  const savedMaps = new WeakMap();
  // Propriétés de matériau qui contiennent une texture
  const MAP_KEYS = ["map", "emissiveMap", "normalMap", "roughnessMap", "metalnessMap", "aoMap", "bumpMap", "alphaMap"];

  /**
   * Applique l'état de `options` + du mode courant à toute la scène.
   * À rappeler après chaque changement d'option, de mode ou de modèle.
   */
  const applyOptions = () => {
    const walking = mode === "walk";
    // En visite : pas de brouillard, pas de grille, pas de lumières "néon"
    scene.fog = walking ? null : fog;
    grid.visible = !walking && options.grid;
    keyLight.visible = rimLight.visible = !walking;
    ambient.intensity = options.fullbright ? 2.4 : 0;
    if (!current) return;
    // Le terrain/ciel n'est affiché qu'en visite (et si l'option est active)
    const outdoor = current.object.getObjectByName(OUTDOOR);
    if (outdoor) outdoor.visible = walking && options.outdoor;
    current.object.traverse((node) => {
      // Lumières embarquées dans le .glb
      if (node.isLight) node.visible = options.lights;
      if (!node.isMesh) return;
      (Array.isArray(node.material) ? node.material : [node.material]).forEach((material) => {
        // `keep` = matériau du placeholder, on n'y touche pas
        if (!material || material.userData?.keep) return;
        // Première fois : on sauvegarde les textures d'origine
        if (!savedMaps.has(material)) savedMaps.set(material, Object.fromEntries(MAP_KEYS.map((key) => [key, material[key]])));
        const saved = savedMaps.get(material);
        let changed = false;
        MAP_KEYS.forEach((key) => {
          // Textures désactivées => null ; sinon on restaure l'original
          const next = options.textures ? saved[key] : null;
          if (key in material && material[key] !== next) { material[key] = next; changed = true; }
        });
        if ("wireframe" in material && material.wireframe !== options.wireframe) { material.wireframe = options.wireframe; changed = true; }
        // needsUpdate force three.js à recompiler le shader du matériau
        if (changed) material.needsUpdate = true;
      });
    });
  };

  /**
   * Passe en vue d'ensemble : modèle réduit et centré, caméra qui orbite.
   */
  const applyOrbit = () => {
    mode = "orbit";
    controls.enabled = true;
    // Libère la souris si elle était capturée par la visite
    if (document.pointerLockElement) document.exitPointerLock();
    if (!current) return;
    // On retire temporairement le terrain/ciel pour calculer la vraie taille du bâtiment
    const sky = current.object.getObjectByName(OUTDOOR);
    const skyParent = sky?.parent;
    skyParent?.remove(sky);
    current.object.scale.setScalar(1);
    current.object.position.set(0, 0, 0);
    const b = new Box3().setFromObject(current.object); // boîte englobante
    const size = b.getSize(new Vector3());
    const center = b.getCenter(new Vector3());
    skyParent?.add(sky);
    // Mise à l'échelle pour que la plus grande dimension fasse ~3.2 unités
    const scale = 3.2 / Math.max(size.x, size.y, size.z, 1);
    current.object.scale.setScalar(scale);
    // Recentre le modèle sur l'origine
    current.object.position.copy(center.multiplyScalar(-scale));
    camera.near = 0.1;
    camera.far = 100;
    camera.updateProjectionMatrix();
    camera.position.set(4.2, 2.7, 5.6);
    controls.target.set(0, 0, 0);
    controls.update();
    applyOptions();
  };

  /**
   * Téléporte le joueur dans une zone et passe en mode visite (échelle réelle 1:1).
   * @param {{x:number,y:number,z:number,yaw:number}} zone
   */
  const goToZone = (zone) => {
    if (!current || !zone) return;
    mode = "walk";
    controls.enabled = false;
    // Échelle native : le joueur fait ~3.5 unités dans ces modèles
    current.object.scale.setScalar(1);
    current.object.position.set(0, 0, 0);
    camera.near = 0.1;
    camera.far = 3000; // grande portée pour voir tout le bâtiment
    camera.updateProjectionMatrix();
    camera.position.set(zone.x, zone.y + EYE, zone.z);
    yaw.v = zone.yaw;
    pitch.v = 0;
    applyOptions();
  };

  /**
   * Cherche dans le modèle tous les noeuds "Spawn_*" et en fait des zones.
   * @param {Object3D} object Modèle chargé
   * @returns {Array} zones {id, label, x, y, z, yaw}
   */
  const collectZones = (object) => {
    object.updateMatrixWorld(true); // positions monde à jour
    const list = [];
    object.traverse((node) => {
      if (!/^Spawn_/i.test(node.name)) return;
      const p = node.getWorldPosition(new Vector3());
      // Direction "devant" du spawn (-Z local) => angle de départ du regard
      const dir = new Vector3(0, 0, -1).applyQuaternion(node.getWorldQuaternion(new Quaternion()));
      list.push({
        id: node.name,
        // "Spawn_Cellules_Entree" => "Cellules Entree" (libellé affiché)
        label: node.name.replace(/^Spawn_/i, "").replace(/_/g, " "),
        x: p.x, y: p.y, z: p.z,
        yaw: Math.atan2(-dir.x, -dir.z)
      });
    });
    return list;
  };

  /**
   * Remplace le modèle affiché par `object`, détecte ses zones et choisit le mode.
   * @param {Object3D} object   Nouveau modèle
   * @param {boolean} walkable  true pour un vrai .glb (visite), false pour le placeholder
   */
  const placeObject = (object, walkable) => {
    if (current) scene.remove(current.object);
    current = { object };
    scene.add(object);
    zones = walkable ? collectZones(object) : [];
    // Zone par défaut (l'entrée des cellules) placée en premier
    zones.sort((a, b) => (b.id === "Spawn_Cellules_Entree") - (a.id === "Spawn_Cellules_Entree"));
    onZones?.(zones);
    onStats(countScene(object));
    // Des zones => on démarre en visite ; sinon vue d'ensemble
    if (zones.length) goToZone(zones[0]);
    else applyOrbit();
  };
  /** Icosaèdre filaire affiché si aucun modèle n'est disponible ou si le chargement échoue. */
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
  // --- Chargement des .glb -----------------------------------------------------
  const loader = new GLTFLoader();
  // Les .glb sont compressés en Draco : le décodeur (wasm) est dans js/vendor
  const draco = new DRACOLoader();
  draco.setDecoderPath(new URL("./vendor/three/addons/libs/draco/", import.meta.url).href);
  loader.setDRACOLoader(draco);
  // `token` identifie le dernier chargement demandé : si l'utilisateur change de
  // modèle pendant qu'un autre charge, l'ancien résultat est ignoré.
  let token = 0;
  /**
   * Charge un modèle.
   * @param {string|null} src  URL absolue du .glb (null = placeholder)
   * @param {Function} onDone  Callback(succès:boolean)
   */
  const loadModel = (src, onDone) => {
    const mine = ++token;
    if (!src) { createPlaceholder(); onDone?.(true); return; }
    loader.load(src, (gltf) => {
      if (mine !== token) return; // un chargement plus récent a pris la place
      placeObject(gltf.scene, true);
      onDone?.(true);
    }, (event) => {
      // Progression du téléchargement (0..1) ; ignorée si la taille est inconnue
      if (mine === token && event.lengthComputable) onProgress?.(event.loaded / event.total);
    }, () => {
      // Erreur réseau / décodage : on retombe sur le placeholder
      if (mine !== token) return;
      createPlaceholder();
      onDone?.(false);
    });
  };

  // --- Entrées clavier / souris (mode visite) -------------------------------
  const canvasEl = renderer.domElement;
  canvasEl.tabIndex = 0; // permet de donner le focus clavier au canvas
  /** Tourne la caméra selon le mouvement de souris (dx, dy en pixels). */
  const look = (dx, dy) => {
    yaw.v -= dx * 0.0022;
    // Inclinaison limitée à ~83° pour ne pas se retourner
    pitch.v = Math.max(-1.45, Math.min(1.45, pitch.v - dy * 0.0022));
  };
  let dragging = false; // true tant que le bouton de la souris est maintenu
  canvasEl.addEventListener("pointerdown", () => {
    if (mode !== "walk") return;
    dragging = true;
    canvasEl.focus();
    // Capture la souris (si supporté) ; sinon le glisser-déposer suffit
    canvasEl.requestPointerLock?.();
  });
  window.addEventListener("pointerup", () => { dragging = false; });
  window.addEventListener("pointermove", (event) => {
    if (mode !== "walk") return;
    if (document.pointerLockElement === canvasEl || dragging) look(event.movementX, event.movementY);
  });
  // event.code = touche physique (KeyW reste "avant" même en AZERTY avec Z)
  window.addEventListener("keydown", (event) => { if (mode === "walk") { keys.add(event.code); if (event.code === "Space") event.preventDefault(); } });
  window.addEventListener("keyup", (event) => keys.delete(event.code));
  window.addEventListener("blur", () => keys.clear()); // évite une touche "coincée"

  // Premier modèle de la liste (ou ancien champ `src`), sinon placeholder
  const first = project.model3d?.models?.[0]?.src ?? project.model3d?.src;
  loadModel(first ? new URL("../" + first, import.meta.url).href : null);

  /** Adapte le canvas et la caméra à la taille du conteneur. */
  const resize = () => {
    const { clientWidth, clientHeight } = mount;
    camera.aspect = clientWidth / Math.max(clientHeight, 1);
    camera.updateProjectionMatrix();
    renderer.setSize(clientWidth, clientHeight, false);
  };
  new ResizeObserver(resize).observe(mount); // re-calcule quand le conteneur change
  resize();

  // --- Boucle de rendu ---------------------------------------------------------
  // Vecteurs réutilisés à chaque image (évite de créer des objets en boucle)
  const forward = new Vector3();
  const side = new Vector3();
  const euler = new Euler(0, 0, 0, "YXZ"); // ordre YXZ = comportement "FPS"
  let last = performance.now();
  const render = (now = performance.now()) => {
    // dt = secondes écoulées (plafonné) => vitesse indépendante des FPS
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (mode === "walk") {
      // Oriente la caméra selon yaw/pitch
      euler.set(pitch.v, yaw.v, 0);
      camera.quaternion.setFromEuler(euler);
      // Axes de déplacement à plat (avant et droite), indépendants du pitch
      forward.set(-Math.sin(yaw.v), 0, -Math.cos(yaw.v));
      side.set(Math.cos(yaw.v), 0, -Math.sin(yaw.v));
      // Maj = course (36) sinon marche (14), en unités par seconde
      const speed = (keys.has("ShiftLeft") || keys.has("ShiftRight") ? 36 : 14) * dt;
      if (keys.has("KeyW") || keys.has("ArrowUp")) camera.position.addScaledVector(forward, speed);
      if (keys.has("KeyS") || keys.has("ArrowDown")) camera.position.addScaledVector(forward, -speed);
      if (keys.has("KeyD") || keys.has("ArrowRight")) camera.position.addScaledVector(side, speed);
      if (keys.has("KeyA") || keys.has("ArrowLeft")) camera.position.addScaledVector(side, -speed);
      if (keys.has("Space")) camera.position.y += speed;
      if (keys.has("KeyC") || keys.has("ControlLeft")) camera.position.y -= speed;
    } else controls.update(); // vue d'ensemble : amortissement + rotation auto
    renderer.render(scene, camera);
    requestAnimationFrame(render);
  };
  render();

  // --- API publique utilisée par app.js ----------------------------------------
  return {
    // Charge un autre modèle (chemin relatif à la racine du site)
    load: (src, onDone) => loadModel(new URL("../" + src, import.meta.url).href, onDone),
    // "orbit" = vue d'ensemble ; autre = retour en visite à la première zone
    setMode: (next) => { if (next === "orbit") applyOrbit(); else if (zones.length) goToZone(zones[0]); },
    // Va à la zone d'identifiant `id` (ex. "Spawn_Cellules_Entree")
    goTo: (id) => goToZone(zones.find((zone) => zone.id === id)),
    getMode: () => mode,
    options, // objet des options courantes (lecture)
    // Change une option ("textures", "wireframe", "lights", "fullbright", "outdoor", "grid")
    setOption: (key, value) => { options[key] = value; applyOptions(); }
  };
}
