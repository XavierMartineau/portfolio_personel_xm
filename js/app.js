/*
 * ============================================================================
 *  app.js — Application « Portfolio créatif XM » (port JS de Figma Make)
 * ============================================================================
 *  Ce fichier contient TOUTES les pages du site. Chaque page HTML (dossier
 *  html/ + index.html) charge ce même script ; c'est l'attribut data-route du
 *  <body> qui décide quelle page afficher (voir l'objet `pages` en bas).
 *
 *  Organisation du fichier :
 *    1. Imports du mini-runtime (js/runtime.js : JSX, état, routes, langue)
 *    2. `content`  : tous les textes FR / EN (traductions)
 *    3. État global + petits helpers (compteurs, filtres)
 *    4. Icônes SVG et décor animé (logo, flèches, orbite)
 *    5. Pages : intro, accueil, hub projets, portfolio, lab, 404
 *    6. Composants de listes : cartes projet, filtres, pages terminés/en cours/refontes
 *    7. Page détail d'un projet (photo, web viewer iframe, références)
 *    8. Visionneuse 3D (dock : modèle, mode, affichage, zones) -> js/viewer.js
 *    9. Racine (en-tête, navigation, langue) + table des routes
 *   10. Démarrage : chargement de data/projects.json puis rendu
 *
 *  Les données (projets, images, liens) viennent de data/projects.json :
 *  pour ajouter un projet, on modifie le JSON, pas ce fichier.
 *
 *  Syntaxe : `JSX("div", { className, children })` remplace le JSX de React.
 *  Les enfants sont donnés dans `children` (tableau, texte ou noeud).
 * ============================================================================
 */

// --- 1. Imports du mini-runtime ----------------------------------------------
import {
  Fragment,
  JSX,
  Link,
  assetUrl,
  href,
  getLanguage,
  isActiveRoute,
  loadProjects,
  mount,
  navigate,
  route,
  setLanguage,
  update,
  useState,
} from "./runtime.js";

// --- 2. Textes (traductions) --------------------------------------------------
// content[langue][clé] : on lit toujours via `t = content[getLanguage()]`.
// Pour changer un texte du site, c'est ici. Les clés FR et EN sont identiques.
var content = {
  fr: {
    nav: [
      "Accueil",
      "Portfolio",
      "Tous les projets",
      "Terminés",
      "En cours",
      "Refontes",
      "Lab",
    ],
    copy: "Copier XM",
    copied: "Copié",
    introKicker: "Signal personnel initialisé",
    introTitle: "Bienvenue dans l’univers XM",
    introText:
      "Un espace créatif privé, imaginé par Xavier et partagé avec ses amis.",
    introEnter: "Accéder à l’accueil",
    notFoundKicker: "Signal introuvable",
    notFoundTitle: "Hors orbite",
    notFoundText:
      "Cette fréquence ne mène à aucun espace XM. Le signal a peut-être dérivé ou la route n’existe plus.",
    notFoundHome: "Retour à l’accueil",
    notFoundPortfolio: "Voir le portfolio",
    private: "Espace personnel · Cercle privé",
    heroTitle: "Univers",
    heroAccent: "XM",
    heroText:
      "Un espace créatif personnel, conçu comme un signal partagé entre amis. Ici, les idées attendent leur moment pour prendre forme.",
    enter: "Entrer dans l’univers",
    online: "Signal XM actif",
    shortcuts: "Accès rapides",
    done: "Terminés",
    doneSingle: "Terminé",
    wip: "En cours",
    abandoned: "Possibilités de refonte",
    abandonedSingle: "À refondre",
    lab: "Lab",
    doneHint: "Créations finalisées",
    wipHint: "Idées en mouvement",
    abandonedHint: "Idées à réimaginer",
    labHint: "Expériences libres",
    allProjectsKicker: "Vue d’ensemble",
    allProjectsTitle: "Tous les projets",
    allProjectsText:
      "Tous les emplacements XM réunis dans un même espace, entre archives futures et signaux en construction.",
    allProjectsHint: "Vue globale des slots",
    portfolioKicker: "Portail créatif",
    portfolioTitle: "Portfolio XM",
    portfolioText:
      "Un point d’entrée personnel vers tous les espaces créatifs, les idées actives et les archives futures.",
    portfolioExplore: "Explorer la catégorie",
    allSlotsTitle: "Tous les emplacements",
    allSlotsText:
      "Afficher les douze slots réunis dans une seule vue filtrable.",
    portfolioPersonal: "Portfolio personnel",
    portfolioPersonalText:
      "L’univers créatif XM partagé avec mon cercle d’amis.",
    portfolioProfessional: "Portfolio professionnel",
    portfolioProfessionalText:
      "Un espace séparé destiné à mes réalisations professionnelles.",
    comingSoon: "Bientôt disponible",
    mode: "Mode",
    personal: "Personnel",
    access: "Accès",
    friends: "Privé",
    state: "État",
    open: "Ouvert",
    theme: "Filtrer par thème",
    all: "Tous",
    games: "Jeux",
    doneKicker: "Archives personnelles",
    doneTitle: "Projets terminés",
    doneText:
      "Quatre emplacements silencieux, prêts à conserver les futures créations une fois leur signal stabilisé.",
    wipKicker: "Fréquences actives",
    wipTitle: "En cours",
    wipText:
      "Quatre espaces évolutifs pour accueillir les idées encore en construction.",
    abandonedKicker: "Idées à réimaginer",
    abandonedTitle: "Possibilités de refonte",
    abandonedText:
      "Quatre espaces rouges pour les concepts qui méritent une nouvelle direction, une reconstruction ou une seconde vie.",
    labKicker: "Secteur expérimental",
    labTitle: "XM Lab",
    labText:
      "Une zone libre pour les fragments, tests visuels et curiosités qui ne demandent aucune catégorie.",
    available: "Slot disponible",
    reserved: "Prêt à être activé",
    progress: "Progression",
    learnMore: "En savoir plus",
    references: "Références",
    viewer3d: "3D Web Viewer",
    selected: "Sélectionné",
    chooseStatus: "Choisir les projets",
    backProjects: "Retour aux projets",
    projectContent: "Contenu du projet",
    projectEmptyTitle: "Cet espace attend son projet",
    projectEmptyText:
      "La structure est prête. Les images, textes et détails pourront être ajoutés plus tard dans le fichier JSON.",
    projectTheme: "Thème",
    projectStatus: "Statut",
    experiment: "Expérience à venir",
    footer: "Tous droits réservés — Xavier Martineau — 2026",
    empty: "Aucun slot dans ce filtre",
  },
  en: {
    nav: [
      "Home",
      "Portfolio",
      "All projects",
      "Completed",
      "In progress",
      "Redesigns",
      "Lab",
    ],
    copy: "Copy XM",
    copied: "Copied",
    introKicker: "Personal signal initialized",
    introTitle: "Welcome to the XM universe",
    introText:
      "A private creative space, imagined by Xavier and shared with friends.",
    introEnter: "Go to home",
    notFoundKicker: "Signal not found",
    notFoundTitle: "Out of orbit",
    notFoundText:
      "This frequency does not lead to any XM space. The signal may have drifted or the route no longer exists.",
    notFoundHome: "Back to home",
    notFoundPortfolio: "View portfolio",
    private: "Personal space · Private circle",
    heroTitle: "XM",
    heroAccent: "Universe",
    heroText:
      "A personal creative space, designed as a signal shared among friends. Here, ideas wait for their moment to take shape.",
    enter: "Enter the universe",
    online: "XM signal active",
    shortcuts: "Quick access",
    done: "Completed",
    doneSingle: "Completed",
    wip: "In progress",
    abandoned: "Redesign opportunities",
    abandonedSingle: "To redesign",
    lab: "Lab",
    doneHint: "Finished creations",
    wipHint: "Ideas in motion",
    abandonedHint: "Ideas to reimagine",
    labHint: "Open experiments",
    allProjectsKicker: "Global overview",
    allProjectsTitle: "All projects",
    allProjectsText:
      "Every XM slot gathered in one place, between future archives and signals still under construction.",
    allProjectsHint: "Global slots overview",
    portfolioKicker: "Creative portal",
    portfolioTitle: "XM Portfolio",
    portfolioText:
      "A personal entry point to every creative space, active idea and future archive.",
    portfolioExplore: "Explore category",
    allSlotsTitle: "All slots",
    allSlotsText: "Display all twelve slots in one filterable view.",
    portfolioPersonal: "Personal portfolio",
    portfolioPersonalText:
      "The XM creative universe shared with my circle of friends.",
    portfolioProfessional: "Professional portfolio",
    portfolioProfessionalText:
      "A separate space intended for my professional work.",
    comingSoon: "Coming soon",
    mode: "Mode",
    personal: "Personal",
    access: "Access",
    friends: "Friends",
    state: "State",
    open: "Open",
    theme: "Filter by theme",
    all: "All",
    games: "Games",
    doneKicker: "Personal archives",
    doneTitle: "Completed projects",
    doneText:
      "Four quiet spaces, ready to hold future creations once their signal has stabilized.",
    wipKicker: "Active frequencies",
    wipTitle: "In progress",
    wipText:
      "Four evolving spaces ready to welcome ideas still under construction.",
    abandonedKicker: "Ideas to reimagine",
    abandonedTitle: "Redesign opportunities",
    abandonedText:
      "Four red spaces for concepts that deserve a new direction, a rebuild or a second life.",
    labKicker: "Experimental sector",
    labTitle: "XM Lab",
    labText:
      "An open zone for fragments, visual tests and curiosities that need no category.",
    available: "Slot available",
    reserved: "Ready to activate",
    progress: "Progress",
    learnMore: "Learn more",
    references: "References",
    viewer3d: "3D Web Viewer",
    selected: "Selected",
    chooseStatus: "Choose projects",
    backProjects: "Back to projects",
    projectContent: "Project content",
    projectEmptyTitle: "This space is waiting for its project",
    projectEmptyText:
      "The structure is ready. Images, copy and details can be added later in the JSON file.",
    projectTheme: "Theme",
    projectStatus: "Status",
    experiment: "Experiment to come",
    footer: "All rights reserved — Xavier Martineau — 2026",
    empty: "No slots in this filter",
  },
};

