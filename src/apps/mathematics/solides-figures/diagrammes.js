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
    { id: 'formes', sing: 'une forme', nom: 'FORMES', couleur: '#4338ca', x: 14, y: 14, w: 1252, h: 672, taille: 40 },
    { id: 'solides', sing: 'un solide', nom: 'Solides (3D)', couleur: '#ea580c', x: 34, y: 92, w: 596, h: 574, parents: ['formes'], taille: 30 },
    { id: 'figures', sing: 'une figure géométrique', nom: 'Figures géométriques (2D)', couleur: '#0284c7', x: 650, y: 92, w: 596, h: 574, parents: ['formes'], taille: 30 },
    { id: 'polyedres', sing: 'un polyèdre', niveau: 5, nom: 'Polyèdres', couleur: '#0d9488', x: 50, y: 146, w: 390, h: 506, parents: ['solides'], taille: 25, zoom: 'polyedres' },
    { id: 'prismes', sing: 'un prisme', niveau: 5, nom: 'Prismes', couleur: '#2563eb', x: 66, y: 198, w: 358, h: 226, parents: ['polyedres'], taille: 22 },
    { id: 'pyramides', sing: 'une pyramide', niveau: 5, nom: 'Pyramides', couleur: '#ca8a04', x: 66, y: 446, w: 358, h: 192, parents: ['polyedres'], taille: 22 },
    { id: 'corps-ronds', sing: 'un non-polyèdre', niveau: 5, nom: 'Non-polyèdres', couleur: '#c026d3', x: 454, y: 146, w: 162, h: 506, parents: ['solides'], taille: 18 },
    { id: 'polygones', sing: 'un polygone', nom: 'Polygones', couleur: '#16a34a', x: 666, y: 146, w: 396, h: 506, parents: ['figures'], taille: 25 },
    { id: 'triangles', sing: 'un triangle', nom: 'Triangles', couleur: '#7c3aed', x: 682, y: 198, w: 364, h: 168, parents: ['polygones'], taille: 22, zoom: 'triangles' },
    { id: 'quadrilateres', sing: 'un quadrilatère', nom: 'Quadrilatères', couleur: '#334155', x: 682, y: 384, w: 364, h: 196, parents: ['polygones'], taille: 22, zoom: 'quadrilateres' },
    { id: 'non-polygones', sing: 'une figure ronde (cercle ou disque)', nom: 'Cercle, disque', couleur: '#e11d48', x: 1076, y: 146, w: 154, h: 506, parents: ['figures'], taille: 18 },
  ],
  etapes: [
    { titre: 'Les formes', ensembles: ['formes'], definition: 'Forme : l’allure d’un objet ou d’un dessin. Toutes les formes se rangent en deux grandes familles.' },
    { titre: 'Solides et figures', ensembles: ['solides', 'figures'], definition: 'Solide : une forme en 3 dimensions, on peut la tenir dans la main. Figure géométrique : une forme plate, en 2 dimensions, qu’on dessine sur une feuille.' },
    { titre: 'Polyèdres et non-polyèdres', ensembles: ['polyedres', 'corps-ronds'], definition: 'Polyèdre : solide dont toutes les faces sont planes (ce sont des polygones). Non-polyèdre : solide qui a au moins une surface courbe (cylindre, cône, sphère).' },
    { titre: 'Prismes et pyramides', ensembles: ['prismes', 'pyramides'], definition: 'Prisme : polyèdre qui a 2 bases identiques et parallèles, reliées par des faces rectangulaires. Pyramide : polyèdre qui a une base et des faces triangulaires qui se rejoignent en un sommet.' },
    { titre: 'Polygones, cercle et disque', definitions: { 3: 'Polygone : figure fermée dont tous les côtés sont des segments de droite. Le cercle n’est pas un polygone : son bord est courbe.', 6: 'Polygone : figure fermée dont tous les côtés sont des segments de droite. Le cercle n’est pas un polygone : son bord est courbe. Le disque est la surface à l’intérieur du cercle.' }, ensembles: ['polygones', 'non-polygones'], definition: 'Polygone : figure fermée dont tous les côtés sont des segments de droite. Le cercle n’est pas un polygone : son bord est courbe. Le disque est la surface à l’intérieur du cercle.' },
    { titre: 'Triangles et quadrilatères', ensembles: ['triangles', 'quadrilateres'], definition: 'Triangle : polygone qui a 3 côtés. Quadrilatère : polygone qui a 4 côtés. Touche la loupe pour les explorer en détail !' },
  ],
  formes: [
    // polyèdres
    { id: 'cube', forme: 'cube', x: 126, y: 322, s: 0.85, maison: 'prismes' },
    { id: 'pave', forme: 'pave', x: 245, y: 322, s: 0.85, maison: 'prismes' },
    { id: 'prisme', forme: 'prisme-tri', x: 362, y: 322, s: 0.85, maison: 'prismes' },
    { id: 'pyr1', forme: 'pyramide-carree', x: 150, y: 548, s: 0.9, maison: 'pyramides' },
    { id: 'pyr2', forme: 'pyramide-tri', x: 340, y: 548, s: 0.9, maison: 'pyramides' },
    // non-polyèdres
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
    { id: 'pol1', forme: 'pentagone', x: 730, y: 616, s: 0.5, maison: 'polygones' },
    { id: 'pol2', forme: 'hexagone', x: 830, y: 616, s: 0.5, maison: 'polygones' },
    { id: 'pol3', forme: 'octogone', x: 930, y: 616, s: 0.5, maison: 'polygones' },
    { id: 'pol4', forme: 'decagone', x: 1020, y: 616, s: 0.5, maison: 'polygones' },
    // non-polygones
    { id: 'np1', forme: 'cercle', x: 1153, y: 300, s: 0.85, maison: 'non-polygones' },
    { id: 'np2', forme: 'disque', x: 1153, y: 480, s: 0.85, maison: 'non-polygones' },
  ],
}

