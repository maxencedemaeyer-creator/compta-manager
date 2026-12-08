// =============================================================
//  MATHÉMATICS : le catalogue des sous-applis, rangées par catégorie.
//
//  Pour ajouter une sous-appli :
//   1. mettre son dossier dans src/apps/mathematics/<id>/ (un composant par défaut,
//      qui reçoit `retour` et `base`, et qui ne dépend de rien d'autre sur le site) ;
//   2. ajouter une ligne dans SOUS_APPS ci-dessous ;
//   3. ajouter sa route dans MathematicsApp.jsx.
//
//  `chemin` = adresse de la sous-appli, relative à l'adresse de Mathématics.
//  `illustration` = nom d'un dessin de Illustrations.jsx.
// =============================================================
export const CATEGORIES = [
  {
    id: 'nombres',
    nom: 'Nombres',
    sous: 'Compter, calculer, comprendre',
    couleurs: ['#2563eb', '#06b6d4'],
    ombre: '#1e3a8a',
    fond: '#e0f2fe',
  },
  {
    id: 'geometrie',
    nom: 'Géométrie',
    sous: 'Solides, figures, angles, symétries',
    couleurs: ['#7c3aed', '#ec4899'],
    ombre: '#4c1d95',
    fond: '#f3e8ff',
  },
  {
    id: 'grandeurs',
    nom: 'Grandeurs',
    sous: 'Longueurs, masses, capacités, aires, volumes',
    couleurs: ['#f59e0b', '#ef4444'],
    ombre: '#92400e',
    fond: '#fef3c7',
  },
  {
    id: 'autres',
    nom: 'Autres',
    sous: 'Données, problèmes, jeux de logique',
    couleurs: ['#10b981', '#84cc16'],
    ombre: '#065f46',
    fond: '#dcfce7',
  },
]

export const SOUS_APPS = [
  {
    id: 'abaques',
    categorie: 'grandeurs',
    nom: 'Abaques',
    description: 'Nombres, masses, longueurs, capacités, surfaces et volumes : la virgule voyage de colonne en colonne.',
    chemin: 'abaques/nombres',
    illustration: 'abaques',
    tags: ['Projection', 'Conversions'],
  },
  {
    id: 'solides-figures',
    categorie: 'geometrie',
    nom: 'Classer les solides et figures',
    description: 'Des boîtes emboîtées pour tout classer, des solides aux carrés. Avec un défi à relever !',
    chemin: 'solides-figures',
    illustration: 'solidesFigures',
    tags: ['Ensembles', 'Défi'],
    nouveau: true,
  },
]

// Les formules de la bande « mètre ruban » du haut de page
export const FORMULES = [
  'π ≈ 3,14',
  '7 × 8 = 56',
  '1 m = 100 cm',
  'A = L × l',
  '∠ droit = 90°',
  '1 kg = 1 000 g',
  'P = 4 × c',
  '½ + ½ = 1',
  '1 L = 10 dL',
  '3² = 9',
  'Σ angles △ = 180°',
  '1 km = 1 000 m',
  'V = L × l × h',
  '25 % = ¼',
]
