// Logique pure, sans DOM : testable avec `node test.mjs`.

export const PINTE_KCAL = 210; // pinte 50 cl à 5 %
export const COLLATION = { kcal: 90, prot: 16 }; // skyr nature 150 g
export const PLANCHER = { kcal: 800, prot: 80 };
export const KCAL_PAR_KG = 7700;
export const REFUGES = [95, 90, 85, 80];

const z = n => String(n).padStart(2, '0');
export const dateKey = (d = new Date()) => `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
export const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return dateKey(d); };
export const daysBetween = (a, b) => Math.round((parseKey(b) - parseKey(a)) / 864e5);
const avg = a => a.reduce((s, x) => s + x, 0) / a.length;

export const semaine = (debut, k) => Math.max(0, Math.floor(daysBetween(debut, k) / 7));
export const plafondPintes = s => (s < 2 ? 2 : s < 4 ? 1.5 : 1);
export const objectifPas = s => Math.min(10000, 6000 + 500 * s);
export const toursSeance = s => (s < 2 ? 3 : 4);

export function stats(jour = {}, s) {
  const midi = jour.midi;
  const plafond = plafondPintes(s);
  const pintes = jour.pintes || 0;
  return {
    nourriture: (midi?.kcal || 0) + (jour.collation ? COLLATION.kcal : 0),
    prot: midi && midi.prot != null ? midi.prot + (jour.collation ? COLLATION.prot : 0) : null,
    pintes, plafond,
    biere: pintes * PINTE_KCAL,
    budget: PLANCHER.kcal + plafond * PINTE_KCAL,
  };
}

export const pesees = jours => Object.keys(jours).filter(k => jours[k].poids).sort().map(k => [k, jours[k].poids]);

// Moyenne des pesées des 7 jours qui finissent à k : lisse l'eau et le sel.
export function moyenne7(jours, k) {
  const v = [];
  for (let i = 0; i < 7; i++) { const p = jours[addDays(k, -i)]?.poids; if (p) v.push(p); }
  return v.length ? avg(v) : null;
}

// Pente en kg par semaine (régression linéaire sur 21 jours), null si trop peu de pesées.
export function rythme(jours, k) {
  const pts = pesees(jours).filter(([d]) => { const n = daysBetween(d, k); return n >= 0 && n < 21; });
  if (pts.length < 4 || daysBetween(pts[0][0], pts.at(-1)[0]) < 6) return null;
  const xs = pts.map(([d]) => daysBetween(pts[0][0], d)), ys = pts.map(p => p[1]);
  const mx = avg(xs), my = avg(ys);
  const num = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0);
  const den = xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  return den ? (num / den) * 7 : null;
}

// Garde-fou : plus de 1,5 kg/semaine en moyenne sur 3 semaines.
export function perteTropRapide(jours, k) {
  const a = moyenne7(jours, k), b = moyenne7(jours, addDays(k, -21));
  return a != null && b != null && (b - a) / 3 > 1.5;
}

export function dateCible(actuel, cible, r, k) {
  if (actuel == null || r == null || r > -0.1) return null;
  if (actuel <= cible) return k;
  return addDays(k, Math.round(((actuel - cible) / -r) * 7));
}

export const progression = (depart, objectif, actuel) =>
  actuel == null ? 0 : Math.min(1, Math.max(0, (depart - actuel) / (depart - objectif)));

// Point à la fraction f de la longueur d'une polyligne, et la partie parcourue.
export function parcours(pts, f) {
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const d = f * L.at(-1);
  let i = 1;
  while (i < pts.length - 1 && L[i] < d) i++;
  const t = (d - L[i - 1]) / (L[i] - L[i - 1] || 1);
  const at = [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
  return { at, fait: [...pts.slice(0, i), at] };
}
export const pathD = pts => 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L');

export const estJourSeance = (k, jours7) => jours7.includes(parseKey(k).getDay());
export function circuitDuJour(debut, k, jours7) {
  let n = 0;
  for (let d = debut; d < k; d = addDays(d, 1)) if (estJourSeance(d, jours7)) n++;
  return n % 2 ? 'B' : 'A';
}

// Soirs passés sous le plafond : kcal non bues et argent gardé. Aujourd'hui ne compte qu'à partir de demain.
// shortcut: un jour sans aucune saisie ne compte pas, car on ne sait pas ce qui a été bu.
export function economies(jours, debut, k, prix) {
  let kcal = 0, pintes = 0;
  for (const [d, j] of Object.entries(jours)) {
    if (d < debut || d >= k) continue;
    const ecart = Math.max(0, plafondPintes(semaine(debut, d)) - (j.pintes || 0));
    pintes += ecart; kcal += ecart * PINTE_KCAL;
  }
  return { kg: kcal / KCAL_PAR_KG, euros: prix ? pintes * prix : null };
}

// Bilan des 7 jours qui finissent à k, avec un seul conseil.
export function bilan(jours, debut, k) {
  const jrs = Array.from({ length: 7 }, (_, i) => addDays(k, -i)).filter(d => d >= debut);
  let pintes = 0, plafond = 0, sous800 = 0;
  const pas = [], eau = [], obj = [];
  for (const d of jrs) {
    const j = jours[d] || {}, s = semaine(debut, d), st = stats(j, s);
    pintes += st.pintes; plafond += st.plafond;
    if (j.midi && st.nourriture < PLANCHER.kcal) sous800++;
    if (j.pas != null) { pas.push(j.pas); obj.push(objectifPas(s)); }
    if (j.eau != null) eau.push(j.eau);
  }
  const m = moyenne7(jours, k), avant = moyenne7(jours, addDays(k, -7));
  const pasMoy = pas.length ? avg(pas) : null, eauMoy = eau.length ? avg(eau) : null;
  let conseil = 'Semaine solide. Même plan la semaine prochaine.';
  if (pintes > plafond) conseil = 'La bière a dépassé le plafond cette semaine. Vise le plafond, un soir à la fois.';
  else if (sous800 >= 2) conseil = `${sous800} jours sous 800 kcal de nourriture : n'oublie pas le skyr du soir.`;
  else if (pasMoy != null && pasMoy < avg(obj)) conseil = 'Pas sous l\'objectif : allonge la marche du midi à 20 minutes.';
  else if (eauMoy != null && eauMoy < 6) conseil = 'Bois plus : un verre d\'eau entre chaque pinte.';
  return { poids: m, delta: m != null && avant != null ? m - avant : null, pintes, plafond, sous800, pasMoy, eauMoy, conseil };
}

// Liste de courses des menus prévus du jour k au jour k+6.
export function courses(menus, debut, k, offset = 0) {
  const total = new Map();
  for (let i = 0; i < 7; i++) {
    const menu = menus[(((daysBetween(debut, addDays(k, i)) + offset) % menus.length) + menus.length) % menus.length];
    for (const [nom, q, u] of menu.ingredients) {
      const cle = `${nom}|${u}`;
      total.set(cle, (total.get(cle) || 0) + q);
    }
  }
  return [...total].map(([cle, q]) => { const [nom, u] = cle.split('|'); return { nom, q, u }; });
}
