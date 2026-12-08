// =============================================================
//  ABAQUES : calculs sur les nombres posés dans un abaque
//  (aucune dépendance : fichier transposable tel quel)
//
//  Un abaque est une suite de « cases » (une case = un chiffre).
//  Les cases sont numérotées de gauche à droite : 0, 1, 2…
//  La virgule se place toujours à droite d'une case.
// =============================================================

const ESPACE = ' ' // espace insécable : « 12 345 »

// « 2 345,67 » ou « 2345.67 » → { entier: '2345', decimal: '67' } (null si ce n'est pas un nombre)
export function analyserNombre(texte) {
  const propre = String(texte ?? '').replace(/[\s  ]/g, '').replace('.', ',')
  if (!/^\d*(,\d*)?$/.test(propre) || !/\d/.test(propre)) return null
  const [entier = '', decimal = ''] = propre.split(',')
  return { entier: entier.replace(/^0+(?=\d)/, '') || '0', decimal }
}

// Pose un nombre dans l'abaque : son chiffre des unités va dans la case `caseUnites`.
// Rend { cases, depasse } — `cases[k]` = chiffre (nombre) ou null ; `depasse` = true si
// des chiffres ne tiennent pas dans l'abaque (ils sont alors perdus), erreur = true si ce n'est pas un nombre.
export function placerNombre(texte, caseUnites, total) {
  const cases = Array(total).fill(null)
  const nombre = analyserNombre(texte)
  if (!nombre) return { cases, depasse: false, erreur: true }
  let depasse = false
  const poser = (position, chiffre) => {
    if (position < 0 || position >= total) depasse = true
    else cases[position] = Number(chiffre)
  }
  const { entier, decimal } = nombre
  for (let i = 0; i < entier.length; i += 1) poser(caseUnites - (entier.length - 1 - i), entier[i])
  for (let j = 0; j < decimal.length; j += 1) poser(caseUnites + 1 + j, decimal[j])
  return { cases, depasse, erreur: false }
}

export function grouperMilliers(entier) {
  return entier.replace(/\B(?=(\d{3})+(?!\d))/g, ESPACE)
}

// Lit le nombre écrit dans les cases, avec la virgule à droite de la case `caseVirgule`.
// Les cases vides à l'intérieur du nombre comptent pour des zéros.
// Rend { entier, decimal, texte } ou null si l'abaque est vide.
export function lireNombre(cases, caseVirgule) {
  let premiere = -1
  let derniere = -1
  cases.forEach((chiffre, k) => {
    if (chiffre === null || chiffre === undefined) return
    if (premiere === -1) premiere = k
    derniere = k
  })
  if (premiere === -1) return null

  const chiffreDe = (k) => String(cases[k] ?? 0)
  let entier = ''
  for (let k = premiere; k <= caseVirgule; k += 1) entier += chiffreDe(k)
  entier = entier.replace(/^0+(?=\d)/, '') || '0'

  let decimal = ''
  for (let k = Math.max(premiere, caseVirgule + 1); k <= derniere; k += 1) decimal += chiffreDe(k)
  // Les zéros des cases à gauche de la première case remplie, juste après la virgule, comptent aussi
  if (premiere > caseVirgule + 1) decimal = '0'.repeat(premiere - caseVirgule - 1) + decimal
  decimal = decimal.replace(/0+$/, '')

  return { entier, decimal, texte: grouperMilliers(entier) + (decimal ? `,${decimal}` : '') }
}
