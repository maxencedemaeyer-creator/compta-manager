// =============================================================
//  Les diagrammes (ensembles emboîtés) de « Classer les solides et figures ».
//
//  Chaque diagramme (repère 1280 × 700) contient :
//   - ensembles : des boîtes { id, nom, couleur, x, y, w, h, parents, taille, lx, ly, zoom }
//       · `inter: [a, b]` à la place de x/y/w/h = l'intersection de deux boîtes (ex. les carrés)
//       · `lx`, `ly` = position de l'étiquette (par défaut : milieu du bord haut)
//       · `zoom` = id d'un autre diagramme, ouvert par la loupe de la boîte
//   - formes : des exemples, toujours à la même place, jamais déplacés
//       { id, forme (voir formes.jsx), x, y, s (échelle), rot, flip, maison }
//       `maison` = la boîte la plus précise qui contient la forme
//   - etapes : l'ordre d'apparition des boîtes + la définition affichée
//
//  Pour ajouter un diagramme : en écrire un ici, l'ajouter à DIAGRAMMES / ORDRE.
// =============================================================

export const L = 1280
export const H = 700

// ---------------------------------------------------------------
//  1. Vue d'ensemble : Forme → Solides / Figures → …
// ---------------------------------------------------------------
const formes = {
  id: 'formes',
  titre: 'Toutes les formes',
  court: 'Les formes',
  ensembles: [
    { id: 'formes', nom: 'FORMES', couleur: '#4338ca', x: 14, y: 14, w: 1252, h: 672, taille: 40 },
    { id: 'solides', nom: 'Solides (3D)', couleur: '#ea580c', x: 34, y: 92, w: 596, h: 574, parents: ['formes'], taille: 30 },
    { id: 'figures', nom: 'Figures géométriques (2D)', couleur: '#0284c7', x: 650, y: 92, w: 596, h: 574, parents: ['formes'], taille: 30 },
    { id: 'polyedres', nom: 'Polyèdres', couleur: '#0d9488', x: 50, y: 146, w: 390, h: 506, parents: ['solides'], taille: 25, zoom: 'polyedres' },
    { id: 'prismes', nom: 'Prismes', couleur: '#2563eb', x: 66, y: 198, w: 358, h: 226, parents: ['polyedres'], taille: 22 },
    { id: 'pyramides', nom: 'Pyramides', couleur: '#ca8a04', x: 66, y: 446, w: 358, h: 192, parents: ['polyedres'], taille: 22 },
    { id: 'corps-ronds', nom: 'Corps ronds', couleur: '#c026d3', x: 454, y: 146, w: 162, h: 506, parents: ['solides'], taille: 21 },
    { id: 'polygones', nom: 'Polygones', couleur: '#16a34a', x: 666, y: 146, w: 396, h: 506, parents: ['figures'], taille: 25 },
    { id: 'triangles', nom: 'Triangles', couleur: '#7c3aed', x: 682, y: 198, w: 364, h: 168, parents: ['polygones'], taille: 22, zoom: 'triangles' },
    { id: 'quadrilateres', nom: 'Quadrilatères', couleur: '#334155', x: 682, y: 384, w: 364, h: 196, parents: ['polygones'], taille: 22, zoom: 'quadrilateres' },
    { id: 'non-polygones', nom: 'Non-polygones', couleur: '#e11d48', x: 1076, y: 146, w: 154, h: 506, parents: ['figures'], taille: 18 },
  ],
  etapes: [
    { titre: 'Les formes', ensembles: ['formes'], definition: 'Forme : l’allure d’un objet ou d’un dessin. Toutes les formes se rangent en deux grandes familles.' },
    { titre: 'Solides et figures', ensembles: ['solides', 'figures'], definition: 'Solide : une forme en 3 dimensions, on peut la tenir dans la main. Figure géométrique : une forme plate, en 2 dimensions, qu’on dessine sur une feuille.' },
    { titre: 'Polyèdres et corps ronds', ensembles: ['polyedres', 'corps-ronds'], definition: 'Polyèdre : solide dont toutes les faces sont planes (ce sont des polygones). Corps rond : solide qui a au moins une surface courbe.' },
    { titre: 'Prismes et pyramides', ensembles: ['prismes', 'pyramides'], definition: 'Prisme : polyèdre qui a 2 bases identiques et parallèles, reliées par des faces rectangulaires. Pyramide : polyèdre qui a une base et des faces triangulaires qui se rejoignent en un sommet.' },
    { titre: 'Polygones et non-polygones', ensembles: ['polygones', 'non-polygones'], definition: 'Polygone : figure fermée dont tous les côtés sont des segments de droite. Non-polygone : figure dont le bord est, au moins en partie, courbe.' },
    { titre: 'Triangles et quadrilatères', ensembles: ['triangles', 'quadrilateres'], definition: 'Triangle : polygone qui a 3 côtés. Quadrilatère : polygone qui a 4 côtés. Touche la loupe pour les explorer en détail !' },
  ],
  formes: [
    // polyèdres
    { id: 'cube', forme: 'cube', x: 126, y: 322, s: 0.85, maison: 'prismes' },
    { id: 'pave', forme: 'pave', x: 245, y: 322, s: 0.85, maison: 'prismes' },
    { id: 'prisme', forme: 'prisme-tri', x: 362, y: 322, s: 0.85, maison: 'prismes' },
    { id: 'pyr1', forme: 'pyramide-carree', x: 150, y: 548, s: 0.9, maison: 'pyramides' },
    { id: 'pyr2', forme: 'pyramide-tri', x: 340, y: 548, s: 0.9, maison: 'pyramides' },
    // corps ronds
    { id: 'cyl', forme: 'cylindre', x: 535, y: 262, s: 0.95, maison: 'corps-ronds' },
    { id: 'cone', forme: 'cone', x: 535, y: 400, s: 0.95, maison: 'corps-ronds' },
    { id: 'sph', forme: 'sphere', x: 535, y: 540, s: 0.95, maison: 'corps-ronds' },
    // triangles
    { id: 'tri1', forme: 'tri-equilateral', x: 738, y: 292, s: 0.72, maison: 'triangles' },
    { id: 'tri2', forme: 'tri-isocele', x: 824, y: 292, s: 0.72, maison: 'triangles' },
    { id: 'tri3', forme: 'tri-rectangle', x: 910, y: 292, s: 0.72, maison: 'triangles' },
    { id: 'tri4', forme: 'tri-scalene', x: 994, y: 292, s: 0.72, maison: 'triangles' },
    // quadrilatères
    { id: 'q1', forme: 'quad-quelconque', x: 756, y: 458, s: 0.62, maison: 'quadrilateres' },
    { id: 'q2', forme: 'trapeze', x: 864, y: 458, s: 0.62, maison: 'quadrilateres' },
    { id: 'q3', forme: 'parallelogramme', x: 972, y: 458, s: 0.62, maison: 'quadrilateres' },
    { id: 'q4', forme: 'losange', x: 756, y: 536, s: 0.62, maison: 'quadrilateres' },
    { id: 'q5', forme: 'rectangle', x: 864, y: 536, s: 0.62, maison: 'quadrilateres' },
    { id: 'q6', forme: 'carre', x: 972, y: 536, s: 0.62, maison: 'quadrilateres' },
    // autres polygones
    { id: 'pol1', forme: 'pentagone', x: 760, y: 616, s: 0.5, maison: 'polygones' },
    { id: 'pol2', forme: 'hexagone', x: 870, y: 616, s: 0.5, maison: 'polygones' },
    { id: 'pol3', forme: 'octogone', x: 980, y: 616, s: 0.5, maison: 'polygones' },
    // non-polygones
    { id: 'np1', forme: 'cercle', x: 1153, y: 272, s: 0.78, maison: 'non-polygones' },
    { id: 'np2', forme: 'ovale', x: 1153, y: 410, s: 0.72, maison: 'non-polygones' },
    { id: 'np3', forme: 'demi-disque', x: 1153, y: 540, s: 0.72, maison: 'non-polygones' },
  ],
}

