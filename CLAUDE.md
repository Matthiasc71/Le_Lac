# Le Lac

Application web personnelle (PWA) de suivi de perte de poids. Hébergée sur GitHub Pages, installée sur l'écran d'accueil d'un iPhone. Langue de l'interface : français.

## Pile technique

- HTML, CSS et JavaScript simples, modules ES. Aucun framework, aucune dépendance, aucune étape de build.
- `index.html` : structure, panorama (écran du jour) et carte topo (onglet Parcours) en SVG statique.
- `app.js` : état, rendu des 5 onglets, actions. Rendu par `innerHTML` à chaque changement.
- `logic.js` : calculs purs (dates, budget, moyennes, rythme, tracé, bilan, courses). Testés par `node test.mjs`.
- `data.js` : les 5 menus du midi et les 2 circuits de musculation. C'est le fichier à modifier pour changer le contenu.
- `trails.js` : points des deux sentiers, générés une fois. Les refuges sont aux 5 étapes du parcours (chacune 1/5 de la perte), libellés calculés depuis les réglages.
- `sw.js` : hors ligne, réseau d'abord puis cache. Changer `CACHE` si un fichier ne se met pas à jour.
- Données : `localStorage`, clé `le-lac-v1`, uniquement sur l'iPhone. Rien n'est envoyé nulle part. Le dépôt est public : n'y mets jamais de données personnelles (poids, âge, habitudes). Le profil personnel va dans `CLAUDE.local.md`, ignoré par git.
- Au premier lancement, l'app demande le poids de départ et l'objectif (aucune valeur par défaut).

Avant chaque commit : `node test.mjs` doit afficher `ok`.

## Règles de l'app

### Budget du jour

- Nourriture : plancher de 800 kcal et 80 g de protéines par jour.
- Un seul repas, à midi (jeûne le reste du temps), plus une collation le soir avant la première pinte : skyr nature 150 g, 90 kcal, 16 g de protéines.
- Bière : pinte 50 cl à 5 %, 210 kcal. Plafond : 2 pintes (semaines 1 et 2), 1,5 (semaines 3 et 4), puis 1.
- Budget total : 800 + plafond × 210, soit 1 220 puis 1 115 puis 1 010 kcal.
- Soirs sans bière : les kcal non bues sont perdues (bonus de déficit). L'app affiche les kg et l'argent gagnés depuis le début (prix de la pinte dans Réglages).
- Première pinte autorisée après la séance, peu importe l'heure, les jours de séance. Ce n'est pas bloquant : une confirmation est demandée.

### Repas

- 5 menus du midi qui tournent, très simples : micro-ondes, sandwich, riz, pâtes, peu de cuisine. Chaque menu fait au moins 710 kcal pour qu'avec la collation on atteigne 800.
- Bouton « Changer de menu » et bouton « Saisir mes kcal » (livraison, repas dehors) : saisie des kcal seulement, protéines facultatives.
- Liste de courses automatique du dimanche, pour les midis du dimanche au samedi, plus 7 skyrs.

### Sport

- Musculation à la maison au poids du corps, 3 fois par semaine (lundi, mercredi, vendredi par défaut, réglable). Circuits A et B en alternance, 3 tours les semaines 1 et 2, puis 4 tours.
- Marche de 15 minutes après le repas du midi.
- Objectif de pas : 6 000, puis +500 par semaine jusqu'à 10 000.

### Suivi et coaching

- Pesée manuelle chaque matin. L'affichage utilise la moyenne des 7 derniers jours.
- Eau (verres de 25 cl, objectif 2 L) et heures de sommeil.
- Bilan de la semaine affiché le dimanche et le lundi, avec un seul conseil.
- Mode « jour raté » : aucun reproche, l'app recale le lendemain.
- Garde-fous : alerte si la nourriture du jour est sous 800 kcal ou les protéines sous 80 g, alerte si la perte dépasse 1,5 kg par semaine sur 3 semaines.
- Pas de récompenses, pas de partage.

### Rappels (app Raccourcis d'iOS, voir README)

- 7 h 00 pesée, 12 h 45 marche, 18 h 00 séance et pas (copie des pas depuis Apple Santé), 19 h 00 point bière.
- Un lien ouvert par un Raccourci s'ouvre dans Safari, pas dans l'app installée (stockage séparé). Les Raccourcis affichent donc une notification, et l'utilisateur ouvre Le Lac lui-même. Les ancres `#pesee`, `#seances`, `#biere`, `#pas=1234` restent gérées.

## Design : Dénivelé

- La perte de poids est une descente en montagne : sommet au poids de départ, 4 refuges, lac à l'objectif.
- Thème de nuit. Couleurs : nuit `#141C2B`, panneau `#1E2940`, trait `#2E3C58`, texte `#EEF2F6`, texte doux `#A9B6C9`, rouge balise `#D93A30`, ambre `#F2B544`, lac `#6F96C8`, neige `#DCE3EC`.
- Police : Archivo (largeur variable, titres en 62 à 70 %).
- Écran du jour : panorama de nuit en tête avec la position sur le sentier, frise des refuges, aperçu de la carte, budget en anneau.
- Onglet Parcours : carte topo claire avec courbes de niveau, étapes avec dates prévues, historique.
- Maquettes de référence : canvas « Moins 25 », artboards « Aujourd'hui » et « Parcours ».
- Pas d'emoji. Boutons d'au moins 44 px. Contraste de 4,5:1 minimum.
