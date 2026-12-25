// « Mes solutions » : les solutions partagées depuis l'application, leur statut de relecture et la réponse de l'équipe.
// Lecture seule : la route /api/defis/mes_soumissions est la même que celle de l'application.
const Solutions = (function () {
  const NIVEAUX_SOL = { college: "Collège", lycee: "Lycée", univ: "Université" };
  const STATUTS = {
    soumis: "En relecture",
    verifie: "Validée",
    retenu: "Retenue sur le mur des solutions",
    refuse: "À reprendre"
  };
  let charge = false;

  function date(ts) {
    const d = new Date((Number(ts) || 0) * 1000);
    return isNaN(d) ? "" : d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  }

  function carte(s) {
    const statut = STATUTS[s.statut] ? s.statut : "soumis";
    return h("article", { class: "sol" },
      h("div", { class: "sol-tete" },
        h("b", null, s.titre || "Solution sans titre"),
        h("span", { class: "st st-" + statut }, STATUTS[statut])),
      h("p", { class: "muted small sans-marge" },
        [NIVEAUX_SOL[s.niveau] || "", date(s.maj), s.votes ? "Votes : " + s.votes : ""].filter(Boolean).join(" · ")),
      s.note ? h("blockquote", { class: "sol-note" }, h("small", null, "Réponse de l'équipe"), s.note) : null,
      s.a_reclamer ? h("p", { class: "note alerte" }, "Une récompense t'attend : réclame-la dans l'application.") : null);
  }

  async function charger() {
    const zone = $("listeSolutions");
    if (!zone || !Compte.actuel()) return;
    if (!charge) vider(zone).append(h("p", { class: "vide" }, "Chargement…"));
    const r = await Api.get("/api/defis/mes_soumissions", { surveiller: false });
    vider(zone);
    if (!r.ok) return zone.append(h("p", { class: "vide" }, r.reseau ? "Le serveur est injoignable pour le moment." : r.message));
    charge = true;
    const liste = r.data.soumissions || [];
    if (!liste.length) return zone.append(h("p", { class: "vide" }, "Tu n'as pas encore partagé de solution. Partage-en une depuis l'application : elle apparaît ici avec la réponse de l'équipe."));
    liste.forEach(function (s) { zone.append(carte(s)); });
  }

  function demarrer() {
    document.addEventListener("onglet", function (e) { if (e.detail === "solutions") charger(); });
    document.addEventListener("compte-change", function () { charge = false; });
    const b = $("majSolutions");
    if (b) b.addEventListener("click", function () { charge = false; charger(); });
  }
  return { demarrer: demarrer, charger: charger };
})();
