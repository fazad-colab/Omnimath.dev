// Réglages du site Omnimath.dev (même serveur que l'application Math Quiz Comores)
const API_URL = window.OMNIMATH_API || "https://fazadnassur.pythonanywhere.com";

const ILES = ["Ngazidja", "Ndzuani", "Mwali", "Maore", "Autre"];
const NOMS_ILES = { Ngazidja: "Grande Comore (Ngazidja)", Ndzuani: "Anjouan (Ndzuani)", Mwali: "Mohéli (Mwali)", Maore: "Mayotte (Maore)", Autre: "Autre (hors des Comores)" };

// classe réelle (celle du programme) et niveau : les deux se renseignent dans le profil, comme dans l'application
const NIVEAUX = ["CP", "CE1", "CE2", "CM1", "CM2", "6ème", "5ème", "4ème", "3ème", "2nde", "1ère", "Terminale", "1ère année", "2ème année", "3ème année"];
const CATEGORIES = ["Primaire", "Collège", "Lycée", "MPC"];

// intervalles (ms) : chiffres en direct, invitations de défi, présence « en ligne »
const DELAI_DIRECT = 45000;
const DELAI_DEFIS = 12000;
const DELAI_PRESENCE = 45000;
