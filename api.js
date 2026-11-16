// Petit client pour parler au serveur de l'appli.
// Le jeton de session est le même que celui de l'appli : on se connecte avec les mêmes informations.
const Api = (function () {
  const CLE = "omnimath_jeton";
  let jeton = localStorage.getItem(CLE) || "";

  async function appel(chemin, options) {
    const opt = options || {};
    const ctrl = new AbortController();
    const minuteur = setTimeout(() => ctrl.abort(), opt.delai || 12000);
    const entetes = {};
    if (opt.corps) entetes["Content-Type"] = "application/json";
    if (jeton) entetes["Authorization"] = "Bearer " + jeton;

    try {
      const rep = await fetch(API_URL + chemin, {
        method: opt.methode || "GET",
        headers: entetes,
        body: opt.corps ? JSON.stringify(opt.corps) : undefined,
        signal: ctrl.signal
      });
      let data = {};
      try { data = await rep.json(); } catch (e) { /* réponse sans JSON */ }
      const ok = rep.ok && data.status !== "error";
      if (rep.status === 401 && jeton && opt.surveiller !== false) {
        document.dispatchEvent(new CustomEvent("session-expiree"));
      }
      return { ok: ok, statut: rep.status, data: data, message: data.message || "" };
    } catch (e) {
      return { ok: false, statut: 0, data: {}, message: "Serveur injoignable pour le moment.", reseau: true };
    } finally {
      clearTimeout(minuteur);
    }
  }

  return {
    get: (chemin, opt) => appel(chemin, opt),
    post: (chemin, corps, opt) => appel(chemin, Object.assign({ methode: "POST", corps: corps || {} }, opt || {})),
    connecte: () => !!jeton,
    definirJeton: function (j) {
      jeton = j || "";
      if (jeton) localStorage.setItem(CLE, jeton);
      else localStorage.removeItem(CLE);
    }
  };
})();
