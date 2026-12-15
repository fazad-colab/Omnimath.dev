// Joueurs et défis : recherche, joueurs en ligne, fiche statistiques, invitations de duel.
// Un défi accepté crée une salle (code à 6 chiffres) ; la partie se joue dans l'application, jamais sur le site.
const Joueurs = (function () {
  let invitations = [];
  const vus = new Set();
  let minuteurs = [];
  let enLigneCharge = false;
  const LIBELLE = { attente: "En attente", accepte: "Accepté", refuse: "Refusé", expire: "Expiré", annule: "Annulé" };

  const moi = function () { const c = Compte.actuel(); return c ? c.identifiant : ""; };

  function kpi(v, l) { return h("div", { class: "kpi" }, h("b", null, v), h("span", null, l)); }

  function ligneJoueur(j) {
    const c = j.identifiant === moi();
    return h("div", { class: "ligne" },
      h("span", { class: "rond" + (j.en_ligne ? " on" : "") }, initiales(j.nom)),
      h("div", { class: "qui" }, h("b", null, j.nom + (c ? " (toi)" : "")),
        h("span", null, [j.grade, j.niveau || j.classe, j.en_ligne ? "🟢 en ligne" : "dernière connexion " + j.derniere_connexion].filter(Boolean).join(" · "))),
      h("div", { class: "acts" },
        h("button", { class: "btn btn-ghost btn-sm", type: "button", onclick: function () { ouvrirFiche(j.identifiant); } }, "Statistiques"),
        c ? null : h("button", { class: "btn btn-main btn-sm", type: "button", onclick: function (e) { defier(j, e.currentTarget); } }, "⚔️ Défier")));
  }

  async function chargerEnLigne() {
    const zone = $("listeEnLigne");
    const r = await Api.get("/api/joueurs/en_ligne");
    if (!r.ok) return vider(zone).append(h("p", { class: "vide" }, r.message));
    enLigneCharge = true;
    vider(zone);
    if (!r.data.joueurs.length) zone.append(h("p", { class: "vide" }, "Personne d'autre n'est en ligne pour l'instant. Reviens bientôt !"));
    r.data.joueurs.forEach(function (j) { zone.append(ligneJoueur(j)); });
  }

  async function rechercher(e) {
    e.preventDefault();
    const q = $("qJoueur").value.trim(), zone = $("resRecherche");
    if (q.length < 2) return vider(zone).append(h("p", { class: "vide" }, "Tape au moins 2 caractères."));
    const r = await Api.get("/api/joueurs/recherche?q=" + encodeURIComponent(q));
    vider(zone);
    if (!r.ok) return zone.append(h("p", { class: "vide" }, r.message));
    if (!r.data.joueurs.length) zone.append(h("p", { class: "vide" }, "Aucun joueur trouvé. Vérifie l'orthographe ou l'identifiant."));
    r.data.joueurs.forEach(function (j) { zone.append(ligneJoueur(j)); });
  }

  async function ouvrirFiche(ident) {
    const zone = vider($("ficheJoueur"));
    zone.append(h("p", { class: "muted" }, "Chargement…"));
    $("modalJoueur").hidden = false;
    const r = await Api.get("/api/joueur/" + encodeURIComponent(ident));
    vider(zone);
    if (!r.ok) return zone.append(h("p", { class: "msg ko" }, r.message));
    const j = r.data;
    const idx = Rangs.indexDepuisNom(j.grade), rg = Rangs.liste[idx];
    const chap = h("div");
    const badge = h("span", { class: "fiche-badge" });
    zone.append(
      h("div", { class: "ligne sans-cadre" }, badge,
        h("div", { class: "qui" }, h("h2", { id: "titreJoueur", class: "sans-marge" }, j.nom),
          h("span", null, [j.niveau || j.classe, j.en_ligne ? "🟢 en ligne" : "dernière connexion " + j.derniere_connexion].filter(Boolean).join(" · ")))),
      h("p", { class: "mt" }, h("span", { class: "grade", style: "background:" + rg.couleur }, j.grade), " ", h("span", { class: "muted" }, rg.titre + " · niveau " + j.niveau_profil + " · " + nombre(j.points_rang) + " RP")),
      h("div", { class: "kpis" }, kpi(nombre(j.parties), "parties"), kpi(j.precision + " %", "précision"), kpi(nombre(j.serie_jours), "jours de suite"),
        kpi(nombre(j.bonnes), "bonnes réponses"), kpi(nombre(j.total), "réponses"), kpi(j.identifiant, "identifiant")),
      h("h3", { class: "mt" }, "Chapitres travaillés"), chap,
      j.identifiant === moi() ? null : h("div", { class: "btn-row mt" },
        h("button", { class: "btn btn-main", type: "button", onclick: function (e) { defier(j, e.currentTarget); } }, "⚔️ Défier " + j.nom)));
    badge.innerHTML = Rangs.badgeHtml(idx, 56);
    listeChapitres(chap, j.stats_chapitres);
  }

  function listeChapitres(zone, stats) {
    const lignes = Object.entries(stats || {}).filter(function (x) { return x[1] && x[1][1] > 0; }).sort(function (a, b) { return b[1][1] - a[1][1]; }).slice(0, 10);
    if (!lignes.length) return zone.append(h("p", { class: "vide" }, "Pas encore de statistiques par chapitre."));
    lignes.forEach(function (x) {
      const p = Math.round((100 * x[1][0]) / x[1][1]);
      zone.append(h("div", { class: "chap" }, h("span", null, x[0]), h("div", { class: "barre" }, h("i", { style: "width:" + p + "%" })), h("span", null, p + " %")));
    });
  }

  // ---------------------------------------------------------------- défis
  async function defier(joueur, bouton) {
    await occupe(bouton, async function () {
      const r = await Api.post("/api/duel/inviter", { cible: joueur.identifiant, nb_questions: 10 });
      if (!r.ok) return toast(r.message, true);
      toast(r.data.message || "Invitation envoyée !");
      $("modalJoueur").hidden = true;
      await chargerInvitations(false);
      document.dispatchEvent(new CustomEvent("ouvrir-onglet", { detail: "defis" }));
    })();
  }

  function notifier(titre) {
    toast(titre);
    try { if (document.hidden && "Notification" in window && Notification.permission === "granted") new Notification("Omnimath", { body: titre, icon: "assets/favicon.png" }); } catch (e) { /* ignoré */ }
  }

  async function chargerInvitations(premier) {
    if (!Api.connecte() || !Compte.actuel()) return;
    const r = await Api.get("/api/duel/boite", { surveiller: false });
    if (!r.ok) return;
    invitations = r.data.invitations;
    invitations.forEach(function (i) {
      if (i.sens === "recue" && i.statut === "attente" && !vus.has(i.id)) { vus.add(i.id); if (!premier) notifier("⚔️ " + i.joueur_nom + " te défie !"); }
      if (i.sens === "envoyee" && i.statut === "accepte" && !vus.has("a" + i.id)) { vus.add("a" + i.id); if (!premier) notifier("✅ " + i.joueur_nom + " a accepté ton défi ! Ouvre l'application."); }
    });
    dessinerDefis(r.data.a_repondre);
  }

  function dessinerDefis(aRepondre) {
    const b = $("badgeInvit"), n = $("nbDefis");
    b.hidden = !aRepondre; n.hidden = !aRepondre;
    if (aRepondre) { b.textContent = "⚔️ " + aRepondre + (aRepondre > 1 ? " défis" : " défi") + " à relever"; n.textContent = aRepondre; }
    remplir("defisRecus", invitations.filter(function (i) { return i.sens === "recue"; }), "Aucune invitation reçue.");
    remplir("defisEnvoyes", invitations.filter(function (i) { return i.sens === "envoyee"; }), "Tu n'as défié personne pour l'instant.");
  }

  function remplir(id, liste, vide) {
    const zone = vider($(id));
    if (!liste.length) return zone.append(h("p", { class: "vide" }, vide));
    liste.forEach(function (i) {
      const actions = h("div", { class: "acts" });
      if (i.statut === "attente" && i.sens === "recue") {
        actions.append(
          h("button", { class: "btn btn-main btn-sm", type: "button", onclick: function (e) { repondre(i, true, e.currentTarget); } }, "Accepter"),
          h("button", { class: "btn btn-ghost btn-sm", type: "button", onclick: function (e) { repondre(i, false, e.currentTarget); } }, "Refuser"));
      } else if (i.statut === "attente") {
        actions.append(h("button", { class: "btn btn-ghost btn-sm", type: "button", onclick: function (e) { annuler(i, e.currentTarget); } }, "Annuler"));
      }
      const detail = i.statut === "accepte" && i.code_pin
        ? h("span", null, "Salle ", h("span", { class: "codepin" }, i.code_pin), " — ouvre l'application : elle te propose de rejoindre.")
        : h("span", null, LIBELLE[i.statut] + (i.statut === "attente" ? " · expire dans " + Math.ceil(i.expire_dans / 60) + " min" : "") + " · " + i.nb_questions + " questions · " + i.classe);
      zone.append(h("div", { class: "ligne ligne-large" },
        h("span", { class: "rond" + (i.en_ligne ? " on" : "") }, initiales(i.joueur_nom)),
        h("div", { class: "qui" }, h("b", null, (i.sens === "recue" ? "De " : "Pour ") + i.joueur_nom), detail), actions));
    });
  }

  async function repondre(inv, accepter, bouton) {
    await occupe(bouton, async function () {
      const r = await Api.post("/api/duel/repondre", { id: inv.id, accepter: accepter });
      if (!r.ok) toast(r.message, true);
      else toast(accepter ? "Défi accepté ! Ouvre l'application pour jouer (salle " + r.data.code_pin + ")." : "Invitation refusée.");
      chargerInvitations(false);
    })();
  }
  async function annuler(inv, bouton) {
    await occupe(bouton, async function () {
      const r = await Api.post("/api/duel/annuler", { id: inv.id });
      if (!r.ok) toast(r.message, true);
      chargerInvitations(false);
    })();
  }

  // ---------------------------------------------------------------- présence et rafraîchissement
  function arreter() { minuteurs.forEach(clearInterval); minuteurs = []; invitations = []; vus.clear(); enLigneCharge = false; }
  function demarrerMinuteurs() {
    arreter();
    const ping = function () { if (Api.connecte() && !document.hidden) Api.post("/api/ping", {}, { surveiller: false }); };
    ping();
    chargerInvitations(true);
    minuteurs = [setInterval(ping, DELAI_PRESENCE), setInterval(function () { if (!document.hidden) chargerInvitations(false); }, DELAI_DEFIS)];
  }

  function demarrer() {
    $("formRecherche").addEventListener("submit", rechercher);
    $("majEnLigne").addEventListener("click", chargerEnLigne);
    $("badgeInvit").addEventListener("click", function () { $("espace").scrollIntoView({ behavior: "smooth" }); document.dispatchEvent(new CustomEvent("ouvrir-onglet", { detail: "defis" })); });
    $("btnNotifs").addEventListener("click", async function () {
      if (!("Notification" in window)) return toast("Ton navigateur ne gère pas les notifications.", true);
      const p = await Notification.requestPermission();
      toast(p === "granted" ? "Notifications activées : tu seras prévenu des défis." : "Notifications refusées.", p !== "granted");
    });
    document.addEventListener("onglet", function (e) {
      if (e.detail === "joueurs" && !enLigneCharge) chargerEnLigne();
      if (e.detail === "defis") chargerInvitations(false);
    });
    document.addEventListener("compte-change", function () { if (Compte.actuel()) demarrerMinuteurs(); else arreter(); });
    document.addEventListener("visibilitychange", function () { if (!document.hidden && Compte.actuel()) chargerInvitations(false); });
  }
  return { demarrer: demarrer, chargerInvitations: chargerInvitations };
})();
