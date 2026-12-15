// Petits outils d'interface partagés. Tout texte venant du serveur passe par textContent (jamais innerHTML) : pas de faille XSS.
function h(tag, attrs) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const e of Array.prototype.slice.call(arguments, 2).flat(2)) if (e !== null && e !== undefined && e !== false) el.append(e.nodeType ? e : document.createTextNode(String(e)));
  return el;
}
const vider = (el) => { while (el.firstChild) el.removeChild(el.firstChild); return el; };
const nombre = (n) => (Number(n) || 0).toLocaleString("fr-FR");
const initiales = (nom) => (String(nom || "?").trim().split(/\s+/).map((m) => m[0]).slice(0, 2).join("") || "?").toUpperCase();
const $ = (id) => document.getElementById(id);

function toast(texte, erreur) {
  const t = h("div", { class: "toast" + (erreur ? " ko" : "") }, texte);
  $("toasts").append(t);
  setTimeout(() => t.remove(), 4500);
}
function message(id, texte, bon) {
  const m = $(id);
  if (!m) return;
  m.textContent = texte || "";
  m.className = "msg" + (texte ? (bon ? " ok" : " ko") : "");
}
function remplirOptions(select, valeurs, vide, noms) {
  vider(select);
  if (vide) select.append(h("option", { value: "" }, vide));
  valeurs.forEach((v) => select.append(h("option", { value: v }, noms && noms[v] ? noms[v] : v)));
}
async function copier(texte) {
  if (!texte) return;
  try { await navigator.clipboard.writeText(texte); toast("Copié ✔"); }
  catch (e) { window.prompt("Copie ceci :", texte); }
}
// évite les doubles clics pendant une requête
function occupe(bouton, fonction) {
  return async function () {
    if (bouton && bouton.disabled) return;
    if (bouton) bouton.disabled = true;
    try { await fonction.apply(null, arguments); } finally { if (bouton) bouton.disabled = false; }
  };
}
