// Calculatrice scientifique + convertisseur d'unités (même moteur que dans l'appli)
const Calc = (function () {
  let mode = "DEG";
  const rad = function (x) { return mode === "DEG" ? x * Math.PI / 180 : (mode === "GRAD" ? x * Math.PI / 200 : x); };
  const deRad = function (x) { return mode === "DEG" ? x * 180 / Math.PI : (mode === "GRAD" ? x * 200 / Math.PI : x); };

  function fact(n) {
    if (n < 0 || n !== Math.floor(n) || n > 170) throw new Error("n! : entier entre 0 et 170");
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  }
  function entier(x, nom) {
    if (x !== Math.floor(x) || x < 0) throw new Error(nom + " : entiers positifs seulement");
    return x;
  }
  function combinaison(n, r) {
    entier(n, "nCr"); entier(r, "nCr");
    if (r > n) return 0;
    r = Math.min(r, n - r);
    let v = 1;
    for (let i = 1; i <= r; i++) v = v * (n - r + i) / i;
    return Math.round(v);
  }
  function arrangement(n, r) {
    entier(n, "nPr"); entier(r, "nPr");
    if (r > n) return 0;
    let v = 1;
    for (let i = 0; i < r; i++) v *= (n - i);
    return v;
  }

  const FONCTIONS = {
    sin: function (x) { const v = Math.sin(rad(x)); return Math.abs(v) < 1e-15 ? 0 : v; },
    cos: function (x) { const v = Math.cos(rad(x)); return Math.abs(v) < 1e-15 ? 0 : v; },
    tan: function (x) {
      const c = Math.cos(rad(x));
      if (Math.abs(c) < 1e-15) throw new Error("tan indéfinie");
      return Math.sin(rad(x)) / c;
    },
    asin: function (x) { if (Math.abs(x) > 1) throw new Error("asin : |x| ≤ 1"); return deRad(Math.asin(x)); },
    acos: function (x) { if (Math.abs(x) > 1) throw new Error("acos : |x| ≤ 1"); return deRad(Math.acos(x)); },
    atan: function (x) { return deRad(Math.atan(x)); },
    sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
    ln: function (x) { if (x <= 0) throw new Error("ln : x > 0"); return Math.log(x); },
    log: function (x) { if (x <= 0) throw new Error("log : x > 0"); return Math.log10(x); },
    log2: function (x) { if (x <= 0) throw new Error("log₂ : x > 0"); return Math.log2(x); },
    exp: Math.exp,
    sqrt: function (x) { if (x < 0) throw new Error("√ : x ≥ 0"); return Math.sqrt(x); },
    cbrt: Math.cbrt, abs: Math.abs, floor: Math.floor, ceil: Math.ceil, round: Math.round,
    root: function (x, n) {
      if (n === 0) throw new Error("racine d'ordre 0");
      if (x < 0 && Math.abs(n % 2) === 1) return -Math.pow(-x, 1 / n);
      if (x < 0) throw new Error("racine paire d'un négatif");
      return Math.pow(x, 1 / n);
    },
    mod: function (a, b) { if (b === 0) throw new Error("mod 0"); return ((a % b) + b) % b; },
    C: combinaison, P: arrangement, min: Math.min, max: Math.max
  };
  const CONSTANTES = { pi: Math.PI, e: Math.E, phi: (1 + Math.sqrt(5)) / 2, ans: 0 };

  function normaliser(s) {
    return s.replace(/×/g, "*").replace(/÷/g, "/").replace(/[−–]/g, "-").replace(/π/g, "pi").replace(/φ/g, "phi")
      .replace(/√/g, "sqrt").replace(/∛/g, "cbrt").replace(/log₂/g, "log2").replace(/;/g, ",").replace(/\s+/g, "");
  }

  function decouper(s) {
    const t = [];
    let i = 0, m;
    while (i < s.length) {
      const reste = s.slice(i);
      if ((m = /^(\d+\.?\d*|\.\d+)(E[+-]?\d+)?/.exec(reste))) { t.push({ t: "n", v: parseFloat(m[0]) }); i += m[0].length; }
      else if ((m = /^[a-zA-Z][a-zA-Z0-9]*/.exec(reste))) { t.push({ t: "i", v: m[0] }); i += m[0].length; }
      else if ("+-*/^(),!%".indexOf(reste[0]) >= 0) { t.push({ t: reste[0] }); i++; }
      else throw new Error("Symbole inconnu : " + reste[0]);
    }
    return t;
  }

  // analyseur récursif : expression > terme > unaire > puissance > postfixe > primaire
  function evaluer(texte) {
    const T = decouper(normaliser(texte));
    let p = 0;
    const regarde = function () { return T[p]; };
    const attend = function (x) {
      if (!T[p] || T[p].t !== x) throw new Error("Syntaxe : « " + x + " » attendu");
      return T[p++];
    };
    function expression() {
      let v = terme();
      while (regarde() && (regarde().t === "+" || regarde().t === "-")) {
        const op = T[p++].t, w = terme();
        v = op === "+" ? v + w : v - w;
      }
      return v;
    }
    function debutFacteur() { const k = regarde(); return k && (k.t === "n" || k.t === "i" || k.t === "("); }
    function terme() {
      let v = unaire();
      while (regarde()) {
        if (regarde().t === "*" || regarde().t === "/") {
          const op = T[p++].t, w = unaire();
          if (op === "/" && w === 0) throw new Error("Division par zéro");
          v = op === "*" ? v * w : v / w;
        } else if (debutFacteur()) {
          v = v * unaire();               // 2π, 3(4+1), 2sin(x)
        } else break;
      }
      return v;
    }
    function unaire() {
      if (regarde() && regarde().t === "-") { p++; return -unaire(); }
      if (regarde() && regarde().t === "+") { p++; return unaire(); }
      return puissance();
    }
    function puissance() {
      const b = postfixe();
      if (regarde() && regarde().t === "^") { p++; return Math.pow(b, unaire()); }
      return b;
    }
    function postfixe() {
      let v = primaire();
      while (regarde() && (regarde().t === "!" || regarde().t === "%")) {
        const op = T[p++].t;
        v = op === "!" ? fact(v) : v / 100;
      }
      return v;
    }
    function primaire() {
      const k = regarde();
      if (!k) throw new Error("Expression incomplète");
      if (k.t === "n") { p++; return k.v; }
      if (k.t === "(") { p++; const v = expression(); attend(")"); return v; }
      if (k.t === "i") {
        p++;
        if (regarde() && regarde().t === "(") {
          p++;
          const args = [expression()];
          while (regarde() && regarde().t === ",") { p++; args.push(expression()); }
          attend(")");
          const f = FONCTIONS[k.v];
          if (!f) throw new Error("Fonction inconnue : " + k.v);
          return f.apply(null, args);
        }
        if (k.v in CONSTANTES) return CONSTANTES[k.v];
        throw new Error("Inconnu : " + k.v);
      }
      throw new Error("Syntaxe");
    }
    const r = expression();
    if (p < T.length) throw new Error("Syntaxe : symbole en trop");
    if (typeof r !== "number" || isNaN(r)) throw new Error("Résultat indéfini");
    if (!isFinite(r)) throw new Error("Dépassement de capacité");
    return r;
  }

  function formater(x) {
    if (x === 0) return "0";
    const a = Math.abs(x);
    if (a >= 1e12 || a < 1e-9) return x.toExponential(9).replace(/\.?0+e/, "e").replace("e+", "×10^").replace("e-", "×10^-").replace("e", "×10^");
    return String(Number(x.toPrecision(12)));
  }

  return {
    evaluer: evaluer, formater: formater,
    ans: function (v) { CONSTANTES.ans = v; },
    mode: function (m) { if (m) mode = m; return mode; }
  };
})();

