// Section « Écosystème » : MODIFIE cette liste pour mettre à jour le site (rien d'autre à toucher).
const ECOSYSTEME = [
  { image: "assets/logo-mathquiz.webp", nu: true, nom: "Math Quiz Comores", type: "Application mobile",
    texte: "L'application d'apprentissage des mathématiques, de la primaire à l'université.",
    points: ["Cours et quiz corrigés, par classe", "Activités et casse-tête propres à ta classe réelle", "Rangs, trophées et mascotte Locky",
             "Duels en ligne et salles de classe avec le professeur", "Atelier de calcul, graphes, scanner d'énoncé", "Fonctionne aussi hors ligne"],
    liens: [{ t: "Télécharger Math Quiz", u: "https://github.com/fazad-colab/MonQuizKivy/releases/" }, { t: "Présentation et installation", u: "math-quiz.html", interne: true }, { t: "Code sur GitHub", u: "https://github.com/fazad-colab/MonQuizKivy" }] },
  { image: "assets/logo-korastudio.webp", nom: "KoraStudio", type: "Application Android · v1.13.45",
    texte: "Le studio de création de fichiers de l'écosystème Omnimath : tu traites tes images, documents et médias depuis ton téléphone.",
    points: ["Mes documents : retrouver un scan par son texte", "Dossiers administratifs et signature", "Traitement d'images (PNG, JPG, WEBP, TIFF, GIF), de PDF, d'audio et de vidéo (MP4, MKV, MP3…)",
             "Signature Omnimath intégrée dans chaque fichier créé (opération, identifiant, date, contrôle)",
             "Outil « Vérifier un fichier » : lit la signature et confirme l'origine",
             "Historique des opérations, même pour les formats sans métadonnées (BMP, ICO, TGA…)",
             "Formats modernes HEIC/AVIF et extraction d'images d'une vidéo (options)",
             "Image de fond personnalisable depuis la galerie"],
    liens: [{ t: "Présentation et installation", u: "korastudio.html", interne: true }, { t: "Code sur GitHub", u: "https://github.com/fazad-colab/Korastudio" }], sombre: true },
  { image: "assets/logo-arene.png", nom: "Arène Mathématique", type: "Jeu web (PWA) · v1.5.6",
    texte: "Un jeu de combat tactique fondé sur de vraies lois mathématiques, jouable hors ligne sur téléphone.",
    points: ["Arène 2D animée, puzzles, tutoriel, défi du jour et replays",
             "Modes solo, duo et équipe", "Campagne, épreuves, forge de puzzles et Le Livre", "Mode Classé (serveur pas encore en ligne)", "Discussion dans l'arène, voix et musique",
             "Interface en paysage, avec des affichages personnalisables", "Disponible en français et en anglais, installable comme une application"],
    liens: [{ t: "Ouvrir Arène Maths", u: "https://fazad-colab.github.io/Arene-Maths/" }, { t: "Versions Arène", u: "https://github.com/fazad-colab/Arene-Maths/releases/" }, { t: "Conditions", u: "arene-cgu.html", interne: true }, { t: "Confidentialité", u: "arene-confidentialite.html", interne: true }, { t: "Sécurité", u: "arene-securite.html", interne: true }, { t: "Accord", u: "arene-accord.html", interne: true }] },
  { image: "assets/logo-omnimath.webp", nom: "Omnimath.dev", type: "Site communautaire",
    texte: "Le site que tu visites : la porte d'entrée de la communauté.",
    points: ["Un compte unique, le même que dans l'application", "Statistiques, rangs et classement des joueurs", "Défis en ligne entre amis",
             "Calculatrice scientifique et convertisseur d'unités", "Récupération de compte par e-mail", "Aide et contact"],
    liens: [{ t: "Mon espace", u: "#auth", interne: true }] }
];

(function () {
  const zone = document.getElementById("ecoCartes");
  if (!zone) return;
  ECOSYSTEME.forEach(function (p) {
    zone.append(h("article", { class: "card eco" },
      h("span", { class: "tag" }, p.type),
      p.image ? h("div", { class: "eco-logo" + (p.sombre ? " sombre" : "") + (p.nu ? " nu" : "") }, h("img", { src: p.image, alt: "Logo " + p.nom, loading: "lazy" })) : h("div", { class: "ico" }, p.icone),
      h("h3", null, p.nom), h("p", null, p.texte),
      p.points.length ? h("ul", null, p.points.map(function (x) { return h("li", null, x); })) : null,
      h("div", { class: "btn-row" }, p.liens.length ? p.liens.map(function (l) {
        return h("a", { class: "btn btn-ghost btn-sm", href: l.u, target: l.interne ? null : "_blank", rel: "noopener noreferrer" }, l.t);
      }) : h("span", { class: "note" }, "Bientôt en ligne sur Omnimath.dev."))));
  });
})();
