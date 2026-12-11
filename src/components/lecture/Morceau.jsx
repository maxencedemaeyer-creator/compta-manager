// =============================================================
//  Appli « Lis-moi » : un morceau du texte (mot, ou espace / ponctuation)
//  Utilisé par TexteLisible.jsx (texte adapté) et Feuille.jsx (comme la feuille).
// =============================================================
import { COULEUR_PAR_ID } from '../../utils/phonemes.js'

// Contenu d'un mot : ses lettres, avec les sons en couleur s'il y en a
export function lettresDuMot(texte, segments) {
  if (!segments) return texte
  const sortie = []
  let i = 0
  segments.forEach(([d, n, id], k) => {
    if (d > i) sortie.push(texte.slice(i, d))
    sortie.push(
      <span key={k} className="son" style={{ color: COULEUR_PAR_ID[id] }}>
        {texte.slice(d, d + n)}
      </span>
    )
    i = d + n
  })
  if (i < texte.length) sortie.push(texte.slice(i))
  return sortie
}

// Classes du style d'un morceau (gras 1, italique 2, souligné 4)
export const classesStyle = (st) => (st ? `${st & 1 ? 'st-g ' : ''}${st & 2 ? 'st-i ' : ''}${st & 4 ? 'st-s' : ''}` : '')

// Un morceau du texte (mot ou espace/ponctuation)
export function Morceau({ m, k, morceaux, dansSel, debutSel, finSel, douteux, sonsMots, cache, affiche, simple }) {
  const style = simple ? '' : classesStyle(m.style)
  if (!m.mot) {
    const lie = dansSel(morceaux[k - 1]) && dansSel(morceaux[k + 1])
    // « \u2028 » (retour à la ligne de la feuille) : une espace dans le texte adapté
    const texte = (affiche ?? m.affiche ?? m.texte).replace(/\u2028/g, ' ')
    if (cache || !texte) return null
    const cls = `${lie ? 'sel ' : ''}${style}`.trim()
    return (
      <span data-d={m.debut} className={cls || undefined}>
        {texte}
      </span>
    )
  }
  const dedans = dansSel(m)
  const bord = dedans && (m.index === debutSel || m.index === finSel)
  return (
    <span
      data-i={m.index}
      data-d={m.debut}
      className={`mot cursor-pointer rounded-[0.3em] transition-colors duration-150 ${dedans ? (bord ? 'sel sel-bord' : 'sel') : ''} ${style} ${
        douteux.has(m.texte) ? 'douteux' : ''
      }`}
    >
      {lettresDuMot(m.texte, sonsMots?.get(m.index))}
    </span>
  )
}