const Outils = (function () {
  const el = function (id) { return document.getElementById(id); };
  let jetons = [];
  let memoire = 0;
  let valeur = null;
  let historique = [];

  const touches = [
    ["MC", "mc", "mem"], ["MR", "mr", "mem"], ["M+", "mp", "mem"], ["M−", "mm", "mem"], ["ANS", "ans", "mem"], ["C", "clr", "ctl"],
    ["7", "7", "num"], ["8", "8", "num"], ["9", "9", "num"], ["÷", "÷", "op"], ["(", "(", "op"], [")", ")", "op"],
    ["4", "4", "num"], ["5", "5", "num"], ["6", "6", "num"], ["×", "×", "op"], ["^", "^", "pow"], ["√", "√(", "pow"],
    ["1", "1", "num"], ["2", "2", "num"], ["3", "3", "num"], ["−", "−", "op"], ["x²", "^2", "pow"], ["%", "%", "op"],
    ["0", "0", "num"], [".", ".", "num"], ["EXP", "E", "op"], ["+", "+", "op"], ["⌫", "del", "ctl"], ["=", "eval", "egal"]
  ];
  const fonctions = [
    ["Trigonométrie", "trg", [["sin", "sin("], ["cos", "cos("], ["tan", "tan("], ["sin⁻¹", "asin("], ["cos⁻¹", "acos("], ["tan⁻¹", "atan("]]],
    ["Logarithmes", "log", [["ln", "ln("], ["log", "log("], ["log₂", "log₂("], ["eˣ", "exp("], ["10ˣ", "10^("], ["|x|", "abs("]]],
    ["Puissances et racines", "pow", [["x³", "^3"], ["∛", "∛("], ["ʸ√x", "root("], ["x⁻¹", "^(-1)"], ["n!", "!"], ["mod", "mod("]]],
    ["Combinatoire", "cmb", [["nCr", "C("], ["nPr", "P("], ["⌊x⌋", "floor("], ["⌈x⌉", "ceil("], ["arr.", "round("], [";", ";"]]],
    ["Constantes", "cst", [["π", "π"], ["e", "e"], ["φ", "φ"], ["c", "(299792458)"], ["g", "(9.80665)"], ["h", "(6.62607015E-34)"]]]
  ];

  const UNITES = {
    "Longueur": { mm: 0.001, cm: 0.01, m: 1, km: 1000, pouce: 0.0254, pied: 0.3048, mile: 1609.344 },
    "Masse": { mg: 1e-6, g: 0.001, kg: 1, tonne: 1000, livre: 0.45359237, once: 0.028349523125 },
    "Durée": { ms: 0.001, s: 1, min: 60, h: 3600, jour: 86400, semaine: 604800 },
    "Aire": { "cm²": 1e-4, "m²": 1, ha: 1e4, "km²": 1e6 },
    "Volume": { mL: 0.001, cL: 0.01, L: 1, "m³": 1000 },
    "Vitesse": { "m/s": 1, "km/h": 1 / 3.6, mph: 0.44704, nœud: 0.514444 },
    "Angle": { degré: Math.PI / 180, radian: 1, grade: Math.PI / 200, tour: 2 * Math.PI },
    "Énergie": { J: 1, kJ: 1000, cal: 4.184, kcal: 4184, Wh: 3600, kWh: 3.6e6 },
    "Pression": { Pa: 1, hPa: 100, kPa: 1000, bar: 1e5, atm: 101325 },
    "Température": { "°C": 1, K: 1, "°F": 1 }
  };

  function expression() { return jetons.join(""); }

  function majAffichage() {
    el("calcExpr").textContent = expression();
    el("calcExpr").scrollLeft = 1e6;
    el("calcMem").textContent = memoire !== 0 ? "M = " + Calc.formater(memoire) : "\u00a0";
    const res = el("calcRes");
    res.classList.remove("erreur");
    if (!jetons.length) { res.textContent = "0"; valeur = null; return; }
    try { valeur = Calc.evaluer(expression()); res.textContent = Calc.formater(valeur); }
    catch (e) { valeur = null; res.textContent = "…"; }   // expression pas encore complète
  }

  function egal() {
    if (!jetons.length) return;
    const res = el("calcRes");
    try {
      const v = Calc.evaluer(expression());
      historique.unshift({ e: expression(), r: Calc.formater(v), v: v });
      if (historique.length > 30) historique.pop();
      Calc.ans(v);
      el("calcAns").textContent = "Ans = " + Calc.formater(v);
      jetons = [Calc.formater(v).replace("×10^", "E")];
      valeur = v;
      el("calcExpr").textContent = historique[0].e + " =";
      res.classList.remove("erreur");
      res.textContent = Calc.formater(v);
      dessinerHistorique();
      convertir();
    } catch (e) {
      res.classList.add("erreur");
      res.textContent = e.message || "Erreur";
    }
  }

  function action(a) {
    if (a === "clr") { jetons = []; valeur = null; }
    else if (a === "del") jetons.pop();
    else if (a === "mc") memoire = 0;
    else if (a === "mr") jetons.push("(" + Calc.formater(memoire).replace("×10^", "E") + ")");
    else if (a === "mp" || a === "mm") { if (valeur !== null) memoire += (a === "mp" ? valeur : -valeur); }
    else if (a === "eval") { egal(); return; }
    majAffichage();
  }

  function appuyer(code) {
    const actions = ["clr", "del", "mc", "mr", "mp", "mm", "eval"];
    if (actions.indexOf(code) >= 0) action(code);
    else { jetons.push(code); majAffichage(); }
  }

  function bouton(libelle, code, classe) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "ck ck-" + classe;
    b.textContent = libelle;
    b.addEventListener("click", function () { appuyer(code); });
    return b;
  }

  function construire() {
    const base = el("calcBase");
    touches.forEach(function (t) { base.appendChild(bouton(t[0], t[1], t[2])); });

    const fn = el("calcFonctions");
    fonctions.forEach(function (groupe) {
      const titre = document.createElement("div");
      titre.className = "calc-groupe";
      titre.textContent = groupe[0];
      fn.appendChild(titre);
      const grille = document.createElement("div");
      grille.className = "calc-grille";
      groupe[2].forEach(function (t) { grille.appendChild(bouton(t[0], t[1], groupe[1])); });
      fn.appendChild(grille);
    });

    el("calcMode").addEventListener("click", function () {
      const suite = { DEG: "RAD", RAD: "GRAD", GRAD: "DEG" };
      const m = suite[Calc.mode()];
      Calc.mode(m);
      el("calcMode").textContent = m;
      majAffichage();
    });

    document.querySelectorAll("[data-calc-onglet]").forEach(function (b) {
      b.addEventListener("click", function () {
        document.querySelectorAll("[data-calc-onglet]").forEach(function (x) { x.classList.toggle("actif", x === b); x.classList.toggle("on", x === b); });
        document.querySelectorAll(".calc-panneau").forEach(function (p) { p.classList.toggle("actif", p.id === b.dataset.calcOnglet); });
        if (b.dataset.calcOnglet === "calcConv") convertir();
      });
    });

    // clavier : chiffres, opérateurs, Entrée, Retour arrière
    el("calculatrice").addEventListener("keydown", function (e) {
      const k = e.key;
      if (/^[0-9.+\-*/^()%!]$/.test(k)) { jetons.push(k === "*" ? "×" : k === "/" ? "÷" : k === "-" ? "−" : k); majAffichage(); e.preventDefault(); }
      else if (k === "Enter" || k === "=") { egal(); e.preventDefault(); }
      else if (k === "Backspace") { action("del"); e.preventDefault(); }
      else if (k === "Escape") { action("clr"); }
    });

    // convertisseur
    const cat = el("convCat");
    Object.keys(UNITES).forEach(function (c) { const o = document.createElement("option"); o.textContent = c; cat.appendChild(o); });
    cat.addEventListener("change", function () { unitesConv(); convertir(); });
    ["convDe", "convVers"].forEach(function (id) { el(id).addEventListener("change", convertir); });
    el("convValeur").addEventListener("input", convertir);
    unitesConv();
    dessinerHistorique();
  }

  function unitesConv() {
    const u = Object.keys(UNITES[el("convCat").value]);
    ["convDe", "convVers"].forEach(function (id, n) {
      const s = el(id);
      s.innerHTML = "";
      u.forEach(function (x) { const o = document.createElement("option"); o.textContent = x; s.appendChild(o); });
      s.selectedIndex = Math.min(n, u.length - 1);
    });
  }

  function versBase(c, u, x) {
    if (c === "Température") return u === "°C" ? x + 273.15 : (u === "°F" ? (x - 32) * 5 / 9 + 273.15 : x);
    return x * UNITES[c][u];
  }
  function depuisBase(c, u, x) {
    if (c === "Température") return u === "°C" ? x - 273.15 : (u === "°F" ? (x - 273.15) * 9 / 5 + 32 : x);
    return x / UNITES[c][u];
  }

  function convertir() {
    const brut = el("convValeur").value.replace(",", ".");
    const v = brut === "" ? (valeur !== null ? valeur : 0) : parseFloat(brut);
    const c = el("convCat").value;
    if (isNaN(v)) { el("convSortie").textContent = "—"; return; }
    el("convSortie").textContent = Calc.formater(depuisBase(c, el("convVers").value, versBase(c, el("convDe").value, v))) + " " + el("convVers").value;
  }

  function dessinerHistorique() {
    const zone = el("calcHisto");
    if (!historique.length) { zone.innerHTML = '<div class="vide">Aucun calcul pour le moment.</div>'; return; }
    zone.innerHTML = "";
    historique.forEach(function (h) {
      const d = document.createElement("div");
      d.className = "histo-ligne";
      const a = document.createElement("small"); a.textContent = h.e;
      const b = document.createElement("b"); b.textContent = "= " + h.r;
      d.appendChild(a); d.appendChild(b);
      d.addEventListener("click", function () { jetons = [h.r.replace("×10^", "E")]; majAffichage(); });
      zone.appendChild(d);
    });
  }

  function demarrer() { construire(); majAffichage(); }
  return { demarrer: demarrer };
})();
