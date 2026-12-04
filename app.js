import * as L from './logic.js';
import { MENUS, CIRCUITS, COLLATION_NOM } from './data.js';
import { TRAILS } from './trails.js';

const CLE = 'le-lac-v1';
const ONGLETS = ['aujourdhui', 'parcours', 'repas', 'seances', 'reglages'];
const JOURS_SEMAINE = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const C = 2 * Math.PI * 48; // circonférence de l'anneau budget

const $ = s => document.querySelector(s);
const fr = (n, d = 1) => Number(n).toLocaleString('fr-FR', { maximumFractionDigits: d });
const date = (k, o = { day: 'numeric', month: 'long' }) => L.parseKey(k).toLocaleDateString('fr-FR', o);
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; };

// ---------- Données (sur l'iPhone uniquement) ----------

const parDefaut = () => ({
  v: 1,
  reglages: { depart: null, objectif: null, debut: L.dateKey(), prixPinte: null, joursSeance: [1, 3, 5] },
  jours: {},
  courses: {},
});

// Ne garde que des champs connus et des nombres plausibles (protège l'import d'un fichier).
function nettoyer(o) {
  const n = (x, min, max) => (typeof x === 'number' && Number.isFinite(x) && x >= min && x <= max ? x : undefined);
  const estCle = k => /^\d{4}-\d{2}-\d{2}$/.test(k);
  const r = parDefaut(), g = o?.reglages || {};
  r.reglages = {
    depart: n(g.depart, 30, 300) ?? null,
    objectif: n(g.objectif, 30, 300) ?? null,
    debut: estCle(g.debut) ? g.debut : r.reglages.debut,
    prixPinte: n(g.prixPinte, 0, 50) ?? null,
    joursSeance: Array.isArray(g.joursSeance) ? g.joursSeance.filter(d => Number.isInteger(d) && d >= 0 && d <= 6) : [1, 3, 5],
  };
  for (const [k, j] of Object.entries(o?.jours || {})) {
    if (!estCle(k) || typeof j !== 'object' || !j) continue;
    const m = j.midi && n(j.midi.kcal, 0, 5000) != null
      ? { kcal: j.midi.kcal, prot: n(j.midi.prot, 0, 500) ?? null, menu: MENUS.some(x => x.id === j.midi.menu) ? j.midi.menu : 'perso' }
      : undefined;
    const propre = {
      poids: n(j.poids, 30, 300), midi: m, menuDecal: n(j.menuDecal, 0, 1000),
      collation: j.collation === true || undefined, pintes: n(j.pintes, 0, 30), eau: n(j.eau, 0, 40),
      sommeil: n(j.sommeil, 0, 24), pas: n(j.pas, 0, 100000), seance: j.seance === true || undefined,
      marche: j.marche === true || undefined, rate: j.rate === true || undefined,
    };
    r.jours[k] = Object.fromEntries(Object.entries(propre).filter(([, v]) => v !== undefined));
  }
  for (const [k, liste] of Object.entries(o?.courses || {})) {
    if (estCle(k) && Array.isArray(liste)) r.courses[k] = liste.filter(x => typeof x === 'string').slice(0, 100);
  }
  return r;
}

function charger() {
  try { const o = JSON.parse(localStorage.getItem(CLE)); return o ? nettoyer(o) : parDefaut(); }
  catch { return parDefaut(); }
}
let S = charger();
const sauver = () => localStorage.setItem(CLE, JSON.stringify(S));
sauver();

const ui = { onglet: 'aujourdhui', saisie: false };

// ---------- Contexte du jour ----------

function contexte() {
  const k = L.dateKey(), R = S.reglages;
  const jour = (S.jours[k] ||= {});
  const s = L.semaine(R.debut, k);
  const dernier = L.pesees(S.jours).filter(([d]) => d <= k).at(-1);
  const actuel = L.moyenne7(S.jours, k) ?? dernier?.[1] ?? R.depart;
  const rythme = L.rythme(S.jours, k);
  const indexMenu = (((L.daysBetween(R.debut, k) + (jour.menuDecal || 0)) % MENUS.length) + MENUS.length) % MENUS.length;
  return {
    k, R, jour, s, actuel, rythme,
    st: L.stats(jour, s),
    numero: L.daysBetween(R.debut, k) + 1,
    arrivee: L.dateCible(actuel, R.objectif, rythme, k),
    menu: MENUS[indexMenu],
    seanceAujourdhui: L.estJourSeance(k, R.joursSeance),
  };
}

// Refuges du parcours, en kg, du départ à l'objectif.
function etapes(R) {
  const pas = (R.depart - R.objectif) / 5;
  return Array.from({ length: 6 }, (_, i) => Math.round((R.depart - i * pas) * 10) / 10);
}

// ---------- Rendu ----------

const configure = () => S.reglages.depart != null && S.reglages.objectif != null;