// ---------------------------------------------------------------
//  2. Les triangles
// ---------------------------------------------------------------
const triangles = {
  id: 'triangles',
  titre: 'Les triangles',
  court: 'Triangles',
  ensembles: [
    { id: 'triangles', nom: 'triangles', couleur: '#7c3aed', x: 14, y: 14, w: 1252, h: 672, taille: 38 },
    { id: 'isoceles', nom: 'isocèles', couleur: '#f59e0b', x: 60, y: 96, w: 630, h: 556, parents: ['triangles'], taille: 28 },
    { id: 'rectangles', nom: 'rectangles', couleur: '#0891b2', x: 500, y: 96, w: 630, h: 556, parents: ['triangles'], taille: 28 },
    { id: 'equilateraux', nom: 'équilatéraux', couleur: '#16a34a', x: 86, y: 300, w: 230, h: 326, parents: ['isoceles'], taille: 22 },
    { id: 'rect-isoceles', nom: 'rectangles isocèles', couleur: '#ef4444', inter: ['isoceles', 'rectangles'], parents: ['isoceles', 'rectangles'], taille: 19, lx: 595, ly: 652 },
  ],
  etapes: [
    { titre: 'Triangles', ensembles: ['triangles'], definition: 'Triangle : polygone qui a 3 côtés.' },
    { titre: 'Isocèles', ensembles: ['isoceles'], definition: 'Triangle isocèle : triangle qui a au moins 2 côtés de même longueur.' },
    { titre: 'Équilatéraux', ensembles: ['equilateraux'], definition: 'Triangle équilatéral : triangle qui a 3 côtés de même longueur. C’est aussi un triangle isocèle !' },
    { titre: 'Rectangles', ensembles: ['rectangles'], definition: 'Triangle rectangle : triangle qui a un angle droit.' },
    { titre: 'Rectangles isocèles', ensembles: ['rect-isoceles'], definition: 'Triangle rectangle isocèle : à la fois isocèle et rectangle (un angle droit et 2 côtés de même longueur).' },
  ],
  formes: [
    { id: 'e1', forme: 'tri-equilateral', x: 201, y: 408, s: 0.85, maison: 'equilateraux' },
    { id: 'e2', forme: 'tri-equilateral', x: 201, y: 540, s: 0.68, rot: 180, maison: 'equilateraux' },
    { id: 'i1', forme: 'tri-isocele-obtus', x: 190, y: 205, s: 0.8, maison: 'isoceles' },
    { id: 'i2', forme: 'tri-isocele', x: 410, y: 215, s: 0.85, maison: 'isoceles' },
    { id: 'i3', forme: 'tri-isocele-obtus', x: 410, y: 400, s: 0.8, rot: 90, maison: 'isoceles' },
    { id: 'i4', forme: 'tri-isocele', x: 410, y: 560, s: 0.8, rot: 180, maison: 'isoceles' },
    { id: 'r1', forme: 'tri-rectangle', x: 790, y: 240, s: 0.9, maison: 'rectangles' },
    { id: 'r2', forme: 'tri-rectangle', x: 975, y: 235, s: 0.8, rot: 90, maison: 'rectangles' },
    { id: 'r3', forme: 'tri-rectangle-long', x: 880, y: 440, s: 0.9, maison: 'rectangles' },
    { id: 'r4', forme: 'tri-rectangle', x: 1040, y: 450, s: 0.8, flip: true, maison: 'rectangles' },
    { id: 'ri1', forme: 'tri-rect-isocele', x: 595, y: 300, s: 0.85, maison: 'rect-isoceles' },
    { id: 'ri2', forme: 'tri-rect-isocele', x: 595, y: 490, s: 0.65, rot: 90, maison: 'rect-isoceles' },
    { id: 's1', forme: 'tri-scalene', x: 1197, y: 260, s: 0.9, maison: 'triangles' },
    { id: 's2', forme: 'tri-scalene2', x: 1197, y: 470, s: 0.9, maison: 'triangles' },
  ],
}

