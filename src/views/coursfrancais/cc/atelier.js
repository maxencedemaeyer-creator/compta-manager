import { preparerAtelier } from './logique.js'

// =============================================================
//  Volet « Atelier » : des phrases dont on déplace / retire / ajoute les CC.
//  noyau : la phrase SANS CC, en minuscules (sauf noms propres) ; « / » marque
//          l'endroit (entre le sujet et le verbe) où un CC court peut se glisser.
//  fin   : la ponctuation finale.
//  ccs   : les CC disponibles. Les deux premiers sont dans la phrase au départ
//          (sauf si actif: false). long: true = CC long (début ou fin seulement),
//          fin: true = se place uniquement à la fin de la phrase.
// =============================================================
const DEFS = [
  {
    noyau: 'le chat / dort',
    fin: '.',
    ccs: [
      { texte: 'dans le canapé', cat: 'lieu' },
      { texte: 'toute la journée', cat: 'temps' },
      { texte: 'sans faire de bruit', cat: 'maniere' },
      { texte: 'parce qu’il est fatigué', cat: 'cause', long: true, actif: false },
    ],
  },
  {
    noyau: 'la cuisinière / prépare le dîner',
    fin: '.',
    ccs: [
      { texte: 'dans la cuisine', cat: 'lieu' },
      { texte: 'ce soir', cat: 'temps' },
      { texte: 'avec soin', cat: 'maniere' },
      { texte: 'pour fêter l’anniversaire du colonel', cat: 'but', long: true, actif: false },
    ],
  },
  {
    noyau: 'le détective / examine la serrure',
    fin: '.',
    ccs: [
      { texte: 'avec une loupe', cat: 'maniere' },
      { texte: 'au milieu de la nuit', cat: 'temps' },
      { texte: 'dans le couloir', cat: 'lieu' },
      { texte: 'bien qu’il soit fatigué', cat: 'opposition', long: true, actif: false },
    ],
  },
  {
    noyau: 'les invités / dînent',
    fin: '.',
    ccs: [
      { texte: 'dans la salle à manger', cat: 'lieu' },
      { texte: 'à huit heures', cat: 'temps' },
      { texte: 'malgré la tempête', cat: 'opposition', actif: false },
      { texte: 'dans la bonne humeur', cat: 'maniere', actif: false },
    ],
  },
  {
    noyau: 'le jardinier / arrose les roses',
    fin: '.',
    ccs: [
      { texte: 'chaque matin', cat: 'temps' },
      { texte: 'derrière la serre', cat: 'lieu' },
      { texte: 'afin qu’elles fleurissent', cat: 'but', long: true },
      { texte: 'malgré la chaleur', cat: 'opposition', actif: false },
    ],
  },
  {
    noyau: 'nous resterons au manoir',
    fin: '.',
    ccs: [
      { texte: 's’il pleut demain', cat: 'condition', long: true },
      { texte: 'à cause de la tempête', cat: 'cause', long: true },
      { texte: 'pendant les vacances', cat: 'temps', long: true, actif: false },
    ],
  },
  {
    noyau: 'le voleur / ouvre le coffre',
    fin: '.',
    ccs: [
      { texte: 'sans faire de bruit', cat: 'maniere' },
      { texte: 'pendant la nuit', cat: 'temps' },
      { texte: 'afin de ne pas être vu', cat: 'but', long: true, actif: false },
      { texte: 'bien qu’il ait peur', cat: 'opposition', long: true, actif: false },
    ],
  },
  {
    noyau: 'le colonel / est parti',
    fin: '.',
    ccs: [
      { texte: 'hier soir', cat: 'temps' },
      { texte: 'en colère', cat: 'maniere' },
      { texte: 'à cause du bruit', cat: 'cause', actif: false },
      { texte: 'pour prendre l’air', cat: 'but', actif: false },
    ],
  },
  {
    noyau: 'le vent / a soufflé',
    fin: '.',
    ccs: [
      { texte: 'cette nuit', cat: 'temps' },
      { texte: 'sur le toit du manoir', cat: 'lieu' },
      { texte: 'avec violence', cat: 'maniere', actif: false },
      { texte: 'si bien que les volets ont claqué', cat: 'consequence', fin: true, actif: false },
    ],
  },
  {
    noyau: 'les enfants / jouent',
    fin: '.',
    ccs: [
      { texte: 'dans la cour', cat: 'lieu' },
      { texte: 'pendant la récréation', cat: 'temps' },
      { texte: 'en riant', cat: 'maniere', actif: false },
      { texte: 'même s’il pleut', cat: 'opposition', long: true, actif: false },
    ],
  },
  {
    noyau: 'l’inspectrice / interroge les témoins',
    fin: '.',
    ccs: [
      { texte: 'dans le bureau', cat: 'lieu' },
      { texte: 'demain matin', cat: 'temps' },
      { texte: 'pour découvrir la vérité', cat: 'but', long: true },
      { texte: 'avec calme', cat: 'maniere', actif: false },
    ],
  },
  {
    noyau: 'je / dors',
    fin: '.',
    ccs: [
      { texte: 'dans le canapé', cat: 'lieu' },
      { texte: 'tous les dimanches', cat: 'temps', actif: false },
      { texte: 'paisiblement', cat: 'maniere', actif: false },
    ],
  },
]

export const PHRASES_ATELIER = DEFS.map((d, n) => ({ id: `a${n}`, ...preparerAtelier(d) }))
