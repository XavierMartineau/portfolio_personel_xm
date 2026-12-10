# data

`projects.json` est la source unique de tous les projets du site.

## Champs d'un projet

| Champ | Description |
| --- | --- |
| `id` | Identifiant unique (`done-01`, `wip-01`, `abandoned-01`…), utilisé dans `?id=` |
| `slot` | Libellé de l'emplacement |
| `placeholder` | `true` pour un emplacement encore vide ; absent ou `false` pour un projet réel |
| `status` | `done` (terminé), `wip` (en cours) ou `abandoned` (possibilité de refonte) |
| `theme` | `games`, `web` ou `3d` ; sert aussi à afficher le type du projet |
| `progress` | Pourcentage (nombre) ou `null` |
| `title`, `description` | Objets `{ "fr": "…", "en": "…" }` |
| `createdAt` | Date de création du projet, par exemple `"2026-03-15"`, ou `null` si inconnue |
| `software` | Liste des logiciels et outils réellement utilisés, ou `[]` si inconnus |
| `ai.percentage` | Part estimée de l'IA de 0 à 100, ou `null` si elle n'a pas été renseignée |
| `ai.usage` | Objet bilingue décrivant l'utilisation de l'IA, ou `null` si elle n'a pas été renseignée |
| `nextSteps` | Liste d'objets bilingues décrivant les pistes à valider pour terminer ou retravailler le projet |
| `references` | Liste de liens `{ "label", "url" }` (ex. GitHub) |
| `image` | Chemin d'une photo, relatif à la racine ; elle est aussi affichée dans les ressources (optionnel) |
| `resources` | Liste de médias et fichiers `{ "type", "label": { "fr", "en" }, "url", "preview" }` (optionnel) ; `preview` est un aperçu image facultatif |
| `webviewer` | URL d'un site affiché dans un iframe à la demande sur la page de détail (optionnel) |
| `model3d.src` | Ancien champ pour un fichier `.glb`, affiché comme lien dans les ressources |
| `model3d.models` | Anciens modèles `[{ "src", "label": { "fr", "en" } }]`, affichés comme liens GLB |

### Ajouter une ressource

```json
{
  "type": "image",
  "label": { "fr": "Vue du projet", "en": "Project view" },
  "url": "assets/images/projects/exemple.png"
}
```

Les types disponibles sont `image`, `video`, `svg`, `glb`, `file` et `link`.
Le chemin est relatif à la racine du site ou une URL HTTPS. Les images et SVG
ont un aperçu, les vidéos proposent un lecteur à la demande et les autres
fichiers s'ouvrent via un lien. Pour les nouveaux modèles GLB, utiliser
`resources` avec le type `glb` ; aucune scène 3D n'est chargée.
Pour un SVG qui référence un autre fichier, `preview` peut indiquer une copie
autonome utilisée dans la galerie ; `url` reste le fichier original accessible.
Chaque fiche mène à sa page de ressources (`html/projet-ressources.html?id=<id>`).
Les images et SVG peuvent y être affichés en grille ou en carrousel, puis
agrandis et parcourus dans une visionneuse.

Les SVG d'ECHOES sont des copies du dossier `docs/assets/svg` du dépôt
`XavierMartineau/ECHOES-Fragments-of-Reality-XM`, à la révision
`2c9900e927323408c9d7ed28c1a099e6f89262e1`. Les captures montrent les pages
réelles du jeu ; celle des niveaux utilise un profil de démonstration isolé.
Les images de La Maison Xavier proviennent du dossier `docs/images` du dépôt
`XavierMartineau/La_Maison_xavier`, à la révision
`08aca5b5829be6cc6e60bdcb0ec6bcb91761b221`.

## Notes

- Les informations absentes s'affichent « À renseigner » : ne pas inventer la date, les outils ou la contribution de l'IA. `0` signifie explicitement aucune contribution de l'IA ; `null` signifie inconnue.
- Les prochaines étapes affichées sont des pistes à valider, et non une liste de tâches confirmées. Remplacer leur contenu après vérification auprès du créateur.
- Les emplacements vides ne sont pas des projets réels ; ne leur attribuer ni progression fictive ni informations supposées.
- Fichier en UTF-8. Vérifier l'absence de caractères « ? » à la place des accents après édition.
- Les fichiers GLB restent accessibles comme ressources, sans visionneuse 3D.
- L'aperçu web ne se charge qu'après activation. Il est déchargé quand on l'arrête ou quitte l'onglet ; les vidéos locales sont également mises en pause. Un site ouvert dans son propre onglet est indépendant du portfolio.
