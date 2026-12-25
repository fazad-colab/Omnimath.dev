// Chiffres en direct et classement : tout vient du serveur de l'appli.
const Direct = (function () {
  const ids = { joueurs: "dJoueurs", en_ligne: "dEnLigne", reponses: "dReponses", points_max: "dRecord" };

  function animer(el, cible) {
    const depart = Number(el.dataset.v || 0);
    el.dataset.v = cible;
    const debut = performance.now();
    function pas(t) {
      const k = Math.min(1, (t - debut) / 900);
      const v = Math.round(depart + (cible - depart) * (1 - Math.pow(1 - k, 3)));
      el.textContent = v.toLocaleString("fr-FR");
      if (k < 1) requestAnimationFrame(pas);
    }
    requestAnimationFrame(pas);
  }

  function pastille(etat, texte) {
    document.querySelectorAll(".etat-serveur").forEach(function (p) {
      p.dataset.etat = etat;
      const t = p.querySelector(".etat-texte");
      if (t) t.textContent = texte;
    });
  }

  async function charger() {
    const r = await Api.get("/api/public/stats", { surveiller: false });
    if (!r.ok) {
      pastille("off", "Serveur hors ligne");
      document.querySelectorAll("[data-direct]").forEach(function (b) { b.classList.add("hors-ligne"); });
      return false;
    }
    document.querySelectorAll("[data-direct]").forEach(function (b) { b.classList.remove("hors-ligne"); });
    Object.keys(ids).forEach(function (k) {
      const el = document.getElementById(ids[k]);
      if (el && typeof r.data[k] === "number") animer(el, r.data[k]);
    });
    pastille("on", r.data.en_ligne + " en ligne");
    return true;
  }

  function demarrer() {
    charger();
    setInterval(function () { if (!document.hidden) charger(); }, DELAI_DIRECT);
  }
  return { charger: charger, demarrer: demarrer };
})();

const Classement = (function () {
  let classe = "";
  let classesVues = [];
  let visible = false;
  let lignes = [];

  const el = function (id) { return document.getElementById(id); };
  const echapper = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  };

  function carteTop(l) {
    const idx = Rangs.indexDepuisNom(l.grade);
    const r = Rangs.liste[idx];
    return '<div class="podium-carte p' + l.pos + (l.moi ? " moi" : "") + '" style="--c:' + r.couleur + '">' +
      '<div class="podium-pos">' + ["", "1er", "2e", "3e"][l.pos] + "</div>" +
      '<div class="podium-badge">' + Rangs.badgeHtml(idx, 72) + "</div>" +
      '<div class="podium-nom">' + echapper(l.nom) + (l.moi ? ' <span class="toi">(toi)</span>' : "") + "</div>" +
      '<div class="podium-rang">' + echapper(l.grade) + "</div>" +
      '<div class="podium-pts">' + l.points_rang.toLocaleString("fr-FR") + " RP</div>" +
      (l.en_ligne ? '<div class="podium-live">● en ligne</div>' : "") + "</div>";
  }

  function ligne(l) {
    const idx = Rangs.indexDepuisNom(l.grade);
    return '<div class="clas-ligne' + (l.moi ? " moi" : "") + '" style="--c:' + Rangs.liste[idx].couleur + '">' +
      '<div class="clas-pos">' + l.pos + "</div>" +
      '<div class="clas-badge">' + Rangs.badgeHtml(idx, 40) + "</div>" +
      '<div class="clas-nom">' + echapper(l.nom) + (l.moi ? ' <span class="toi">(toi)</span>' : "") +
      '<small>' + echapper(l.grade) + (l.classe ? " · " + echapper(l.classe) : "") + (l.en_ligne ? ' · <b class="live">en ligne</b>' : "") + "</small></div>" +
      '<div class="clas-pts">' + l.points_rang.toLocaleString("fr-FR") + "</div></div>";
  }

  function afficher() {
    const podium = el("classPodium"), liste = el("classListe"), info = el("classInfo");
    if (!lignes.length) {
      podium.innerHTML = "";
      liste.innerHTML = '<div class="vide">Personne dans ce classement pour le moment.</div>';
      info.textContent = "";
      return;
    }
    podium.innerHTML = lignes.slice(0, 3).map(carteTop).join("");
    liste.innerHTML = lignes.slice(3).map(ligne).join("");

    const moi = lignes.find(function (l) { return l.moi; });
    if (moi) {
      const devant = lignes[moi.pos - 2];
      const derriere = lignes[moi.pos];
      info.innerHTML = "Tu es <b>#" + moi.pos + "</b> avec " + moi.points_rang + " RP." +
        (devant ? " Ton rival : <b>" + echapper(devant.nom) + "</b>, à " + (devant.points_rang - moi.points_rang) + " RP devant toi." :
                  " Tu mènes le classement : " + (derriere ? echapper(derriere.nom) + " te poursuit à " + (moi.points_rang - derriere.points_rang) + " RP." : "personne ne te rattrape.")) ;
    } else if (Api.connecte()) {
      info.textContent = "Tu n'es pas encore dans le top 20 : continue de monter en rang dans l'appli.";
    } else {
      info.innerHTML = 'Connecte-toi (page <a href="compte.html#auth" class="lien">Mon compte</a>) pour te voir dans le classement.';
    }
  }

  function remplirClasses(liste) {
    if (classe) return;                       // on ne touche pas la liste pendant un filtrage
    const vues = [];
    liste.forEach(function (l) { if (l.classe && vues.indexOf(l.classe) < 0) vues.push(l.classe); });
    classesVues = vues.sort();
    const sel = el("classFiltre");
    sel.innerHTML = '<option value="">Toutes les classes</option>' +
      classesVues.map(function (c) { return '<option value="' + echapper(c) + '">' + echapper(c) + "</option>"; }).join("");
  }

  async function charger() {
    const statut = el("classStatut");
    statut.textContent = "Chargement…";
    const r = await Api.get("/api/public/classement" + (classe ? "?classe=" + encodeURIComponent(classe) : ""), { surveiller: false });
    if (!r.ok) {
      statut.textContent = r.reseau ? "Le serveur est injoignable pour le moment." : r.message;
      return;
    }
    lignes = r.data.classement || [];
    remplirClasses(lignes);
    statut.textContent = "Mis à jour à " + new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    afficher();
  }

  function demarrer() {
    el("classFiltre").addEventListener("change", function (e) { classe = e.target.value; charger(); });
    el("classActualiser").addEventListener("click", charger);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entrees) { visible = entrees[0].isIntersecting; if (visible) charger(); }, { threshold: 0.1 })
        .observe(el("classement"));
    } else visible = true;
    setInterval(function () { if (visible && !document.hidden) charger(); }, DELAI_DIRECT);
    document.addEventListener("compte-change", charger);
    charger();
  }
  return { charger: charger, demarrer: demarrer };
})();
