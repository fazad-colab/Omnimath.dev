// Lancement des modules une fois la page chargée : chaque page ne démarre que ce dont elle a besoin.
document.addEventListener("DOMContentLoaded", function () {
  Direct.demarrer();                                       // pastille « en ligne » de l'en-tête + chiffres de l'accueil
  if ($("classement")) Classement.demarrer();              // page Classement
  if ($("rangGrille")) PageRangs.demarrer();               // page Rangs
  if ($("calculatrice")) Outils.demarrer();                // page Outils
  if ($("espace")) Joueurs.demarrer();                     // page Mon compte : joueurs et défis
  if ($("listeSolutions")) Solutions.demarrer();           // page Mon compte : retour de l'équipe sur les solutions
  Compte.demarrer();                                       // toutes les pages : état de connexion
});
