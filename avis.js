// Formulaire « Nous écrire » : le message part sur le serveur de l'appli, comme les avis envoyés depuis l'appli.
(function () {
  const form = document.getElementById("avisForm");
  if (!form) return;
  const etat = document.getElementById("avisEtat");

  function dire(texte, bon) {
    etat.textContent = texte;
    etat.className = "msg-form " + (bon ? "ok" : "ko");
  }

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    if (form.elements.site_web && form.elements.site_web.value) return;      // champ piège pour les robots
    const nom = form.elements.nom.value.trim();
    const email = form.elements.email.value.trim();
    const msg = form.elements.message.value.trim();
    if (msg.length < 5) return dire("Écris un petit message (5 caractères minimum).", false);

    const bouton = form.querySelector("button[type=submit]");
    bouton.disabled = true;
    dire("Envoi…", true);
    const r = await Api.post("/api/avis", { source: "site", nom: nom, email: email, message: msg, date: new Date().toISOString() }, { surveiller: false });
    bouton.disabled = false;
    if (r.ok) {
      form.reset();
      return dire("Merci ! Ton message a bien été reçu.", true);
    }
    if (r.reseau) {
      // serveur éteint : on propose l'envoi par e-mail à la place
      const lien = "mailto:Omnimath.dev@gmail.com?subject=" + encodeURIComponent("Avis Omnimath") +
        "&body=" + encodeURIComponent(msg + "\n\n" + nom + " " + email);
      etat.innerHTML = 'Le serveur est injoignable. <a class="lien" href="' + lien + '">Envoyer par e-mail à la place</a>';
      etat.className = "msg-form ko";
      return;
    }
    dire(r.message || "Envoi impossible pour le moment.", false);
  });
})();
