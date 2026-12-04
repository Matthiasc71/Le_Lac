// Contenu modifiable : menus du midi et circuits de musculation.
// kcal et protéines sont des estimations : vérifie les étiquettes de tes produits.

export const MENUS = [
  {
    id: 'riz-poulet', nom: 'Riz poulet express', kcal: 715, prot: 76, temps: '5 min, micro-ondes',
    ingredients: [
      ['Poulet rôti du commerce, sans peau', 220, 'g'],
      ['Riz basmati en sachet micro-ondes', 125, 'g'],
      ['Haricots verts surgelés', 200, 'g'],
      ['Sauce soja', 1, 'c. à soupe'],
      ["Huile d'olive", 1, 'c. à soupe'],
    ],
  },
  {
    id: 'pates-thon', nom: 'Pâtes thon tomate', kcal: 715, prot: 72, temps: '12 min, casserole',
    ingredients: [
      ['Pâtes (poids cru)', 90, 'g'],
      ['Thon au naturel, égoutté', 200, 'g'],
      ['Sauce tomate basilic', 150, 'g'],
      ['Parmesan râpé', 25, 'g'],
    ],
  },
  {
    id: 'sandwich', nom: 'Sandwich jambon poulet', kcal: 735, prot: 72, temps: '3 min, sans cuisson',
    ingredients: [
      ['Baguette', 125, 'g'],
      ['Jambon blanc', 5, 'tranches'],
      ['Blanc de poulet en tranches', 60, 'g'],
      ['Emmental', 30, 'g'],
      ['Salade, tomate, moutarde', 1, 'portion'],
    ],
  },
  {
    id: 'semoule', nom: 'Semoule poulet légumes', kcal: 720, prot: 72, temps: '6 min, bouilloire et micro-ondes',
    ingredients: [
      ['Semoule (poids cru)', 70, 'g'],
      ['Émincés de poulet cuits', 250, 'g'],
      ['Légumes pour couscous surgelés', 200, 'g'],
      ["Huile d'olive", 1, 'c. à soupe'],
    ],
  },
  {
    id: 'steak', nom: 'Steaks hachés, pommes de terre', kcal: 710, prot: 69, temps: '8 min, poêle et micro-ondes',
    ingredients: [
      ['Steak haché 5 % MG', 200, 'g'],
      ['Pommes de terre vapeur en sachet micro-ondes', 350, 'g'],
      ['Haricots verts surgelés', 200, 'g'],
      ['Fromage blanc 0 %', 200, 'g'],
      ['Ketchup', 1, 'c. à soupe'],
    ],
  },
];

export const COLLATION_NOM = 'Skyr nature 150 g';

export const CIRCUITS = {
  A: [
    ['Squats', '15 répétitions'],
    ['Pompes inclinées, mains sur une table', '10 répétitions'],
    ['Fentes alternées', '12 par jambe'],
    ['Gainage sur les avant-bras', '40 secondes'],
  ],
  B: [
    ['Pont fessier', '15 répétitions'],
    ['Dips sur une chaise', '10 répétitions'],
    ['Squat sumo', '15 répétitions'],
    ['Gainage latéral', '30 secondes par côté'],
  ],
};
