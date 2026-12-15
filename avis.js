// Formulaire « Nous écrire » : le message arrive dans la boîte du développeur, comme les avis envoyés depuis l'application.
(function () {
  const form = document.getElementById("avisForm");
  if (!form) return;
  const etat = document.getElementById("avisEtat");

  function dire(texte, bon) { etat.textContent = texte; etat.className = "msg " + (bon ? "ok" : "ko"); }

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    if (form.elements.site_web && form.elements.site_web.value) return;      // champ piège pour les robots
    const nom = form.elements.nom.value.trim() || (window.CompteActuel && CompteActuel.nom) || "visiteur";
    const email = form.elements.email.value.trim();
    const msg = form.elements.message.value.trim();
    if (msg.length < 5) return dire("Écris un petit message (5 caractères minimum).", false);

    const bouton = form.querySelector("button[type=submit]");
    bouton.disabled = true;
    dire("Envoi…", true);
    // le serveur lit « user » et « msg » (l'ancienne version envoyait d'autres noms de champs : les messages arrivaient vides)
    const r = await Api.post("/api/avis", { user: "site · " + nom, msg: (email ? "[" + email + "] " : "") + msg }, { surveiller: false });
    bouton.disabled = false;
    if (r.ok) { form.reset(); return dire("Merci ! Ton message a bien été reçu.", true); }
    if (r.reseau) {
      const lien = "mailto:Omnimath.dev@gmail.com?subject=" + encodeURIComponent("Avis Omnimath") + "&body=" + encodeURIComponent(msg + "\n\n" + nom + " " + email);
      vider(etat).append("Le serveur est injoignable. ", h("a", { class: "lien", href: lien }, "Envoyer par e-mail à la place"));
      etat.className = "msg ko";
      return;
    }
    dire(r.message || "Envoi impossible pour le moment.", false);
  });
})();
