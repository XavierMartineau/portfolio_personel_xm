/*
 * ============================================================================
 *  runtime.js — Mini moteur de rendu (remplace React + React Router de Figma Make)
 * ============================================================================
 *  - JSX()       : crée des éléments DOM (même signature que le runtime JSX de React)
 *  - useState()  : état global simple, indexé par ordre d'appel
 *  - update()    : reconstruit la vue et "morphe" le DOM existant (pas de re-création)
 *  - Langue FR/EN (mémorisée dans localStorage)
 *  - Routes      : chaque route "/xxx" correspond à un fichier HTML statique
 *  - loadProjects() / assetUrl() : accès aux données et aux fichiers
 * ============================================================================
 */

// Espace de noms XML nécessaire pour créer des éléments SVG
const SVG_NS = "http://www.w3.org/2000/svg";
// Balises à créer avec createElementNS (sinon le navigateur ne les dessine pas)
const SVG_TAGS = new Set([
  "svg", "defs", "linearGradient", "stop", "path", "circle", "ellipse",
  "polygon", "rect", "g", "text", "filter", "feGaussianBlur", "feMerge", "feMergeNode"
]);
// Noms de props JSX (camelCase) => vrais noms d'attributs HTML/SVG
const ATTRIBUTES = { className: "class", stopColor: "stop-color", textAnchor: "text-anchor" };

// Marqueur pour les fragments <>...</> (plusieurs enfants sans parent)
export const Fragment = Symbol("fragment");

/**
 * Ajoute `child` à `parent`. Accepte noeuds, textes, tableaux (aplatis) ;
 * ignore null / false / true (permet les écritures `cond && <div/>`).
 */
function append(parent, child) {
  if (child == null || child === false || child === true) return;
  if (Array.isArray(child)) {
    child.forEach((item) => append(parent, item));
    return;
  }
  parent.appendChild(child instanceof Node ? child : document.createTextNode(String(child)));
}

/**
 * Fabrique de noeuds DOM (équivalent de React.createElement / jsx).
 * @param {string|Function|symbol} type  Balise ("div"), composant (fonction) ou Fragment
 * @param {Object} props  Attributs + children ; props spéciales : style, onClick, ref, keepChildren
 * @param {string} [key]  Clé stable pour réutiliser le noeud lors du morphing
 * @returns {Node}
 */
export function JSX(type, props = {}, key) {
  // Composant : on l'appelle simplement avec ses props
  if (typeof type === "function") return type(props);
  if (type === Fragment) {
    const fragment = document.createDocumentFragment();
    append(fragment, props.children);
    return fragment;
  }
  const el = SVG_TAGS.has(type) ? document.createElementNS(SVG_NS, type) : document.createElement(type);
  for (const [name, value] of Object.entries(props)) {
    if (name === "children" || value == null) continue;
    if (name === "style") {
      // Les variables CSS (--xxx) exigent setProperty
      for (const [prop, val] of Object.entries(value)) {
        if (prop.startsWith("--")) el.style.setProperty(prop, val);
        else el.style[prop] = val;
      }
    // Le clic est stocké sur le noeud ; un seul écouteur global le déclenche (voir plus bas)
    } else if (name === "onClick") el.__click = value;
    // ref : callback appelé avec l'élément créé
    else if (name === "ref") value(el);
    // keepChildren : le morphing ne touche pas aux enfants (ex. canvas three.js)
    else if (name === "keepChildren") el.__keep = true;
    else if (name.startsWith("aria-")) el.setAttribute(name, String(value));
    // Attribut booléen : true => présent sans valeur, false => absent
    else if (value !== false) el.setAttribute(ATTRIBUTES[name] || name, value === true ? "" : String(value));
  }
  if (key != null) el.__key = String(key);
  append(el, props.children);
  return el;
}

/* ---------------------------------------------------------------------------
 * Morphing : met à jour le DOM existant plutôt que de le remplacer, afin que
 * les noeuds inchangés gardent leurs animations CSS et leur état.
 * ------------------------------------------------------------------------- */

/** Deux noeuds sont "compatibles" s'ils ont même type et même balise. */
function sameNode(a, b) {
  return a.nodeType === b.nodeType && a.nodeName === b.nodeName;
}

/** Aligne le noeud `current` (déjà dans la page) sur le noeud `next` (nouveau rendu). */
function morph(current, next) {
  // Noeud texte : on met à jour seulement si le texte a changé
  if (current.nodeType === 3) {
    if (current.nodeValue !== next.nodeValue) current.nodeValue = next.nodeValue;
    return;
  }
  // Supprime les attributs disparus
  for (const attr of [...current.attributes]) {
    if (!next.hasAttribute(attr.name)) current.removeAttribute(attr.name);
  }
  // Ajoute / met à jour les attributs nouveaux ou modifiés
  for (const attr of next.attributes) {
    if (current.getAttribute(attr.name) !== attr.value) current.setAttribute(attr.name, attr.value);
  }
  current.__click = next.__click; // le gestionnaire de clic est toujours le plus récent
  if (next.__keep) return;
  morphChildren(current, next);
}

