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
js/               Application (mini-runtime et pages)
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
| Ressources d'un projet | `html/projet-ressources.html?id=<id>` |

Une seule page par statut : tout est piloté par `data/projects.json`.
Les anciens liens vers le viewer 3D affichent désormais la fiche du projet et
ses ressources, sans charger de scène 3D.

## Ajouter ou modifier un projet

Éditer `data/projects.json` (voir `data/README.md`) et actualiser `sitemap.xml`
si un projet réel est ajouté ou retiré.

## Référencement et partage

Les pages publiques sont indexables et disposent de métadonnées Open Graph et
Twitter ainsi que d'un visuel de partage PNG. Soumettre `sitemap.xml` dans
Google Search Console et le mettre à jour lorsqu'un projet réel est ajouté ou
retiré. La page 404 et les anciens liens 3D sont marqués non indexables ; les
emplacements vides et projets inconnus le sont après exécution du JavaScript.

Les fiches de projet utilisent une page HTML commune pilotée par JSON : le
navigateur met à jour leurs titres et descriptions après chargement. Les robots
de partage qui n'exécutent pas JavaScript affichent donc l'aperçu générique du
portfolio, pas un aperçu propre à chaque projet.
Les titres et descriptions sont aussi adaptés à la langue choisie dans le
navigateur ; sans JavaScript, les métadonnées statiques restent en français.
