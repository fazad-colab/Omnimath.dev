/* Omnimath.dev — site communautaire connecté au serveur Math Quiz Comores.
   Aucun quiz ni cours ici : connexion, statistiques des joueurs, défis en ligne, classement, aide. */
"use strict";

const API = window.OMNIMATH_API || "https://fazadnassur.pythonanywhere.com";
const NIVEAUX = ["CP", "CE1", "CE2", "CM1", "CM2", "6ème", "5ème", "4ème", "3ème", "2nde", "1ère", "Terminale", "1ère année", "2ème année", "3ème année"];
const CATEGORIES = ["Primaire", "Collège", "Lycée", "MPC"];
const CLE = "omnimath_jeton";

const $ = (id) => document.getElementById(id);
const etat = { jeton: "", compte: null, invitations: [], vus: new Set(), minuteurs: [], tempJeton: "", tempEmail: "" };

/* ------------------------------------------------------------------ utilitaires */
function h(tag, attrs, ...enfants) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const e of enfants.flat()) if (e !== null && e !== undefined && e !== false) el.append(e.nodeType ? e : document.createTextNode(String(e)));
  return el;
}
const vider = (el) => { while (el.firstChild) el.removeChild(el.firstChild); return el; };
const nombre = (n) => (Number(n) || 0).toLocaleString("fr-FR");
const initiales = (nom) => (String(nom || "?").trim().split(/\s+/).map((m) => m[0]).slice(0, 2).join("") || "?").toUpperCase();

function toast(texte, erreur) {
  const t = h("div", { class: "toast" + (erreur ? " ko" : "") }, texte);
  $("toasts").append(t);
  setTimeout(() => t.remove(), 4200);
}
function msg(id, texte, bon) {
  const el = $(id);
  el.textContent = texte || "";
  el.className = "msg" + (texte ? (bon ? " ok" : " ko") : "");
}

async function api(chemin, { methode = "GET", corps, jeton } = {}) {
  const entetes = {};
  const j = jeton !== undefined ? jeton : etat.jeton;
  if (j) entetes.Authorization = "Bearer " + j;
  if (corps) entetes["Content-Type"] = "application/json";
  let rep;
  try {
    rep = await fetch(API + chemin, { method: methode, headers: entetes, body: corps ? JSON.stringify(corps) : undefined });
  } catch (e) {
    throw new Error("Impossible de joindre le serveur. Vérifie ta connexion Internet.");
  }
  let data = {};
  try { data = await rep.json(); } catch (e) { /* réponse vide */ }
  if (rep.status === 401 && etat.jeton && j === etat.jeton && !chemin.startsWith("/api/connexion")) {
    deconnecter(true);
    throw new Error("Ta session a expiré, reconnecte-toi.");
  }
  if (!rep.ok || data.status === "error") throw new Error(data.message || "Une erreur est survenue (" + rep.status + ").");
  return data;
}

function occupe(bouton, fonction) {
  return async (...a) => {
    if (bouton.disabled) return;
    bouton.disabled = true;
    try { await fonction(...a); } finally { bouton.disabled = false; }
  };
}

