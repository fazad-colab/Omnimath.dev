// Menu mobile et lien de navigation actif
(function () {
  const bouton = document.getElementById("menuMobileBtn");
  const menu = document.getElementById("menuMobile");
  if (bouton && menu) {
    bouton.addEventListener("click", function () { menu.classList.toggle("hidden"); });
    menu.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { menu.classList.add("hidden"); }); });
  }

  const liens = document.querySelectorAll("[data-nav]");
  const sections = Array.prototype.map.call(liens, function (a) { return document.querySelector(a.getAttribute("href")); }).filter(Boolean);
  if (!("IntersectionObserver" in window)) return;
  const obs = new IntersectionObserver(function (entrees) {
    entrees.forEach(function (en) {
      if (!en.isIntersecting) return;
      liens.forEach(function (a) { a.classList.toggle("nav-actif", a.getAttribute("href") === "#" + en.target.id); });
    });
  }, { rootMargin: "-40% 0px -55% 0px" });
  sections.forEach(function (s) { obs.observe(s); });
})();
