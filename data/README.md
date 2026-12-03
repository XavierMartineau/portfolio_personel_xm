# data

`projects.json` est la source unique de tous les projets du site.

## Champs d'un projet

| Champ | Description |
| --- | --- |
| `id` | Identifiant unique (`done-01`, `wip-01`, `abandoned-01`…), utilisé dans `?id=` |
| `slot` | Libellé de l'emplacement |
| `status` | `done` (terminé), `wip` (en cours) ou `abandoned` (possibilité de refonte) |
| `theme` | `games` ou `web` |
| `progress` | Pourcentage (nombre) ou `null` |
| `title`, `description` | Objets `{ "fr": "…", "en": "…" }` |
| `references` | Liste de liens `{ "label", "url" }` (ex. GitHub) |
| `image` | Chemin d'une photo, relatif à la racine (optionnel) |
| `webviewer` | URL d'un site affiché dans un iframe sur la page de détail (optionnel) |
| `model3d.src` | Un seul modèle `.glb` (optionnel) |
| `model3d.models` | Plusieurs modèles sélectionnables : `[{ "src", "label": { "fr", "en" } }]` |

## Notes

- Fichier en UTF-8. Vérifier l'absence de caractères « ? » à la place des accents après édition.
- Les `.glb` compressés Draco sont supportés.