/* ------------------------------------------------------------------ navigation */
function initNavigation() {
  $("burger").addEventListener("click", () => {
    const ouvert = $("menu").classList.toggle("ouvert");
    $("burger").setAttribute("aria-expanded", ouvert);
  });
  $("menu").addEventListener("click", (e) => { if (e.target.tagName === "A") $("menu").classList.remove("ouvert"); });
  document.querySelectorAll("[data-ouvrir-compte]").forEach((b) => b.addEventListener("click", ouvrirCompte));
  document.querySelectorAll(".modal").forEach((m) => {
    m.addEventListener("click", (e) => { if (e.target === m || e.target.hasAttribute("data-fermer")) m.hidden = true; });
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") document.querySelectorAll(".modal").forEach((m) => (m.hidden = true)); });
  const liens = [...document.querySelectorAll(".menu a")];
  const sections = liens.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  if ("IntersectionObserver" in window) {
    const obs = new IntersectionObserver((entrees) => {
      entrees.forEach((en) => { if (en.isIntersecting) liens.forEach((a) => a.classList.toggle("actif", a.getAttribute("href") === "#" + en.target.id)); });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach((s) => obs.observe(s));
  }
}

/* ------------------------------------------------------------------ données publiques */
async function chargerStats() {
  try {
    const r = await api("/api/public/stats", { jeton: "" });
    $("sJoueurs").textContent = nombre(r.joueurs);
    $("sEnLigne").textContent = nombre(r.en_ligne);
    $("sReponses").textContent = nombre(r.reponses);
    $("sRecord").textContent = nombre(r.points_max);
  } catch (e) { /* le site reste utilisable sans ces chiffres */ }
}

async function chargerClassement() {
  const ol = $("classement");
  const classe = $("filtreClasse").value;
  try {
    const r = await api("/api/public/classement" + (classe ? "?classe=" + encodeURIComponent(classe) : ""));
    vider(ol);
    if (!r.classement.length) { ol.append(h("li", { class: "vide" }, "Aucun joueur dans ce niveau pour l'instant. Sois le premier !")); return; }
    r.classement.forEach((j) => ol.append(h("li", { class: j.moi ? "moi" : "" },
      h("span", { class: "pos" }, j.pos),
      h("span", { class: "rond" + (j.en_ligne ? " on" : "") }, initiales(j.nom)),
      h("span", { class: "qui" }, h("b", null, j.nom + (j.moi ? " (toi)" : "")), h("small", null, [j.grade, j.classe, "niveau " + j.niveau_profil].filter(Boolean).join(" · "))),
      h("span", { class: "pts" }, nombre(j.points_rang) + " pts"))));
  } catch (e) {
    vider(ol).append(h("li", { class: "vide" }, e.message));
  }
}

/* ------------------------------------------------------------------ compte : ouverture / session */
function ouvrirCompte() {
  if (etat.jeton && etat.compte) { montrerEspace(true); return; }
  afficherEcran("auth");
  $("modalCompte").hidden = false;
  setTimeout(() => $("lEmail").focus(), 50);
}
function afficherEcran(nom) {
  $("ecranAuth").hidden = nom !== "auth";
  $("formCode").hidden = nom !== "code";
  $("ecranBienvenue").hidden = nom !== "bienvenue";
}
function basculerAuth(mode) {
  document.querySelectorAll("[data-auth]").forEach((b) => b.classList.toggle("on", b.dataset.auth === mode));
  $("formConnexion").hidden = mode !== "connexion";
  $("formInscription").hidden = mode !== "inscription";
}

function sauverJeton(jeton, durable) {
  etat.jeton = jeton;
  try { (durable ? localStorage : sessionStorage).setItem(CLE, jeton); (durable ? sessionStorage : localStorage).removeItem(CLE); } catch (e) { /* navigation privée */ }
}
function lireJeton() {
  try { return localStorage.getItem(CLE) || sessionStorage.getItem(CLE) || ""; } catch (e) { return ""; }
}

function demarrerSession(compte) {
  etat.compte = compte;
  $("btnCompte").textContent = "Mon espace";
  $("modalCompte").hidden = true;
  $("encartCo").hidden = true;
  remplirEspace();
  montrerEspace(false);
  demarrerMinuteurs();
  chargerInvitations(true);
}

function deconnecter(silencieux) {
  etat.minuteurs.forEach(clearInterval);
  etat.minuteurs = [];
  etat.jeton = ""; etat.compte = null; etat.invitations = []; etat.vus.clear();
  try { localStorage.removeItem(CLE); sessionStorage.removeItem(CLE); } catch (e) { /* ignoré */ }
  $("espace").hidden = true;
  $("btnCompte").textContent = "Connexion";
  $("encartCo").hidden = false;
  chargerClassement();
  if (!silencieux) toast("Tu es déconnecté.");
}

function montrerEspace(defiler) {
  $("espace").hidden = false;
  if (defiler) $("espace").scrollIntoView({ behavior: "smooth" });
}

function demarrerMinuteurs() {
  etat.minuteurs.forEach(clearInterval);
  const ping = () => { if (etat.jeton && !document.hidden) api("/api/ping", { methode: "POST" }).catch(() => {}); };
  ping();
  etat.minuteurs = [setInterval(ping, 45000), setInterval(() => { if (!document.hidden) chargerInvitations(false); }, 12000)];
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && etat.jeton) chargerInvitations(false); });

async function restaurerSession() {
  const j = lireJeton();
  if (!j) return;
  etat.jeton = j;
  try {
    const r = await api("/api/moi");
    demarrerSession(r.compte);
  } catch (e) {
    etat.jeton = "";
  }
}

/* ------------------------------------------------------------------ connexion / inscription */
function initAuth() {
  document.querySelectorAll("[data-auth]").forEach((b) => b.addEventListener("click", () => basculerAuth(b.dataset.auth)));
  $("btnCompte").addEventListener("click", ouvrirCompte);

  $("formConnexion").addEventListener("submit", async (e) => {
    e.preventDefault();
    const bouton = e.submitter || e.target.querySelector("button[type=submit]");
    const email = $("lEmail").value.trim().toLowerCase(), mdp = $("lMdp").value;
    if (!email || !mdp) return msg("msgConnexion", "Entre ton adresse e-mail et ton mot de passe.");
    msg("msgConnexion", "Connexion…", true);
    await occupe(bouton, async () => {
      try {
        const r = await api("/api/connexion", { methode: "POST", corps: { email, mot_de_passe: mdp }, jeton: "" });
        $("lMdp").value = "";
        msg("msgConnexion", "");
        if (r.connecte) { sauverJeton(r.jeton, $("lRester").checked); demarrerSession(r.compte); toast("Bienvenue " + r.compte.nom + " !"); }
        else demanderCode(r.jeton, email);
      } catch (err) { msg("msgConnexion", err.message); }
    })();
  });

  $("formInscription").addEventListener("submit", async (e) => {
    e.preventDefault();
    const bouton = e.submitter || e.target.querySelector("button[type=submit]");
    const corps = { nom: $("iNom").value.trim(), ile: $("iIle").value, email: $("iEmail").value.trim().toLowerCase(), mot_de_passe: $("iMdp").value };
    if (!corps.nom || !corps.ile || !corps.email || !corps.mot_de_passe) return msg("msgInscription", "Remplis tous les champs.");
    if (corps.mot_de_passe.length < 6) return msg("msgInscription", "Mot de passe : 6 caractères minimum.");
    msg("msgInscription", "Création du compte…", true);
    await occupe(bouton, async () => {
      try {
        const r = await api("/api/inscription", { methode: "POST", corps, jeton: "" });
        etat.nouvelId = r.identifiant;
        $("iMdp").value = "";
        msg("msgInscription", "");
        if (r.verification_requise) demanderCode(r.jeton, corps.email, true);
        else { sauverJeton(r.jeton, true); await terminerInscription(); }
      } catch (err) { msg("msgInscription", err.message); }
    })();
  });

  $("formCode").addEventListener("submit", async (e) => {
    e.preventDefault();
    const bouton = e.submitter || e.target.querySelector("button[type=submit]");
    const code = $("codeVal").value.trim();
    if (!/^\d{6}$/.test(code)) return msg("msgCode", "Le code contient exactement 6 chiffres.");
    await occupe(bouton, async () => {
      try {
        await api("/api/verifier_email", { methode: "POST", corps: { code }, jeton: etat.tempJeton });
        sauverJeton(etat.tempJeton, true);
        etat.tempJeton = "";
        msg("msgCode", "");
        await terminerInscription();
      } catch (err) { msg("msgCode", err.message); }
    })();
  });
  $("btnRenvoyer").addEventListener("click", async () => {
    try {
      await api("/api/renvoyer_code", { methode: "POST", jeton: etat.tempJeton });
      msg("msgCode", "Un nouveau code vient d'être envoyé.", true);
    } catch (err) { msg("msgCode", err.message); }
  });
  $("btnVersEspace").addEventListener("click", () => { $("modalCompte").hidden = true; montrerEspace(true); });
  $("copierIdNouveau").addEventListener("click", () => copier(etat.nouvelId));
}

function demanderCode(jeton, email, nouveau) {
  etat.tempJeton = jeton;
  $("codeEmail").textContent = email;
  $("codeVal").value = "";
  msg("msgCode", nouveau ? "Compte créé : confirme ton e-mail pour continuer." : "Confirme ton adresse e-mail pour continuer.", true);
  afficherEcran("code");
  $("codeVal").focus();
}

async function terminerInscription() {
  const r = await api("/api/moi");
  demarrerSession(r.compte);
  $("modalCompte").hidden = false;
  $("idNouveau").textContent = r.compte.identifiant;
  etat.nouvelId = r.compte.identifiant;
  afficherEcran("bienvenue");
}

/* mot de passe / e-mail oublié */
function initOubli() {
  $("btnOubli").addEventListener("click", () => { $("modalCompte").hidden = true; msg("msgOubli", ""); $("modalOubli").hidden = false; });
  document.querySelectorAll("[data-oubli]").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("[data-oubli]").forEach((x) => x.classList.toggle("on", x === b));
    $("oubliMdp").hidden = b.dataset.oubli !== "mdp";
    $("oubliEmail").hidden = b.dataset.oubli !== "email";
    msg("msgOubli", "");
  }));
  $("formOubli").addEventListener("submit", async (e) => {
    e.preventDefault();
    const bouton = e.submitter || e.target.querySelector("button[type=submit]");
    const parEmail = !$("oubliMdp").hidden;
    const corps = parEmail ? { email: $("oEmail").value.trim() } : { identifiant: $("oId").value.trim(), nom: $("oNom").value.trim(), ile: $("oIle").value };
    if (parEmail ? !corps.email : (!corps.identifiant || !corps.nom || !corps.ile)) return msg("msgOubli", "Remplis les champs demandés.");
    msg("msgOubli", "Envoi…", true);
    await occupe(bouton, async () => {
      try {
        const r = await api("/api/mdp_oublie", { methode: "POST", corps, jeton: "" });
        msg("msgOubli", r.message, true);
      } catch (err) { msg("msgOubli", err.message); }
    })();
  });
}

