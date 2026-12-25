// Les rangs de l'appli (mêmes paliers, mêmes seuils) et leurs badges.
// Les images se trouvent dans assets/badges/ ; si un fichier manque on dessine un emblème.
const Rangs = (function () {
  const PALIERS = [
    { nom: "Bronze", fichier: "Bronze", couleur: "#d9823b", titre: "Recrue" },
    { nom: "Argent", fichier: "Argent", couleur: "#cdd6e6", titre: "Challenger" },
    { nom: "Or", fichier: "Or", couleur: "#ffc93c", titre: "Conquérant" },
    { nom: "Platine", fichier: "Platine", couleur: "#6fe6ff", titre: "Élite" },
    { nom: "Diamant", fichier: "Diamant", couleur: "#5aa2ff", titre: "Prodige" },
    { nom: "Héroïque", fichier: "Heroique", couleur: "#ff6a3d", titre: "Héros" },
    { nom: "Maître", fichier: "Maitre", couleur: "#c5b3ff", titre: "Maître des maths" },
    { nom: "Grand Maître", fichier: "Grand_Maitre", couleur: "#b366ff", titre: "Légende" },
    { nom: "Master", fichier: "Master", couleur: "#ff2bd6", titre: "Mythe" },
    { nom: "Grand Master", fichier: "Grand_Master", couleur: "#ff3b5c", titre: "Souverain" }
  ];
  const ROMAIN = ["I", "II", "III", "IV", "V"];
  const EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp"];

  // l'appli (Python) arrondit les .5 vers le pair : 12.5 -> 12, 10.5 -> 10 ; on fait pareil pour garder les mêmes seuils
  function arrondiPair(x) {
    const bas = Math.floor(x);
    if (Math.abs(x - bas - 0.5) < 1e-9) return bas % 2 === 0 ? bas : bas + 1;
    return Math.round(x);
  }

  // 10 paliers x 5 niveaux, puis Leadership
  const liste = [];
  let cumul = 0;
  PALIERS.forEach(function (p, ip) {
    for (let n = 1; n <= 5; n++) {
      const i = liste.length;
      const seuil = Math.max(1, arrondiPair(10 * (1 + Math.floor(i / 5) * 0.05)));
      liste.push({ i: i, nom: p.nom + " " + ROMAIN[n - 1], palier: p.nom, niveau: n, fichier: p.fichier + "_" + n,
                   couleur: p.couleur, titre: p.titre, seuil: seuil, debut: cumul });
      cumul += seuil;
    }
  });
  liste.push({ i: liste.length, nom: "Leadership", palier: "Leadership", niveau: 0, fichier: "Leadership",
               couleur: "#39ff88", titre: "Leader suprême", seuil: 15, debut: cumul });

  // index du rang pour un total de points
  function indexDepuisPoints(points) {
    let reste = Math.max(0, Math.floor(points || 0));
    for (let i = 0; i < liste.length; i++) {
      if (reste < liste[i].seuil || i === liste.length - 1) return i;
      reste -= liste[i].seuil;
    }
    return liste.length - 1;
  }

  // rang + avancement vers le suivant
  function details(points) {
    const idx = indexDepuisPoints(points);
    const r = liste[idx];
    const dansRang = Math.max(0, Math.floor(points || 0) - r.debut);
    return { idx: idx, rang: r, suivant: liste[idx + 1] || null, dansRang: Math.min(dansRang, r.seuil), seuil: r.seuil,
             pourcent: Math.round(100 * Math.min(dansRang, r.seuil) / r.seuil) };
  }

  function indexDepuisNom(nom) {
    const n = String(nom || "").trim().toLowerCase();
    const trouve = liste.find(function (r) { return r.nom.toLowerCase() === n; });
    return trouve ? trouve.i : 0;
  }

  // emblème de secours quand l'image n'existe pas
  function emblemeHtml(r, taille) {
    const txt = r.niveau ? ROMAIN[r.niveau - 1] : "MAX";
    return '<span class="emblem" style="--c:' + r.couleur + ';width:' + taille + 'px;height:' + taille + 'px;font-size:' +
      Math.round(taille * 0.32) + 'px">' + txt + "</span>";
  }

  function badgeHtml(idx, taille) {
    const r = liste[idx] || liste[0];
    const t = taille || 48;
    return '<img class="badge-img" src="assets/badges/' + r.fichier + EXTENSIONS[0] + '" alt="' + r.nom + '" width="' + t +
      '" height="' + t + '" data-i="' + r.i + '" data-e="0" data-t="' + t + '" onerror="Rangs.imageManquante(this)">';
  }

  // essaie l'extension suivante, puis passe à l'emblème
  function imageManquante(img) {
    const r = liste[+img.dataset.i];
    const e = +img.dataset.e + 1;
    if (e < EXTENSIONS.length) {
      img.dataset.e = e;
      img.src = "assets/badges/" + r.fichier + EXTENSIONS[e];
      return;
    }
    const conteneur = document.createElement("span");
    conteneur.innerHTML = emblemeHtml(r, +img.dataset.t);
    img.replaceWith(conteneur.firstChild);
  }

  // jauge en petits blocs (n blocs, pct % allumés)
  function jaugeHtml(pct, couleur, n) {
    const total = n || 20;
    const allumes = Math.round(Math.max(0, Math.min(100, pct)) / 100 * total);
    let h = '<div class="palettes" style="--c:' + (couleur || "#00f0ff") + '">';
    for (let i = 0; i < total; i++) h += '<i class="' + (i < allumes ? "on" : "") + '" style="--d:' + i + '"></i>';
    return h + "</div>";
  }

  return { liste: liste, paliers: PALIERS, indexDepuisPoints: indexDepuisPoints, details: details, indexDepuisNom: indexDepuisNom,
           badgeHtml: badgeHtml, imageManquante: imageManquante, emblemeHtml: emblemeHtml, jaugeHtml: jaugeHtml };
})();

