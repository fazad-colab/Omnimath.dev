// Journal des nouveautés : AJOUTE une entrée en haut de la liste à chaque mise à jour (rien d'autre à modifier).
const NOUVEAUTES = [
  { version: "Décembre 2026", titre: "Les applications à jour", points: [
    "Arène Mathématique passe en version 1.5.6.",
    "KoraStudio 1.13.45 : Mes documents, dossiers administratifs et signature, FFmpeg intégré.",
    "Math Quiz Comores 1.9.0 : liens de téléchargement ajoutés sur le site.",
    "Nouvelles pages : confidentialité, sécurité, conditions d'utilisation et publication."] },
  { version: "Site 2.0", titre: "Une nouvelle interface, en plusieurs pages", points: [
    "Le site est découpé en pages : accueil, écosystème, rangs, classement, outils, aide, contact et ton compte.",
    "Quatre ambiances au choix : Omnimath, Cahier, Tableau noir et Arcade : ton choix est gardé sur cet appareil.",
    "Nouvel onglet « Mes solutions » dans ton compte : suis la relecture de tes solutions et lis la réponse de l'équipe.",
    "Rien ne change pour ton compte : c'est toujours le même que dans l'application."] },
  { version: "1.7", titre: "Ta classe, ton parcours", points: [
    "Activités et casse-tête propres à ta classe réelle, du CP à la 3ème année (verrouillés tant que ta classe n'est pas renseignée).",
    "Les activités se débloquent selon ton rang ; casse-tête en 3D animée bientôt.",
    "Retrouve ton compte avec seulement ton e-mail et ton mot de passe.",
    "Mot de passe ou e-mail oublié : un e-mail avec un bouton « Se connecter », valable 10 minutes, te ramène dans l'application.",
    "Tes modifications de profil sont envoyées au serveur ; hors ligne, elles partent dès la reconnexion.",
    "Messages, mur des solutions et classements restent consultables hors ligne, puis se mettent à jour tout seuls."] },
  { version: "Site", titre: "Omnimath.dev, la communauté", points: [
    "Un compte unique, le même que dans l'application, avec ton rang, tes statistiques et tes chapitres forts et faibles.",
    "Cherche un joueur, consulte ses statistiques et défie-le en ligne : la salle de duel se crée automatiquement.",
    "Classement en direct, rangs de Bronze à Leadership, calculatrice scientifique et convertisseur d'unités.",
    "Écosystème : Math Quiz Comores, KoraStudio, Arène Mathématique et Omnimath.dev."] },
  { version: "KoraStudio 2.1", titre: "Le studio de fichiers", points: [
    "Traitement d'images, de PDF, d'audio et de vidéo, avec la signature Omnimath dans chaque fichier créé.",
    "Outil « Vérifier un fichier », historique des opérations, image de fond personnalisable."] }
];

(function () {
  const zone = document.getElementById("listeNouveautes");
  if (!zone) return;
  NOUVEAUTES.forEach(function (n) {
    zone.append(h("article", { class: "card nouveaute" },
      h("div", { class: "nv-tete" }, h("span", { class: "tag" }, n.version), h("h3", null, n.titre)),
      h("ul", null, n.points.map(function (p) { return h("li", null, p); }))));
  });
})();