/* ------------------------------------------------------------------ espace joueur */
function initOnglets() {
  $("tabsEspace").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]");
    if (!b) return;
    ouvrirOnglet(b.dataset.tab);
  });
  $("badgeInvit").addEventListener("click", () => { montrerEspace(true); ouvrirOnglet("defis"); });
}
function ouvrirOnglet(nom) {
  document.querySelectorAll("#tabsEspace .tab").forEach((t) => t.classList.toggle("on", t.dataset.tab === nom));
  ["profil", "joueurs", "defis", "reglages"].forEach((n) => ($("tab-" + n).hidden = n !== nom));
  if (nom === "joueurs" && !etat.enLigneCharge) chargerEnLigne();
  if (nom === "defis") chargerInvitations(false);
  if (nom === "profil") rafraichirCompte();
}

async function rafraichirCompte() {
  try { const r = await api("/api/moi"); etat.compte = r.compte; remplirEspace(true); } catch (e) { /* silencieux */ }
}

function remplirOptions(select, valeurs, vide) {
  vider(select);
  if (vide) select.append(h("option", { value: "" }, vide));
  valeurs.forEach((v) => select.append(h("option", { value: v }, v)));
}

function remplirEspace(sansFormulaire) {
  const c = etat.compte;
  if (!c) return;
  $("espaceTitre").textContent = "Bonjour " + c.nom;
  $("espaceSous").textContent = (c.niveau ? "Classe : " + c.niveau + " · " : "Classe non renseignée · ") + "Île : " + (c.ile || "—");

  const prec = c.total ? Math.round((1000 * c.bonnes) / c.total) / 10 : 0;
  vider($("carteProfil")).append(
    h("h3", null, "Mes statistiques"),
    h("p", null, h("span", { class: "grade" }, "Niveau " + c.niveau_profil), " ", h("span", { class: "muted" }, nombre(c.points_de_rang) + " points de rang")),
    h("div", { class: "kpis" },
      kpi(nombre(c.parties), "parties"), kpi(prec + " %", "précision"), kpi(nombre(c.serie_jours), "jours de suite"),
      kpi(nombre(c.bonnes), "bonnes réponses"), kpi(nombre(c.total), "réponses"), kpi(nombre(c.xp), "XP")),
    !c.niveau ? h("p", { class: "note", style: "margin-top:12px" }, "⚠ Renseigne ta classe à droite pour débloquer les activités et casse-tête de l'application.") : null
  );
  listeChapitres($("listeChapitres"), c.stats_chapitres, $("carteChapitres"));

  if (!sansFormulaire) {
    $("pNom").value = c.nom || "";
    remplirOptions($("pNiveau"), NIVEAUX, "— Choisir ma classe —");
    remplirOptions($("pClasse"), CATEGORIES, "— Choisir mon niveau —");
    $("pNiveau").value = c.niveau || ""; $("pClasse").value = c.classe || "";
    $("pAge").value = c.age || ""; $("pSexe").value = c.sexe || "";
  }
  $("monId").textContent = c.identifiant;
  vider($("infosCompte")).append(
    h("dt", null, "E-mail"), h("dd", null, c.email + (c.email_verifie ? " ✔" : " (non vérifié)")),
    h("dt", null, "Île"), h("dd", null, c.ile || "—"));
}
const kpi = (v, l) => h("div", { class: "kpi" }, h("b", null, v), h("span", null, l));

