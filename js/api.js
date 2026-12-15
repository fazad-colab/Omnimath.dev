// Accès au serveur Math Quiz Comores. Même interface que l'ancien module : { ok, data, message, status, reseau }.
// Le jeton de session est la seule chose gardée dans le navigateur (jamais de mot de passe, jamais de copie du compte).
const Api = (function () {
  const CLE = "omnimath_jeton";
  let jeton = "";
  try { jeton = localStorage.getItem(CLE) || sessionStorage.getItem(CLE) || ""; } catch (e) { /* navigation privée */ }
  let serveurOk = null;

  function signaler(etat) {
    if (etat === serveurOk) return;
    serveurOk = etat;
    document.dispatchEvent(new CustomEvent("serveur-etat", { detail: { enLigne: etat } }));
  }

  function definirJeton(j, durable) {
    jeton = j || "";
    try {
      localStorage.removeItem(CLE); sessionStorage.removeItem(CLE);
      if (jeton) (durable === false ? sessionStorage : localStorage).setItem(CLE, jeton);
    } catch (e) { /* ignoré */ }
  }

  async function appeler(methode, chemin, corps, opts) {
    opts = opts || {};
    const entetes = {};
    const j = opts.jeton !== undefined ? opts.jeton : jeton;
    if (j) entetes.Authorization = "Bearer " + j;
    if (corps !== undefined) entetes["Content-Type"] = "application/json";
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const delai = ctrl ? setTimeout(function () { ctrl.abort(); }, opts.delai || 15000) : null;
    let rep;
    try {
      rep = await fetch(API_URL + chemin, { method: methode, headers: entetes, body: corps !== undefined ? JSON.stringify(corps) : undefined, signal: ctrl ? ctrl.signal : undefined });
    } catch (e) {
      if (opts.surveiller !== false) signaler(false);
      return { ok: false, reseau: true, status: 0, data: {}, message: "Impossible de joindre le serveur. Vérifie ta connexion Internet." };
    } finally { if (delai) clearTimeout(delai); }
    signaler(true);
    let data = {};
    try { data = await rep.json(); } catch (e) { /* réponse vide */ }
    const ok = rep.ok && data.status !== "error";
    if (rep.status === 401 && jeton && j === jeton && chemin.indexOf("/api/connexion") !== 0 && chemin.indexOf("/api/verifier") !== 0) {
      definirJeton("");
      document.dispatchEvent(new CustomEvent("session-expiree"));
    }
    return { ok: ok, status: rep.status, data: data, reseau: false, message: ok ? (data.message || "") : (data.message || "Une erreur est survenue (" + rep.status + ").") };
  }

  return {
    get: function (chemin, opts) { return appeler("GET", chemin, undefined, opts); },
    post: function (chemin, corps, opts) { return appeler("POST", chemin, corps || {}, opts); },
    definirJeton: definirJeton,
    connecte: function () { return !!jeton; },
    jeton: function () { return jeton; }
  };
})();
