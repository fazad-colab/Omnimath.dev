// Ambiances du site (Omnimath, Cahier, Tableau noir, Arcade, Carte des îles) et page de maths interactive de l'accueil.
// Le choix est gardé dans le navigateur ; sans stockage disponible, le site reste simplement en ambiance Omnimath.
const Ambiance = (function () {
  const CLE = "omnimath_ambiance";
  const LISTE = [
    { v: "marine", nom: "Omnimath", couleur: "#0F2A44" },
    { v: "cahier", nom: "Cahier", couleur: "#F6F1E4" },
    { v: "tableau", nom: "Tableau noir", couleur: "#1D3832" },
    { v: "arcade", nom: "Arcade", couleur: "#F1ECFF" },
    { v: "iles", nom: "Carte des îles", couleur: "#0E5A62" }
  ];
  const valide = function (v) { return LISTE.some(function (a) { return a.v === v; }); };
  let courante = document.documentElement.dataset.ambiance || "marine";

  function appliquer(v, garder) {
    if (!valide(v)) v = "marine";
    courante = v;
    document.documentElement.dataset.ambiance = v;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = LISTE.filter(function (a) { return a.v === v; })[0].couleur;
    document.querySelectorAll(".amb").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.v === v)); });
    if (garder) { try { localStorage.setItem(CLE, v); } catch (e) { /* navigation privée */ } }
  }

  function construire(zone) {
    zone.classList.add("amb-liste");
    zone.setAttribute("role", "group");
    zone.setAttribute("aria-label", "Ambiance du site");
    LISTE.forEach(function (a) {
      zone.append(h("button", { type: "button", class: "amb", "data-v": a.v, "aria-pressed": String(a.v === courante), onclick: function () { appliquer(a.v, true); } }, h("i"), a.nom));
    });
  }

  function demarrer() {
    document.querySelectorAll("[data-ambiance-liste]").forEach(construire);
    const bouton = document.getElementById("ambianceBouton"), menu = document.getElementById("ambianceMenu");
    if (bouton && menu) {
      bouton.addEventListener("click", function () { menu.hidden = !menu.hidden; bouton.setAttribute("aria-expanded", String(!menu.hidden)); });
      document.addEventListener("click", function (e) { if (!menu.hidden && !menu.contains(e.target) && !bouton.contains(e.target)) { menu.hidden = true; bouton.setAttribute("aria-expanded", "false"); } });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !menu.hidden) { menu.hidden = true; bouton.setAttribute("aria-expanded", "false"); bouton.focus(); } });
    }
    appliquer(courante, false);
    Feuilles.demarrer();
  }
  return { demarrer: demarrer, appliquer: appliquer };
})();

// Les quatre « pages de maths » de l'accueil : chacune se joue vraiment, sans serveur.
const Feuilles = (function () {
  const q = function (sel) { return document.querySelector(sel); };

  function cahier() {
    const f = q(".f-cahier");
    if (!f) return;
    const form = f.querySelector("form"), champ = f.querySelector("input"), note = f.querySelector(".f-note");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      const v = champ.value.trim().replace(",", ".").replace(/^x\s*=\s*/i, "");
      if (!v) { note.className = "f-note ko"; note.textContent = "Écris ta réponse pour x, puis demande la correction."; return; }
      if (Number(v) === 5) { note.className = "f-note"; note.textContent = "Bien joué ✔ Vérification : 3 × 5 + 5 = 20."; }
      else { note.className = "f-note ko"; note.textContent = "Vérifie ton calcul : 3x = 20 − 5."; }
    });
  }

  function tableau() {
    const f = q(".f-tableau");
    if (!f) return;
    const note = f.querySelector(".f-note"), cases = f.querySelectorAll(".f-case");
    const retours = {
      "3": "Presque : −3 vérifie aussi x² = 9.",
      "±3": "Oui : x² = 9 donne x = 3 ou x = −3.",
      "9": "Remplace x par 9 : 81 − 9 ne vaut pas 0.",
      "0": "Remplace x par 0 : −9 ne vaut pas 0."
    };
    cases.forEach(function (c) {
      c.addEventListener("click", function () {
        cases.forEach(function (x) { x.classList.remove("juste", "faux"); });
        c.classList.add(c.dataset.v === "±3" ? "juste" : "faux");
        note.textContent = retours[c.dataset.v];
      });
    });
  }

  function arcade() {
    const f = q(".f-arcade");
    if (!f) return;
    let rp = 1240, pct = 62, serie = 0, bonne = 56;
    const enonce = f.querySelector(".f-enonce"), cases = f.querySelectorAll(".f-case"), note = f.querySelector(".f-note"),
      barre = f.querySelector(".f-barre i"), compteur = f.querySelector(".f-rp");
    const alea = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };

    function question() {
      const a = alea(3, 9);
      let b = alea(3, 9);
      if (a * b === bonne) b = b === 9 ? 8 : b + 1;
      bonne = a * b;
      let faux = [a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b, bonne + 10, bonne - 10].filter(function (x) { return x !== bonne && x > 0; });
      faux = faux[alea(0, faux.length - 1)];
      const ordre = Math.random() < 0.5 ? [bonne, faux] : [faux, bonne];
      enonce.textContent = a + " × " + b + " = ?";
      cases.forEach(function (c, i) { c.textContent = ordre[i]; c.dataset.v = ordre[i]; c.classList.remove("juste", "faux"); c.disabled = false; });
    }
    function majBarre() { barre.style.width = pct + "%"; compteur.textContent = rp.toLocaleString("fr-FR") + " RP"; }

    cases.forEach(function (c) {
      c.addEventListener("click", function () {
        if (Number(c.dataset.v) === bonne) {
          c.classList.add("juste");
          cases.forEach(function (x) { x.disabled = true; });
          serie++; rp += 10; pct += 8;
          let msg = "Bonne réponse ! +10 RP" + (serie > 1 ? " · série de " + serie : "");
          if (pct >= 100) { pct = 12; msg = "Rang suivant atteint ! 🎉"; }
          note.textContent = msg;
          majBarre();
          setTimeout(function () { question(); note.textContent = ""; }, 900);
        } else {
          c.classList.add("faux");
          serie = 0;
          note.textContent = "Presque ! Essaie encore.";
          setTimeout(function () { c.classList.remove("faux"); }, 500);
        }
      });
    });
    question(); majBarre();
  }

  function iles() {
    const f = q(".f-iles");
    if (!f) return;
    const noeuds = f.querySelectorAll(".f-noeud"), note = f.querySelector(".f-note");
    const infos = {
      "1": ["Chapitre 1 · Mwali", "Nombres et calculs : le point de départ du parcours."],
      "2": ["Chapitre 2 · Ndzuani", "Fractions et proportions : on avance sur la carte."],
      "3": ["Chapitre 3 · Ngazidja", "Équations : le sommet du parcours."]
    };
    function choisir(n) {
      noeuds.forEach(function (x) { x.setAttribute("aria-pressed", String(x === n)); });
      const i = infos[n.dataset.n];
      note.textContent = "";
      note.append(i[0], h("small", null, i[1]));
    }
    noeuds.forEach(function (n) {
      n.addEventListener("click", function () { choisir(n); });
      n.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choisir(n); } });
    });
  }

  function demarrer() { cahier(); tableau(); arcade(); iles(); }
  return { demarrer: demarrer };
})();

document.addEventListener("DOMContentLoaded", function () { Ambiance.demarrer(); });