function listeChapitres(conteneur, stats, carte) {
  const lignes = Object.entries(stats || {}).filter(([, v]) => v && v[1] > 0).sort((a, b) => b[1][1] - a[1][1]).slice(0, 10);
  if (carte) carte.hidden = !lignes.length;
  vider(conteneur);
  lignes.forEach(([nom, [bonnes, total]]) => {
    const p = Math.round((100 * bonnes) / total);
    conteneur.append(h("div", { class: "chap" }, h("span", null, nom), h("div", { class: "barre" }, h("i", { style: "width:" + p + "%" })), h("span", null, p + " %")));
  });
  if (!lignes.length && !carte) conteneur.append(h("p", { class: "vide" }, "Pas encore de statistiques par chapitre."));
}

function initProfil() {
  $("formProfil").addEventListener("submit", async (e) => {
    e.preventDefault();
    const bouton = e.submitter || e.target.querySelector("button[type=submit]");
    const corps = { nom: $("pNom").value.trim(), niveau_utilisateur: $("pNiveau").value, classe_utilisateur: $("pClasse").value, age: $("pAge").value.trim(), sexe: $("pSexe").value };
    if (corps.nom.length < 2) return msg("msgProfil", "Entre ton nom (2 caractères minimum).");
    await occupe(bouton, async () => {
      try {
        const r = await api("/api/compte/profil", { methode: "POST", corps });
        etat.compte = r.compte;
        remplirEspace(true);
        msg("msgProfil", "Profil enregistré ✔ L'application le recevra à ta prochaine connexion.", true);
      } catch (err) { msg("msgProfil", err.message); }
    })();
  });
  $("formMdp").addEventListener("submit", async (e) => {
    e.preventDefault();
    const bouton = e.submitter || e.target.querySelector("button[type=submit]");
    const corps = { ancien: $("mdpAncien").value, nouveau: $("mdpNouveau").value };
    if (!corps.ancien || corps.nouveau.length < 6) return msg("msgMdp", "Entre ton mot de passe actuel et un nouveau (6 caractères minimum).");
    await occupe(bouton, async () => {
      try {
        await api("/api/compte/mot_de_passe", { methode: "POST", corps });
        $("mdpAncien").value = $("mdpNouveau").value = "";
        msg("msgMdp", "Mot de passe modifié ✔ Tes autres appareils sont déconnectés.", true);
      } catch (err) { msg("msgMdp", err.message); }
    })();
  });
  $("copierId").addEventListener("click", () => copier(etat.compte && etat.compte.identifiant));
  $("btnDeconnexion").addEventListener("click", () => deconnecter(false));
  $("btnSupprimer").addEventListener("click", async () => {
    if (!confirm("Supprimer définitivement ton profil du serveur (classement, statistiques en ligne) ? Cette action est irréversible.")) return;
    try {
      await api("/api/joueur/supprimer", { methode: "POST", corps: {} });
      deconnecter(true);
      toast("Tes données en ligne ont été supprimées.");
    } catch (err) { toast(err.message, true); }
  });
}

