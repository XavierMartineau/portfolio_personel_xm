# html

Pages du site (hors intro, qui est à la racine : `../index.html`).

Chaque fichier est une coquille mince : il charge `../css/xm.css` et le module `../js/app.js`, qui affiche la page selon l'URL.
`projet-3d.html` déclare en plus un importmap pour three.js (`../js/vendor/three/`).
`projets.html` et `projets-liste.html` chargent aussi `../css/svg-animations.css`.

Les pages `projet.html` et `projet-3d.html` utilisent `?id=` (voir `../data/projects.json`).
