// Banc d'essai OCR : mesures de qualité
export const normaliser = (t) =>
  (t || '')
    // lignes à compléter : seule leur présence compte, pas le nombre de traits ou de points
    .replace(/_{3,}/g, ' ‗ ')
    .replace(/(?:[.…]\s?){4,}|…{2,}/g, ' …… ')
    .replace(/^\s*(?:\^\^|>>)\s+/gm, '')
    .replace(/^\s*#+\s+/gm, '')
    .replace(/^\s*[•·◦]\s*/gm, '')
    .replace(/\*\*|__/g, '')
    .replace(/[’`]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()

export function distance(a, b) {
  const n = a.length
  const m = b.length
  let prec = new Uint32Array(m + 1).map((_, j) => j)
  let cour = new Uint32Array(m + 1)
  for (let i = 1; i <= n; i++) {
    cour[0] = i
    const ca = a.charCodeAt(i - 1)
    for (let j = 1; j <= m; j++) {
      const c = ca === b.charCodeAt(j - 1) ? 0 : 1
      cour[j] = Math.min(prec[j] + 1, cour[j - 1] + 1, prec[j - 1] + c)
    }
    ;[prec, cour] = [cour, prec]
  }
  return prec[m]
}

/** verite : { blocs: [{ lignes: [{ texte }] }], parasites: [...] } ; sortie : texte de l'appli */
export function mesurer(verite, sortie) {
  const attendu = normaliser(verite.blocs.flatMap((b) => b.lignes.map((l) => l.texte)).join(' '))
  const obtenu = normaliser(sortie)
  const cer = distance(attendu, obtenu) / attendu.length
  // lignes retrouvées à l'identique (mêmes mots sur la même ligne)
  const lignesSortie = new Set(sortie.split('\n').map(normaliser).filter(Boolean))
  const lignesAttendues = verite.blocs.flatMap((b) => b.lignes.map((l) => normaliser(l.texte)))
  const identiques = lignesAttendues.filter((l) => lignesSortie.has(l)).length / lignesAttendues.length
  // parasites restants : une ligne de la sortie qui est (presque) un parasite
  const parasites = verite.parasites.flatMap((p) => p.lignes.map((l) => normaliser(l.texte)))
  const restants = parasites.filter((p) => [...lignesSortie].some((l) => l === p || (p.length > 4 && l.includes(p)) || l.split(' ').some((m) => m === p && /^\d+$/.test(p)))).length
  // mots retrouvés (sans tenir compte de l'ordre) : rappel et précision
  const sac = (t) => {
    const m = new Map()
    for (const w of t.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []) m.set(w, (m.get(w) || 0) + 1)
    return m
  }
  const A = sac(attendu)
  const O = sac(obtenu)
  let communs = 0
  let nA = 0
  let nO = 0
  for (const [w, n] of A) {
    nA += n
    communs += Math.min(n, O.get(w) || 0)
  }
  for (const n of O.values()) nO += n
  const rappel = communs / (nA || 1)
  const precision = communs / (nO || 1)
  const mots = (2 * rappel * precision) / (rappel + precision || 1)
  return { cer, mots, rappel, precision, identiques, parasitesRestants: restants, parasitesTotal: parasites.length }
}