// --- 3. État global et helpers --------------------------------------------------
// Routes du menu principal, dans l'ordre d'affichage (même ordre que content.fr.nav)
var paths = [
  "/accueil",
  "/portfolio",
  "/projets",
  "/termines",
  "/en-cours",
  "/refontes",
  "/lab",
];
// Couleur d'accent de chaque entrée du menu (classe CSS `is-<ton>`)
var navTones = ["blue", "blue", "blue", "green", "orange", "red", "violet"];
// Liste des projets, remplie au démarrage depuis data/projects.json
var projects = [];
// true pendant 1,6 s après un clic sur « Copier XM » (affiche « Copié »)
var copied = false;
// Compatibilité avec le code issu du build Figma (ne pas supprimer)
var import_jsx_dev_runtime = { Fragment };

/** Formate un nombre sur 2 chiffres : 3 -> "03". */
const pad = (value) => String(value).padStart(2, "0");
/** Nombre de projets d'un statut ("done" | "wip" | "abandoned"), ou total si aucun statut. */
const count = (status) =>
  pad(
    status
      ? projects.filter((project) => project.status === status).length
      : projects.length,
  );
/** Contexte de langue passé aux pages : langue, setter et textes traduits. */
const outletContext = () => {
  const language = getLanguage();
  return { language, setLanguage, t: content[language] };
};
/** Projets filtrés par statut. */
const statusProjects = (status) =>
  projects.filter((project) => project.status === status);

// --- 4. Icônes et décor SVG ------------------------------------------------------
/** Logo « XM » animé du header (cadre, lettres, axe ; animations dans css/svg-animations.css). */
function XMLogo() {
  return JSX("svg", {
    className: "xm-logo-mark",
    viewBox: "0 0 44 44",
    "aria-hidden": "true",
    children: [
      JSX("defs", {
        children: JSX("linearGradient", {
          id: "xm-logo-gradient",
          x1: "0",
          y1: "0",
          x2: "1",
          y2: "1",
          children: [
            JSX("stop", {
              offset: "0",
              stopColor: "#38bdf8",
            }),
            JSX("stop", {
              offset: ".52",
              stopColor: "#6366f1",
            }),
            JSX("stop", {
              offset: "1",
              stopColor: "#a855f7",
            }),
          ],
        }),
      }),
      JSX("path", {
        className: "xm-logo-frame",
        d: "M22 2 40 12v20L22 42 4 32V12L22 2Z",
      }),
      JSX("path", {
        className: "xm-logo-type",
        d: "M11 14h5l6 7 6-7h5v16h-4V20l-7 8-7-8v10h-4V14Z",
      }),
      JSX("path", {
        className: "xm-logo-axis",
        d: "M22 2v40M4 12l36 20M40 12 4 32",
      }),
    ],
  });
}

/** Petite flèche → utilisée dans les boutons et les cartes. */
function ArrowIcon() {
  return JSX("svg", {
    viewBox: "0 0 20 20",
    "aria-hidden": "true",
    children: JSX("path", { d: "M3 10h13M11 5l5 5-5 5" }),
  });
}

/** Icône « copier » du bouton Copier XM dans le header. */
function CopyIcon() {
  return JSX("svg", {
    viewBox: "0 0 20 20",
    "aria-hidden": "true",
    children: [
      JSX("rect", {
        x: "7",
        y: "3",
        width: "9",
        height: "11",
        rx: "1.5",
      }),
      JSX("path", {
        d: "M13 14v1a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h1",
      }),
    ],
  });
}

/** Décor SVG central (orbites, anneaux, points) de la page d'introduction et de l'accueil. */
function OrbitCore() {
  return JSX("div", {
    className: "xm-orbital",
    "aria-hidden": "true",
    children: [
      JSX("div", { className: "xm-orbital-grid" }),
      JSX("div", { className: "xm-orbital-halo" }),
      JSX("div", { className: "xm-orbital-sweep" }),
      JSX("svg", {
        viewBox: "0 0 620 620",
        children: [
          JSX("defs", {
            children: [
              JSX("linearGradient", {
                id: "xm-orbit-gradient",
                x1: "0",
                y1: "0",
                x2: "1",
                y2: "1",
                children: [
                  JSX("stop", {
                    offset: "0",
                    stopColor: "#38bdf8",
                  }),
                  JSX("stop", {
                    offset: ".5",
                    stopColor: "#6366f1",
                  }),
                  JSX("stop", {
                    offset: "1",
                    stopColor: "#a855f7",
                  }),
                ],
              }),
              JSX("filter", {
                id: "xm-orbit-glow",
                children: [
                  JSX("feGaussianBlur", {
                    stdDeviation: "7",
                    result: "b",
                  }),
                  JSX("feMerge", {
                    children: [
                      JSX("feMergeNode", { in: "b" }),
                      JSX("feMergeNode", { in: "SourceGraphic" }),
                    ],
                  }),
                ],
              }),
            ],
          }),
          JSX("g", {
            className: "xm-axis",
            children: [
              JSX("path", { d: "M310 20v580M20 310h580" }),
              JSX("path", { d: "M105 105 515 515M515 105 105 515" }),
            ],
          }),
          JSX("circle", {
            className: "xm-ring xm-ring-1",
            cx: "310",
            cy: "310",
            r: "253",
          }),
          JSX("polygon", {
            className: "xm-ring xm-ring-2",
            points: "310,68 520,189 520,431 310,552 100,431 100,189",
          }),
          JSX("ellipse", {
            className: "xm-ring xm-ring-3",
            cx: "310",
            cy: "310",
            rx: "238",
            ry: "112",
          }),
          JSX("ellipse", {
            className: "xm-ring xm-ring-4",
            cx: "310",
            cy: "310",
            rx: "105",
            ry: "244",
          }),
          JSX("circle", {
            className: "xm-ring xm-ring-5",
            cx: "310",
            cy: "310",
            r: "174",
          }),
          JSX("g", {
            className: "xm-ticks",
            children: Array.from({ length: 24 }).map((_, index) =>
              JSX(
                "path",
                {
                  d: "M310 45v12",
                  transform: `rotate(${index * 15} 310 310)`,
                },
                index,
              ),
            ),
          }),
          JSX("circle", {
            className: "xm-node xm-node-1",
            cx: "563",
            cy: "310",
            r: "5",
          }),
          JSX("circle", {
            className: "xm-node xm-node-2",
            cx: "190",
            cy: "97",
            r: "4",
          }),
          JSX("circle", {
            className: "xm-node xm-node-3",
            cx: "352",
            cy: "481",
            r: "3",
          }),
          JSX("circle", {
            className: "xm-core-pulse",
            cx: "310",
            cy: "310",
            r: "100",
          }),
          JSX("circle", {
            className: "xm-core-glass",
            cx: "310",
            cy: "310",
            r: "82",
          }),
          JSX("circle", {
            className: "xm-core-line",
            cx: "310",
            cy: "310",
            r: "64",
          }),
          JSX("text", {
            x: "310",
            y: "328",
            textAnchor: "middle",
            children: "XM",
          }),
        ],
      }),
      JSX("span", {
        className: "xm-coordinate is-a",
        children: "X 48.856 / Y 02.352",
      }),
      JSX("span", {
        className: "xm-coordinate is-b",
        children: "ORBIT_07 · SYNC",
      }),
      JSX("span", {
        className: "xm-coordinate is-c",
        children: "SIGNAL / ∞",
      }),
      JSX("span", {
        className: "xm-orbit-readout is-left",
        children: [JSX("i", {}), "CORE / XM"],
      }),
      JSX("span", {
        className: "xm-orbit-readout is-right",
        children: ["LINK / FRIENDS", JSX("i", {})],
      }),
    ],
  });
}

