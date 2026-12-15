// Navigation : menu mobile, lien actif, onglets de l'espace joueur, fenêtres, bandeau « serveur injoignable ».
(function () {
  const bouton = document.getElementById("burger"), menu = document.getElementById("menu");
  if (bouton && menu) {
    bouton.addEventListener("click", function () { const o = menu.classList.toggle("ouvert"); bouton.setAttribute("aria-expanded", o); });
    menu.addEventListener("click", function (e) { if (e.target.tagName === "A") menu.classList.remove("ouvert"); });
  }

  const liens = document.querySelectorAll("[data-nav]");
  const sections = Array.prototype.map.call(liens, function (a) { return document.querySelector(a.getAttribute("href")); }).filter(Boolean);
  if ("IntersectionObserver" in window) {
    const obs = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (en) {
        if (en.isIntersecting) liens.forEach(function (a) { a.classList.toggle("actif", a.getAttribute("href") === "#" + en.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(function (s) { obs.observe(s); });
  }

  // onglets de l'espace joueur
  function ouvrirOnglet(nom) {
    document.querySelectorAll("#tabsEspace .tab").forEach(function (t) { t.classList.toggle("on", t.dataset.tab === nom); });
    document.querySelectorAll("[data-panneau]").forEach(function (p) { p.hidden = p.dataset.panneau !== nom; });
    document.dispatchEvent(new CustomEvent("onglet", { detail: nom }));
  }
  document.getElementById("tabsEspace").addEventListener("click", function (e) { const b = e.target.closest("[data-tab]"); if (b) ouvrirOnglet(b.dataset.tab); });
  document.addEventListener("ouvrir-onglet", function (e) { ouvrirOnglet(e.detail); });

  // fenêtres
  document.querySelectorAll(".modal").forEach(function (m) {
    m.addEventListener("click", function (e) { if (e.target === m || e.target.hasAttribute("data-fermer")) m.hidden = true; });
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") document.querySelectorAll(".modal").forEach(function (m) { m.hidden = true; }); });

  // serveur injoignable : un bandeau clair au lieu de pages vides
  document.addEventListener("serveur-etat", function (e) { document.getElementById("bandeauServeur").hidden = e.detail.enLigne; });
})();
