// =============================================================
//  ABAQUES : la description de chaque abaque (données pures)
//
//  Un abaque = des colonnes rangées en groupes, chaque colonne ayant
//  `sub` cases (1 pour les nombres/longueurs/masses/capacités, 2 pour les
//  surfaces, 3 pour les volumes).
//
//  - ref     : la colonne de l'unité de référence (g, m, l, m², m³, unités)
//  - rare    : unité peu utilisée (gardée pour la culture générale) : affichée plus petite, en italique et grisée
//  - equiv   : étiquettes sous-cases (autres unités : ha, a, ca, hl, dal…)
//  - couleur : la couleur « feuille » (titre + unité de référence)
//  - teinte  : couleur de départ de l'arc-en-ciel (degrés de 0 à 360)
// =============================================================

const col = (symbole, nom, extra = {}) => ({ symbole, nom, ...extra })

// Une classe de 3 colonnes : C, D, U suivis de l'abréviation de la classe
// (Md milliard, Mi million, M millier) → CMd DMd UMd, CMi DMi UMi, CM DM UM, puis C D U
const CLASSE = (id, titre, couleur, suffixe = '') => ({
  id,
  titre,
  couleur,
  colonnes: [
    col(`C${suffixe}`, 'centaines'),
    col(`D${suffixe}`, 'dizaines'),
    col(`U${suffixe}`, 'unités'),
  ],
})

export const ABAQUES = {
  nombres: {
    id: 'nombres',
    titre: 'Les nombres',
    sub: 1,
    unite: '',
    couleur: '#e8e8ee',
    teinte: 210,
    groupesVisibles: true,
    groupes: [
      CLASSE('milliards', 'Classe des milliards', '#fcd9e4', 'Md'),
      CLASSE('millions', 'Classe des millions', '#cfe6fb', 'Mi'),
      CLASSE('milliers', 'Classe des milliers', '#d6f1cf', 'M'),
      {
        ...CLASSE('unites', 'Classe des unités', '#fde6c4'),
        colonnes: [col('C', 'centaines'), col('D', 'dizaines'), col('U', 'unités', { ref: true })],
      },
      {
        id: 'decimales',
        titre: 'Partie décimale',
        couleur: '#e8daf7',
        colonnes: [col('d', 'dixièmes'), col('c', 'centièmes'), col('m', 'millièmes')],
      },
    ],
  },

  masses: {
    id: 'masses',
    titre: 'Les masses',
    sub: 1,
    couleur: '#f9e1d9',
    teinte: 10,
    groupes: [
      {
        id: 'masses',
        colonnes: [
          col('t', 'tonne'),
          col('q', 'quintal'),
          col('mag', 'myriagramme', { rare: true }),
          col('kg', 'kilogramme'),
          col('hg', 'hectogramme'),
          col('dag', 'décagramme'),
          col('g', 'gramme', { ref: true }),
          col('dg', 'décigramme'),
          col('cg', 'centigramme'),
          col('mg', 'milligramme'),
        ],
      },
    ],
  },

  longueurs: {
    id: 'longueurs',
    titre: 'Les longueurs',
    sub: 1,
    couleur: '#f8dbe9',
    teinte: 330,
    groupes: [
      {
        id: 'longueurs',
        colonnes: [
          col('km', 'kilomètre'),
          col('hm', 'hectomètre'),
          col('dam', 'décamètre'),
          col('m', 'mètre', { ref: true }),
          col('dm', 'décimètre'),
          col('cm', 'centimètre'),
          col('mm', 'millimètre'),
        ],
      },
    ],
  },

  capacites: {
    id: 'capacites',
    titre: 'Les capacités',
    sub: 1,
    couleur: '#cde8fb',
    teinte: 200,
    groupes: [
      {
        id: 'capacites',
        colonnes: [
          col('kl', 'kilolitre'),
          col('hl', 'hectolitre'),
          col('dal', 'décalitre'),
          col('l', 'litre', { ref: true }),
          col('dl', 'décilitre'),
          col('cl', 'centilitre'),
          col('ml', 'millilitre'),
        ],
      },
    ],
  },

  surfaces: {
    id: 'surfaces',
    titre: 'Les surfaces',
    sub: 2,
    couleur: '#d3f0e0',
    teinte: 150,
    groupes: [
      {
        id: 'surfaces',
        colonnes: [
          col('km²', 'kilomètre carré'),
          col('hm²', 'hectomètre carré', { equiv: ['', 'ha'] }),
          col('dam²', 'décamètre carré', { equiv: ['', 'a'] }),
          col('m²', 'mètre carré', { ref: true, equiv: ['', 'ca'] }),
          col('dm²', 'décimètre carré'),
          col('cm²', 'centimètre carré'),
          col('mm²', 'millimètre carré'),
        ],
      },
    ],
  },

  volumes: {
    id: 'volumes',
    titre: 'Les volumes',
    sub: 3,
    couleur: '#fbe6a6',
    teinte: 40,
    groupes: [
      {
        id: 'volumes',
        colonnes: [
          col('km³', 'kilomètre cube'),
          col('hm³', 'hectomètre cube'),
          col('dam³', 'décamètre cube'),
          col('m³', 'mètre cube', { ref: true, equiv: ['', '', 'kl'] }),
          col('dm³', 'décimètre cube', { equiv: ['hl', 'dal', 'l'] }),
          col('cm³', 'centimètre cube', { equiv: ['dl', 'cl', 'ml'] }),
          col('mm³', 'millimètre cube'),
        ],
      },
    ],
  },
}