async function copier(texte) {
  if (!texte) return;
  try { await navigator.clipboard.writeText(texte); toast("Copié ✔"); }
  catch (e) { prompt("Copie ton identifiant :", texte); }
}

/* ------------------------------------------------------------------ joueurs : recherche, en ligne, fiche, défi */
function ligneJoueur(j) {
  const moi = etat.compte && j.identifiant === etat.compte.identifiant;
  return h("div", { class: "ligne" },
    h("span", { class: "rond" + (j.en_ligne ? " on" : "") }, initiales(j.nom)),
    h("div", { class: "qui" }, h("b", null, j.nom + (moi ? " (toi)" : "")),
      h("span", null, [j.grade, j.niveau || j.classe, j.en_ligne ? "🟢 en ligne" : "dernière connexion " + j.derniere_connexion].filter(Boolean).join(" · "))),
    h("div", { class: "acts" },
      h("button", { class: "btn btn-ghost btn-sm", type: "button", onclick: () => ouvrirFiche(j.identifiant) }, "Statistiques"),
      moi ? null : h("button", { class: "btn btn-main btn-sm", type: "button", onclick: (e) => defier(j, e.currentTarget) }, "⚔️ Défier")));
}

async function chargerEnLigne() {
  const zone = $("listeEnLigne");
  try {
    const r = await api("/api/joueurs/en_ligne");
    etat.enLigneCharge = true;
    vider(zone);
    if (!r.joueurs.length) zone.append(h("p", { class: "vide" }, "Personne d'autre n'est en ligne pour l'instant. Reviens bientôt !"));
    r.joueurs.forEach((j) => zone.append(ligneJoueur(j)));
  } catch (e) { vider(zone).append(h("p", { class: "vide" }, e.message)); }
}

