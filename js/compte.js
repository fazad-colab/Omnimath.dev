// Compte : le MÊME compte que dans l'application (connexion avec e-mail + mot de passe seulement).
// Tout vient du serveur : rien du compte n'est copié dans le navigateur, seul le jeton de session y est gardé.
const Compte = (function () {
  let compte = null;
  let verification = false;

  // ---------------------------------------------------------------- état
  function memoriser(c) {
    compte = c;
    window.CompteActuel = c ? { points: c.points_de_rang || 0, nom: c.nom, identifiant: c.identifiant } : { points: null, nom: "", identifiant: "" };
    rafraichir();
    document.dispatchEvent(new CustomEvent("compte-change"));
  }

  async function chargerMoi() {
    const r = await Api.get("/api/moi");
    if (r.ok && r.data.compte) { memoriser(r.data.compte); return true; }
    return false;
  }

  function sortir(texte) {
    Api.definirJeton("");
    verification = false;
    memoriser(null);
    if (texte) toast(texte);
  }

  // ---------------------------------------------------------------- affichage
  function montrer(id, voir) { const e = $(id); if (e) e.hidden = !voir; }
  function texte(id, v) { const e = $(id); if (e) e.textContent = v; }

  function rafraichir() {
    const connecte = !!compte;
    montrer("authSection", !connecte);
    montrer("authVisiteur", !verification);
    montrer("verifPanel", verification);
    montrer("espace", connecte);
    texte("btnCompte", connecte ? "Mon espace" : "Connexion");
    document.querySelectorAll("[data-visiteur]").forEach(function (e) { e.hidden = connecte; });
    document.querySelectorAll("[data-connecte]").forEach(function (e) { e.hidden = !connecte; });
    if (!connecte || !$("espace")) return;      // les autres pages n'ont que l'en-tête à mettre à jour
    texte("espaceTitre", "Bonjour " + compte.nom);
    texte("espaceSous", (compte.niveau ? "Classe : " + compte.niveau : "Classe non renseignée") + " · Île : " + (compte.ile || "—"));
    majCarteRang();
    majStats();
    majReglages();
    majFormulaireProfil();
  }

  function majCarteRang() {
    const zone = $("carteRang");
    const d = Rangs.details(compte.points_de_rang || 0);
    vider(zone).append(
      h("div", { class: "appli-ligne", style: "--c:" + d.rang.couleur },
        h("div", { class: "appli-badge" }),
        h("div", { class: "appli-infos" },
          h("div", { class: "appli-rang" }, d.rang.nom),
          h("div", { class: "appli-titre" }, d.rang.titre),
          h("div", { class: "jauge-hote" }),
          h("div", { class: "appli-suite" }, d.suivant ? d.dansRang + " / " + d.seuil + " RP · " + (d.seuil - d.dansRang) + " RP avant " + d.suivant.nom : "Rang maximal atteint")),
        h("div", { class: "appli-chiffres" },
          h("div", null, h("b", null, nombre(compte.points_de_rang || 0)), h("span", null, "RP")),
          h("div", null, h("b", null, nombre(compte.serie_jours || 0)), h("span", null, "jours de suite")),
          h("div", null, h("b", null, compte.niveau_mascotte || 1), h("span", null, "niveau Locky")))));
    // le badge et la jauge sont produits par rangs.js (HTML interne de confiance, sans donnée du serveur)
    zone.querySelector(".appli-badge").innerHTML = Rangs.badgeHtml(d.idx, 84);
    zone.querySelector(".jauge-hote").innerHTML = Rangs.jaugeHtml(d.pourcent, d.rang.couleur, 20);
  }

  function chip(l, classe) { return h("span", { class: "chip-chap " + classe }, l.nom + " · " + l.p + " %"); }

  function majStats() {
    const tot = compte.total || 0;
    texte("sNiveauProfil", compte.niveau_profil || 1);
    texte("sXp", nombre(compte.xp || 0));
    texte("sPrecision", tot ? Math.round((100 * (compte.bonnes || 0)) / tot) + " %" : "—");
    texte("sParties", nombre(compte.parties || 0));
    texte("sReponses", nombre(tot));
    const lignes = [];
    Object.keys(compte.stats_chapitres || {}).forEach(function (nom) {
      const v = compte.stats_chapitres[nom];
      if (v && v[1] >= 3) lignes.push({ nom: nom, p: Math.round((100 * v[0]) / v[1]) });
    });
    const forts = lignes.filter(function (l) { return l.p >= 60; }).sort(function (a, b) { return b.p - a.p; }).slice(0, 4);
    const faibles = lignes.filter(function (l) { return l.p < 60; }).sort(function (a, b) { return a.p - b.p; }).slice(0, 4);
    const vide = function () { return h("span", { class: "vide" }, "pas encore assez de réponses"); };
    vider($("chapForts")).append(forts.length ? forts.map(function (l) { return chip(l, "fort"); }) : vide());
    vider($("chapFaibles")).append(faibles.length ? faibles.map(function (l) { return chip(l, "faible"); }) : vide());
    $("alerteClasse").hidden = !!compte.niveau;
  }

  function majReglages() {
    texte("monId", compte.identifiant);
    texte("profileEmail", compte.email || "—");
    const etat = $("profileEmailEtat");
    etat.textContent = compte.email_verifie ? "vérifié" : "non vérifié";
    etat.className = "pastille-etat " + (compte.email_verifie ? "ok" : "ko");
    texte("profileIle", compte.ile || "—");
    $("ileNouvelle").value = compte.ile || "";
    montrer("verifEspace", !compte.email_verifie);
  }

  let formulaireRempli = "";
  function majFormulaireProfil() {
    if (formulaireRempli === compte.identifiant + "|" + compte.nom + "|" + compte.niveau + "|" + compte.classe + "|" + compte.age + "|" + compte.sexe) return;
    formulaireRempli = compte.identifiant + "|" + compte.nom + "|" + compte.niveau + "|" + compte.classe + "|" + compte.age + "|" + compte.sexe;
    $("pNom").value = compte.nom || "";
    $("pNiveau").value = compte.niveau || "";
    $("pClasse").value = compte.classe || "";
    $("pAge").value = compte.age || "";
    $("pSexe").value = compte.sexe || "";
  }

  // ---------------------------------------------------------------- connexion / inscription
  function bloquer(form, etat) {
    form.querySelectorAll("button[type=submit]").forEach(function (b) { b.disabled = etat; b.classList.toggle("occupe", etat); });
  }

  async function seConnecter(e) {
    e.preventDefault();
    const f = e.target;
    const email = $("loginEmail").value.trim().toLowerCase(), mdp = $("loginPassword").value;
    if (!email || !mdp) return message("authMessage", "Entre ton adresse e-mail et ton mot de passe.", false);
    bloquer(f, true);
    message("authMessage", "Connexion…", true);
    const r = await Api.post("/api/connexion", { email: email, mot_de_passe: mdp }, { surveiller: false });
    bloquer(f, false);
    if (!r.ok) return message("authMessage", r.message, false);       // le message est toujours le même : rien n'est révélé sur le compte
    f.reset();
    Api.definirJeton(r.data.jeton, $("loginRester").checked);
    if (!r.data.connecte) { verification = true; $("verifEmail").textContent = email; rafraichir(); return message("verifMessage", r.data.message || "Un code t'a été envoyé par e-mail.", true); }
    message("authMessage", "", true);
    memoriser(r.data.compte);
    toast("Bienvenue " + r.data.compte.nom + " !");
  }

  async function sInscrire(e) {
    e.preventDefault();
    const f = e.target;
    const mdp = $("regPassword").value;
    const corps = { nom: $("regNom").value.trim(), ile: $("regIle").value, email: $("regEmail").value.trim().toLowerCase(), mot_de_passe: mdp };
    if (corps.nom.length < 2 || !corps.ile || !corps.email || mdp.length < 6) return message("authMessage", "Nom (2 lettres min.), île, e-mail et mot de passe (6 caractères min.) sont obligatoires.", false);
    if (mdp !== $("regPassword2").value) return message("authMessage", "Les deux mots de passe sont différents.", false);
    bloquer(f, true);
    message("authMessage", "Création du compte…", true);
    const r = await Api.post("/api/inscription", corps, { surveiller: false });
    bloquer(f, false);
    if (!r.ok) return message("authMessage", r.message, false);
    f.reset();
    Api.definirJeton(r.data.jeton, true);
    message("authMessage", "", true);
    if (r.data.verification_requise) {
      verification = true;
      $("verifEmail").textContent = corps.email;
      rafraichir();
      return message("verifMessage", "Compte créé ✔ Ton identifiant : " + r.data.identifiant + " (note-le). Entre le code reçu par e-mail.", true);
    }
    await chargerMoi();
    toast("Compte créé ! Ton identifiant : " + r.data.identifiant);
  }

  async function verifier(e) {
    e.preventDefault();
    const code = $("verifCode").value.trim();
    if (!/^\d{6}$/.test(code)) return message("verifMessage", "Le code contient exactement 6 chiffres.", false);
    const r = await Api.post("/api/verifier_email", { code: code }, { surveiller: false });
    if (!r.ok) return message("verifMessage", r.message || "Code incorrect ou expiré.", false);
    verification = false;
    $("verifCode").value = "";
    message("verifMessage", "", true);
    memoriser(r.data.compte);
    toast("E-mail vérifié, bienvenue !");
  }

  async function renvoyerCode() {
    const r = await Api.post("/api/renvoyer_code", {}, { surveiller: false });
    message("verifMessage", r.ok ? (r.data.email_envoye ? "Nouveau code envoyé." : "L'envoi d'e-mails n'est pas disponible pour l'instant.") : r.message, r.ok);
  }

  async function seDeconnecter() {
    await Api.post("/api/deconnexion", {}, { surveiller: false });
    sortir("Tu es déconnecté.");
  }

  // ---------------------------------------------------------------- mot de passe / e-mail oublié
  function brancherOubli() {
    $("btnOubli").addEventListener("click", function (e) { e.preventDefault(); message("msgOubli", ""); $("modalOubli").hidden = false; $("oEmail").focus(); });
    document.querySelectorAll("[data-oubli]").forEach(function (b) {
      b.addEventListener("click", function () {
        document.querySelectorAll("[data-oubli]").forEach(function (x) { x.classList.toggle("on", x === b); });
        $("oubliMdp").hidden = b.dataset.oubli !== "mdp";
        $("oubliEmail").hidden = b.dataset.oubli !== "email";
        message("msgOubli", "");
      });
    });
    $("formOubli").addEventListener("submit", async function (e) {
      e.preventDefault();
      const parEmail = !$("oubliMdp").hidden;
      const corps = parEmail ? { email: $("oEmail").value.trim() } : { identifiant: $("oId").value.trim(), nom: $("oNom").value.trim(), ile: $("oIle").value };
      if (parEmail ? !corps.email : (!corps.identifiant || !corps.nom || !corps.ile)) return message("msgOubli", "Remplis les champs demandés.", false);
      bloquer(e.target, true);
      message("msgOubli", "Envoi…", true);
      const r = await Api.post("/api/mdp_oublie", corps, { surveiller: false });
      bloquer(e.target, false);
      message("msgOubli", r.ok ? r.data.message : r.message, r.ok);      // réponse identique que le compte existe ou non
    });
  }

  // ---------------------------------------------------------------- profil et réglages
  async function changer(chemin, corps, idMsg, succes) {
    message(idMsg, "Envoi…", true);
    const r = await Api.post(chemin, corps);
    if (!r.ok) return message(idMsg, r.message || "Modification impossible.", false);
    message(idMsg, r.data.message || "C'est fait ✔", true);
    if (succes) succes(r);
  }

  function brancherReglages() {
    $("profilForm").addEventListener("submit", function (e) {
      e.preventDefault();
      const corps = { nom: $("pNom").value.trim(), niveau_utilisateur: $("pNiveau").value, classe_utilisateur: $("pClasse").value, age: $("pAge").value.trim(), sexe: $("pSexe").value };
      if (corps.nom.length < 2) return message("profilMessage", "Entre ton nom (2 caractères minimum).", false);
      changer("/api/compte/profil", corps, "profilMessage", function (r) {
        message("profilMessage", "Profil enregistré ✔ L'application le reçoit à ta prochaine connexion.", true);
        memoriser(r.data.compte);
      });
    });
    $("mdpForm").addEventListener("submit", function (e) {
      e.preventDefault();
      const nouveau = $("mdpNouveau").value;
      if (nouveau.length < 6) return message("mdpMessage", "Au moins 6 caractères.", false);
      if (nouveau !== $("mdpNouveau2").value) return message("mdpMessage", "Les deux mots de passe sont différents.", false);
      changer("/api/compte/mot_de_passe", { ancien: $("mdpAncien").value, nouveau: nouveau }, "mdpMessage", function () {
        e.target.reset();
        message("mdpMessage", "Mot de passe modifié ✔ Tes autres appareils sont déconnectés.", true);
      });
    });
    $("emailForm").addEventListener("submit", function (e) {
      e.preventDefault();
      changer("/api/compte/email", { email: $("emailNouveau").value.trim(), mot_de_passe: $("emailMdp").value }, "emailMessage", async function () {
        e.target.reset();
        await chargerMoi();
        message("verifEspaceMessage", "Un code a été envoyé à ta nouvelle adresse : saisis-le ci-dessous.", true);
      });
    });
    $("verifEspaceForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      const code = $("verifEspaceCode").value.trim();
      if (!/^\d{6}$/.test(code)) return message("verifEspaceMessage", "Le code contient exactement 6 chiffres.", false);
      const r = await Api.post("/api/verifier_email", { code: code });
      if (!r.ok) return message("verifEspaceMessage", r.message || "Code incorrect ou expiré.", false);
      $("verifEspaceCode").value = "";
      message("verifEspaceMessage", "", true);
      memoriser(r.data.compte);
      toast("E-mail vérifié ✔");
    });
    $("verifEspaceRenvoi").addEventListener("click", async function () {
      const r = await Api.post("/api/renvoyer_code", {});
      message("verifEspaceMessage", r.ok ? (r.data.email_envoye ? "Nouveau code envoyé." : "L'envoi d'e-mails n'est pas disponible pour l'instant.") : r.message, r.ok);
    });
    $("ileForm").addEventListener("submit", function (e) {
      e.preventDefault();
      changer("/api/compte/ile", { ile: $("ileNouvelle").value }, "ileMessage", chargerMoi);
    });
    $("logoutBtn").addEventListener("click", seDeconnecter);
    $("actualiserBtn").addEventListener("click", async function () { toast((await chargerMoi()) ? "Données mises à jour." : "Serveur injoignable pour le moment.", false); });
    $("copierIdBtn").addEventListener("click", function () { if (compte) copier(compte.identifiant); });
    $("supprimerBtn").addEventListener("click", async function () {
      if (!window.confirm("Supprimer définitivement ton profil du serveur (classement, statistiques en ligne) ? Ta progression reste sur ton téléphone. Cette action est irréversible.")) return;
      const r = await Api.post("/api/joueur/supprimer", {});
      if (!r.ok) return toast(r.message, true);
      sortir("Tes données en ligne ont été supprimées.");
    });
  }

  // ---------------------------------------------------------------- démarrage
  async function demarrer() {
    // Pages sans formulaires (accueil, rangs, classement…) : seulement l'état de connexion dans l'en-tête
    if (!$("loginForm")) {
      $("btnCompte").addEventListener("click", function () { window.location.href = "compte.html" + (compte ? "#espace" : "#auth"); });
      document.addEventListener("session-expiree", function () { sortir(""); });
      rafraichir();
      if (Api.connecte()) await chargerMoi();
      return;
    }
    remplirOptions($("regIle"), ILES, "Choisir", NOMS_ILES);
    remplirOptions($("ileNouvelle"), ILES, "Choisir", NOMS_ILES);
    remplirOptions($("oIle"), ILES, "— Choisir —", NOMS_ILES);
    remplirOptions($("pNiveau"), NIVEAUX, "— Choisir ma classe —");
    remplirOptions($("pClasse"), CATEGORIES, "— Choisir mon niveau —");

    $("showLoginTab").addEventListener("click", function () {
      $("showLoginTab").classList.add("on"); $("showRegisterTab").classList.remove("on");
      montrer("loginFormBox", true); montrer("registerFormBox", false); message("authMessage", "");
    });
    $("showRegisterTab").addEventListener("click", function () {
      $("showRegisterTab").classList.add("on"); $("showLoginTab").classList.remove("on");
      montrer("registerFormBox", true); montrer("loginFormBox", false); message("authMessage", "");
    });
    $("loginForm").addEventListener("submit", seConnecter);
    $("registerForm").addEventListener("submit", sInscrire);
    $("verifForm").addEventListener("submit", verifier);
    $("verifRenvoi").addEventListener("click", renvoyerCode);
    $("verifAnnuler").addEventListener("click", function () { Api.definirJeton(""); verification = false; rafraichir(); });
    $("btnCompte").addEventListener("click", function () { (compte ? $("espace") : $("auth")).scrollIntoView({ behavior: "smooth" }); });
    document.addEventListener("session-expiree", function () { sortir("Ta session a expiré, reconnecte-toi."); });
    brancherOubli();
    brancherReglages();
    rafraichir();
    if (Api.connecte()) await chargerMoi();
  }

  return { demarrer: demarrer, actuel: function () { return compte; }, recharger: chargerMoi };
})();