// Les écrans (onglets) : chacun montre un ou plusieurs abaques
export const PAGES = [
  { id: 'nombres', nom: 'Nombres', abaques: ['nombres'] },
  { id: 'grandeurs', nom: 'Grandeurs', abaques: ['masses', 'longueurs', 'capacites'] },
  { id: 'surfaces', nom: 'Surfaces', abaques: ['surfaces'] },
  { id: 'volumes', nom: 'Volumes', abaques: ['volumes'] },
]

// Colonnes d'un abaque à plat, avec leur rang, leur groupe et leurs cases
//  → { ...colonne, id, index, groupe, premiereCase, derniereCase }
export function colonnesDe(abaque) {
  const liste = []
  let premiereCase = 0
  abaque.groupes.forEach((groupe, g) => {
    groupe.colonnes.forEach((colonne) => {
      const index = liste.length
      liste.push({
        ...colonne,
        id: `${abaque.id}-${index}`,
        index,
        groupe: g,
        premiereCase,
        derniereCase: premiereCase + abaque.sub - 1,
      })
      premiereCase += abaque.sub
    })
  })
  return liste
}

export function nombreDeCases(abaque) {
  return colonnesDe(abaque).length * abaque.sub
}

export function colonneRef(abaque) {
  return colonnesDe(abaque).find((c) => c.ref) || colonnesDe(abaque)[0]
}

// Couleur d'une colonne selon le mode : 'feuille' | 'arc' | 'aucune'
// (null = pas de couleur : fond blanc)
export function couleurColonne(abaque, colonne, mode) {
  if (mode === 'aucune') return null
  const groupe = abaque.groupes[colonne.groupe]
  if (abaque.groupesVisibles) {
    // Les nombres : la couleur est celle de la classe
    if (mode === 'arc' || colonne.ref) return groupe.couleur
    return null
  }
  if (mode === 'arc') {
    const total = colonnesDe(abaque).length
    const teinte = (abaque.teinte + colonne.index * (200 / Math.max(total - 1, 1))) % 360
    return `hsl(${Math.round(teinte)} ${colonne.ref ? 80 : 70}% ${colonne.ref ? 80 : 88}%)`
  }
  return colonne.ref ? abaque.couleur : null
}

export function couleurGroupe(abaque, groupe, mode) {
  if (mode === 'aucune') return null
  return groupe.couleur || abaque.couleur
}