/** Aligne les enfants de `current` sur ceux de `next` (en réutilisant par clé ou par position). */
function morphChildren(current, next) {
  const oldKids = [...current.childNodes];
  const newKids = [...next.childNodes];
  // Index des anciens enfants porteurs d'une clé
  const keyed = new Map();
  oldKids.forEach((kid) => {
    if (kid.__key != null) keyed.set(kid.__key, kid);
  });
  // Pour chaque nouvel enfant : on réutilise l'ancien compatible, sinon on prend le nouveau
  const result = newKids.map((kid, index) => {
    const candidate = kid.__key != null ? keyed.get(kid.__key) : oldKids[index];
    if (candidate && candidate.__key === kid.__key && sameNode(candidate, kid)) {
      morph(candidate, kid);
      return candidate;
    }
    return kid;
  });
  // Place les enfants dans le bon ordre
  result.forEach((kid, index) => {
    if (current.childNodes[index] !== kid) current.insertBefore(kid, current.childNodes[index] || null);
  });
  // Retire les enfants en trop
  while (current.childNodes.length > result.length) current.removeChild(current.lastChild);
}

/* ---------------------------------------------------------------------------
 * Rendu + état
 * ------------------------------------------------------------------------- */
let container = null; // élément racine de la page
let view = null;      // fonction qui retourne l'arbre DOM de la page
let slots = [];       // valeurs des useState, dans l'ordre d'appel
let cursor = 0;       // position courante dans `slots` pendant un rendu

/** Re-exécute la vue et applique le résultat sur la page (morphing). */
export function update() {
  cursor = 0; // les useState sont relus depuis le début
  const next = view();
  if (!container.firstChild) container.appendChild(next);
  else morph(container.firstChild, next);
}

/**
 * Démarre l'application.
 * @param {HTMLElement} el   Élément racine (#root)
 * @param {Function} render  Fonction qui retourne la page
 */
export function mount(el, render) {
  container = el;
  view = render;
  update();
}

/**
 * État local (comme React.useState) : retourne [valeur, setValeur].
 * Appeler setValeur relance update(). Les appels doivent garder le même ordre.
 */
export function useState(initial) {
  const index = cursor++;
  if (!(index in slots)) slots[index] = initial;
  return [slots[index], (value) => {
    slots[index] = value;
    update();
  }];
}

// Un seul écouteur de clic pour toute la page (délégation d'évènements) :
// on remonte depuis la cible jusqu'au premier noeud ayant un gestionnaire __click.
document.addEventListener("click", (event) => {
  for (let node = event.target; node && node !== document; node = node.parentNode) {
    if (node.__click) {
      node.__click(event);
      return;
    }
  }
});

/* ---------------------------------------------------------------------------
 * Langue (FR par défaut, EN possible, mémorisée dans localStorage)
 * ------------------------------------------------------------------------- */
let language = localStorage.getItem("xm-language") === "en" ? "en" : "fr";
document.documentElement.lang = language;

/** Langue courante : "fr" ou "en". */
export function getLanguage() {
  return language;
}

/** Change la langue, la mémorise et rafraîchit la page. */
export function setLanguage(value) {
  language = value;
  localStorage.setItem("xm-language", value);
  document.documentElement.lang = value;
  update();
}

/* ---------------------------------------------------------------------------
 * Routes → fichiers HTML (le site est statique : pas de vrai routeur)
 * ------------------------------------------------------------------------- */
// data-root="1" sur <body> = la page est à la racine (index.html), sinon dans html/
const IN_ROOT = document.body.dataset.root === "1";
// Route logique => fichier dans html/
const PAGES = {
  "/accueil": "accueil.html",
  "/portfolio": "portfolio.html",
  "/projets": "projets.html",
  "/projets/liste": "projets-liste.html",
  "/termines": "termines.html",
  "/en-cours": "en-cours.html",
  "/refontes": "refontes.html",
  "/lab": "lab.html"
};

// Route de la page courante, définie par data-route sur <body>
export const route = document.body.dataset.route || "/";

/**
 * Convertit une route logique en URL de fichier relative à la page courante.
 * Ex. "/projets/wip-01/ressources" => "html/projet-ressources.html?id=wip-01"
 */
export function href(to) {
  const [path, hash = ""] = to.split("#");
  const folder = IN_ROOT ? "html/" : "";
  let file;
  // Accueil = l'intro à la racine
  if (path === "/") return (IN_ROOT ? "index.html" : "../index.html") + (hash ? `#${hash}` : "");
  if (PAGES[path]) file = PAGES[path];
  else {
    // Les anciennes URL 3D restent valides ; les ressources ont leur propre page.
    const match = path.match(/^\/projets\/([^/]+)(\/3d|\/ressources)?$/);
    const page = match && (match[2] === "/3d" ? "projet-3d" : match[2] === "/ressources" ? "projet-ressources" : "projet");
    file = match ? `${page}.html?id=${encodeURIComponent(match[1])}` : "404.html";
  }
  return folder + file + (hash ? `#${hash}` : "");
}

/** Navigue vers une route (rechargement de page, comme un vrai lien). */
export function navigate(to) {
  location.href = href(to);
}

/** Composant lien : <Link to="/projets"> devient un <a href="..."> correct. */
export function Link({ to, children, ...rest }) {
  return JSX("a", { ...rest, href: href(to), children });
}

/** true si `path` est la route courante ou l'un de ses parents (menu actif). */
export function isActiveRoute(path) {
  return route === path || route.startsWith(`${path}/`);
}

/* ---------------------------------------------------------------------------
 * Données
 * ------------------------------------------------------------------------- */
/** Charge data/projects.json (source unique de tout le contenu du site). */
export async function loadProjects() {
  const response = await fetch(new URL("../data/projects.json", import.meta.url), { cache: "no-cache" });
  if (!response.ok) throw new Error("Project data unavailable");
  return response.json();
}

/** Convertit un chemin relatif à la racine du site en URL absolue (images, modèles...). */
export const assetUrl = (path) => new URL("../" + path, import.meta.url).href;