function initJoueurs() {
  $("majEnLigne").addEventListener("click", chargerEnLigne);
  $("formRecherche").addEventListener("submit", async (e) => {
    e.preventDefault();
    const q = $("qJoueur").value.trim();
    const zone = $("resRecherche");
    if (q.length < 2) return vider(zone).append(h("p", { class: "vide" }, "Tape au moins 2 caractères."));
    try {
      const r = await api("/api/joueurs/recherche?q=" + encodeURIComponent(q));
      vider(zone);
      if (!r.joueurs.length) zone.append(h("p", { class: "vide" }, "Aucun joueur trouvé. Vérifie l'orthographe ou l'identifiant."));
      r.joueurs.forEach((j) => zone.append(ligneJoueur(j)));
    } catch (err) { vider(zone).append(h("p", { class: "vide" }, err.message)); }
  });
}

async function ouvrirFiche(ident) {
  const zone = vider($("ficheJoueur")).appendChild(h("p", { class: "muted" }, "Chargement…")).parentNode;
  $("modalJoueur").hidden = false;
  try {
    const j = await api("/api/joueur/" + encodeURIComponent(ident));
    const moi = etat.compte && j.identifiant === etat.compte.identifiant;
    const chap = h("div");
    vider(zone).append(
      h("div", { class: "ligne", style: "border:0;background:none;padding:0" },
        h("span", { class: "rond" + (j.en_ligne ? " on" : ""), style: "width:56px;height:56px;font-size:1.2rem" }, initiales(j.nom)),
        h("div", { class: "qui" }, h("h2", { id: "titreJoueur", style: "margin:0" }, j.nom),
          h("span", null, [j.niveau || j.classe, j.en_ligne ? "🟢 en ligne" : "dernière connexion " + j.derniere_connexion].filter(Boolean).join(" · ")))),
      h("p", { style: "margin-top:12px" }, h("span", { class: "grade" }, j.grade), " ", h("span", { class: "muted" }, "Niveau " + j.niveau_profil + " · " + nombre(j.points_rang) + " pts")),
      h("div", { class: "kpis" }, kpi(nombre(j.parties), "parties"), kpi(j.precision + " %", "précision"), kpi(nombre(j.serie_jours), "jours de suite"),
        kpi(nombre(j.bonnes), "bonnes réponses"), kpi(nombre(j.total), "réponses"), kpi(j.identifiant, "identifiant")),
      h("h3", { style: "margin-top:18px" }, "Chapitres travaillés"), chap,
      moi ? null : h("div", { class: "btn-row", style: "margin-top:18px" },
        h("button", { class: "btn btn-main", type: "button", onclick: (e) => defier(j, e.currentTarget) }, "⚔️ Défier " + j.nom)));
    listeChapitres(chap, j.stats_chapitres, null);
  } catch (err) { vider(zone).append(h("p", { class: "msg ko" }, err.message)); }
}