// ---------------------------------------------------------------
//  3. Les quadrilatères (le diagramme du fichier d'origine)
// ---------------------------------------------------------------
const quadrilateres = {
  id: 'quadrilateres',
  titre: 'Les quadrilatères',
  court: 'Quadrilatères',
  ensembles: [
    { id: 'quadrilateres', nom: 'quadrilatères', couleur: '#334155', x: 14, y: 14, w: 1252, h: 672, taille: 38 },
    { id: 'trapezes', nom: 'trapèzes', couleur: '#64748b', x: 160, y: 92, w: 960, h: 556, parents: ['quadrilateres'], taille: 28 },
    { id: 'parallelogrammes', nom: 'parallélogrammes', couleur: '#9333ea', x: 330, y: 140, w: 620, h: 470, parents: ['trapezes'], taille: 26 },
    { id: 'losanges', nom: 'losanges', couleur: '#2563eb', x: 465, y: 262, w: 230, h: 300, parents: ['parallelogrammes'], taille: 22, lx: 525, ly: 262 },
    { id: 'rectangles', nom: 'rectangles', couleur: '#16a34a', x: 585, y: 262, w: 230, h: 300, parents: ['parallelogrammes'], taille: 22, lx: 755, ly: 262 },
    { id: 'carres', nom: 'carrés', couleur: '#ef4444', inter: ['losanges', 'rectangles'], parents: ['losanges', 'rectangles'], taille: 22, lx: 640, ly: 562 },
  ],
  etapes: [
    { titre: 'Quadrilatères', ensembles: ['quadrilateres'], definition: 'Quadrilatère : polygone qui a 4 côtés.' },
    { titre: 'Trapèzes', ensembles: ['trapezes'], definition: 'Trapèze : quadrilatère qui a au moins 2 côtés parallèles.' },
    { titre: 'Parallélogrammes', ensembles: ['parallelogrammes'], definition: 'Parallélogramme : quadrilatère qui a 2 paires de côtés parallèles.' },
    { titre: 'Losanges', ensembles: ['losanges'], definition: 'Losange : parallélogramme qui a 4 côtés de même longueur.' },
    { titre: 'Rectangles', ensembles: ['rectangles'], definition: 'Rectangle : parallélogramme qui a 4 angles droits.' },
    { titre: 'Carrés', ensembles: ['carres'], definition: 'Carré : à la fois un losange et un rectangle (4 côtés égaux et 4 angles droits).' },
  ],
  formes: [
    { id: 'q1', forme: 'quad-quelconque', x: 88, y: 230, s: 0.9, maison: 'quadrilateres' },
    { id: 'q2', forme: 'quad-quelconque2', x: 88, y: 470, s: 0.9, maison: 'quadrilateres' },
    { id: 'q3', forme: 'quad-quelconque2', x: 1192, y: 230, s: 0.9, rot: 20, maison: 'quadrilateres' },
    { id: 'q4', forme: 'quad-quelconque', x: 1192, y: 470, s: 0.9, rot: -15, flip: true, maison: 'quadrilateres' },
    { id: 't1', forme: 'trapeze', x: 245, y: 215, s: 0.95, maison: 'trapezes' },
    { id: 't2', forme: 'trapeze-isocele', x: 245, y: 365, s: 0.95, maison: 'trapezes' },
    { id: 't3', forme: 'trapeze-rectangle', x: 245, y: 515, s: 0.95, maison: 'trapezes' },
    { id: 't4', forme: 'trapeze-rectangle', x: 1035, y: 215, s: 0.95, flip: true, maison: 'trapezes' },
    { id: 't5', forme: 'trapeze', x: 1035, y: 365, s: 0.95, flip: true, maison: 'trapezes' },
    { id: 't6', forme: 'trapeze-isocele', x: 1035, y: 515, s: 0.95, rot: 180, maison: 'trapezes' },
    { id: 'p1', forme: 'parallelogramme', x: 397, y: 300, s: 0.7, maison: 'parallelogrammes' },
    { id: 'p2', forme: 'parallelogramme-haut', x: 397, y: 470, s: 0.7, maison: 'parallelogrammes' },
    { id: 'p3', forme: 'parallelogramme-haut', x: 883, y: 300, s: 0.7, flip: true, maison: 'parallelogrammes' },
    { id: 'p4', forme: 'parallelogramme', x: 883, y: 470, s: 0.7, flip: true, maison: 'parallelogrammes' },
    { id: 'l1', forme: 'losange', x: 525, y: 350, s: 0.75, maison: 'losanges' },
    { id: 'l2', forme: 'losange-plat', x: 525, y: 480, s: 0.6, maison: 'losanges' },
    { id: 'r1', forme: 'rectangle', x: 755, y: 350, s: 0.62, maison: 'rectangles' },
    { id: 'r2', forme: 'rectangle', x: 755, y: 480, s: 0.62, rot: 90, maison: 'rectangles' },
    { id: 'c1', forme: 'carre', x: 640, y: 350, s: 0.8, maison: 'carres' },
    { id: 'c2', forme: 'carre', x: 640, y: 480, s: 0.62, rot: 30, maison: 'carres' },
  ],
}

