# Le Lac

Suivi de perte de poids en forme de descente en montagne : pesée, repas du midi, budget du soir, séances, pas. Application web installable sur iPhone, sans compte et sans serveur. Les données restent sur le téléphone.

Adresse : https://matthiasc71.github.io/Le_Lac/

## Installer sur l'iPhone

1. Ouvre l'adresse ci-dessus dans **Safari**.
2. Touche le bouton Partager, puis **Sur l'écran d'accueil**, puis **Ajouter**.
3. Ouvre toujours Le Lac depuis cette icône. L'app installée garde ses données à part de Safari : si tu l'ouvres dans Safari, tu ne verras pas tes données.
4. Au premier lancement, indique ton poids de départ et ton objectif. Dans **Réglages**, ajoute le prix de ta pinte pour voir l'argent gardé.

## Sauvegarder

Les données sont uniquement sur l'iPhone. Une fois par semaine : **Réglages > Exporter**, puis enregistre le fichier dans Fichiers ou iCloud Drive. **Importer** remet une sauvegarde en place.

## Rappels avec l'app Raccourcis

Un raccourci ne peut pas ouvrir directement l'app installée : il affiche une notification, et tu ouvres Le Lac toi-même. Les noms exacts des actions peuvent varier un peu selon ta version d'iOS.

Pour chaque rappel :

1. Ouvre **Raccourcis**, onglet **Automatisation**, puis **+** (ou **Nouvelle automatisation**).
2. Choisis **Heure de la journée**, règle l'heure, choisis **Quotidien**, coche **Exécuter immédiatement**, puis **Suivant**.
3. Choisis **Nouveau raccourci vide**, puis ajoute les actions du tableau.

| Heure | Actions |
| --- | --- |
| 7 h 00 | **Afficher la notification** : « Pesée : ouvre Le Lac » |
| 12 h 45 | **Afficher la notification** : « Marche 15 minutes » |
| 18 h 00 | Voir ci-dessous (séance et pas) |
| 19 h 00 | **Afficher la notification** : « Point bière : ouvre Le Lac » |

Rappel de 18 h 00, qui copie aussi tes pas :

1. **Rechercher des échantillons de santé** : type **Nombre de pas**, date de début **aujourd'hui**.
2. **Calculer des statistiques** : **Somme**.
3. **Copier dans le presse-papiers**.
4. **Afficher la notification** : « Séance et pas copiés. Ouvre Le Lac, Séances, Coller ».

La première fois, iOS te demandera l'accès à Santé : accepte pour les pas.

## Modifier l'app

- Menus et circuits : `data.js`.
- Calculs (budget, plafond de bière, pas, bilan) : `logic.js`, vérifiés par `node test.mjs`.
- Toutes les décisions du plan sont dans `CLAUDE.md`, que Claude Code lit à l'ouverture du dépôt.

Les kcal des menus sont des estimations : vérifie les étiquettes de tes produits.