// ---------------------------------------------------------------
//  2. Les triangles : deux classements croisés
//     (selon les côtés : lignes · selon les angles : colonnes)
//     Chaque triangle a donc DEUX noms : il est à l'intersection d'une ligne et d'une colonne.
// ---------------------------------------------------------------
const COLS = [
  { id: 'acutangles', x: 190 },
  { id: 'rectangles', x: 530 },
  { id: 'obtusangles', x: 870 },
]
const LIGNES = [
  { id: 'equilateraux', y: 100 },
  { id: 'isoceles', y: 286 },
  { id: 'scalenes', y: 472 },
]
const cx = (c) => COLS.find((k) => k.id === c).x + 165
const cy = (l) => LIGNES.find((k) => k.id === l).y + 86

const triangles = {
  id: 'triangles',
  titre: 'Les triangles',
  court: 'Triangles',
  ensembles: [
    { id: 'triangles', sing: 'un triangle', nom: 'triangles', couleur: '#475569', x: 14, y: 14, w: 1252, h: 672, taille: 38 },
    // selon les côtés (lignes)
    { id: 'equilateraux', sing: 'un triangle équilatéral', nom: 'équilatéraux', couleur: '#16a34a', x: 28, y: 100, w: 1208, h: 172, parents: ['triangles'], taille: 21, lx: 109, ly: 186, bande: true },
    { id: 'isoceles', sing: 'un triangle isocèle', nom: 'isocèles', couleur: '#d97706', x: 28, y: 286, w: 1208, h: 172, parents: ['triangles'], taille: 21, lx: 109, ly: 372, bande: true },
    { id: 'scalenes', sing: 'un triangle scalène', niveau: 5, nom: 'scalènes', couleur: '#db2777', x: 28, y: 472, w: 1208, h: 172, parents: ['triangles'], taille: 21, lx: 109, ly: 558, bande: true },
    // selon les angles (colonnes)
    { id: 'acutangles', sing: 'un triangle acutangle', niveau: 5, nom: 'acutangles', couleur: '#0284c7', x: 190, y: 72, w: 330, h: 584, parents: ['triangles'], taille: 22, bande: true },
    { id: 'rectangles', sing: 'un triangle rectangle', nom: 'rectangles', couleur: '#dc2626', x: 530, y: 72, w: 330, h: 584, parents: ['triangles'], taille: 22, bande: true },
    { id: 'obtusangles', sing: 'un triangle obtusangle', niveau: 5, nom: 'obtusangles', couleur: '#7c3aed', x: 870, y: 72, w: 330, h: 584, parents: ['triangles'], taille: 22, bande: true },
    // les 7 cases possibles (intersections)
    ...[
      ['equilateraux', 'acutangles', 'équilatéral acutangle'],
      ['isoceles', 'acutangles', 'isocèle acutangle'],
      ['isoceles', 'rectangles', 'isocèle rectangle'],
      ['isoceles', 'obtusangles', 'isocèle obtusangle'],
      ['scalenes', 'acutangles', 'scalène acutangle'],
      ['scalenes', 'rectangles', 'scalène rectangle'],
      ['scalenes', 'obtusangles', 'scalène obtusangle'],
    ].map(([l, c, nom]) => ({ id: `${l}-${c}`, sing: `un triangle ${nom}`, nom, couleur: '#4f46e5', inter: [l, c], parents: [l, c], sansEtiquette: true })),
    // les 2 cases impossibles
    { id: 'imp-rectangle', impossible: true, nom: 'impossible', texte: 'Impossible : ses 3 angles mesurent 60°', couleur: '#64748b', inter: ['equilateraux', 'rectangles'], parents: ['equilateraux', 'rectangles'], sansEtiquette: true },
    { id: 'imp-obtus', impossible: true, nom: 'impossible', texte: 'Impossible : ses 3 angles mesurent 60°', couleur: '#64748b', inter: ['equilateraux', 'obtusangles'], parents: ['equilateraux', 'obtusangles'], sansEtiquette: true },
  ],
  etapes: [
    { titre: 'Triangles', definitions: { 3: 'Triangle : polygone qui a 3 côtés.', 5: 'Triangle : polygone qui a 3 côtés. Chaque triangle a deux noms : un selon ses côtés, un selon ses angles.' }, ensembles: ['triangles'], definition: 'Triangle : polygone qui a 3 côtés. Chaque triangle a deux noms : un selon ses côtés, un selon ses angles.' },
    { titre: 'Selon les côtés', definitions: { 3: 'Selon les côtés : équilatéral = 3 côtés de même longueur ; isocèle = 2 côtés de même longueur.', 5: 'Selon les côtés : équilatéral = 3 côtés de même longueur ; isocèle = 2 côtés de même longueur ; scalène = 3 côtés de longueurs différentes.' }, ensembles: ['equilateraux', 'isoceles', 'scalenes'], definition: 'Selon les côtés : équilatéral = 3 côtés de même longueur ; isocèle = 2 côtés de même longueur ; scalène = 3 côtés de longueurs différentes.' },
    { titre: 'Selon les angles', definitions: { 3: 'Triangle rectangle : triangle qui a un angle droit.', 5: 'Selon les angles : acutangle = 3 angles aigus ; rectangle = 1 angle droit ; obtusangle = 1 angle obtus (plus grand qu’un angle droit).' }, ensembles: ['acutangles', 'rectangles', 'obtusangles'], definition: 'Selon les angles : acutangle = 3 angles aigus ; rectangle = 1 angle droit ; obtusangle = 1 angle obtus (plus grand qu’un angle droit).' },
    {
      titre: 'Les deux noms', definitions: { 3: 'Un triangle peut avoir deux noms : « isocèle rectangle » a un angle droit et 2 côtés de même longueur. Un triangle équilatéral ne peut pas être rectangle.', 5: 'Un triangle se nomme avec ses deux noms : par exemple « isocèle rectangle ». Un triangle équilatéral est toujours acutangle : les deux autres cases sont impossibles !' },
      ensembles: ['equilateraux-acutangles', 'isoceles-acutangles', 'isoceles-rectangles', 'isoceles-obtusangles', 'scalenes-acutangles', 'scalenes-rectangles', 'scalenes-obtusangles', 'imp-rectangle', 'imp-obtus'],
      definition: 'Un triangle se nomme avec ses deux noms : par exemple « isocèle rectangle ». Un triangle équilatéral est toujours acutangle : les deux autres cases sont impossibles !',
    },
  ],
  formes: [
    { id: 'ea1', forme: 'tri-equilateral', x: cx('acutangles') - 70, y: cy('equilateraux'), s: 0.85, maison: 'equilateraux-acutangles' },
    { id: 'ea2', forme: 'tri-equilateral', x: cx('acutangles') + 70, y: cy('equilateraux'), s: 0.65, rot: 180, maison: 'equilateraux-acutangles' },
    { id: 'ia1', forme: 'tri-isocele', x: cx('acutangles') - 70, y: cy('isoceles'), s: 0.85, maison: 'isoceles-acutangles' },
    { id: 'ia2', forme: 'tri-isocele', x: cx('acutangles') + 70, y: cy('isoceles'), s: 0.7, rot: 90, maison: 'isoceles-acutangles' },
    { id: 'ir1', forme: 'tri-rect-isocele', x: cx('rectangles') - 70, y: cy('isoceles'), s: 0.85, maison: 'isoceles-rectangles' },
    { id: 'ir2', forme: 'tri-rect-isocele', x: cx('rectangles') + 70, y: cy('isoceles'), s: 0.65, rot: 90, maison: 'isoceles-rectangles' },
    { id: 'io1', forme: 'tri-isocele-obtus', x: cx('obtusangles') - 70, y: cy('isoceles'), s: 0.8, maison: 'isoceles-obtusangles' },
    { id: 'io2', forme: 'tri-isocele-obtus', x: cx('obtusangles') + 70, y: cy('isoceles'), s: 0.65, rot: 180, maison: 'isoceles-obtusangles' },
    { id: 'sa1', forme: 'tri-scalene', x: cx('acutangles') - 70, y: cy('scalenes'), s: 0.8, maison: 'scalenes-acutangles' },
    { id: 'sa2', forme: 'tri-scalene2', x: cx('acutangles') + 70, y: cy('scalenes'), s: 0.8, maison: 'scalenes-acutangles' },
    { id: 'sr1', forme: 'tri-rectangle', x: cx('rectangles') - 70, y: cy('scalenes'), s: 0.8, maison: 'scalenes-rectangles' },
    { id: 'sr2', forme: 'tri-rectangle-long', x: cx('rectangles') + 70, y: cy('scalenes'), s: 0.75, maison: 'scalenes-rectangles' },
    { id: 'so1', forme: 'tri-scalene-obtus', x: cx('obtusangles') - 70, y: cy('scalenes'), s: 0.8, maison: 'scalenes-obtusangles' },
    { id: 'so2', forme: 'tri-scalene-obtus', x: cx('obtusangles') + 70, y: cy('scalenes'), s: 0.65, flip: true, rot: 180, maison: 'scalenes-obtusangles' },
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
    { id: 'quadrilateres', sing: 'un quadrilatère', nom: 'quadrilatères', couleur: '#334155', x: 14, y: 14, w: 1252, h: 672, taille: 38 },
    { id: 'trapezes', sing: 'un trapèze', niveau: 5, nom: 'trapèzes', couleur: '#64748b', x: 160, y: 92, w: 960, h: 556, parents: ['quadrilateres'], taille: 28 },
    { id: 'parallelogrammes', sing: 'un parallélogramme', niveau: 4, nom: 'parallélogrammes', couleur: '#9333ea', x: 330, y: 140, w: 620, h: 470, parents: ['trapezes'], taille: 26 },
    { id: 'losanges', sing: 'un losange', niveau: 4, nom: 'losanges', couleur: '#2563eb', x: 465, y: 262, w: 230, h: 300, parents: ['parallelogrammes'], taille: 22, lx: 525, ly: 262 },
    { id: 'rectangles', sing: 'un rectangle', nom: 'rectangles', couleur: '#16a34a', x: 585, y: 262, w: 230, h: 300, parents: ['parallelogrammes'], taille: 22, lx: 755, ly: 262 },
    { id: 'carres', sing: 'un carré', niveau: 3, nom: 'carrés', couleur: '#ef4444', inter: ['losanges', 'rectangles'], parents: ['losanges', 'rectangles'], taille: 22, lx: 640, ly: 562 },
  ],
  etapes: [
    { titre: 'Quadrilatères', ensembles: ['quadrilateres'], definition: 'Quadrilatère : polygone qui a 4 côtés.' },
    { titre: 'Trapèzes', ensembles: ['trapezes'], definition: 'Trapèze : quadrilatère qui a au moins 2 côtés parallèles.' },
    { titre: 'Parallélogrammes', ensembles: ['parallelogrammes'], definition: 'Parallélogramme : quadrilatère qui a 2 paires de côtés parallèles.' },
    { titre: 'Losanges', ensembles: ['losanges'], definition: 'Losange : parallélogramme qui a 4 côtés de même longueur.' },
    { titre: 'Rectangles', definitions: { 3: 'Rectangle : quadrilatère qui a 4 angles droits.', 4: 'Rectangle : parallélogramme qui a 4 angles droits.' }, ensembles: ['rectangles'], definition: 'Rectangle : parallélogramme qui a 4 angles droits.' },
    { titre: 'Carrés', definitions: { 3: 'Carré : rectangle qui a 4 côtés de même longueur.', 4: 'Carré : à la fois un losange et un rectangle (4 côtés égaux et 4 angles droits).' }, ensembles: ['carres'], definition: 'Carré : à la fois un losange et un rectangle (4 côtés égaux et 4 angles droits).' },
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
    { id: 'polyedres', sing: 'un polyèdre', niveau: 5, nom: 'polyèdres', couleur: '#0d9488', x: 14, y: 14, w: 1252, h: 672, taille: 38 },
    { id: 'prismes', sing: 'un prisme', niveau: 5, nom: 'prismes', couleur: '#2563eb', x: 46, y: 96, w: 780, h: 556, parents: ['polyedres'], taille: 28 },
    { id: 'paves', sing: 'un parallélépipède rectangle', niveau: 5, nom: 'parallélépipèdes rectangles', couleur: '#0891b2', x: 76, y: 140, w: 470, h: 484, parents: ['prismes'], taille: 25 },
    { id: 'cubes', sing: 'un cube', niveau: 5, nom: 'cubes', couleur: '#ef4444', x: 340, y: 230, w: 190, h: 350, parents: ['paves'], taille: 22 },
    { id: 'pyramides', sing: 'une pyramide', niveau: 5, nom: 'pyramides', couleur: '#ca8a04', x: 860, y: 96, w: 360, h: 556, parents: ['polyedres'], taille: 28 },
  ],
  etapes: [
    { titre: 'Polyèdres', ensembles: ['polyedres'], definition: 'Polyèdre : solide dont toutes les faces sont planes (ce sont des polygones).' },
    { titre: 'Prismes', ensembles: ['prismes'], definition: 'Prisme : polyèdre qui a 2 bases identiques et parallèles, reliées par des faces rectangulaires.' },
    { titre: 'Parallélépipèdes rectangles', ensembles: ['paves'], definition: 'Parallélépipède rectangle : prisme dont les 6 faces sont des rectangles.' },
    { titre: 'Cubes', ensembles: ['cubes'], definition: 'Cube : parallélépipède rectangle dont les 6 faces sont des carrés identiques.' },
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