async function defier(joueur, bouton) {
  await occupe(bouton, async () => {
    try {
      const r = await api("/api/duel/inviter", { methode: "POST", corps: { cible: joueur.identifiant, nb_questions: 10 } });
      toast(r.message || "Invitation envoyée !");
      $("modalJoueur").hidden = true;
      chargerInvitations(false);
      ouvrirOnglet("defis");
    } catch (err) { toast(err.message, true); }
  })();
}

/* ------------------------------------------------------------------ défis */
async function chargerInvitations(premier) {
  if (!etat.jeton) return;
  try {
    const r = await api("/api/duel/boite");
    etat.invitations = r.invitations;
    r.invitations.filter((i) => i.sens === "recue" && i.statut === "attente" && !etat.vus.has(i.id)).forEach((i) => {
      etat.vus.add(i.id);
      if (!premier) toast("⚔️ " + i.joueur_nom + " te défie !");
    });
    r.invitations.filter((i) => i.sens === "envoyee" && i.statut === "accepte" && !etat.vus.has("acc" + i.id)).forEach((i) => {
      etat.vus.add("acc" + i.id);
      if (!premier) toast("✅ " + i.joueur_nom + " a accepté ton défi ! Ouvre l'application.");
    });
    dessinerDefis(r.a_repondre);
  } catch (e) { /* silencieux : on réessaiera */ }
}