function rendre() {
  if (!configure()) {
    ui.onglet = 'reglages';
    $('#reglages').innerHTML = vueReglages({ R: S.reglages });
    for (const id of ONGLETS) $(`#tab-${id}`).hidden = id !== 'reglages';
    return;
  }
  const c = contexte();
  rendreHero(c);
  $('#today').innerHTML = vueAujourdhui(c);
  $('#parcours').innerHTML = vueParcours(c);
  $('#repas').innerHTML = vueRepas(c);
  $('#seances').innerHTML = vueSeances(c);
  $('#reglages').innerHTML = vueReglages(c);
  for (const id of ONGLETS) $(`#tab-${id}`).hidden = id !== ui.onglet;
  document.querySelectorAll('.onglets button').forEach(b => {
    if (b.dataset.go === ui.onglet) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  placerSentier(c);
}

function placerSentier(c) {
  const pts = etapes(c.R);
  document.querySelectorAll('[data-etape]').forEach(t => {
    const i = Number(t.dataset.etape);
    t.textContent = i === 0 ? `${fr(pts[0])} kg` : i === 5 ? `Lac, ${fr(pts[5])} kg` : fr(pts[i]);
  });
  $('#parcours-sous').textContent = `Du sommet à ${fr(pts[0])} kg jusqu'au lac à ${fr(pts[5])} kg.`;
  const f = L.progression(c.R.depart, c.R.objectif, c.actuel);
  const pano = L.parcours(TRAILS.PANO, f), carte = L.parcours(TRAILS.MAP, f);
  $('#pano-fait').setAttribute('d', L.pathD(pano.fait));
  $('#pano-ici').setAttribute('transform', `translate(${pano.at[0]} ${pano.at[1]})`);
  document.querySelectorAll('.carte-fait').forEach(p => p.setAttribute('d', L.pathD(carte.fait)));
  document.querySelectorAll('.carte-ici').forEach(g => g.setAttribute('transform', `translate(${carte.at[0]} ${carte.at[1]})`));
}

function rendreHero(c) {
  $('#h-date').textContent = `Jour ${c.numero}, ${date(c.k, { weekday: 'long', day: 'numeric', month: 'long' })}`;
  $('#h-poids').textContent = `${fr(c.actuel)} kg`;
}

function vueAujourdhui(c) {
  const { R, jour, st, k } = c;
  const blocs = [];
  const jourSem = L.parseKey(k).getDay();

  // Bilan du dimanche (affiché dimanche et lundi)
  if ((jourSem === 0 || jourSem === 1) && L.daysBetween(R.debut, k) >= 6) {
    const b = L.bilan(S.jours, R.debut, jourSem === 1 ? L.addDays(k, -1) : k);
    blocs.push(`<section class="carte vive">
      <h2>Bilan de la semaine</h2>
      <div class="grille2">
        <div class="stat"><span class="doux">Poids moyen</span><span class="valeur">${b.poids != null ? fr(b.poids) + ' kg' : '–'}</span>${b.delta != null ? `<span class="doux">${b.delta <= 0 ? '−' : '+'}${fr(Math.abs(b.delta))} kg en 7 jours</span>` : ''}</div>
        <div class="stat"><span class="doux">Bière</span><span class="valeur">${fr(b.pintes)} / ${fr(b.plafond)} pintes</span></div>
        <div class="stat"><span class="doux">Jours sous 800 kcal</span><span class="valeur">${b.sous800}</span></div>
        <div class="stat"><span class="doux">Pas par jour</span><span class="valeur">${b.pasMoy != null ? fr(b.pasMoy, 0) : '–'}</span></div>
      </div>
      <p>${b.conseil}</p>
    </section>`);
  }

  // Jour raté : pas de reproche
  const hier = S.jours[L.addDays(k, -1)];
  if (jour.rate) {
    blocs.push(`<section class="carte"><h2>Jour raté, noté</h2><p>Ça arrive. Pas de rattrapage, pas de reproche : demain, plan normal.</p><div class="boutons"><button type="button" class="btn-ligne" data-act="rate">Annuler</button></div></section>`);
  } else if (hier && (hier.pintes || 0) > L.plafondPintes(L.semaine(R.debut, L.addDays(k, -1)))) {
    blocs.push(`<section class="carte"><p>Hier a dépassé le plafond. Ça ne se rattrape pas : aujourd'hui, plan normal.</p></section>`);
  }

  if (L.perteTropRapide(S.jours, k)) {
    blocs.push(`<section class="carte alerte"><h2>Tu descends trop vite</h2><p>Plus de 1,5 kg par semaine depuis 3 semaines : risque de perdre du muscle. Mange tout le menu du midi et le skyr chaque jour.</p></section>`);
  }

  // Prochain refuge
  const pts = etapes(R);
  const iProchain = pts.findIndex(p => c.actuel > p);
  const xs = [15, 79, 143, 207, 271, 335];
  let frise;
  if (iProchain === -1) {
    frise = `<p>Tu es arrivé au lac. ${fr(R.objectif)} kg atteints.</p>`;
  } else {
    const prec = pts[iProchain - 1] ?? R.depart;
    const f = iProchain === 0 ? 0 : Math.min(1, (prec - c.actuel) / (prec - pts[iProchain]));
    const xFait = xs[Math.max(0, iProchain - 1)] + (iProchain === 0 ? 0 : 64 * f);
    frise = `<p>Prochain refuge à ${fr(pts[iProchain])} kg, plus que <strong>${fr(c.actuel - pts[iProchain])} kg</strong>.</p>
    <svg viewBox="0 0 350 60" width="100%" role="img" aria-label="Refuges de ${fr(R.depart)} à ${fr(R.objectif)} kg, prochain à ${fr(pts[iProchain])} kg">
      <path d="M15 20 H335" stroke="#2E3C58" stroke-width="4" stroke-linecap="round"></path>
      <path d="M15 20 H${xFait.toFixed(1)}" stroke="#D93A30" stroke-width="4" stroke-linecap="round"></path>
      ${pts.map((p, i) => {
        const fait = i < iProchain, prochain = i === iProchain, lac = i === 5;
        const rond = lac ? `<circle cx="${xs[i]}" cy="20" r="8" fill="#6F96C8"></circle>`
          : fait ? `<circle cx="${xs[i]}" cy="20" r="8" fill="#EEF2F6"></circle>`
          : prochain ? `<circle cx="${xs[i]}" cy="20" r="8" fill="#141C2B" stroke="#D93A30" stroke-width="3"></circle>`
          : `<circle cx="${xs[i]}" cy="20" r="7" fill="#141C2B" stroke="#4A5A78" stroke-width="2.5"></circle>`;
        const txt = `<text x="${xs[i]}" y="50" font-size="12" text-anchor="${lac ? 'end' : 'middle'}" fill="${prochain ? '#EEF2F6' : '#A9B6C9'}" ${prochain ? 'font-weight="700"' : ''}>${lac ? 'Lac ' : ''}${fr(p)}</text>`;
        return rond + txt;
      }).join('')}
    </svg>`;
  }
  blocs.push(`<section style="display:flex;flex-direction:column;gap:8px">${frise}</section>`);

  blocs.push(`<button type="button" class="apercu" data-go="parcours">
    <svg viewBox="40 30 300 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use href="#map-art"></use><path class="carte-fait" d="" stroke="#1E2A22" stroke-width="5" fill="none" stroke-linecap="round"></path><g class="carte-ici"><circle r="7" fill="#C9302C" stroke="#FFFFFF" stroke-width="2.5"></circle></g></svg>
    <span>Voir la carte du parcours<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6 L15 12 L9 18"></path></svg></span>
  </button>`);

  blocs.push(`<div class="grille2">
    <div class="carte stat"><span class="doux">Rythme</span><span class="valeur">${c.rythme != null ? (c.rythme <= 0 ? '−' : '+') + fr(Math.abs(c.rythme)) + ' kg/sem' : '–'}</span>${c.rythme == null ? '<span class="doux">Après 1 semaine de pesées</span>' : ''}</div>
    <div class="carte stat"><span class="doux">Arrivée au lac</span><span class="valeur">${c.arrivee ? date(c.arrivee) : '–'}</span></div>
  </div>`);

  blocs.push(`<form class="form-ligne" data-form="poids">
    <div class="champ"><label for="poids">Pesée de ce matin (kg)</label><input id="poids" name="poids" inputmode="decimal" autocomplete="off" value="${jour.poids != null ? fr(jour.poids) : ''}" placeholder="${fr(c.actuel)}"></div>
    <button class="btn" type="submit">Enregistrer</button>
  </form>`);

  // Budget du jour
  const total = st.nourriture + st.biere;
  const echelle = Math.max(st.budget, total);
  const segs = [
    [jour.midi?.kcal || 0, '#EEF2F6'], [jour.collation ? L.COLLATION.kcal : 0, '#F2B544'],
    [st.biere, '#D93A30'], [Math.max(0, st.budget - total), '#2E3C58'],
  ];
  let decal = 0;
  const anneau = segs.filter(([v]) => v > 0).map(([v, coul]) => {
    const long = (v / echelle) * C;
    const arc = `<circle cx="60" cy="60" r="48" stroke="${coul}" stroke-dasharray="${Math.max(0, long - 2).toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-decal).toFixed(1)}"></circle>`;
    decal += long;
    return arc;
  }).join('');
  const sousPlancher = jour.midi && st.nourriture + (jour.collation ? 0 : L.COLLATION.kcal) < L.PLANCHER.kcal;
  const protBasses = st.prot != null && jour.collation && st.prot < L.PLANCHER.prot;
  blocs.push(`<section class="carte">
    <div class="ligne"><h2>Budget du jour</h2><span class="gras">${fr(total, 0)} / ${fr(st.budget, 0)} kcal</span></div>
    <div class="budget">
      <svg viewBox="0 0 120 120" width="120" height="120" role="img" aria-label="${fr(total, 0)} kcal sur ${fr(st.budget, 0)}">
        <circle cx="60" cy="60" r="48" fill="none" stroke="#2E3C58" stroke-width="16"></circle>
        <g transform="rotate(-90 60 60)" fill="none" stroke-width="16">${anneau}</g>
        <text x="60" y="60" text-anchor="middle" font-size="22" font-weight="800" fill="#EEF2F6">${fr(Math.max(0, st.budget - total), 0)}</text>
        <text x="60" y="78" text-anchor="middle" font-size="12" fill="#A9B6C9">kcal restantes</text>
      </svg>
      <dl class="legende-budget">
        <div><span class="pastille" style="background:#EEF2F6"></span><dt>Midi</dt><dd>${jour.midi ? fr(jour.midi.kcal, 0) : '–'}</dd></div>
        <div><span class="pastille" style="background:#F2B544"></span><dt>Collation</dt><dd>${jour.collation ? L.COLLATION.kcal : '–'}</dd></div>
        <div><span class="pastille" style="background:#D93A30"></span><dt>Bière</dt><dd>${fr(st.biere, 0)} / ${fr(st.plafond * L.PINTE_KCAL, 0)}</dd></div>
      </dl>
    </div>
    <p class="doux">Nourriture : au moins ${L.PLANCHER.kcal} kcal et ${L.PLANCHER.prot} g de protéines.${st.prot != null ? ` Protéines du jour : ${fr(st.prot, 0)} g.` : ''}</p>
    ${sousPlancher ? `<p class="gras">Sous le plancher de ${L.PLANCHER.kcal} kcal : ajoute un skyr ou 2 œufs.</p>` : ''}
    ${protBasses ? `<p class="gras">Protéines sous ${L.PLANCHER.prot} g : ajoute du skyr, des œufs ou du jambon.</p>` : ''}
  </section>`);

  blocs.push(vueMidi(c));

  // Soirée : collation + bière
  const verres = Math.ceil(st.plafond);
  const eco = L.economies(S.jours, R.debut, k, R.prixPinte);
  const verrouille = c.seanceAujourdhui && !jour.seance;
  blocs.push(`<section class="carte" id="soir">
    <h2>Ce soir</h2>
    <button type="button" class="btn-ligne" data-act="collation" aria-pressed="${jour.collation ? 'true' : 'false'}">${jour.collation ? 'Collation prise' : 'Collation avant la 1re pinte'} : ${COLLATION_NOM}, ${L.COLLATION.kcal} kcal</button>
    <div style="display:flex;align-items:center;gap:12px">
      <svg viewBox="0 0 ${verres * 36} 38" width="${verres * 36}" height="38" role="img" aria-label="${fr(st.pintes)} pinte sur ${fr(st.plafond)}">
        ${Array.from({ length: verres }, (_, i) => `<path transform="translate(${i * 36} 0)" d="M4 3 H28 L26 17 A10 10 0 0 1 6 17 Z M16 27 V35 M10 35 H22" fill="${i < st.pintes ? '#F2B544' : 'none'}" stroke="${i < st.pintes ? '#F2B544' : '#A9B6C9'}" stroke-width="2.2" stroke-linejoin="round"></path>`).join('')}
      </svg>
      <p style="flex:1"><span class="gras">${fr(st.pintes)}</span> pinte${st.pintes > 1 ? 's' : ''} sur ${fr(st.plafond)} max</p>
      <button type="button" class="btn-ligne rond" data-act="pinte-" aria-label="Retirer une pinte">−</button>
      <button type="button" class="btn-ambre rond" data-act="pinte+" aria-label="Ajouter une pinte">+</button>
    </div>
    ${verrouille ? '<p class="doux">Jour de séance : la première pinte vient après la séance.</p>' : ''}
    ${st.pintes > st.plafond ? '<p class="gras">Au-dessus du plafond ce soir. Demain, on repart sur le plan.</p>' : ''}
    <p class="doux">Pinte 50 cl à 5 %, ${L.PINTE_KCAL} kcal. Gagné depuis le début sous le plafond : ${fr(eco.kg, 2)} kg${eco.euros != null ? ` et ${fr(eco.euros, 0)} €` : ''}.</p>
  </section>`);

  blocs.push(`<section class="carte">
    <div class="ligne"><h2>Eau</h2><span class="gras">${fr((jour.eau || 0) * 0.25)} L / 2 L</span></div>
    <div style="display:flex;align-items:center;gap:12px">
      <div class="barre" style="flex:1"><span style="width:${Math.min(100, ((jour.eau || 0) / 8) * 100)}%"></span></div>
      <button type="button" class="btn-ligne rond" data-act="eau-" aria-label="Retirer un verre d'eau">−</button>
      <button type="button" class="btn rond" data-act="eau+" aria-label="Ajouter un verre d'eau de 25 cl">+</button>
    </div>
    <div class="champ"><label for="sommeil">Sommeil cette nuit (heures)</label><input id="sommeil" data-champ="sommeil" inputmode="decimal" value="${jour.sommeil != null ? fr(jour.sommeil) : ''}" placeholder="7,5"></div>
  </section>`);

  if (!jour.rate) blocs.push(`<button type="button" class="btn-ligne" data-act="rate">Marquer comme jour raté</button>`);
  return blocs.join('');
}

function vueMidi(c) {
  const { jour, menu } = c;
  if (jour.midi) {
    const m = MENUS.find(x => x.id === jour.midi.menu);
    return `<section class="carte">
      <div class="ligne"><div><p class="doux">Midi, c'est mangé</p><h2>${m ? m.nom : 'Repas perso'}</h2></div><span class="badge">${fr(jour.midi.kcal, 0)} kcal</span></div>
      <button type="button" class="btn-ligne" data-act="annuler-midi">Corriger</button>
    </section>`;
  }
  const saisie = ui.saisie ? `<form class="form-ligne" data-form="midi-perso">
      <div class="champ"><label for="kcal-perso">Kcal du repas</label><input id="kcal-perso" name="kcal" inputmode="numeric" required></div>
      <div class="champ"><label for="prot-perso">Protéines (g, si connu)</label><input id="prot-perso" name="prot" inputmode="numeric"></div>
      <button class="btn" type="submit">OK</button>
    </form>` : '';
  return `<section class="carte">
    <div class="ligne"><div><p class="doux">Repas du midi, ${menu.temps}</p><h2>${menu.nom}</h2></div><span class="badge">${menu.kcal} kcal</span></div>
    <ul>${menu.ingredients.map(([n, q, u]) => `<li>${n}, ${fr(q)} ${u}</li>`).join('')}</ul>
    <p class="doux">${menu.prot} g de protéines.</p>
    <button type="button" class="btn" data-act="manger">C'est mangé</button>
    <div class="boutons">
      <button type="button" class="btn-ligne" data-act="changer-menu">Changer de menu</button>
      <button type="button" class="btn-ligne" data-act="saisie" aria-expanded="${ui.saisie}">Saisir mes kcal</button>
    </div>
    ${saisie}
  </section>`;
}

function vueParcours(c) {
  const { R, k } = c;
  const pts = etapes(R);
  const pesees = L.pesees(S.jours);
  const atteint = cible => pesees.find(([d]) => (L.moyenne7(S.jours, d) ?? Infinity) <= cible)?.[0];
  const iProchain = pts.findIndex(p => c.actuel > p);
  const fait = R.depart - c.actuel;

  const lignes = pts.map((p, i) => {
    const nom = i === 0 ? `Sommet, ${fr(p)} kg` : i === 5 ? `Lac, ${fr(p)} kg` : `Refuge des ${fr(p)}`;
    let detail, icone;
    if (i === 0) { detail = `Départ le ${date(R.debut)}`; icone = 'fait'; }
    else if (i < iProchain || iProchain === -1) { const d = atteint(p); detail = d ? `Atteint le ${date(d)}` : 'Atteint'; icone = 'fait'; }
    else {
      const d = L.dateCible(c.actuel, p, c.rythme, k);
      detail = (i === iProchain ? `Encore ${fr(c.actuel - p)} kg` : '') + (d ? `${i === iProchain ? ', v' : 'V'}ers le ${date(d)}` : '');
      icone = i === iProchain ? 'prochain' : i === 5 ? 'lac' : 'avenir';
    }
    const svg = {
      fait: '<circle cx="12" cy="12" r="10" fill="#EEF2F6"></circle><path d="M7.5 12.5 L10.5 15.5 L16.5 9" fill="none" stroke="#141C2B" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"></path>',
      prochain: '<circle cx="12" cy="12" r="9" fill="none" stroke="#D93A30" stroke-width="3"></circle><circle cx="12" cy="12" r="3.5" fill="#D93A30"></circle>',
      lac: '<ellipse cx="12" cy="14" rx="10" ry="5" fill="#6F96C8"></ellipse>',
      avenir: '<circle cx="12" cy="12" r="9" fill="none" stroke="#4A5A78" stroke-width="2.5"></circle>',
    }[icone];
    return `<li class="${icone === 'prochain' ? 'prochain' : ''}"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">${svg}</svg><div><p class="gras">${nom}</p><p class="doux">${detail || 'À venir'}</p></div></li>`;
  }).join('');

  let histo = '<p class="doux">La courbe apparaît après 2 pesées.</p>';
  if (pesees.length >= 2) {
    const ys = pesees.map(p => p[1]), min = Math.min(...ys) - 0.5, max = Math.max(...ys) + 0.5;
    const d0 = pesees[0][0], span = Math.max(1, L.daysBetween(d0, pesees.at(-1)[0]));
    const xy = pesees.map(([d, p]) => [15 + (L.daysBetween(d0, d) / span) * 320, 10 + ((max - p) / (max - min)) * 100]);
    const ligne = xy.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    const [lx, ly] = xy.at(-1);
    histo = `<svg viewBox="0 0 350 130" width="100%" role="img" aria-label="Courbe de ${pesees.length} pesées, de ${fr(ys[0])} à ${fr(ys.at(-1))} kg">
      <path d="M0 35 H350 M0 70 H350 M0 105 H350" stroke="#2E3C58" stroke-dasharray="3 4"></path>
      <path d="M${xy[0][0]} 118 L${ligne.replace(/ /g, ' L')} L${lx} 118 Z" fill="#F2B544" fill-opacity="0.12"></path>
      <polyline points="${ligne}" fill="none" stroke="#F2B544" stroke-width="2.5" stroke-linejoin="round"></polyline>
      <circle cx="${lx}" cy="${ly}" r="6" fill="#F2B544" stroke="#141C2B" stroke-width="2"></circle>
      <text x="15" y="128" font-size="11" fill="#A9B6C9">${date(d0, { day: 'numeric', month: 'short' })}</text>
      <text x="335" y="128" font-size="11" fill="#A9B6C9" text-anchor="end">${date(pesees.at(-1)[0], { day: 'numeric', month: 'short' })}</text>
    </svg>`;
  }

  const eco = L.economies(S.jours, R.debut, k, R.prixPinte);
  return `
  <section style="display:flex;flex-direction:column;gap:8px">
    <div class="ligne"><span>Parcouru</span><span class="gras">${fr(Math.max(0, fait))} kg sur ${fr(R.depart - R.objectif)}</span></div>
    <div class="barre"><span style="width:${L.progression(R.depart, R.objectif, c.actuel) * 100}%;background:#D93A30"></span></div>
  </section>
  <section style="display:flex;flex-direction:column;gap:12px"><h2>Étapes</h2><ol class="etapes">${lignes}</ol></section>
  <section style="display:flex;flex-direction:column;gap:10px"><div class="ligne"><h2>Historique</h2><span class="doux">${pesees.length} pesée${pesees.length > 1 ? 's' : ''}</span></div>${histo}</section>
  <section class="carte"><h2>Gagné sous le plafond de bière</h2><p><span class="gras">${fr(eco.kg, 2)} kg</span> de déficit en plus${eco.euros != null ? ` et <span class="gras">${fr(eco.euros, 0)} €</span> gardés` : ''}.</p>${R.prixPinte == null ? '<p class="doux">Indique le prix de ta pinte dans Réglages pour voir l\'argent gardé.</p>' : ''}</section>`;
}

function vueRepas(c) {
  const { R, k, menu } = c;
  const dimanche = L.addDays(k, -L.parseKey(k).getDay());
  const liste = L.courses(MENUS, R.debut, dimanche);
  liste.push({ nom: COLLATION_NOM, q: 7, u: 'pots' });
  const coche = S.courses[dimanche] || [];
  return `
  <header class="entete"><h1>Repas</h1><p class="doux">Un repas à midi, ${MENUS.length} menus qui tournent. Le soir : ${COLLATION_NOM} avant la 1re pinte.</p></header>
  <section style="display:flex;flex-direction:column;gap:10px">
    <h2>Les ${MENUS.length} menus</h2>
    ${MENUS.map(m => `<details class="carte"${m.id === menu.id ? ' open' : ''}>
      <summary><span><h3>${m.nom}</h3><span class="doux">${m.temps}${m.id === menu.id ? ', menu du jour' : ''}</span></span><span class="badge">${m.kcal} kcal</span></summary>
      <ul>${m.ingredients.map(([n, q, u]) => `<li>${n}, ${fr(q)} ${u}</li>`).join('')}</ul>
      <p class="doux">${m.prot} g de protéines.</p>
    </details>`).join('')}
  </section>
  <section style="display:flex;flex-direction:column;gap:10px">
    <h2>Courses du dimanche ${date(dimanche)}</h2>
    <p class="doux">Les midis du dimanche au samedi suivant. Tu commandes ou manges dehors un jour ? Sur l'écran du jour, « Saisir mes kcal ».</p>
    <ul class="courses">${liste.map(({ nom, q, u }, i) => {
      const id = `${nom}|${u}`;
      return `<li><label class="case"><input type="checkbox" data-course="${i}" ${coche.includes(id) ? 'checked' : ''}><span>${nom}</span><span class="doux">${fr(q)} ${u}</span></label></li>`;
    }).join('')}</ul>
  </section>`;
}

function vueSeances(c) {
  const { R, k, jour, s } = c;
  const obj = L.objectifPas(s);
  let prochaine = '';
  for (let i = 1; i <= 7 && !prochaine; i++) {
    const d = L.addDays(k, i);
    if (L.estJourSeance(d, R.joursSeance)) prochaine = `${JOURS_SEMAINE[L.parseKey(d).getDay()]} : circuit ${L.circuitDuJour(R.debut, d, R.joursSeance)}`;
  }
  let seance;
  if (c.seanceAujourdhui) {
    const nom = L.circuitDuJour(R.debut, k, R.joursSeance);
    seance = `<section class="carte">
      <p class="doux">Séance du jour, environ 30 min</p>
      <h2>Circuit ${nom}, ${L.toursSeance(s)} tours</h2>
      <ol>${CIRCUITS[nom].map(([e, r]) => `<li>${e}, ${r}</li>`).join('')}</ol>
      <p class="doux">1 minute de pause entre chaque tour. Va à ton rythme, garde une bonne forme.</p>
      <button type="button" class="btn-ligne" data-act="seance" aria-pressed="${jour.seance ? 'true' : 'false'}">${jour.seance ? 'Séance faite' : 'Marquer la séance faite'}</button>
    </section>`;
  } else {
    seance = `<section class="carte"><h2>Pas de musculation aujourd'hui</h2><p class="doux">Prochaine séance ${prochaine || 'à choisir dans Réglages'}.</p></section>`;
  }
  return `
  <header class="entete"><h1>Séances</h1><p class="doux">Musculation au poids du corps et marche.</p></header>
  ${seance}
  <section class="carte">
    <h2>Marche du midi</h2>
    <p class="doux">15 minutes juste après le repas.</p>
    <button type="button" class="btn-ligne" data-act="marche" aria-pressed="${jour.marche ? 'true' : 'false'}">${jour.marche ? 'Marche faite' : 'Marquer la marche faite'}</button>
  </section>
  <section class="carte">
    <div class="ligne"><h2>Pas</h2><span class="gras">${fr(jour.pas || 0, 0)} / ${fr(obj, 0)}</span></div>
    <div class="barre"><span style="width:${Math.min(100, ((jour.pas || 0) / obj) * 100)}%"></span></div>
    <div class="form-ligne">
      <div class="champ"><label for="pas">Pas du jour</label><input id="pas" data-champ="pas" inputmode="numeric" value="${jour.pas ?? ''}"></div>
      <button type="button" class="btn-ligne" data-act="coller-pas">Coller</button>
    </div>
    <p class="doux">Objectif +500 pas chaque semaine, jusqu'à 10&nbsp;000. Le Raccourci de 18 h copie tes pas depuis Apple Santé : appuie sur « Coller ».</p>
  </section>`;
}

function vueReglages(c) {
  const { R } = c;
  const accueil = !configure()
    ? '<section class="carte vive"><h2>Bienvenue</h2><p>Indique ton poids de départ et ton objectif pour commencer. Tout reste sur ton téléphone.</p></section>'
    : '';
  return `
  <header class="entete"><h1>Réglages</h1></header>
  ${accueil}
  <form class="carte" data-form="reglages">
    <div class="grille2">
      <div class="champ"><label for="r-depart">Poids de départ (kg)</label><input id="r-depart" name="depart" inputmode="decimal" value="${R.depart != null ? fr(R.depart) : ''}" required></div>
      <div class="champ"><label for="r-objectif">Objectif (kg)</label><input id="r-objectif" name="objectif" inputmode="decimal" value="${R.objectif != null ? fr(R.objectif) : ''}" required></div>
    </div>
    <div class="champ"><label for="r-debut">Date de départ</label><input id="r-debut" name="debut" type="date" value="${R.debut}"></div>
    <div class="champ"><label for="r-prix">Prix de ta pinte (€)</label><input id="r-prix" name="prixPinte" inputmode="decimal" value="${R.prixPinte != null ? fr(R.prixPinte, 2) : ''}" placeholder="ex. 3,50"></div>
    <fieldset style="border:0;padding:0;margin:0">
      <legend class="doux" style="margin-bottom:6px">Jours de séance</legend>
      <div class="grille2">${[1, 2, 3, 4, 5, 6, 0].map(d => `<label class="case"><input type="checkbox" name="jour${d}" ${R.joursSeance.includes(d) ? 'checked' : ''}>${JOURS_SEMAINE[d]}</label>`).join('')}</div>
    </fieldset>
    <button class="btn" type="submit">Enregistrer les réglages</button>
  </form>
  <section class="carte">
    <h2>Sauvegarde</h2>
    <p class="doux">Tes données restent sur cet iPhone. Exporte une copie chaque semaine, par exemple dans Fichiers.</p>
    <div class="boutons">
      <button type="button" class="btn" data-act="exporter">Exporter</button>
      <label class="btn-ligne" style="display:flex;align-items:center;justify-content:center;color:var(--texte);font-size:15px">Importer<input type="file" accept="application/json,.json" data-act="importer" hidden></label>
    </div>
  </section>
  <section class="carte">
    <h2>Le plan</h2>
    <ul>
      <li>Nourriture : au moins ${L.PLANCHER.kcal} kcal et ${L.PLANCHER.prot} g de protéines par jour.</li>
      <li>Bière : pinte à 5 %, plafond 2 pintes (semaines 1 et 2), 1,5 (semaines 3 et 4), puis 1.</li>
      <li>Pas : 6&nbsp;000 au départ, +500 par semaine jusqu'à 10&nbsp;000.</li>
    </ul>
  </section>
  <button type="button" class="btn-ligne" data-act="reinitialiser">Tout effacer</button>`;
}

// ---------- Actions ----------

function montrer(onglet) {
  ui.onglet = ONGLETS.includes(onglet) ? onglet : 'aujourdhui';
  rendre();
  window.scrollTo(0, 0);
}

function maj(fn) {
  fn(contexte());
  sauver();
  rendre();
}

const actions = {
  manger: c => { c.jour.midi = { kcal: c.menu.kcal, prot: c.menu.prot, menu: c.menu.id }; },
  'changer-menu': c => { c.jour.menuDecal = (c.jour.menuDecal || 0) + 1; },
  saisie: () => { ui.saisie = !ui.saisie; },
  'annuler-midi': c => { delete c.jour.midi; },
  collation: c => { c.jour.collation = !c.jour.collation || undefined; },
  'pinte+': c => {
    if (c.seanceAujourdhui && !c.jour.seance && !(c.jour.pintes > 0) && !confirm("La séance n'est pas encore faite. Ajouter une pinte quand même ?")) return;
    c.jour.pintes = (c.jour.pintes || 0) + 1;
  },
  'pinte-': c => { c.jour.pintes = Math.max(0, (c.jour.pintes || 0) - 1); },
  'eau+': c => { c.jour.eau = (c.jour.eau || 0) + 1; },
  'eau-': c => { c.jour.eau = Math.max(0, (c.jour.eau || 0) - 1); },
  seance: c => { c.jour.seance = !c.jour.seance || undefined; },
  marche: c => { c.jour.marche = !c.jour.marche || undefined; },
  rate: c => { c.jour.rate = !c.jour.rate || undefined; },
  exporter: () => exporter(),
  reinitialiser: () => {
    if (!confirm('Effacer toutes tes données (pesées, repas, bière, réglages) ? Exporte une sauvegarde avant si besoin. Cette action est définitive.')) return;
    S = parDefaut();
  },
};

document.addEventListener('click', e => {
  const go = e.target.closest('[data-go]');
  if (go) return montrer(go.dataset.go);
  const a = e.target.closest('button[data-act]');
  if (a?.dataset.act === 'coller-pas') return collerPas();
  if (a && actions[a.dataset.act]) maj(actions[a.dataset.act]);
});

document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, d = new FormData(f);
  if (f.dataset.form === 'poids') {
    const p = num(d.get('poids'));
    if (p == null || p < 30 || p > 300) return alert('Entre un poids entre 30 et 300 kg.');
    maj(c => { c.jour.poids = Math.round(p * 10) / 10; });
  } else if (f.dataset.form === 'midi-perso') {
    const kcal = num(d.get('kcal')), prot = num(d.get('prot'));
    if (kcal == null || kcal < 0 || kcal > 5000) return alert('Entre un nombre de kcal entre 0 et 5\u00a0000.');
    ui.saisie = false;
    maj(c => { c.jour.midi = { kcal: Math.round(kcal), prot: prot != null && prot >= 0 && prot <= 500 ? Math.round(prot) : null, menu: 'perso' }; });
  } else if (f.dataset.form === 'reglages') {
    const depart = num(d.get('depart')), objectif = num(d.get('objectif')), prix = num(d.get('prixPinte'));
    if (depart == null || objectif == null || objectif >= depart || objectif < 30 || depart > 300) return alert("L'objectif doit être plus bas que le poids de départ.");
    const debut = /^\d{4}-\d{2}-\d{2}$/.test(d.get('debut')) ? d.get('debut') : S.reglages.debut;
    const joursSeance = [0, 1, 2, 3, 4, 5, 6].filter(j => d.get(`jour${j}`));
    const premiereFois = !configure();
    S.reglages = { depart, objectif, debut, prixPinte: prix != null && prix >= 0 && prix <= 50 ? prix : null, joursSeance };
    sauver();
    if (premiereFois) return montrer('aujourdhui');
    rendre();
    alert('Réglages enregistrés.');
  }
});

