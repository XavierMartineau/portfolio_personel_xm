/* Rend les projets depuis data/projects.json (seule source de vérité). */
(function () {
  var DATA_URL = "../data/projects.json";
  var COVER_URL = "../assets/images/covers/";
  var STATUS = {
    done: { fr: "Terminé", en: "Completed" },
    wip: { fr: "En cours", en: "In progress" },
    abandoned: { fr: "À repenser", en: "To rethink" }
  };
  var BACK = { done: "termines.html", wip: "en-cours.html", abandoned: "refontes.html" };
  var THEME = {
    web: { fr: "Web", en: "Web" },
    "3d": { fr: "3D", en: "3D" },
    games: { fr: "Jeux", en: "Games" }
  };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function bi(o) {
    return '<span class="xm-copy-fr">' + esc(o.fr) + '</span><span class="xm-copy-en">' + esc(o.en) + "</span>";
  }

  function progress(p) {
    if (p.status !== "wip" || p.progress == null) return "";
    return (
      '<div class="xm-progress"><div class="xm-progress-label"><span>' +
      bi({ fr: "Progression", en: "Progress" }) +
      "</span><span>" + esc(p.progress) + '%</span></div><div class="xm-progress-track"><div class="xm-progress-value" style="--xm-progress:' +
      esc(p.progress) + '%"></div></div></div>'
    );
  }

  function card(p) {
    return (
      '<a class="xm-card-slot is-' + esc(p.status) + '" href="projet.html?id=' + encodeURIComponent(p.id) + '" data-theme="' + esc(p.theme) + '">' +
      '<img class="xm-slot-cover" src="' + COVER_URL + esc(p.id) + '.svg" alt="" loading="lazy">' +
      '<span class="xm-slot-meta"><span class="xm-status-pill">' + esc(p.slot) + "</span><span>" + bi(STATUS[p.status]) + "</span></span>" +
      '<span class="xm-slot-title">' + bi(p.title) + "</span>" +
      '<span class="xm-slot-copy">' + bi(p.description) + "</span>" +
      '<span class="xm-slot-bottom">' + progress(p) +
      '<span class="xm-card-action">' + bi({ fr: "En savoir plus", en: "Learn more" }) + " →</span></span></a>"
    );
  }

  function detail(p) {
    var refs = (p.references || []).map(function (r) {
      var url = typeof r === "string" ? r : r.url || r.href;
      var label = typeof r === "string" ? r : r.label || url;
      return '<li><a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(label) + "</a></li>";
    }).join("");
    var th = THEME[p.theme] || { fr: p.theme, en: p.theme };
    return (
      '<a class="xm-kicker" href="' + BACK[p.status] + '">← ' + bi({ fr: "Retour aux projets", en: "Back to projects" }) + "</a>" +
      '<section class="xm-page-intro" style="margin-top:20px"><span class="xm-eyebrow">' + esc(p.slot) + " · " + bi(STATUS[p.status]) + "</span>" +
      '<h1 class="xm-title xm-title--gradient">' + bi(p.title) + "</h1>" +
      '<p class="xm-page-copy">' + bi(p.description) + "</p></section>" +
      '<div class="xm-detail-grid"><div class="xm-detail-media"><img class="xm-detail-cover" src="' + COVER_URL + esc(p.id) + '.svg" alt=""></div>' +
      '<aside class="xm-detail-info"><h2>' + bi({ fr: "Projet", en: "Project" }) + "</h2><p>" + bi(p.description) + "</p><dl>" +
      "<dt>" + bi({ fr: "Projet", en: "Project" }) + "</dt><dd>" + esc(p.slot) + "</dd>" +
      "<dt>" + bi({ fr: "Statut", en: "Status" }) + "</dt><dd>" + bi(STATUS[p.status]) + "</dd>" +
      "<dt>" + bi({ fr: "Thème", en: "Theme" }) + "</dt><dd>" + bi(th) + "</dd></dl>" +
      progress(p) +
      (refs ? '<ul class="xm-detail-refs">' + refs + "</ul>" : "") +
      "</aside></div>" +
      '<p class="xm-detail-note">' +
      (p.model3d && p.model3d.src
        ? esc(p.model3d.src)
        : bi({ fr: "Visualiseur 3D · modèle non renseigné", en: "3D viewer · no model assigned" })) +
      "</p>"
    );
  }

  function fail(el) {
    el.innerHTML = '<p class="xm-detail-note">' + bi({
      fr: "Impossible de charger data/projects.json. Ouvre le site via un serveur local (ex. python -m http.server).",
      en: "Unable to load data/projects.json. Open the site through a local server (e.g. python -m http.server)."
    }) + "</p>";
  }

  fetch(DATA_URL)
    .then(function (r) { return r.json(); })
    .then(function (list) {
      var grid = document.querySelector("[data-projects]");
      if (grid) {
        var status = grid.getAttribute("data-status");
        grid.innerHTML = list
          .filter(function (p) { return !status || p.status === status; })
          .map(card).join("");
      }
      var d = document.querySelector("[data-project-detail]");
      if (d) {
        var id = new URLSearchParams(location.search).get("id");
        var p = list.filter(function (x) { return x.id === id; })[0];
        if (!p) { location.replace("404.html"); return; }
        d.setAttribute("data-accent", p.status);
        document.title = p.title.fr + " — XM_SYSTEM";
        d.innerHTML = detail(p);
      }
    })
    .catch(function () {
      var el = document.querySelector("[data-projects]") || document.querySelector("[data-project-detail]");
      if (el) fail(el);
    });
})();
