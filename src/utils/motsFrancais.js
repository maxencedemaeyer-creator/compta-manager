// =============================================================
//  Appli « Lis-moi » : dictionnaire français complet (≈ 335 000 formes)
//  Sert à corriger la lecture des photos. (public/lecture/sons.txt ne contient que les
//  mots à prononciation particulière : « livre » ou « cadre » n'y sont pas.)
//  Le fichier est fabriqué au build par scripts/lecture/modeles-ocr.mjs (motsFrancais).
//  Gardé comme un seul long texte trié, fouillé par dichotomie : ≈ 7 Mo de mémoire au lieu
//  de plus de 20 pour un Set.
// =============================================================
import { texteDuLecteur } from './ocrPaddle.js'

/** texte : mots triés, un par ligne → { has(mot) } */
export function dictionnaire(texte) {
  return {
    has(mot) {
      let a = 0
      let b = texte.length
      while (a < b) {
        const m = (a + b) >> 1
        const debut = texte.lastIndexOf('\n', m - 1) + 1
        const fin = texte.indexOf('\n', m)
        // (m peut tomber sur le retour à la ligne : le mot qui finit là)
        const t = texte.slice(debut, fin < 0 ? texte.length : fin)
        if (t === mot) return true
        if (t < mot) a = (fin < 0 ? texte.length : fin) + 1
        else b = debut
      }
      return false
    },
  }
}

let promesse = null
export function chargerMotsFrancais() {
  promesse ??= texteDuLecteur('mots.txt').then(dictionnaire)
  promesse.catch(() => (promesse = null))
  return promesse
}
