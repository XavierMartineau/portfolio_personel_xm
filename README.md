# Portfolio créatif XM

Site statique en **HTML, CSS, JavaScript vanilla, JSON et assets**. Aucun framework, aucun build.
Le design reproduit le projet Figma Make « Portfolio créatif XM ».

## Lancer le site

Ouvrir le lien

## Structure

```
index.html        Page d'intro (racine)
html/             Toutes les autres pages
css/              Styles
js/               Application (mini-runtime, pages, viewer 3D)
data/projects.json  Source unique du contenu
assets/           Polices, icônes, images, logos, modèles 3D
```

Chaque dossier a son propre README.

## Pages

| Page | Fichier |
| --- | --- |
| Intro | `index.html` |
| Accueil, Portfolio, Tous les projets, Lab | `html/accueil.html`, `portfolio.html`, `projets.html`, `lab.html` |
| Liste complète | `html/projets-liste.html` |
| Terminés / En cours / Refontes | `html/termines.html`, `en-cours.html`, `refontes.html` |
| Détail d'un projet | `html/projet.html?id=<id>` |
| Viewer 3D | `html/projet-3d.html?id=<id>` |

Une seule page par statut : tout est piloté par `data/projects.json`.

## Ajouter ou modifier un projet

Éditer `data/projects.json` (voir `data/README.md`). Aucun autre fichier à toucher.
