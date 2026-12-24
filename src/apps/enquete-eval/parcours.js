// =============================================================
//  ENQUÊTE ÉVAL : le « voyage » de l'élève (habillage ludique du questionnaire).
//  Aucune dépendance, testable seul.
//
//  RÈGLES pour ne pas fausser l'enquête :
//   • les questions, leur texte et leur ordre ne changent pas : on les découpe seulement en étapes ;
//   • les étapes portent des noms de lieux, jamais le thème des questions (pas d'amorçage) ;
//   • les récompenses ne dépendent NI des réponses NI de la vitesse (passer une question compte pareil) ;
//   • les pauses sont neutres : pas de respiration, pas de message sur le stress (ce sont des choses mesurées).
// =============================================================
import { MAX_ETAPES, QUESTIONS_PAR_ETAPE } from './reglages.js'

export const LIEUX = [
  { nom: 'La plage', emoji: '🏖️', fond: ['#e0f7fa', '#fff3d6'], decor: ['🌴', '⛱️', '🦀'], souvenir: ['🐚', 'un coquillage'] },
  { nom: 'La forêt', emoji: '🌲', fond: ['#eef9ee', '#d8f0d3'], decor: ['🌲', '🦔', '🌳'], souvenir: ['🍄', 'un champignon'] },
  { nom: 'La rivière', emoji: '🛶', fond: ['#eaf8ff', '#cdeefb'], decor: ['🌾', '🛶', '🦆'], souvenir: ['🪶', 'une plume'] },
  { nom: 'Le désert', emoji: '🏜️', fond: ['#fff8e6', '#fde4bd'], decor: ['🌵', '🐪', '🌵'], souvenir: ['🏺', 'un vase ancien'] },
  { nom: 'La montagne', emoji: '🏔️', fond: ['#eff5fb', '#d9e6f2'], decor: ['🏔️', '🐐', '⛺'], souvenir: ['💎', 'un cristal'] },
  { nom: 'Le volcan', emoji: '🌋', fond: ['#fff3ee', '#fbd8ca'], decor: ['🌋', '🦎', '🌴'], souvenir: ['🪨', 'une pierre de lave'] },
  { nom: 'Les nuages', emoji: '☁️', fond: ['#eef6ff', '#ffffff'], decor: ['☁️', '🎈', '☁️'], souvenir: ['🪁', 'un cerf-volant'] },
  { nom: 'Les étoiles', emoji: '🌟', fond: ['#f0edff', '#dcd6fb'], decor: ['🪐', '🚀', '🌙'], souvenir: ['🌟', 'une étoile'] },
]

export const COMPAGNONS = [
  ['🦊', 'Renard'], ['🐼', 'Panda'], ['🐸', 'Grenouille'], ['🦄', 'Licorne'],
  ['🐙', 'Pieuvre'], ['🦖', 'Dino'], ['🐧', 'Pingouin'], ['🤖', 'Robot'],
]

// Découpe `total` questions en étapes de tailles presque égales : [{ debut, taille, lieu… }]
// Le voyage finit toujours dans les étoiles, quel que soit le nombre d'étapes.
export function decouper(total) {
  if (!total) return []
  const n = Math.min(MAX_ETAPES, LIEUX.length, total, Math.max(1, Math.round(total / QUESTIONS_PAR_ETAPE)))
  let debut = 0
  return Array.from({ length: n }, (_, k) => {
    const taille = Math.floor(total / n) + (k < total % n ? 1 : 0)
    const lieu = LIEUX[n === 1 ? LIEUX.length - 1 : Math.round((k * (LIEUX.length - 1)) / (n - 1))]
    const etape = { ...lieu, debut, taille }
    debut += taille
    return etape
  })
}

// Numéro de l'étape qui contient la question i
export function etapeDe(etapes, i) {
  return Math.max(0, etapes.findIndex((e) => i < e.debut + e.taille))
}

export const estFinEtape = (etapes, i) => etapes.some((e) => e.debut + e.taille - 1 === i)

export function melanger(liste, hasard = Math.random) {
  const l = [...liste]
  for (let i = l.length - 1; i > 0; i -= 1) {
    const j = Math.floor(hasard() * (i + 1))
    ;[l[i], l[j]] = [l[j], l[i]]
  }
  return l
}