// --- 5. Pages principales ---------------------------------------------------------
/** Page d'intro (index.html, route "/") : message de bienvenue, Entrée = aller aux projets. */
function IntroPage() {
  const { language, setLanguage, t } = outletContext();
  const bootLines =
    language === "fr"
      ? [
          ["01", "Initialisation du noyau XM", "OK"],
          ["02", "Connexion au signal personnel", "OK"],
          ["03", "Vérification du cercle privé", "OK"],
          ["04", "Chargement de l’univers créatif", "PRÊT"],
        ]
      : [
          ["01", "Initializing XM core", "OK"],
          ["02", "Connecting personal signal", "OK"],
          ["03", "Verifying private circle", "OK"],
          ["04", "Loading creative universe", "READY"],
        ];
  return JSX("section", {
    className: "xm-terminal-intro",
    children: [
      JSX("div", {
        className: "xm-terminal-noise",
        "aria-hidden": "true",
      }),
      JSX("header", {
        className: "xm-terminal-top",
        children: [
          JSX("div", {
            className: "xm-terminal-brand",
            children: [
              JSX(XMLogo, {}),
              JSX("div", {
                children: [
                  JSX("strong", { children: "XM_SYSTEM" }),
                  JSX("span", { children: "PERSONAL UNIVERSE / 2026" }),
                ],
              }),
            ],
          }),
          JSX("div", {
            className: "xm-terminal-top-actions",
            children: [
              JSX("span", {
                className: "xm-terminal-connection",
                children: [JSX("i", {}), "SIGNAL ONLINE"],
              }),
              JSX("div", {
                className: "xm-language",
                "aria-label": "Choisir la langue",
                children: ["fr", "en"].map((lang) =>
                  JSX(
                    "button",
                    {
                      type: "button",
                      className: language === lang ? "is-active" : "",
                      onClick: () => setLanguage(lang),
                      "aria-pressed": language === lang,
                      children: lang.toUpperCase(),
                    },
                    lang,
                  ),
                ),
              }),
            ],
          }),
        ],
      }),
      JSX("main", {
        className: "xm-terminal-window",
        children: [
          JSX("div", {
            className: "xm-terminal-window-bar",
            children: [
              JSX("div", {
                className: "xm-terminal-dots",
                children: [JSX("i", {}), JSX("i", {}), JSX("i", {})],
              }),
              JSX("span", { children: "xm://personal-universe/entry" }),
              JSX("span", { children: "SECURE_SESSION" }),
            ],
          }),
          JSX("div", {
            className: "xm-terminal-body",
            children: [
              JSX("aside", {
                className: "xm-terminal-boot",
                children: [
                  JSX("div", {
                    className: "xm-terminal-panel-title",
                    children: [
                      JSX("span", { children: "BOOT_SEQUENCE" }),
                      JSX("b", { children: "00—04" }),
                    ],
                  }),
                  JSX("div", {
                    className: "xm-terminal-boot-lines",
                    children: bootLines.map(([number, label, state], index) =>
                      JSX(
                        "div",
                        {
                          style: { "--line-index": index },
                          children: [
                            JSX("span", { children: number }),
                            JSX("p", { children: label }),
                            JSX("strong", { children: state }),
                          ],
                        },
                        number,
                      ),
                    ),
                  }),
                  JSX("div", {
                    className: "xm-terminal-load",
                    children: [
                      JSX("div", {
                        children: [
                          JSX("span", { children: "LOAD" }),
                          JSX("strong", { children: "100%" }),
                        ],
                      }),
                      JSX("i", { children: JSX("span", {}) }),
                    ],
                  }),
                  JSX("div", {
                    className: "xm-terminal-specs",
                    children: [
                      JSX("span", {
                        children: ["LANG / ", language.toUpperCase()],
                      }),
                      JSX("span", { children: "ACCESS / FRIENDS" }),
                      JSX("span", { children: "CORE / STABLE" }),
                    ],
                  }),
                ],
              }),
              JSX("div", {
                className: "xm-terminal-content",
                children: [
                  JSX("div", {
                    className: "xm-terminal-command",
                    children: [
                      JSX("span", { children: "xm@universe:~$" }),
                      JSX("strong", { children: "./launch_portfolio" }),
                      JSX("i", {}),
                    ],
                  }),
                  JSX("span", {
                    className: "xm-terminal-kicker",
                    children: t.introKicker,
                  }),
                  JSX("h1", {
                    children:
                      language === "fr"
                        ? JSX(import_jsx_dev_runtime.Fragment, {
                            children: [
                              "UNIVERS",
                              JSX("strong", { children: "PERSONNEL_XM" }),
                            ],
                          })
                        : JSX(import_jsx_dev_runtime.Fragment, {
                            children: [
                              "PERSONAL",
                              JSX("strong", { children: "UNIVERSE_XM" }),
                            ],
                          }),
                  }),
                  JSX("p", { children: t.introText }),
                  JSX(Link, {
                    className: "xm-terminal-enter",
                    to: "/accueil",
                    children: [
                      JSX("span", { children: ">" }),
                      JSX("strong", { children: t.introEnter }),
                      JSX("i", {}),
                    ],
                  }),
                  JSX("div", {
                    className: "xm-terminal-shortcuts",
                    children: [
                      JSX("span", {
                        children: [
                          "[ENTER] ",
                          language === "fr" ? "OUVRIR" : "OPEN",
                        ],
                      }),
                      JSX("span", { children: "[FR/EN] LANGUAGE" }),
                      JSX("span", { children: "[ESC] STANDBY" }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      JSX("footer", {
        className: "xm-terminal-footer",
        children: [
          JSX("span", { children: "XM_OS v2.6.0" }),
          JSX("div", {
            children: [
              JSX("i", {}),
              JSX("span", { children: "PRIVATE CONNECTION ESTABLISHED" }),
            ],
          }),
          JSX("span", { children: "SESSION / 00" }),
        ],
      }),
    ],
  });
}

/** Page « Accueil » : titre héro, décor orbital et accès aux sections. */
function HomePage() {
  const { language, t } = outletContext();
  const shortcuts = [
    {
      path: "/projets",
      number: "01",
      title: t.allProjectsTitle,
      hint: t.allProjectsHint,
      color: "teal",
    },
    {
      path: "/termines",
      number: "02",
      title: t.done,
      hint: t.doneHint,
      color: "green",
    },
    {
      path: "/en-cours",
      number: "03",
      title: t.wip,
      hint: t.wipHint,
      color: "orange",
    },
    {
      path: "/refontes",
      number: "04",
      title: t.abandoned,
      hint: t.abandonedHint,
      color: "red",
    },
    {
      path: "/lab",
      number: "05",
      title: t.lab,
      hint: t.labHint,
      color: "cyan",
    },
  ];
  return JSX("section", {
    id: "xm-hero",
    className: "xm-home",
    children: [
      JSX("div", {
        className: "xm-home-main",
        children: [
          JSX("div", {
            className: "xm-hero-copy",
            children: [
              JSX("div", {
                className: "xm-eyebrow",
                children: [JSX("i", {}), t.private],
              }),
              JSX("h1", {
                children: [
                  t.heroTitle,
                  JSX("span", { children: t.heroAccent }),
                ],
              }),
              JSX("p", { children: t.heroText }),
              JSX("div", {
                className: "xm-hero-stats",
                children: [
                  JSX("span", {
                    children: [
                      JSX("small", { children: t.mode }),
                      JSX("strong", { children: t.personal }),
                    ],
                  }),
                  JSX("span", {
                    children: [
                      JSX("small", { children: t.access }),
                      JSX("strong", { children: t.friends }),
                    ],
                  }),
                  JSX("span", {
                    children: [
                      JSX("small", { children: t.state }),
                      JSX("strong", { children: [JSX("i", {}), t.open] }),
                    ],
                  }),
                ],
              }),
              JSX("div", {
                className: "xm-hero-meta",
                children: [
                  JSX(Link, {
                    className: "xm-primary-btn",
                    to: "/termines",
                    children: [t.enter, JSX(ArrowIcon, {})],
                  }),
                  JSX("span", {
                    className: "xm-signal",
                    children: [JSX("i", {}), t.online],
                  }),
                ],
              }),
            ],
          }),
          JSX(OrbitCore, {}),
        ],
      }),
      JSX("div", {
        className: "xm-shortcuts",
        children: [
          JSX("div", {
            className: "xm-shortcuts-label",
            children: [JSX("span", { children: "00" }), t.shortcuts],
          }),
          shortcuts.map((item) =>
            JSX(
              Link,
              {
                className: `xm-shortcut is-${item.color}`,
                to: item.path,
                children: [
                  JSX("span", {
                    className: "xm-shortcut-number",
                    children: item.number,
                  }),
                  JSX("div", {
                    children: [
                      JSX("strong", { children: item.title }),
                      JSX("small", { children: item.hint }),
                    ],
                  }),
                  JSX(ArrowIcon, {}),
                ],
              },
              item.path,
            ),
          ),
        ],
      }),
      JSX("span", {
        className: "xm-home-lang",
        children: [language.toUpperCase(), " / XM.26"],
      }),
    ],
  });
}

/**
 * Barre de filtres par thème (tous / jeux / web ...).
 * @param {string} active   Thème actuellement sélectionné
 * @param {Function} onChange Callback(theme) au clic
 * @param {Object} t        Textes traduits
 */
function ThemeFilters({ active, onChange, t }) {
  const filters = [
    ["all", t.all],
    ["web", "Web"],
    ["3d", "3D"],
    ["games", t.games],
  ];
  return JSX("div", {
    className: "xm-filter-panel",
    children: [
      JSX("span", { children: t.theme }),
      JSX("div", {
        className: "xm-filter-options",
        children: filters.map(([value, label]) =>
          JSX(
            "button",
            {
              type: "button",
              className: active === value ? "is-active" : "",
              onClick: () => onChange(value),
              children: [JSX("i", {}), label],
            },
            value,
          ),
        ),
      }),
    ],
  });
}

/** Hub « Projets » : trois grandes portes (Terminés / En cours / Refontes) avec compteurs et orbites animées. */
function ProjectHubPage() {
  const { t } = outletContext();
  const gateways = [
    {
      path: "/projets/liste",
      number: "01",
      title: t.allSlotsTitle,
      text: t.allSlotsText,
      tone: "blue",
      meta: `${count()} SLOTS`,
    },
    {
      path: "/termines",
      number: "02",
      title: t.doneTitle,
      text: t.doneText,
      tone: "green",
      meta: `${count("done")} COMPLETE`,
    },
    {
      path: "/en-cours",
      number: "03",
      title: t.wipTitle,
      text: t.wipText,
      tone: "orange",
      meta: `${count("wip")} ACTIVE`,
    },
    {
      path: "/refontes",
      number: "04",
      title: t.abandonedTitle,
      text: t.abandonedText,
      tone: "red",
      meta: `${count("abandoned")} REDESIGN`,
    },
  ];
  return JSX("section", {
    id: "xm-project-hub",
    className: "xm-page xm-portfolio-page",
    children: [
      JSX("div", {
        className: "xm-page-rail",
        "aria-hidden": "true",
        children: [
          JSX("span", { children: "XM / PROJECT HUB" }),
          JSX("i", {}),
          JSX("b", { children: "02" }),
        ],
      }),
      JSX("header", {
        className: "xm-page-heading",
        children: [
          JSX("div", {
            children: [
              JSX("span", {
                className: "xm-section-kicker",
                children: t.allProjectsKicker,
              }),
              JSX("h1", { children: t.allProjectsTitle }),
            ],
          }),
          JSX("p", { children: t.allProjectsText }),
          JSX("span", {
            className: "xm-section-count",
            children: "04 SECTORS / XM",
          }),
        ],
      }),
      JSX("div", {
        className: "xm-portfolio-grid",
        children: gateways.map((gateway) =>
          JSX(
            Link,
            {
              to: gateway.path,
              className: `xm-portfolio-gateway is-${gateway.tone}`,
              children: [
                JSX("div", {
                  className: "xm-portfolio-gateway-top",
                  children: [
                    JSX("span", { children: gateway.number }),
                    JSX("b", { children: gateway.meta }),
                    JSX("i", {}),
                  ],
                }),
                JSX("div", {
                  children: [
                    JSX("h2", { children: gateway.title }),
                    JSX("p", { children: gateway.text }),
                  ],
                }),
                JSX("div", {
                  className: "xm-portfolio-gateway-action",
                  children: [
                    JSX("span", { children: t.portfolioExplore }),
                    JSX(ArrowIcon, {}),
                  ],
                }),
                JSX("svg", {
                  className: "xm-gateway-orbit",
                  viewBox: "0 0 200 200",
                  "aria-hidden": "true",
                  children: [
                    JSX("circle", {
                      className: "xm-orbit-ring",
                      cx: "100",
                      cy: "100",
                      r: "88",
                    }),
                    JSX("circle", {
                      className: "xm-orbit-ring is-inner",
                      cx: "100",
                      cy: "100",
                      r: "58",
                    }),
                    JSX("g", {
                      className: "xm-orbit-spin",
                      children: [
                        JSX("path", {
                          className: "xm-orbit-arc",
                          d: "M100 12a88 88 0 0 1 76 44",
                        }),
                        JSX("circle", {
                          className: "xm-orbit-dot",
                          cx: "100",
                          cy: "12",
                          r: "5",
                        }),
                      ],
                    }),
                    JSX("g", {
                      className: "xm-orbit-spin is-reverse",
                      children: [
                        JSX("path", {
                          className: "xm-orbit-arc",
                          d: "M100 42a58 58 0 0 0-50 29",
                        }),
                        JSX("circle", {
                          className: "xm-orbit-dot",
                          cx: "100",
                          cy: "42",
                          r: "3.5",
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            },
            gateway.path,
          ),
        ),
      }),
    ],
  });
}

/** Page « Portfolio » : présentation et lien vers le portfolio professionnel (GitHub Pages). */
function PortfolioPage() {
  const { t } = outletContext();
  return JSX("section", {
    id: "xm-portfolio",
    className: "xm-page xm-portfolio-choice-page",
    children: [
      JSX("div", {
        className: "xm-page-rail",
        "aria-hidden": "true",
        children: [
          JSX("span", { children: "XM / PORTFOLIO" }),
          JSX("i", {}),
          JSX("b", { children: "02" }),
        ],
      }),
      JSX("header", {
        className: "xm-page-heading",
        children: [
          JSX("div", {
            children: [
              JSX("span", {
                className: "xm-section-kicker",
                children: t.portfolioKicker,
              }),
              JSX("h1", { children: t.portfolioTitle }),
            ],
          }),
          JSX("p", { children: t.portfolioText }),
          JSX("span", {
            className: "xm-section-count",
            children: "02 PORTFOLIOS / XM",
          }),
        ],
      }),
      JSX("div", {
        className: "xm-portfolio-choice-grid",
        children: [
          JSX(Link, {
            className: "xm-portfolio-choice is-personal",
            to: "/projets",
            children: [
              JSX("span", { children: "01 / XM" }),
              JSX("div", {
                children: [
                  JSX("small", { children: "PERSONAL" }),
                  JSX("h2", { children: t.portfolioPersonal }),
                  JSX("p", { children: t.portfolioPersonalText }),
                ],
              }),
              JSX("strong", {
                children: [t.portfolioExplore, JSX(ArrowIcon, {})],
              }),
            ],
          }),
          JSX("a", {
            className: "xm-portfolio-choice is-professional",
            href: "https://xaviermartineau.github.io/portfolio-xavier-martineau/",
            target: "_blank",
            rel: "noreferrer",
            children: [
              JSX("span", { children: "02 / PRO" }),
              JSX("div", {
                children: [
                  JSX("small", { children: "PROFESSIONAL" }),
                  JSX("h2", { children: t.portfolioProfessional }),
                  JSX("p", { children: t.portfolioProfessionalText }),
                ],
              }),
              JSX("strong", {
                children: [t.portfolioExplore, JSX(ArrowIcon, {})],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

/** Page « Lab » : zone d'expérimentation avec emplacements réservés. */
function LabPage() {
  const { t } = outletContext();
  return JSX("div", {
    className: "xm-lab-page",
    children: [
      JSX("section", {
        id: "xm-lab",
        className: "xm-page",
        children: [
          JSX("div", {
            className: "xm-page-rail",
            "aria-hidden": "true",
            children: [
              JSX("span", { children: "XM / EXPERIMENT" }),
              JSX("i", {}),
              JSX("b", { children: "04" }),
            ],
          }),
          JSX("header", {
            className: "xm-page-heading xm-lab-heading",
            children: [
              JSX("div", {
                children: [
                  JSX("span", {
                    className: "xm-section-kicker",
                    children: t.labKicker,
                  }),
                  JSX("h1", { children: t.labTitle }),
                ],
              }),
              JSX("p", { children: t.labText }),
              JSX("span", {
                className: "xm-section-count",
                children: "OPEN FIELD / XM",
              }),
            ],
          }),
          JSX("div", {
            className: "xm-lab-grid",
            children: Array.from({ length: 6 }).map((_, index) =>
              JSX(
                "article",
                {
                  className: "xm-lab-slot",
                  children: [
                    JSX("div", {
                      className: "xm-lab-slot-top",
                      children: [
                        JSX("span", { children: ["LAB / 0", index + 1] }),
                        JSX("i", {}),
                      ],
                    }),
                    JSX("div", {
                      className: "xm-lab-symbol",
                      children: JSX("span", { children: "+" }),
                    }),
                    JSX("p", { children: t.experiment }),
                  ],
                },
                index,
              ),
            ),
          }),
        ],
      }),
      JSX("footer", {
        className: "xm-footer",
        children: JSX("p", { children: t.footer }),
      }),
    ],
  });
}

/** Page 404 (« Hors orbite ») : route inconnue, boutons retour accueil / portfolio. */
function NotFound() {
  const { t } = outletContext();
  return JSX("section", {
    className: "xm-not-found",
    children: [
      JSX("div", {
        className: "xm-404-visual",
        "aria-hidden": "true",
        children: [
          JSX("span", { className: "xm-404-ring is-outer" }),
          JSX("span", { className: "xm-404-ring is-middle" }),
          JSX("span", { className: "xm-404-ring is-inner" }),
          JSX("span", { className: "xm-404-path" }),
          JSX("i", { className: "xm-404-node is-a" }),
          JSX("i", { className: "xm-404-node is-b" }),
          JSX("strong", { children: "404" }),
        ],
      }),
      JSX("div", {
        className: "xm-404-copy",
        children: [
          JSX("span", {
            className: "xm-section-kicker",
            children: t.notFoundKicker,
          }),
          JSX("h1", { children: t.notFoundTitle }),
          JSX("p", { children: t.notFoundText }),
          JSX("div", {
            className: "xm-404-actions",
            children: [
              JSX(Link, {
                className: "xm-primary-btn",
                to: "/accueil",
                children: [t.notFoundHome, JSX(ArrowIcon, {})],
              }),
              JSX(Link, {
                className: "xm-404-secondary",
                to: "/portfolio",
                children: t.notFoundPortfolio,
              }),
            ],
          }),
        ],
      }),
      JSX("div", {
        className: "xm-404-code",
        "aria-hidden": "true",
        children: [
          JSX("span", { children: "ERR_XM_404" }),
          JSX("i", {}),
          JSX("span", { children: "ROUTE / NULL" }),
        ],
      }),
    ],
  });
}

// --- 6. Composants de listes de projets ----------------------------------------------
/** Rail vertical décoratif à côté du titre de page (libellé + numéro de section). */
function PageRail({ label, number }) {
  return JSX("div", {
    className: "xm-page-rail",
    "aria-hidden": "true",
    children: [
      JSX("span", { children: label }),
      JSX("i", {}),
      JSX("b", { children: number }),
    ],
  });
}

/**
 * En-tête de page : sur-titre (kicker), titre, texte et compteur total.
 * @param {string} className Classe CSS (par défaut xm-page-heading)
 */
function PageHeading({
  kicker,
  title,
  text,
  total,
  className = "xm-page-heading",
}) {
  return JSX("header", {
    className,
    children: [
      JSX("div", {
        children: [
          JSX("span", { className: "xm-section-kicker", children: kicker }),
          JSX("h1", { children: title }),
        ],
      }),
      JSX("p", { children: text }),
      JSX("span", { className: "xm-section-count", children: total }),
    ],
  });
}

/**
 * Carte d'un projet : statut, photo (ou emplacement vide), titre, thème,
 * progression et actions (détail, web viewer, 3D).
 * @param {Object} project  Entrée de data/projects.json
 * @param {number} index    Position (affichée « XM / 0N »)
 * @param {Object} t        Textes traduits
 * @param {string} language "fr" | "en"
 */
function ProjectSlot({ project, index, t, language }) {
  const { status, theme, progress } = project;
  const themeLabel = theme === "games" ? t.games : theme.toUpperCase();
  return JSX("article", {
    className: `xm-card-slot is-${status}`,
    children: [
      JSX("div", { className: "xm-card-specular" }),
      JSX("div", {
        className: "xm-card-top",
        children: [
          JSX("span", {
            className: "xm-card-index",
            children: ["XM / 0", index + 1],
          }),
          JSX("span", {
            className: `xm-status-pill is-${status}`,
            children: [
              JSX("i", {}),
              status === "done"
                ? t.doneSingle
                : status === "wip"
                  ? t.wip
                  : t.abandonedSingle,
            ],
          }),
        ],
      }),
      JSX("div", {
        className: "xm-slot-field",
        children: [
          JSX("span", { className: "xm-slot-corner is-tl" }),
          JSX("span", { className: "xm-slot-corner is-tr" }),
          JSX("span", { className: "xm-slot-corner is-bl" }),
          JSX("span", { className: "xm-slot-corner is-br" }),
          JSX("span", { className: "xm-slot-scan" }),
          project.image
            ? JSX("img", {
                className: "xm-slot-photo",
                src: assetUrl(project.image),
                alt: project.title[language],
                loading: "lazy",
              })
            : [
                JSX("div", {
                  className: "xm-slot-target",
                  children: [
                    JSX("i", {}),
                    JSX("i", {}),
                    JSX("span", { children: "+" }),
                  ],
                }),
                JSX("small", { children: t.available }),
              ],
        ],
      }),
      JSX("div", {
        className: "xm-card-copy",
        children: [
          JSX("div", {
            children: [
              JSX("h3", { children: project.title[language] }),
              JSX("p", { children: t.reserved }),
            ],
          }),
          JSX("span", { className: "xm-theme-tag", children: themeLabel }),
        ],
      }),
      status === "wip" &&
        progress != null &&
        JSX("div", {
          className: "xm-progress-wrap",
          children: [
            JSX("div", {
              className: "xm-progress-meta",
              children: [
                JSX("span", { children: t.progress }),
                JSX("span", { children: [progress, "%"] }),
              ],
            }),
            JSX("div", {
              className: "xm-progress-track",
              role: "progressbar",
              "aria-label": t.progress,
              "aria-valuemin": 0,
              "aria-valuemax": 100,
              "aria-valuenow": progress,
              children: JSX("span", {
                className: "xm-progress-bar",
                style: { width: `${progress}%` },
              }),
            }),
          ],
        }),
      JSX("div", {
        className: "xm-card-action",
        children: [
          JSX(Link, {
            className: "xm-card-action-main",
            to: `/projets/${project.id}`,
            children: [
              JSX("span", { children: t.learnMore }),
              JSX(ArrowIcon, {}),
            ],
          }),
          JSX("div", {
            className: "xm-card-action-links",
            children: [
              JSX(Link, {
                to: `/projets/${project.id}#references`,
                children: t.references,
              }),
              JSX(Link, {
                to: `/projets/${project.id}/3d`,
                children: t.viewer3d,
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

/** Vrai si le projet correspond au thème choisi ("all" = pas de filtre). */
const matchesTheme = (project, theme) =>
  theme === "all" || project.theme === theme;

/**
 * Page de liste pour un statut : « done » (Terminés), « wip » (En cours) ou
 * « abandoned » (Refontes). Le filtre de thème est un useState local.
 */
function ProjectsPage({ status }) {
  const { language, t } = outletContext();
  const [theme, setTheme] = useState("all");
  const pageContent =
    status === "done"
      ? {
          id: "xm-projects-done",
          rail: "ARCHIVE",
          number: "03",
          kicker: t.doneKicker,
          title: t.doneTitle,
          text: t.doneText,
        }
      : status === "wip"
        ? {
            id: "xm-projects-wip",
            rail: "ACTIVE",
            number: "04",
            kicker: t.wipKicker,
            title: t.wipTitle,
            text: t.wipText,
          }
        : {
            id: "xm-projects-abandoned",
            rail: "INTERRUPTED",
            number: "05",
            kicker: t.abandonedKicker,
            title: t.abandonedTitle,
            text: t.abandonedText,
          };
  const slots = statusProjects(status);
  const visibleSlots = slots
    .map((project, index) => ({ project, index }))
    .filter(({ project }) => matchesTheme(project, theme));
  return JSX("section", {
    id: pageContent.id,
    className: "xm-page xm-project-page",
    children: [
      JSX(PageRail, {
        label: ["XM / ", pageContent.rail],
        number: pageContent.number,
      }),
      JSX(PageHeading, {
        kicker: pageContent.kicker,
        title: pageContent.title,
        text: pageContent.text,
        total: `${pad(slots.length)} SLOTS / XM`,
      }),
      JSX(ThemeFilters, { active: theme, onChange: setTheme, t }),
      JSX("div", {
        className: "xm-card-grid",
        children: [
          visibleSlots.map(({ project, index }) =>
            JSX(ProjectSlot, { project, index, t, language }, project.id),
          ),
          visibleSlots.length === 0 &&
            JSX("p", { className: "xm-empty", children: t.empty }),
        ],
      }),
    ],
  });
}

/** Page « Tous les projets » : tous les statuts réunis avec filtre par thème. */
function AllProjectsPage() {
  const { language, t } = outletContext();
  const [theme, setTheme] = useState("all");
  const [status, setStatus] = useState("all");
  const groups = [
    ["done", t.done],
    ["wip", t.wip],
    ["abandoned", t.abandoned],
  ];
  return JSX("section", {
    id: "xm-projects-all",
    className: "xm-page xm-project-page",
    children: [
      JSX(PageRail, { label: "XM / ALL PROJECTS", number: "02" }),
      JSX(PageHeading, {
        kicker: t.allProjectsKicker,
        title: t.allProjectsTitle,
        text: t.allProjectsText,
        total: `${pad(projects.length)} SLOTS / XM`,
      }),
      JSX(ThemeFilters, { active: theme, onChange: setTheme, t }),
      JSX("div", {
        className: "xm-status-chooser",
        children: [
          JSX("span", { children: t.chooseStatus }),
          JSX("div", {
            children: [["all", t.all], ...groups].map(([value, label]) =>
              JSX(
                "button",
                {
                  type: "button",
                  className: status === value ? "is-active" : "",
                  onClick: () => setStatus(value),
                  children: label,
                },
                value,
              ),
            ),
          }),
        ],
      }),
      groups.map(
        ([group, label]) =>
          (status === "all" || status === group) &&
          JSX(
            "div",
            {
              className: "xm-all-projects-group",
              children: [
                JSX("div", {
                  className: `xm-group-label is-${group}`,
                  children: [
                    JSX("span", { children: label }),
                    JSX("i", {}),
                    JSX("b", { children: count(group) }),
                  ],
                }),
                JSX("div", {
                  className: "xm-card-grid",
                  children: statusProjects(group)
                    .map((project, index) => ({ project, index }))
                    .filter(({ project }) => matchesTheme(project, theme))
                    .map(({ project, index }) =>
                      JSX(
                        ProjectSlot,
                        { project, index, t, language },
                        project.id,
                      ),
                    ),
                }),
              ],
            },
            group,
          ),
      ),
    ],
  });
}

// --- 7. Page détail d'un projet ------------------------------------------------------
/**
 * Détail d'un projet. L'identifiant vient de l'URL (?id=done-01).
 * Affiche photo, description, web viewer (iframe `webviewer`), références
 * (liens GitHub) et le bouton vers la visionneuse 3D si `model3d` existe.
 */
function ProjectDetailPage() {
  const { language, t } = outletContext();
  const id = new URLSearchParams(location.search).get("id");
  const project = projects.find((item) => item.id === id);
  if (!project) return JSX(NotFound, {});
  const themeLabel =
    project.theme === "games" ? t.games : project.theme.toUpperCase();
  const statusLabel =
    project.status === "done"
      ? t.doneSingle
      : project.status === "wip"
        ? t.wip
        : t.abandonedSingle;
  return JSX("section", {
    className: "xm-page xm-detail-page",
    children: [
      JSX(PageRail, {
        label: "XM / PROJECT FILE",
        number: project.slot.replace(/\D/g, ""),
      }),
      JSX(Link, {
        className: "xm-detail-back",
        to: "/projets",
        children: [JSX("span", { children: "←" }), t.backProjects],
      }),
      JSX("header", {
        className: "xm-detail-header",
        children: [
          JSX("div", {
            children: [
              JSX("span", {
                className: "xm-section-kicker",
                children: ["PROJECT / ", project.id.toUpperCase()],
              }),
              JSX("h1", { children: project.title[language] }),
              JSX("p", { children: project.description[language] }),
            ],
          }),
          JSX("div", {
            className: "xm-detail-meta",
            children: [
              JSX("span", {
                children: [
                  JSX("small", { children: t.projectStatus }),
                  JSX("strong", {
                    className: `xm-status-pill is-${project.status}`,
                    children: [JSX("i", {}), statusLabel],
                  }),
                ],
              }),
              JSX("span", {
                children: [
                  JSX("small", { children: t.projectTheme }),
                  JSX("strong", { children: themeLabel }),
                ],
              }),
              project.progress !== null &&
                JSX("span", {
                  children: [
                    JSX("small", { children: t.progress }),
                    JSX("strong", { children: [project.progress, "%"] }),
                  ],
                }),
            ],
          }),
        ],
      }),
      JSX("div", {
        className: "xm-detail-content",
        children: [
          JSX("div", {
            className: "xm-detail-visual",
            children: [
              JSX("span", { className: "xm-slot-corner is-tl" }),
              JSX("span", { className: "xm-slot-corner is-tr" }),
              JSX("span", { className: "xm-slot-corner is-bl" }),
              JSX("span", { className: "xm-slot-corner is-br" }),
              project.image
                ? JSX("img", {
                    className: "xm-slot-photo",
                    src: assetUrl(project.image),
                    alt: project.title[language],
                  })
                : [
                    JSX("div", {
                      className: "xm-slot-target",
                      children: [
                        JSX("i", {}),
                        JSX("i", {}),
                        JSX("span", { children: "+" }),
                      ],
                    }),
                    JSX("small", { children: t.projectContent }),
                  ],
            ],
          }),
          JSX("div", {
            className: "xm-detail-empty",
            children: [
              JSX("span", { children: "JSON / READY" }),
              JSX("h2", { children: t.projectEmptyTitle }),
              JSX("p", { children: t.projectEmptyText }),
              JSX("code", { children: "data/projects.json" }),
            ],
          }),
        ],
      }),
      project.webviewer &&
        JSX("section", {
          id: "webviewer",
          className: "xm-web-viewer",
          children: [
            JSX("header", {
              children: [
                JSX("span", { children: ["XM / WEB VIEWER"] }),
                JSX("a", {
                  href: project.webviewer,
                  target: "_blank",
                  rel: "noreferrer",
                  children: [
                    language === "fr"
                      ? "Ouvrir dans un onglet"
                      : "Open in a tab",
                    JSX(ArrowIcon, {}),
                  ],
                }),
              ],
            }),
            JSX("iframe", {
              src: project.webviewer,
              title: project.title[language],
              loading: "lazy",
              allowfullscreen: true,
            }),
          ],
        }),
      JSX("section", {
        id: "references",
        className: "xm-detail-references",
        children: [
          JSX("div", {
            children: [
              JSX("span", {
                className: "xm-section-kicker",
                children: t.references,
              }),
              JSX("h2", { children: t.references }),
            ],
          }),
          JSX("div", {
            className: "xm-reference-actions",
            children: [
              project.references?.length
                ? project.references.map((reference) =>
                    JSX(
                      "a",
                      {
                        href: reference.url,
                        target: "_blank",
                        rel: "noreferrer",
                        children: [reference.label, JSX(ArrowIcon, {})],
                      },
                      reference.url,
                    ),
                  )
                : JSX("span", { children: "JSON / EMPTY" }),
              JSX(Link, {
                to: `/projets/${project.id}/3d`,
                children: [t.viewer3d, JSX(ArrowIcon, {})],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

// --- 8. Visionneuse 3D -----------------------------------------------------------------
// La scène three.js vit dans js/viewer.js (chargé à la demande, voir la fin du fichier).
// Ici : l'interface autour (en-tête, statistiques, aide, dock de contrôles).

// Textes propres à la visionneuse
const viewerLabels = {
  fr: {
    back: "Retour au projet",
    viewer: "Visualiseur 3D",
    meshes: "Meshes",
    textures: "Textures",
    triangles: "Triangles",
    hint: "Glisser pour tourner · Molette pour zoomer",
    placeholder: "Aucun modèle lié · aperçu technique temporaire",
  },
  en: {
    back: "Back to project",
    viewer: "3D Viewer",
    meshes: "Meshes",
    textures: "Textures",
    triangles: "Triangles",
    hint: "Drag to rotate · Scroll to zoom",
    placeholder: "No model linked · temporary technical preview",
  },
};
var viewerStats = { meshes: 0, textures: 0, triangles: 0 }; // stats du modèle affiché
var viewerApi = null; // API retournée par initViewer (null tant que viewer.js n'est pas chargé)
var viewerZones = []; // zones de visite du modèle (noeuds Spawn_* du .glb)
var viewerMode = "walk"; // "walk" (visite) ou "orbit" (vue d'ensemble)
var activeZone = null; // id de la zone sélectionnée
var activeModel = null; // src du .glb sélectionné (null = le premier)
var modelLoading = false; // true pendant le chargement d'un .glb (affiche l'overlay)
var viewerProgress = 0; // avancement du téléchargement (0..1) pour la barre de chargement

// Options d'affichage du dock : [clé, libellé FR, libellé EN].
// La clé correspond à viewerApi.options[clé] (voir viewer.js).
var viewerToggles = [
  ["textures", "Textures", "Textures"],
  ["wireframe", "Fil de fer", "Wireframe"],
  ["lights", "Lumières du modèle", "Model lights"],
  ["fullbright", "Pleine lumière", "Full bright"],
  ["outdoor", "Ciel et extérieur", "Sky & outdoors"],
  ["grid", "Grille (vue d'ensemble)", "Grid (overview)"],
];

/** Inverse une option d'affichage (textures, fil de fer...) puis rafraîchit le dock. */
function toggleOption(key) {
  viewerApi.setOption(key, !viewerApi.options[key]);
  update();
}

/** Bouton du dock ; la classe `is-active` met en surbrillance l'état actif. */
function dockButton(label, active, onClick) {
  return JSX("button", {
    type: "button",
    className: active ? "is-active" : "",
    onClick,
    children: label,
  });
}

/** Section du dock : titre + conteneur de boutons (className = disposition CSS). */
function dockSection(title, className, children) {
  return JSX("section", {
    className: "xm-dock-section",
    children: [
      JSX("h4", { children: title }),
      JSX("div", { className, children }),
    ],
  });
}

/** Change de mode : "walk" (visite) ou "orbit" (vue d'ensemble). */
function setViewerMode(next) {
  viewerMode = next;
  activeZone = null;
  viewerApi?.setMode(next);
  update();
}

/** Téléporte le visiteur dans une zone et passe en mode visite. */
function goToZone(zone) {
  viewerMode = "walk";
  activeZone = zone.id;
  viewerApi?.goTo(zone.id);
  update();
}

/** Callback de viewer.js : reçoit la liste des zones après chaque chargement de modèle. */
function onZonesLoaded(list) {
  viewerZones = list;
  // Avec des zones on démarre en visite, sinon (placeholder) en vue d'ensemble
  viewerMode = list.length ? "walk" : "orbit";
  activeZone = list[0]?.id ?? null;
}

/** Charge un autre .glb choisi dans le dock (affiche « Chargement » pendant ce temps). */
function selectModel(model) {
  if (!viewerApi || model.src === activeModel) return;
  activeModel = model.src;
  modelLoading = true;
  viewerProgress = 0;
  update();
  viewerApi.load(model.src, () => {
    modelLoading = false;
    update();
  });
}

/**
 * Page « Visualiseur 3D » (route /projets/3d?id=...).
 * Disposition : en-tête, puis la scène avec par-dessus :
 *   - stats en haut à gauche, aide en bas à gauche,
 *   - un unique « dock » à droite (Modèle / Mode / Affichage / Zones),
 * pour que rien ne se chevauche. Le <canvas> est ajouté par viewer.js dans
 * .xm-viewer-canvas (marqué keepChildren pour que le rendu ne l'efface pas).
 */
function Project3DViewer() {
  const language = getLanguage();
  const text = viewerLabels[language];
  const project = projects.find(
    (item) => item.id === new URLSearchParams(location.search).get("id"),
  );
  if (!project)
    return JSX("div", {
      className: "xm-viewer-loading",
      children: [
        JSX("span", { children: "404 / 3D SIGNAL LOST" }),
        JSX(Link, { to: "/projets", children: "Portfolio" }),
      ],
    });
  return JSX("section", {
    className: "xm-viewer-page",
    children: [
      JSX("header", {
        className: "xm-viewer-header",
        children: [
          JSX(Link, {
            to: `/projets/${project.id}`,
            children: ["← ", text.back],
          }),
          JSX("div", {
            children: [
              JSX("span", { children: ["XM / ", text.viewer] }),
              JSX("strong", { children: project.title[language] }),
            ],
          }),
          JSX("span", {
            className: "xm-viewer-live",
            children: [JSX("i", {}), "WEBGL / LIVE"],
          }),
        ],
      }),
      JSX("div", {
        className: "xm-viewer-stage",
        children: [
          JSX("div", { className: "xm-viewer-canvas", keepChildren: true }),
          JSX("div", {
            className: "xm-viewer-corners",
            "aria-hidden": "true",
            children: [JSX("i", {}), JSX("i", {}), JSX("i", {}), JSX("i", {})],
          }),
          JSX("aside", {
            className: "xm-viewer-stats",
            children: [
              JSX("span", { children: "MODEL / DATA" }),
              JSX("dl", {
                children: [
                  ["meshes", text.meshes],
                  ["textures", text.textures],
                  ["triangles", text.triangles],
                ].map(([key, label]) =>
                  JSX("div", {
                    children: [
                      JSX("dt", { children: label }),
                      JSX("dd", {
                        children: viewerStats[key].toLocaleString(),
                      }),
                    ],
                  }),
                ),
              }),
            ],
          }),
          JSX("div", {
            className: "xm-viewer-hint",
            children:
              viewerMode === "walk"
                ? language === "fr"
                  ? "Cliquer pour regarder · ZQSD / flèches pour marcher · Espace / C monter-descendre · Maj courir · Échap libérer la souris"
                  : "Click to look · WASD / arrows to move · Space / C up-down · Shift to run · Esc to release mouse"
                : text.hint,
          }),
          JSX("aside", {
            className: "xm-dock",
            children: [
              project.model3d?.models?.length > 1 &&
                dockSection(
                  language === "fr" ? "Modèle" : "Model",
                  "xm-dock-row",
                  project.model3d.models.map((model) =>
                    dockButton(
                      model.label[language],
                      model.src ===
                        (activeModel ?? project.model3d.models[0].src),
                      () => selectModel(model),
                    ),
                  ),
                ),
              viewerZones.length > 0 &&
                dockSection(
                  language === "fr" ? "Mode" : "Mode",
                  "xm-dock-row",
                  [
                    dockButton(
                      language === "fr" ? "Visite" : "Walk",
                      viewerMode === "walk",
                      () => setViewerMode("walk"),
                    ),
                    dockButton(
                      language === "fr" ? "Vue d'ensemble" : "Overview",
                      viewerMode === "orbit",
                      () => setViewerMode("orbit"),
                    ),
                  ],
                ),
              viewerApi &&
                dockSection(
                  language === "fr" ? "Affichage" : "Display",
                  "xm-dock-grid",
                  viewerToggles.map(([key, fr, en]) =>
                    dockButton(
                      language === "fr" ? fr : en,
                      viewerApi.options[key],
                      () => toggleOption(key),
                    ),
                  ),
                ),
              viewerZones.length > 0 &&
                dockSection(
                  "Zones",
                  "xm-dock-list",
                  viewerZones.map((zone) =>
                    dockButton(
                      zone.label,
                      viewerMode === "walk" && activeZone === zone.id,
                      () => goToZone(zone),
                    ),
                  ),
                ),
            ],
          }),
          !(project.model3d?.src || project.model3d?.models?.length) &&
            JSX("div", {
              className: "xm-viewer-placeholder",
              children: text.placeholder,
            }),
          // Avertissement de performance, toujours visible sous les statistiques
          JSX("p", {
            className: "xm-viewer-warning",
            children:
              language === "fr"
                ? "⚠ Modèle lourd : l'affichage peut ralentir (lag) selon votre ordinateur."
                : "⚠ Heavy model: performance may lag depending on your computer.",
          }),
          // Écran de chargement : spinner + pourcentage + barre
          modelLoading &&
            JSX("div", {
              className: "xm-model-loading",
              children: [
                JSX("div", { className: "xm-spinner" }),
                JSX("span", {
                  children:
                    (language === "fr"
                      ? "Chargement du modèle… "
                      : "Loading model… ") +
                    (viewerProgress > 0
                      ? Math.round(viewerProgress * 100) + " %"
                      : ""),
                }),
                JSX("div", {
                  className: "xm-load-bar",
                  children: JSX("i", {
                    style: { width: `${Math.round(viewerProgress * 100)}%` },
                  }),
                }),
              ],
            }),
        ],
      }),
    ],
  });
}

// --- 9. Racine de l'application -----------------------------------------------------------
/**
 * Squelette commun à toutes les pages : fond animé, en-tête (logo, menu,
 * bouton Copier, FR/EN) — masqué sur l'intro — et zone principale `page()`.
 */
function Root() {
  const language = getLanguage();
  const t = content[language];
  const isIntro = route === "/";
  // Copie « XM — <url du site> » dans le presse-papiers (avec repli pour vieux navigateurs)
  const handleCopy = async () => {
    const value = `XM — ${window.location.origin}`;
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const field = document.createElement("textarea");
      field.value = value;
      document.body.appendChild(field);
      field.select();
      document.execCommand("copy");
      field.remove();
    }
    copied = true; // affiche « Copié » pendant 1,6 s
    update();
    window.setTimeout(() => {
      copied = false;
      update();
    }, 1600);
  };
  return JSX("div", {
    className: `xm-app${isIntro ? " is-intro" : ""}`,
    children: [
      JSX("div", {
        className: "xm-background",
        "aria-hidden": "true",
        children: [
          JSX("div", { className: "xm-cursor-glow" }),
          JSX("div", { className: "xm-ambient xm-ambient-a" }),
          JSX("div", { className: "xm-ambient xm-ambient-b" }),
        ],
      }),
      !isIntro &&
        JSX("header", {
          className: "xm-header",
          children: [
            JSX(Link, {
              className: "xm-brand",
              to: "/",
              "aria-label": "XM — Introduction",
              children: [
                JSX(XMLogo, {}),
                JSX("span", { className: "xm-brand-word", children: "XM" }),
                JSX("span", {
                  className: "xm-brand-code",
                  children: "/ PERSONAL SIGNAL",
                }),
              ],
            }),
            JSX("nav", {
              className: "xm-nav",
              "aria-label": "Navigation principale",
              children: paths.map((path, index) =>
                JSX(
                  "a",
                  {
                    href: href(path),
                    className: `${isActiveRoute(path) ? "is-active " : ""}is-${navTones[index]}`,
                    children: [
                      JSX("span", { children: ["0", index + 1] }),
                      t.nav[index],
                      JSX("i", {}),
                    ],
                  },
                  path,
                ),
              ),
            }),
            JSX("div", {
              className: "xm-header-actions",
              children: [
                JSX("button", {
                  className: "xm-copy-btn",
                  type: "button",
                  onClick: handleCopy,
                  children: [
                    JSX(CopyIcon, {}),
                    JSX("span", { children: copied ? t.copied : t.copy }),
                  ],
                }),
                JSX("div", {
                  className: "xm-language",
                  "aria-label": "Choisir la langue",
                  children: ["fr", "en"].map((lang) =>
                    JSX(
                      "button",
                      {
                        type: "button",
                        className: language === lang ? "is-active" : "",
                        onClick: () => setLanguage(lang),
                        "aria-pressed": language === lang,
                        children: lang.toUpperCase(),
                      },
                      lang,
                    ),
                  ),
                }),
              ],
            }),
          ],
        }),
      JSX("main", {
        className: "xm-main",
        children: JSX("div", {
          className: "xm-page-transition",
          children: page(),
        }),
      }),
    ],
  });
}

// Table des routes : valeur de data-route du <body> => fonction qui construit la page
const pages = {
  "/": IntroPage,
  "/accueil": HomePage,
  "/portfolio": PortfolioPage,
  "/projets": ProjectHubPage,
  "/projets/liste": AllProjectsPage,
  "/projets/detail": ProjectDetailPage,
  "/termines": () => ProjectsPage({ status: "done" }),
  "/en-cours": () => ProjectsPage({ status: "wip" }),
  "/refontes": () => ProjectsPage({ status: "abandoned" }),
  "/projets/3d": Project3DViewer,
  "/lab": LabPage,
  "/404": NotFound,
};

/** Construit la page de la route courante (404 si inconnue). */
const page = () => (pages[route] || NotFound)();

// --- 10. Démarrage ----------------------------------------------------------------------------
// Halo lumineux qui suit la souris : on publie sa position dans les variables CSS --xm-x / --xm-y
window.addEventListener(
  "pointermove",
  (event) => {
    document.documentElement.style.setProperty("--xm-x", `${event.clientX}px`);
    document.documentElement.style.setProperty("--xm-y", `${event.clientY}px`);
  },
  { passive: true },
);

// Sur l'intro, la touche Entrée mène à la page d'accueil
if (route === "/") {
  window.addEventListener("keydown", (event) => {
    if (event.key === "Enter") navigate("/accueil");
  });
}

// Chargement des données AVANT le premier rendu (top-level await)
try {
  projects = await loadProjects();
} catch (error) {
  console.error(error);
}

// Premier rendu dans <div id="root">. Sur la page 3D, l'écran de chargement est affiché dès le départ.
if (route === "/projets/3d") modelLoading = true;
mount(document.getElementById("root"), Root);

// Sur la page 3D uniquement : import dynamique de viewer.js (three.js est lourd).
// Le suffixe ?v=7 force le navigateur à recharger le fichier après une modification
// (à incrémenter, ainsi que dans les HTML, quand on change le code).
if (route === "/projets/3d") {
  const canvas = document.querySelector(".xm-viewer-canvas");
  const project = projects.find(
    (item) => item.id === new URLSearchParams(location.search).get("id"),
  );
  if (canvas && project) {
    const { initViewer } = await import("./viewer.js?v=7");
    viewerApi = initViewer(
      canvas,
      project,
      (stats) => {
        viewerStats = stats;
        modelLoading = false; // le modèle (ou le placeholder) est prêt
        update();
      },
      onZonesLoaded,
      (ratio) => {
        viewerProgress = ratio;
        update();
      },
    );
  }
}
