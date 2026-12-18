// Navigation : menu mobile, page courante, menu « Plus », onglets de l'espace joueur, fenêtres, bandeau « serveur injoignable ».
(function () {
  const bouton = document.getElementById("burger"), menu = document.getElementById("menu");
  if (bouton && menu) {
    bouton.addEventListener("click", function () { const o = menu.classList.toggle("ouvert"); bouton.setAttribute("aria-expanded", o); });
    menu.addEventListener("click", function (e) { if (e.target.tagName === "A") menu.classList.remove("ouvert"); });
  }

  // page courante : le lien dont le fichier correspond à l'adresse
  const fichier = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  document.querySelectorAll("#menu a").forEach(function (a) {
    const cible = (a.getAttribute("href") || "").split("#")[0].toLowerCase();
    if (cible === fichier || (fichier === "" && cible === "index.html")) a.setAttribute("aria-current", "page");
  });

  // menu « Plus » : ouvert en permanence sur mobile (il fait partie de la liste), refermé au clic extérieur sur ordinateur
  const plus = document.querySelector(".plus");
  if (plus) {
    const mobile = window.matchMedia("(max-width:940px)");
    const regler = function () { if (mobile.matches) plus.open = true; else plus.open = false; };
    regler();
    if (mobile.addEventListener) mobile.addEventListener("change", regler);
    document.addEventListener("click", function (e) { if (!mobile.matches && !plus.contains(e.target)) plus.open = false; });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !mobile.matches) plus.open = false; });
  }

  // onglets de l'espace joueur (page « Mon compte »)
  const onglets = document.getElementById("tabsEspace");
  function ouvrirOnglet(nom) {
    document.querySelectorAll("#tabsEspace .tab").forEach(function (t) { t.classList.toggle("on", t.dataset.tab === nom); });
    document.querySelectorAll("[data-panneau]").forEach(function (p) { p.hidden = p.dataset.panneau !== nom; });
    document.dispatchEvent(new CustomEvent("onglet", { detail: nom }));
  }
  if (onglets) onglets.addEventListener("click", function (e) { const b = e.target.closest("[data-tab]"); if (b) ouvrirOnglet(b.dataset.tab); });
  document.addEventListener("ouvrir-onglet", function (e) { ouvrirOnglet(e.detail); });

  // fenêtres
  document.querySelectorAll(".modal").forEach(function (m) {
    m.addEventListener("click", function (e) { if (e.target === m || e.target.hasAttribute("data-fermer")) m.hidden = true; });
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") document.querySelectorAll(".modal").forEach(function (m) { m.hidden = true; }); });

  // serveur injoignable : un bandeau clair au lieu de pages vides
  document.addEventListener("serveur-etat", function (e) { const b = document.getElementById("bandeauServeur"); if (b) b.hidden = e.detail.enLigne; });
})();