// ---------------------------------------------------------------
//  4. Les polyèdres
// ---------------------------------------------------------------
const polyedres = {
  id: 'polyedres',
  titre: 'Les polyèdres',
  court: 'Polyèdres',
  ensembles: [
    { id: 'polyedres', nom: 'polyèdres', couleur: '#0d9488', x: 14, y: 14, w: 1252, h: 672, taille: 38 },
    { id: 'prismes', nom: 'prismes', couleur: '#2563eb', x: 46, y: 96, w: 780, h: 556, parents: ['polyedres'], taille: 28 },
    { id: 'paves', nom: 'pavés droits', couleur: '#0891b2', x: 76, y: 140, w: 470, h: 484, parents: ['prismes'], taille: 25 },
    { id: 'cubes', nom: 'cubes', couleur: '#ef4444', x: 340, y: 230, w: 190, h: 350, parents: ['paves'], taille: 22 },
    { id: 'pyramides', nom: 'pyramides', couleur: '#ca8a04', x: 860, y: 96, w: 360, h: 556, parents: ['polyedres'], taille: 28 },
  ],
  etapes: [
    { titre: 'Polyèdres', ensembles: ['polyedres'], definition: 'Polyèdre : solide dont toutes les faces sont planes (ce sont des polygones).' },
    { titre: 'Prismes', ensembles: ['prismes'], definition: 'Prisme : polyèdre qui a 2 bases identiques et parallèles, reliées par des faces rectangulaires.' },
    { titre: 'Pavés droits', ensembles: ['paves'], definition: 'Pavé droit : prisme dont les 6 faces sont des rectangles.' },
    { titre: 'Cubes', ensembles: ['cubes'], definition: 'Cube : pavé droit dont les 6 faces sont des carrés identiques.' },
    { titre: 'Pyramides', ensembles: ['pyramides'], definition: 'Pyramide : polyèdre qui a une base et des faces triangulaires qui se rejoignent en un sommet.' },
  ],
  formes: [
    { id: 'pa1', forme: 'pave', x: 205, y: 272, s: 1.05, maison: 'paves' },
    { id: 'pa2', forme: 'pave-haut', x: 205, y: 415, s: 1.05, maison: 'paves' },
    { id: 'pa3', forme: 'pave', x: 205, y: 545, s: 0.85, flip: true, maison: 'paves' },
    { id: 'cu1', forme: 'cube', x: 435, y: 345, s: 1.05, maison: 'cubes' },
    { id: 'cu2', forme: 'cube', x: 435, y: 495, s: 0.8, maison: 'cubes' },
    { id: 'pr1', forme: 'prisme-tri', x: 685, y: 285, s: 1.15, maison: 'prismes' },
    { id: 'pr2', forme: 'prisme-tri', x: 685, y: 470, s: 0.95, flip: true, maison: 'prismes' },
    { id: 'py1', forme: 'pyramide-carree', x: 1040, y: 255, s: 1.2, maison: 'pyramides' },
    { id: 'py2', forme: 'pyramide-tri', x: 1040, y: 415, s: 1.1, maison: 'pyramides' },
    { id: 'py3', forme: 'pyramide-carree', x: 1040, y: 565, s: 0.8, maison: 'pyramides' },
  ],
}

export const DIAGRAMMES = { formes, triangles, quadrilateres, polyedres }
export const ORDRE = ['formes', 'triangles', 'quadrilateres', 'polyedres']
