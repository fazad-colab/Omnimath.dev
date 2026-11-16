// Compte : même compte que l'appli (connexion, inscription, vérification e-mail), profil, tableau de bord.
// Les chiffres de l'appli (rang, points, série…) viennent du serveur ; les stats du quiz du site sont enregistrées
// dans le profil « site » du même compte (ou sur l'appareil si on n'est pas connecté).
const Compte = (function () {
  const CLE_LOCAL = "omnimath_site_local";
  const CLE_CACHE = "omnimath_compte_cache";

  let compte = null;
  let site = profilVide();
  let verification = false;
  let minuteur = null;

  const el = function (id) { return document.getElementById(id); };
  const echapper = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  };

  function profilVide() {
    return { xp: 0, sessions: 0, meilleur: 0, combo: 0, cours: 0, reponses: 0, bonnes: 0, jours: {}, historique: [] };
  }
  function lire(cle) {
    try { return JSON.parse(localStorage.getItem(cle)); } catch (e) { return null; }
  }
  function aujourdhui(decalage) {
    const d = new Date();
    d.setDate(d.getDate() - (decalage || 0));
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function message(id, texte, bon) {
    const m = el(id);
    if (!m) return;
    m.textContent = texte || "";
    m.className = "msg-form " + (texte ? (bon ? "ok" : "ko") : "");
  }
  function afficherBloc(id, voir) {
    const b = el(id);
    if (b) b.classList.toggle("hidden", !voir);
  }

  // ---------------------------------------------------------------- données de l'appli
  function memoriser(c) {
    compte = c;
    if (c) localStorage.setItem(CLE_CACHE, JSON.stringify(c));
    else localStorage.removeItem(CLE_CACHE);
    currentUser = c ? { pseudo: c.nom } : null;         // utilisé par les rappels de script.js
    window.CompteActuel = c ? { points: c.points_de_rang || 0, nom: c.nom } : { points: null, nom: "" };
    rafraichir();
    document.dispatchEvent(new CustomEvent("compte-change"));
  }

  async function chargerMoi() {
    const r = await Api.get("/api/moi");
    if (r.ok && r.data.compte) { memoriser(r.data.compte); return true; }
    return false;
  }

  // ---------------------------------------------------------------- profil « site » (stats du quiz)
  function siteVideLocal() {
    return !site.sessions && !site.xp && !site.cours;
  }
  async function chargerSite() {
    const local = lire(CLE_LOCAL);
    if (!Api.connecte()) { site = Object.assign(profilVide(), local || {}); return; }
    const r = await Api.get("/api/site/profil");
    const distant = (r.ok && r.data.profil) || {};
    site = Object.assign(profilVide(), distant);
    if (siteVideLocal() && local && (local.sessions || local.xp || local.cours)) {   // pratique faite avant de se connecter
      site = Object.assign(profilVide(), local);
      sauverSite(true);
    }
  }
  function sauverSite(vite) {
    localStorage.setItem(CLE_LOCAL, JSON.stringify(site));
    if (!Api.connecte()) return;
    clearTimeout(minuteur);
    minuteur = setTimeout(function () { Api.post("/api/site/profil", { profil: site }); }, vite ? 50 : 1200);
  }
  function noter(texte) {
    site.historique.push({ t: Date.now(), txt: texte });
    if (site.historique.length > 12) site.historique.shift();
  }

  function quizFini(detail) {
    const pct = detail.percent || 0;
    const combo = detail.combo || 0;
    const gain = Math.max(20, Math.round(pct * 1.6 + combo * 10));
    site.sessions += 1;
    site.reponses += detail.total || 0;
    site.bonnes += detail.bonnes || 0;
    site.meilleur = Math.max(site.meilleur, pct);
    site.combo = Math.max(site.combo, combo);
    site.xp += gain;
    const j = aujourdhui();
    site.jours[j] = (site.jours[j] || 0) + 1;
    noter("Quiz terminé : " + pct + " % (combo x" + combo + ")");
    sauverSite();
    rafraichir();
    showNotificationBubble((compte ? compte.nom + ", " : "") + "+" + gain + " XP du quiz");
  }
  function coursLu(titre) {
    site.cours += 1;
    noter("Cours consulté : " + titre);
    sauverSite();
    rafraichir();
  }

  // ---------------------------------------------------------------- affichage
  function texte(id, v) { const e = el(id); if (e) e.textContent = v; }

  function majProfil() {
    afficherBloc("userProfilePanel", !!compte);
    afficherBloc("authVisiteur", !compte && !verification);
    afficherBloc("verifPanel", verification);
    if (!compte) return;

    const pts = compte.points_de_rang || 0;
    const d = Rangs.details(pts);
    texte("profilePseudo", compte.nom);
    texte("profileId", compte.identifiant);
    texte("profileEmail", compte.email || "—");
    const etat = el("profileEmailEtat");
    if (etat) { etat.textContent = compte.email_verifie ? "vérifié" : "non vérifié"; etat.className = "pastille-etat " + (compte.email_verifie ? "ok" : "ko"); }
    texte("profileIle", compte.ile || "—");
    el("profileBadge").innerHTML = Rangs.badgeHtml(d.idx, 96);
    texte("profileRang", d.rang.nom);
    el("profileRang").style.color = d.rang.couleur;
    texte("profileRangTitre", d.rang.titre);
    texte("profileRangPts", pts.toLocaleString("fr-FR") + " RP");
    el("profileRangJauge").innerHTML = Rangs.jaugeHtml(d.pourcent, d.rang.couleur, 20);
    texte("profileRangSuite", d.suivant ? (d.seuil - d.dansRang) + " RP avant " + d.suivant.nom : "Rang maximal atteint");
    texte("profileNivProfil", compte.niveau_profil || 1);
    texte("profileXpApp", (compte.xp || 0).toLocaleString("fr-FR"));
    texte("profileSerie", (compte.serie_jours || 0) + " j");
    const tot = compte.total || 0;
    texte("profilePrecision", tot ? Math.round(100 * (compte.bonnes || 0) / tot) + " %" : "—");
    texte("profileParties", compte.parties || 0);

    // chapitres forts / faibles (au moins 3 réponses)
    const lignes = [];
    Object.keys(compte.stats_chapitres || {}).forEach(function (nom) {
      const v = compte.stats_chapitres[nom];
      if (v && v[1] >= 3) lignes.push({ nom: nom, p: Math.round(100 * v[0] / v[1]) });
    });
    const forts = lignes.filter(function (l) { return l.p >= 60; }).sort(function (a, b) { return b.p - a.p; }).slice(0, 3);
    const faibles = lignes.filter(function (l) { return l.p < 60; }).sort(function (a, b) { return a.p - b.p; }).slice(0, 3);
    const puce = function (l, c) { return '<span class="chip-chap ' + c + '">' + echapper(l.nom) + " · " + l.p + " %</span>"; };
    el("profileForts").innerHTML = forts.length ? forts.map(function (l) { return puce(l, "fort"); }).join("") : '<span class="vide">pas encore assez de réponses</span>';
    el("profileFaibles").innerHTML = faibles.length ? faibles.map(function (l) { return puce(l, "faible"); }).join("") : '<span class="vide">pas encore assez de réponses</span>';

    texte("profileLevel", "Niveau " + getUserLevelFromXp(site.xp));
    texte("profileXp", site.xp.toLocaleString("fr-FR"));
    texte("profileBest", site.meilleur + " %");
    texte("profileSync", "Synchronisé avec l'appli à " + new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }));
  }

  function majCarteAppli() {
    const zone = el("carteAppliContenu");
    if (!zone) return;
    if (!compte) {
      zone.innerHTML = '<div class="appli-vide"><p>Connecte-toi avec le compte de l\'appli pour voir ici ton rang, tes points et ta série.</p>' +
        '<a href="#auth" class="bouton-neon">Se connecter</a></div>';
      return;
    }
    const d = Rangs.details(compte.points_de_rang || 0);
    zone.innerHTML = '<div class="appli-ligne" style="--c:' + d.rang.couleur + '"><div class="appli-badge">' + Rangs.badgeHtml(d.idx, 84) + "</div>" +
      '<div class="appli-infos"><div class="appli-rang">' + d.rang.nom + '</div><div class="appli-titre">' + d.rang.titre + "</div>" +
      Rangs.jaugeHtml(d.pourcent, d.rang.couleur, 20) +
      '<div class="appli-suite">' + (d.suivant ? d.dansRang + " / " + d.seuil + " RP · " + (d.seuil - d.dansRang) + " RP avant " + d.suivant.nom : "Rang maximal") + "</div></div>" +
      '<div class="appli-chiffres"><div><b>' + (compte.points_de_rang || 0) + "</b><span>RP</span></div><div><b>" + (compte.serie_jours || 0) +
      "</b><span>jours de suite</span></div><div><b>" + (compte.niveau_mascotte || 1) + "</b><span>niveau Locky</span></div></div></div>";
  }

  function majTableau() {
    const pctMoyen = site.reponses ? Math.round(100 * site.bonnes / site.reponses) : 0;
    const auj = site.jours[aujourdhui()] || 0;
    texte("statScore", pctMoyen + "%");
    texte("statCombo", "x" + site.combo);
    texte("statSessions", site.sessions);
    texte("statCourses", site.cours);
    texte("trendScore", site.reponses ? site.reponses + " réponses données" : "Aucune réponse pour l'instant");
    texte("trendCombo", site.meilleur ? "Meilleur score : " + site.meilleur + " %" : "Pas encore de record");
    texte("trendSessions", auj ? "+" + auj + " aujourd'hui" : "Aucune aujourd'hui");
    texte("trendCourses", site.cours ? "à relire quand tu veux" : "Ouvre un cours !");

    // sept derniers jours
    const noms = ["D", "L", "M", "M", "J", "V", "S"];
    const jours = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      jours.push({ cle: aujourdhui(i), n: noms[d.getDay()] });
    }
    const maxi = Math.max.apply(null, jours.map(function (j) { return site.jours[j.cle] || 0; }).concat([1]));
    el("weekBars").innerHTML = jours.map(function (j) {
      const v = site.jours[j.cle] || 0;
      return '<div class="bar-group"><span class="bar" title="' + v + ' session(s)" style="height:' + Math.max(4, Math.round(100 * v / maxi)) + '%"></span><label>' + j.n + "</label></div>";
    }).join("");
    const total7 = jours.reduce(function (a, j) { return a + (site.jours[j.cle] || 0); }, 0);
    texte("weekTotal", total7 + " session" + (total7 > 1 ? "s" : "") + " sur 7 jours");

    const liste = el("activityList");
    const histo = site.historique.slice().reverse().slice(0, 8);
    liste.innerHTML = histo.length ? histo.map(function (h, i) {
      const couleur = ["green", "blue", "gold", "purple"][i % 4];
      return '<li><span class="dot ' + couleur + '"></span> ' + echapper(h.txt) + ' <small class="quand">' + depuis(h.t) + "</small></li>";
    }).join("") : '<li class="vide">Rien pour l\'instant : lance un quiz ou ouvre un cours.</li>';
  }
  function depuis(t) {
    const s = Math.floor((Date.now() - t) / 1000);
    if (s < 60) return "à l'instant";
    if (s < 3600) return "il y a " + Math.floor(s / 60) + " min";
    if (s < 86400) return "il y a " + Math.floor(s / 3600) + " h";
    return "il y a " + Math.floor(s / 86400) + " j";
  }

  function majMascotte() {
    const carte = document.querySelector(".owl-card");
    if (!carte) return;
    const niveau = compte ? (compte.niveau_mascotte || 1) : getUserLevelFromXp(site.xp);
    carte.classList.remove("evolved", "human-form");
    let msg = "Continue tes entraînements, la constance fait gagner les meilleurs scores.";
    if (niveau >= 7) { carte.classList.add("human-form"); msg = "Ton niveau est très élevé : tu es devenu un mentor. Continue d'inspirer les autres."; }
    else if (niveau >= 3) { carte.classList.add("evolved"); msg = "Tu avances bien. Continue pour faire grandir ta performance."; }
    texte("lockyMsg", "“" + msg + "”");
    texte("lockyNiveau", compte ? "Niveau " + niveau + " • " + Rangs.details(compte.points_de_rang || 0).rang.nom : "Niveau " + niveau + " • visiteur");
  }

  function rafraichir() {
    texte("sessionState", compte ? "Connecté · " + compte.nom : "Visiteur");
    majProfil();
    majCarteAppli();
    majTableau();
    majMascotte();
  }

  // ---------------------------------------------------------------- formulaires
  function bloquer(form, etat) {
    form.querySelectorAll("button[type=submit]").forEach(function (b) { b.disabled = etat; b.classList.toggle("occupe", etat); });
  }

  async function seConnecter(e) {
    e.preventDefault();
    const f = e.target;
    const corps = {
      nom: el("loginNom").value.trim(), identifiant: el("loginId").value.trim(), email: el("loginEmail").value.trim(),
      ile: el("loginIle").value, mot_de_passe: el("loginPassword").value
    };
    if (!corps.nom || !corps.identifiant || !corps.email || !corps.ile || !corps.mot_de_passe) {
      return message("authMessage", "Remplis tous les champs : ils doivent être identiques à ceux de ton compte dans l'appli.", false);
    }
    bloquer(f, true);
    message("authMessage", "Connexion…", true);
    const r = await Api.post("/api/connexion", corps, { surveiller: false });
    bloquer(f, false);
    if (!r.ok) return message("authMessage", r.message || "Connexion impossible.", false);
    Api.definirJeton(r.data.jeton);
    if (r.data.verification_requise && !r.data.connecte) {
      verification = true;
      message("authMessage", "", true);
      majProfil();
      return message("verifMessage", r.data.message || "Un code t'a été envoyé par e-mail.", true);
    }
    f.reset();
    memoriser(r.data.compte);
    await chargerSite();
    rafraichir();
    message("authMessage", "", true);
    showNotificationBubble("Bienvenue " + compte.nom + " !");
  }

  async function sInscrire(e) {
    e.preventDefault();
    const f = e.target;
    const mdp = el("regPassword").value;
    const corps = { nom: el("regNom").value.trim(), ile: el("regIle").value, email: el("regEmail").value.trim(), mot_de_passe: mdp };
    if (corps.nom.length < 2 || !corps.ile || !corps.email || mdp.length < 6) {
      return message("authMessage", "Nom (2 lettres min.), île, e-mail et mot de passe (6 caractères min.) sont obligatoires.", false);
    }
    if (mdp !== el("regPassword2").value) return message("authMessage", "Les deux mots de passe sont différents.", false);
    bloquer(f, true);
    message("authMessage", "Création du compte…", true);
    const r = await Api.post("/api/inscription", corps, { surveiller: false });
    bloquer(f, false);
    if (!r.ok) return message("authMessage", r.message || "Inscription impossible.", false);
    Api.definirJeton(r.data.jeton);
    f.reset();
    if (r.data.verification_requise) {
      verification = true;
      majProfil();
      return message("verifMessage", "Compte créé. Ton identifiant : " + r.data.identifiant + " (note-le). Entre le code reçu par e-mail.", true);
    }
    await chargerMoi();
    await chargerSite();
    rafraichir();
    message("authMessage", "", true);
    showNotificationBubble("Compte créé ! Ton identifiant : " + r.data.identifiant);
  }

  async function verifier(e) {
    e.preventDefault();
    const code = el("verifCode").value.trim();
    if (!/^\d{6}$/.test(code)) return message("verifMessage", "Le code contient 6 chiffres.", false);
    const r = await Api.post("/api/verifier_email", { code: code }, { surveiller: false });
    if (!r.ok) return message("verifMessage", r.message || "Code incorrect ou expiré.", false);
    verification = false;
    el("verifCode").value = "";
    memoriser(r.data.compte);
    await chargerSite();
    rafraichir();
    showNotificationBubble("E-mail vérifié, bienvenue !");
  }
  async function renvoyerCode() {
    const r = await Api.post("/api/renvoyer_code", {}, { surveiller: false });
    message("verifMessage", r.ok ? (r.data.email_envoye ? "Nouveau code envoyé." : "L'envoi d'e-mails n'est pas disponible pour l'instant.") : r.message, r.ok);
  }
  function annulerVerification() {
    verification = false;
    Api.definirJeton("");
    majProfil();
  }

  function sortirLocalement(texteBulle) {
    Api.definirJeton("");
    verification = false;
    clearTimeout(minuteur);
    memoriser(null);
    site = Object.assign(profilVide(), lire(CLE_LOCAL) || {});
    rafraichir();
    if (texteBulle) showNotificationBubble(texteBulle);
  }
  async function seDeconnecter() {
    await Api.post("/api/deconnexion", {}, { surveiller: false });
    sortirLocalement("Déconnexion réussie.");
  }

  // changements de compte (mêmes règles que dans l'appli : le mot de passe est redemandé)
  async function changer(chemin, corps, idMsg, succes) {
    message(idMsg, "Envoi…", true);
    const r = await Api.post(chemin, corps);
    if (!r.ok) return message(idMsg, r.message || "Modification impossible.", false);
    message(idMsg, r.data.message || "C'est fait.", true);
    if (succes) succes(r);
  }
  function brancherReglages() {
    el("mdpForm").addEventListener("submit", function (e) {
      e.preventDefault();
      const nouveau = el("mdpNouveau").value;
      if (nouveau.length < 6) return message("mdpMessage", "Au moins 6 caractères.", false);
      if (nouveau !== el("mdpNouveau2").value) return message("mdpMessage", "Les deux mots de passe sont différents.", false);
      changer("/api/compte/mot_de_passe", { ancien: el("mdpAncien").value, nouveau: nouveau }, "mdpMessage", function () { e.target.reset(); });
    });
    el("emailForm").addEventListener("submit", function (e) {
      e.preventDefault();
      changer("/api/compte/email", { email: el("emailNouveau").value.trim(), mot_de_passe: el("emailMdp").value }, "emailMessage", async function () {
        e.target.reset();
        await chargerMoi();
        verification = true;
        majProfil();
        message("verifMessage", "Un code a été envoyé à ta nouvelle adresse.", true);
      });
    });
    el("ileForm").addEventListener("submit", function (e) {
      e.preventDefault();
      changer("/api/compte/ile", { ile: el("ileNouvelle").value }, "ileMessage", chargerMoi);
    });
  }

  // ---------------------------------------------------------------- démarrage
  function demarrer() {
    ["loginIle", "regIle", "ileNouvelle"].forEach(function (id) {
      el(id).innerHTML = '<option value="">Choisir</option>' + ILES.map(function (i) { return '<option value="' + i + '">' + i + "</option>"; }).join("");
    });

    el("showLoginTab").addEventListener("click", function () {
      el("showLoginTab").classList.add("active"); el("showRegisterTab").classList.remove("active");
      afficherBloc("loginFormBox", true); afficherBloc("registerFormBox", false); message("authMessage", "");
    });
    el("showRegisterTab").addEventListener("click", function () {
      el("showRegisterTab").classList.add("active"); el("showLoginTab").classList.remove("active");
      afficherBloc("registerFormBox", true); afficherBloc("loginFormBox", false); message("authMessage", "");
    });
    el("loginForm").addEventListener("submit", seConnecter);
    el("registerForm").addEventListener("submit", sInscrire);
    el("verifForm").addEventListener("submit", verifier);
    el("verifRenvoi").addEventListener("click", renvoyerCode);
    el("verifAnnuler").addEventListener("click", annulerVerification);
    el("logoutBtn").addEventListener("click", seDeconnecter);
    el("notifyBtn").addEventListener("click", askNotificationPermission);
    el("actualiserBtn").addEventListener("click", async function () {
      const ok = await chargerMoi();
      await chargerSite();
      rafraichir();
      showNotificationBubble(ok ? "Données de l'appli mises à jour." : "Serveur injoignable pour le moment.");
    });
    el("copierIdBtn").addEventListener("click", function () {
      if (compte && navigator.clipboard) navigator.clipboard.writeText(compte.identifiant).then(function () { showNotificationBubble("Identifiant copié."); });
    });
    brancherReglages();

    document.addEventListener("quizFinished", function (e) { quizFini(e.detail || {}); });
    document.addEventListener("session-expiree", function () { if (Api.connecte()) sortirLocalement("Session expirée : reconnecte-toi."); });

    // état au chargement : on affiche tout de suite ce qu'on connaît, puis on met à jour depuis le serveur
    site = Object.assign(profilVide(), lire(CLE_LOCAL) || {});
    const cache = lire(CLE_CACHE);
    if (Api.connecte() && cache) memoriser(cache);
    else rafraichir();
    if (Api.connecte()) {
      chargerMoi().then(chargerSite).then(rafraichir);
      Api.get("/api/ping");
    }
    // la progression faite dans l'appli apparaît d'elle-même sur le site
    setInterval(function () {
      if (Api.connecte() && !document.hidden && !verification) { chargerMoi(); Api.get("/api/ping"); }
    }, 60000);
  }

  return { demarrer: demarrer, majTableau: majTableau, coursLu: coursLu };
})();
