// Vérifie la logique : `node test.mjs` (aucune dépendance).
import assert from 'node:assert/strict';
import * as L from './logic.js';
import { MENUS } from './data.js';
import { TRAILS } from './trails.js';

assert.equal(L.addDays('2026-12-31', 1), '2027-01-01');
assert.equal(L.daysBetween('2026-12-01', '2026-12-15'), 14);

// Plafond bière et objectif de pas par semaine
assert.deepEqual([0, 1, 2, 3, 4, 9].map(L.plafondPintes), [2, 2, 1.5, 1.5, 1, 1]);
assert.equal(L.objectifPas(0), 6000);
assert.equal(L.objectifPas(20), 10000);

// Budget : 800 kcal de nourriture + plafond bière
const st = L.stats({ midi: { kcal: 715, prot: 76 }, collation: true, pintes: 1 }, 0);
assert.equal(st.budget, 800 + 2 * 210);
assert.equal(st.nourriture, 805);
assert.equal(st.prot, 92);
assert.equal(L.stats({ midi: { kcal: 700, prot: null } }, 0).prot, null);

// Chaque menu + collation atteint le plancher
for (const m of MENUS) assert.ok(m.kcal + L.COLLATION.kcal >= L.PLANCHER.kcal, m.id);

// Moyenne, rythme, date d'arrivée : -1 kg/sem régulier
const jours = {};
for (let i = 0; i < 21; i++) jours[L.addDays('2026-12-01', i)] = { poids: 100 - i / 7 };
const k = '2026-12-21';
assert.ok(Math.abs(L.rythme(jours, k) + 1) < 1e-9);
assert.ok(Math.abs(L.moyenne7(jours, k) - (100 - 17 / 7)) < 1e-9);
assert.equal(L.perteTropRapide(jours, k), false);
assert.equal(L.dateCible(97, 95, -1, k), '2027-01-04');
assert.equal(L.dateCible(97, 95, 0.2, k), null);

// Perte trop rapide : 2 kg/sem
const vite = {};
for (let i = 0; i < 29; i++) vite[L.addDays('2026-12-01', i)] = { poids: 100 - (2 * i) / 7 };
assert.equal(L.perteTropRapide(vite, '2026-12-29'), true);

// Tracé : début, fin, milieu sur la courbe
assert.deepEqual(L.parcours(TRAILS.PANO, 0).at, TRAILS.PANO[0]);
assert.deepEqual(L.parcours(TRAILS.PANO, 1).at.map(Math.round), TRAILS.PANO.at(-1).map(Math.round));
assert.equal(L.progression(100, 75, 87.5), 0.5);
assert.equal(L.progression(100, 75, 70), 1);

// Économies : 2 soirs passés sans bière en semaine 0, aujourd'hui exclu
const eco = L.economies({ '2026-12-01': { pintes: 0 }, '2026-12-02': { pintes: 2 }, '2026-12-03': { pintes: 0 } }, '2026-12-01', '2026-12-03', 3);
assert.equal(eco.euros, 6);

// Circuits alternés A/B (séances lundi, mercredi, vendredi)
assert.equal(L.circuitDuJour('2026-11-30', '2026-11-30', [1, 3, 5]), 'A');
assert.equal(L.circuitDuJour('2026-11-30', '2026-12-02', [1, 3, 5]), 'B');

// Courses : 7 jours de menus agrégés
const c = L.courses(MENUS, '2026-12-01', '2026-12-01');
assert.equal(c.find(x => x.nom.startsWith('Haricots')).q, 200 * 3);

// Bilan : bière au-dessus du plafond -> conseil bière
const b = L.bilan({ '2026-12-07': { pintes: 20 } }, '2026-12-01', '2026-12-07');
assert.match(b.conseil, /bière/);

console.log('ok');