// Page « Rangs » : liste par palier + calculateur de points
const PageRangs = (function () {
  let palier = "Bronze";
  const el = function (id) { return document.getElementById(id); };

  function onglets() {
    const noms = Rangs.paliers.map(function (p) { return p.nom; }).concat(["Leadership"]);
    el("rangOnglets").innerHTML = noms.map(function (n) {
      return '<button type="button" class="onglet-rang' + (n === palier ? " actif" : "") + '" data-p="' + n + '">' + n + "</button>";
    }).join("");
  }

  function grille() {
    const points = (window.CompteActuel && CompteActuel.points) || null;
    const monIdx = points === null ? -1 : Rangs.indexDepuisPoints(points);
    const rangs = Rangs.liste.filter(function (r) { return r.palier === palier; });
    el("rangGrille").innerHTML = rangs.map(function (r) {
      const etat = monIdx < 0 ? "" : (r.i < monIdx ? " franchi" : (r.i === monIdx ? " actuel" : " verrouille"));
      return '<div class="carte-rang' + etat + '" style="--c:' + r.couleur + '">' +
        '<div class="carte-rang-badge">' + Rangs.badgeHtml(r.i, 84) + "</div>" +
        '<div class="carte-rang-nom">' + r.nom + "</div>" +
        '<div class="carte-rang-titre">' + r.titre + "</div>" +
        '<div class="carte-rang-pts">dès ' + r.debut + " RP</div>" +
        '<div class="carte-rang-etat">' + (etat === " actuel" ? "◉ ton rang" : (etat === " franchi" ? "franchi" : (etat === " verrouille" ? "verrouillé" : "&nbsp;"))) + "</div></div>";
    }).join("");
  }

  function calculer() {
    const brut = el("rpActuels").value;
    const pts = Math.max(0, parseInt(brut, 10) || 0);
    const d = Rangs.details(pts);
    const visee = Rangs.liste[+el("rpCible").value];
    const manque = Math.max(0, visee.debut - pts);
    el("rpResultat").innerHTML =
      '<div class="rp-ligne"><span>Rang actuel</span><b style="color:' + d.rang.couleur + '">' + d.rang.nom + "</b></div>" +
      Rangs.jaugeHtml(d.pourcent, d.rang.couleur, 20) +
      '<div class="rp-ligne"><span>Avancement</span><b>' + d.dansRang + " / " + d.seuil + " RP</b></div>" +
      '<div class="rp-ligne"><span>Pour atteindre ' + visee.nom + "</span><b>" +
      (manque ? manque + " RP (≈ " + Math.ceil(manque / 2) + " bonnes réponses)" : "déjà atteint ") + "</b></div>";
  }

  function demarrer() {
    onglets();
    grille();
    el("rpCible").innerHTML = Rangs.liste.map(function (r) { return '<option value="' + r.i + '">' + r.nom + "</option>"; }).join("");
    el("rpCible").value = 5;
    el("rangOnglets").addEventListener("click", function (e) {
      const b = e.target.closest(".onglet-rang");
      if (!b) return;
      palier = b.dataset.p;
      onglets();
      grille();
    });
    el("rpActuels").addEventListener("input", calculer);
    el("rpCible").addEventListener("change", calculer);
    document.addEventListener("compte-change", function () {
      const c = window.CompteActuel;
      if (c && c.points !== null) {
        el("rpActuels").value = c.points;
        palier = Rangs.liste[Rangs.indexDepuisPoints(c.points)].palier;
        onglets();
      }
      grille();
      calculer();
    });
    calculer();
  }
  return { demarrer: demarrer };
})();