function dessinerDefis(aRepondre) {
  const b = $("badgeInvit"), n = $("nbDefis");
  b.hidden = !aRepondre; n.hidden = !aRepondre;
  if (aRepondre) { b.textContent = "⚔️ " + aRepondre + (aRepondre > 1 ? " défis" : " défi") + " à relever"; n.textContent = aRepondre; }
  const recus = etat.invitations.filter((i) => i.sens === "recue"), envoyes = etat.invitations.filter((i) => i.sens === "envoyee");
  remplir("defisRecus", recus, "Aucune invitation reçue.");
  remplir("defisEnvoyes", envoyes, "Tu n'as défié personne pour l'instant.");
}
const libelle = { attente: "En attente", accepte: "Accepté", refuse: "Refusé", expire: "Expiré", annule: "Annulé" };
function remplir(id, liste, vide) {
  const zone = vider($(id));
  if (!liste.length) return zone.append(h("p", { class: "vide" }, vide));
  liste.forEach((i) => {
    const actions = h("div", { class: "acts" });
    if (i.statut === "attente" && i.sens === "recue") {
      actions.append(
        h("button", { class: "btn btn-main btn-sm", type: "button", onclick: (e) => repondre(i, true, e.currentTarget) }, "Accepter"),
        h("button", { class: "btn btn-ghost btn-sm", type: "button", onclick: (e) => repondre(i, false, e.currentTarget) }, "Refuser"));
    } else if (i.statut === "attente") {
      actions.append(h("button", { class: "btn btn-ghost btn-sm", type: "button", onclick: (e) => annuler(i, e.currentTarget) }, "Annuler"));
    }
    const detail = i.statut === "accepte" && i.code_pin
      ? h("span", null, "Code de la salle : ", h("span", { class: "codepin" }, i.code_pin), " — ouvre l'application, elle te propose de rejoindre.")
      : h("span", null, libelle[i.statut] + (i.statut === "attente" ? " · expire dans " + Math.ceil(i.expire_dans / 60) + " min" : "") + " · " + i.nb_questions + " questions · " + i.classe);
    zone.append(h("div", { class: "ligne", style: "flex-wrap:wrap" },
      h("span", { class: "rond" + (i.en_ligne ? " on" : "") }, initiales(i.joueur_nom)),
      h("div", { class: "qui", style: "min-width:200px" }, h("b", null, (i.sens === "recue" ? "De " : "Pour ") + i.joueur_nom), detail), actions));
  });
}
async function repondre(inv, accepter, bouton) {
  await occupe(bouton, async () => {
    try {
      const r = await api("/api/duel/repondre", { methode: "POST", corps: { id: inv.id, accepter } });
      toast(accepter ? "Défi accepté ! Ouvre l'application pour jouer (code " + r.code_pin + ")." : "Invitation refusée.");
      chargerInvitations(false);
    } catch (err) { toast(err.message, true); chargerInvitations(false); }
  })();
}
async function annuler(inv, bouton) {
  await occupe(bouton, async () => {
    try { await api("/api/duel/annuler", { methode: "POST", corps: { id: inv.id } }); chargerInvitations(false); }
    catch (err) { toast(err.message, true); chargerInvitations(false); }
  })();
}

/* ------------------------------------------------------------------ contact */
function initContact() {
  $("formContact").addEventListener("submit", async (e) => {
    e.preventDefault();
    const bouton = e.submitter || e.target.querySelector("button[type=submit]");
    const texte = $("cMsg").value.trim();
    if (texte.length < 5) return msg("msgContact", "Écris un message d'au moins 5 caractères.");
    const nom = $("cNom").value.trim() || (etat.compte && etat.compte.nom) || "visiteur";
    const mail = $("cEmail").value.trim();
    await occupe(bouton, async () => {
      try {
        await api("/api/avis", { methode: "POST", jeton: "", corps: { user: "site · " + nom, msg: (mail ? "[" + mail + "] " : "") + texte } });
        $("cMsg").value = "";
        msg("msgContact", "Message envoyé ✔ Merci, nous le lisons attentivement.", true);
      } catch (err) { msg("msgContact", err.message); }
    })();
  });
}

/* ------------------------------------------------------------------ démarrage */
function init() {
  remplirOptions($("filtreClasse"), CATEGORIES, "Tous les niveaux");
  $("filtreClasse").addEventListener("change", chargerClassement);
  initNavigation(); initAuth(); initOubli(); initOnglets(); initProfil(); initJoueurs(); initContact();
  chargerStats(); chargerClassement();
  setInterval(() => { if (!document.hidden) chargerStats(); }, 60000);
  restaurerSession();
}
init();
