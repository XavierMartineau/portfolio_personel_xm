# js

| Fichier | Rôle |
| --- | --- |
| `runtime.js` | Mini-moteur de rendu (remplace React) et routage, `loadProjects`, `assetUrl` |
| `app.js` | Toutes les pages et composants, traductions FR/EN |
| `viewer.js` | Viewer 3D three.js (GLTF + Draco, changement de modèle à la demande) |
| `vendor/three/` | three.js, OrbitControls, GLTFLoader, DRACOLoader et décodeurs Draco (copie locale) |

Le contenu vient de `../data/projects.json`.
