# js

| Fichier | Rôle |
| --- | --- |
| `runtime.js` | Mini-moteur de rendu (remplace React) et routage, `loadProjects`, `assetUrl` |
| `app.js` | Toutes les pages et composants, traductions FR/EN |
| `viewer.js` | Viewer 3D three.js : visite à la première personne par zones (nœuds `Spawn_*` du .glb), vue d'ensemble, GLTF + Draco |
| `vendor/three/` | three.js, OrbitControls, GLTFLoader, DRACOLoader et décodeurs Draco (copie locale) |

Le contenu vient de `../data/projects.json`.