document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.champ) {
    const v = num(t.value), max = t.dataset.champ === 'pas' ? 100000 : 24;
    maj(c => { if (v == null || v < 0 || v > max) delete c.jour[t.dataset.champ]; else c.jour[t.dataset.champ] = t.dataset.champ === 'pas' ? Math.round(v) : v; });
  } else if (t.dataset.course != null) {
    const c = contexte(), dimanche = L.addDays(c.k, -L.parseKey(c.k).getDay());
    const liste = L.courses(MENUS, c.R.debut, dimanche).concat({ nom: COLLATION_NOM, u: 'pots' });
    const it = liste[Number(t.dataset.course)];
    if (!it) return;
    const id = `${it.nom}|${it.u}`, coche = new Set(S.courses[dimanche] || []);
    if (t.checked) coche.add(id); else coche.delete(id);
    S.courses = { [dimanche]: [...coche] }; // seules les courses de la semaine en cours sont gardées
    sauver();
  } else if (t.dataset.act === 'importer' && t.files?.[0]) {
    t.files[0].text().then(txt => {
      try {
        const o = nettoyer(JSON.parse(txt));
        if (!confirm(`Remplacer tes données actuelles par ce fichier (${Object.keys(o.jours).length} jours) ?`)) return;
        S = o; sauver(); rendre();
        alert('Import terminé.');
      } catch { alert("Ce fichier n'est pas une sauvegarde Le Lac valide."); }
    });
  }
});

