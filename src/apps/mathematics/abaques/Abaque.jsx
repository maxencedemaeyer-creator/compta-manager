import { useState } from 'react'
import { colonnesDe, couleurColonne, couleurGroupe } from './donnees.js'
import Lunette from './Lunette.jsx'
import './abaques.css'

// =============================================================
//  UN ABAQUE (le tableau à projeter)
//
//  - reglages  : ce qui est affiché (voir reglages.js)
//  - revele    : Set des cellules masquées révélées une à une
//  - onRevele  : (clé) => void, quand on touche une cellule masquée
//  - etat      : le nombre posé { cases, virgule } ou null
//  - onColonne : (colonne) => void, quand on touche une colonne visible
//                (déplace la virgule du nombre posé)
//  (l'abaque remplit toute la hauteur que lui laisse la page)
//  - lunette   : { pos, depart } (colonnes) si la lunette de conversion est affichée, sinon null
//  - onLunette : (index de colonne) => void · onAncrer : () => void (nouveau point de départ)
// =============================================================
export default function Abaque({ abaque, reglages, revele, onRevele, etat, onColonne, lunette = null, onLunette, onAncrer, virgule = null, actif, onActif }) {
  const colonnes = colonnesDe(abaque)
  // Colonne où se trouve la lunette en ce moment (suit son voyage) : son symbole et son nom sont encadrés en rouge
  const [vueLunette, setVueLunette] = useState(null)
  const cadre = lunette ? vueLunette ?? lunette.pos : null
  const n = colonnes.length
  const total = n * abaque.sub
  const mode = reglages.couleurs

  const style = {
    '--ab-fs': `min(${(22 / n).toFixed(2)}vw, 4vh)`, // symboles : lisibles mais compacts
    '--ab-fs-chiffre': `min(${(54 / n).toFixed(2)}vw, 12vh)`, // chiffres écrits dans les cases
    '--ab-fs-nom': `max(10px, min(${(abaque.sub > 1 ? 1.25 : 1.5).toFixed(2)}vw, ${(15 / n).toFixed(2)}vw))`,
    '--ab-lens': lunette ? '4.8vh' : '0px',
  }

  // Une cellule d'en-tête est-elle lisible ? ('symboles' / 'noms')
  const cle = (ligne, colonne) => `${abaque.id}:${ligne}:${colonne.index}`
  const lisible = (ligne, colonne) => {
    const regle = reglages[ligne]
    return regle === 'tout' || (regle === 'ref' && colonne.ref) || revele.has(cle(ligne, colonne))
  }
  const toucher = (ligne, colonne) => {
    if (lisible(ligne, colonne)) onColonne?.(colonne)
    else onRevele(cle(ligne, colonne))
  }

  const fond = (couleur) => (couleur ? { background: couleur } : undefined)
  const fondCorps = (couleur) => (couleur ? { background: `color-mix(in srgb, ${couleur} 38%, white)` } : undefined)
  const possedeEquiv = colonnes.some((c) => c.equiv)

  return (
    <div className={`ab ${actif ? 'ab-actif' : ''}`} style={style} onPointerDown={onActif}>
      <table className="ab-table">
        <tbody>
          <tr>
            <th
              colSpan={total}
              className={`ab-titre ${reglages.titre ? '' : 'ab-masque'}`}
              style={mode === 'aucune' ? undefined : { background: abaque.couleur }}
            >
              {abaque.titre}
            </th>
          </tr>

          {abaque.groupesVisibles && (
            <tr>
              {abaque.groupes.map((groupe) => (
                <th
                  key={groupe.id}
                  colSpan={groupe.colonnes.length * abaque.sub}
                  className={`ab-groupe ${reglages.classes ? '' : 'ab-masque'}`}
                  style={fond(couleurGroupe(abaque, groupe, mode))}
                >
                  {groupe.titre}
                </th>
              ))}
            </tr>
          )}

          <tr>
            {colonnes.map((c) => (
              <th
                key={c.id}
                colSpan={abaque.sub}
                className={`ab-symbole ${cadre === c.index ? 'ab-cadre-haut' : ''} ${c.rare ? 'ab-rare' : ''} ${lisible('symboles', c) ? 'ab-clic' : 'ab-masque'}`}
                style={fond(couleurColonne(abaque, c, mode))}
                onClick={() => toucher('symboles', c)}
              >
                {c.symbole}
              </th>
            ))}
          </tr>

          <tr>
            {colonnes.map((c) => (
              <td
                key={c.id}
                colSpan={abaque.sub}
                className={`ab-nom ${cadre === c.index ? 'ab-cadre-bas' : ''} ${c.rare ? 'ab-rare' : ''} ${lisible('noms', c) ? 'ab-clic' : 'ab-masque'}`}
                style={fond(couleurColonne(abaque, c, mode))}
                onClick={() => toucher('noms', c)}
              >
                {c.nom}
              </td>
            ))}
          </tr>

          {reglages.equiv && possedeEquiv && (
            <tr>
              {colonnes.flatMap((c) =>
                Array.from({ length: abaque.sub }, (_, s) => (
                  <td key={`${c.id}-${s}`} className="ab-equiv">
                    {c.equiv?.[s] || ''}
                  </td>
                )),
              )}
            </tr>
          )}

          {reglages.corps && (
            <tr>
              {colonnes.flatMap((c) =>
                Array.from({ length: abaque.sub }, (_, s) => {
                  const k = c.premiereCase + s
                  const dernier = s === abaque.sub - 1
                  const chiffre = etat?.cases?.[k]
                  const aVirgule = !lunette && etat && virgule === c.index && dernier
                  return (
                    <td
                      key={`${c.id}-${s}`}
                      className={`ab-corps ${dernier ? '' : 'ab-sous'} ${aVirgule ? 'ab-virgule' : ''} ${etat || (lunette && abaque.id !== 'nombres') ? 'ab-clic' : ''}`}
                      style={fondCorps(couleurColonne(abaque, c, mode))}
                      onClick={() => (etat || lunette) && !(lunette && abaque.id === 'nombres') && onColonne?.(c)}
                    >
                      {chiffre !== null && chiffre !== undefined && (
                        <span key={`${etat.version}-${chiffre}`} className="ab-chiffre">
                          {chiffre}
                        </span>
                      )}
                    </td>
                  )
                }),
              )}
            </tr>
          )}
        </tbody>
      </table>

      {lunette && (
        <Lunette
          colonnes={colonnes}
          sub={abaque.sub}
          pos={lunette.pos}
          depart={lunette.depart}
          onMove={onLunette}
          onAncrer={onAncrer}
          onVue={setVueLunette}
          fixe={abaque.id === 'nombres'}
        />
      )}
    </div>
  )
}
