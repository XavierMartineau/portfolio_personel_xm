/* Mini moteur de rendu : remplace React / React Router de Figma Make. */

const SVG_NS = "http://www.w3.org/2000/svg";
const SVG_TAGS = new Set([
  "svg", "defs", "linearGradient", "stop", "path", "circle", "ellipse",
  "polygon", "rect", "g", "text", "filter", "feGaussianBlur", "feMerge", "feMergeNode"
]);
const ATTRIBUTES = { className: "class", stopColor: "stop-color", textAnchor: "text-anchor" };

export const Fragment = Symbol("fragment");

function append(parent, child) {
  if (child == null || child === false || child === true) return;
  if (Array.isArray(child)) {
    child.forEach((item) => append(parent, item));
    return;
  }
  parent.appendChild(child instanceof Node ? child : document.createTextNode(String(child)));
}

export function JSX(type, props = {}, key) {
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
      for (const [prop, val] of Object.entries(value)) {
        if (prop.startsWith("--")) el.style.setProperty(prop, val);
        else el.style[prop] = val;
      }
    } else if (name === "onClick") el.__click = value;
    else if (name === "ref") value(el);
    else if (name === "keepChildren") el.__keep = true;
    else if (name.startsWith("aria-")) el.setAttribute(name, String(value));
    else if (value !== false) el.setAttribute(ATTRIBUTES[name] || name, value === true ? "" : String(value));
  }
  if (key != null) el.__key = String(key);
  append(el, props.children);
  return el;
}

/* Mise à jour du DOM existant (les nœuds inchangés gardent leurs animations). */
function sameNode(a, b) {
  return a.nodeType === b.nodeType && a.nodeName === b.nodeName;
}

function morph(current, next) {
  if (current.nodeType === 3) {
    if (current.nodeValue !== next.nodeValue) current.nodeValue = next.nodeValue;
    return;
  }
  for (const attr of [...current.attributes]) {
    if (!next.hasAttribute(attr.name)) current.removeAttribute(attr.name);
  }
  for (const attr of next.attributes) {
    if (current.getAttribute(attr.name) !== attr.value) current.setAttribute(attr.name, attr.value);
  }
  current.__click = next.__click;
  if (next.__keep) return;
  morphChildren(current, next);
}

function morphChildren(current, next) {
  const oldKids = [...current.childNodes];
  const newKids = [...next.childNodes];
  const keyed = new Map();
  oldKids.forEach((kid) => {
    if (kid.__key != null) keyed.set(kid.__key, kid);
  });
  const result = newKids.map((kid, index) => {
    const candidate = kid.__key != null ? keyed.get(kid.__key) : oldKids[index];
    if (candidate && candidate.__key === kid.__key && sameNode(candidate, kid)) {
      morph(candidate, kid);
      return candidate;
    }
    return kid;
  });
  result.forEach((kid, index) => {
    if (current.childNodes[index] !== kid) current.insertBefore(kid, current.childNodes[index] || null);
  });
  while (current.childNodes.length > result.length) current.removeChild(current.lastChild);
}

/* Rendu + état */
let container = null;
let view = null;
let slots = [];
let cursor = 0;

export function update() {
  cursor = 0;
  const next = view();
  if (!container.firstChild) container.appendChild(next);
  else morph(container.firstChild, next);
}

export function mount(el, render) {
  container = el;
  view = render;
  update();
}

export function useState(initial) {
  const index = cursor++;
  if (!(index in slots)) slots[index] = initial;
  return [slots[index], (value) => {
    slots[index] = value;
    update();
  }];
}

document.addEventListener("click", (event) => {
  for (let node = event.target; node && node !== document; node = node.parentNode) {
    if (node.__click) {
      node.__click(event);
      return;
    }
  }
});

/* Langue */
let language = localStorage.getItem("xm-language") === "en" ? "en" : "fr";
document.documentElement.lang = language;

export function getLanguage() {
  return language;
}

export function setLanguage(value) {
  language = value;
  localStorage.setItem("xm-language", value);
  document.documentElement.lang = value;
  update();
}

/* Routes → fichiers HTML */
const IN_ROOT = document.body.dataset.root === "1";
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

export const route = document.body.dataset.route || "/";

export function href(to) {
  const [path, hash = ""] = to.split("#");
  const folder = IN_ROOT ? "html/" : "";
  let file;
  if (path === "/") return (IN_ROOT ? "index.html" : "../index.html") + (hash ? `#${hash}` : "");
  if (PAGES[path]) file = PAGES[path];
  else {
    const match = path.match(/^\/projets\/([^/]+)(\/3d)?$/);
    file = match ? `${match[2] ? "projet-3d" : "projet"}.html?id=${encodeURIComponent(match[1])}` : "404.html";
  }
  return folder + file + (hash ? `#${hash}` : "");
}

export function navigate(to) {
  location.href = href(to);
}

export function Link({ to, children, ...rest }) {
  return JSX("a", { ...rest, href: href(to), children });
}

export function isActiveRoute(path) {
  return route === path || route.startsWith(`${path}/`);
}

/* Données */
export async function loadProjects() {
  const response = await fetch(new URL("../data/projects.json", import.meta.url));
  if (!response.ok) throw new Error("Project data unavailable");
  return response.json();
}

export const assetUrl = (path) => new URL("../" + path, import.meta.url).href;