// Le Raccourci iOS copie le nombre de pas : on le lit depuis le presse-papiers.
async function collerPas() {
  try {
    const n = Number((await navigator.clipboard.readText()).replace(/\D/g, ''));
    if (!n || n > 100000) return alert('Le presse-papiers ne contient pas un nombre de pas.');
    maj(c => { c.jour.pas = n; });
  } catch { alert("Impossible de lire le presse-papiers. Tape tes pas à la main."); }
}

async function exporter() {
  const nom = `le-lac-${L.dateKey()}.json`;
  const fichier = new File([JSON.stringify(S, null, 1)], nom, { type: 'application/json' });
  if (navigator.canShare?.({ files: [fichier] })) {
    try { await navigator.share({ files: [fichier], title: nom }); return; } catch (err) { if (err.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(fichier);
  a.download = nom;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- Liens des Raccourcis iOS : #pesee, #seances, #biere, #pas=1234 ----------

function lireAncre() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (!h) return;
  history.replaceState(null, '', location.pathname + location.search);
  const m = h.match(/^pas=(\d{1,6})/);
  if (m) { maj(c => { c.jour.pas = Math.min(100000, Number(m[1])); }); return montrer('seances'); }
  if (h === 'pesee') { montrer('aujourdhui'); return $('#poids')?.focus(); }
  if (h === 'biere') { montrer('aujourdhui'); return $('#soir')?.scrollIntoView(); }
  if (h === 'marche') return montrer('seances');
  montrer(h);
}

window.addEventListener('hashchange', lireAncre);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { rendre(); } });

rendre();
lireAncre();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
