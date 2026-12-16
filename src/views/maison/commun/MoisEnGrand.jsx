import { useEffect, useRef, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { Fenetre } from './Fenetre.jsx'
import { dateLisible, euro, euroRond } from './format.js'

// =============================================================
//  « Mois par mois » en grand (Dépenses, Revenus, Balance).
//  S'ouvre en touchant le titre de la carte « Mois par mois ».
//   - grand graphique (le mois touché est relié au tableau) ;
//   - chiffres clés de l'année ;
//   - tableau des 12 mois : touche un mois pour voir chaque paiement /
//     versement de ce mois-là.
//
//  graphique : ({ choix, onChoisir }) => élément (Barres / BarresDuo pilotés)
//  resume    : [{ label, valeur, detail?, ton? }]
//  colonnes  : [{ id, nom, couleur?, signe? }]   signe = montant en vert (+) / rouge (−)
//  mois      : [{ cle, label, prevu, valeurs: { [id]: nombre }, elements: [{ cle, date, nom, sous?, montant, prevu?, couleur? }] }]
//  pied      : { [id]: nombre } (ligne « Total »)
// =============================================================

export const Signe = ({ v, className = '' }) => (
  <span className={`tabular-nums ${v > 0.005 ? 'text-green-700' : v < -0.005 ? 'text-red-600' : 'text-slate-500'} ${className}`}>
    {v > 0.005 ? '+' : v < -0.005 ? '−' : ''}{euroRond(Math.abs(v))}
  </span>
)

export function MoisEnGrand({ ouvert, onFermer, titre, sousTitre, entete, graphique, resume = [], colonnes, mois, pied, aide }) {
  const [choix, setChoix] = useState(null)
  const lignes = useRef({})
  // à l'ouverture (ou au changement d'année) : rien de sélectionné
  const cleAnnee = mois[0]?.cle?.slice(0, 4)
  useEffect(() => setChoix(null), [ouvert, cleAnnee])
  // un mois touché sur le graphique : on fait défiler le tableau jusqu'à lui
  const choisirDepuisGraphique = (c) => {
    setChoix(c)
    if (c) setTimeout(() => lignes.current[c]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50)
  }
  const cellule = (col, v) => (col.signe ? <Signe v={v} className="font-semibold" /> : <span className="tabular-nums">{euroRond(v)}</span>)

  return (
    <Fenetre ouvert={ouvert} onFermer={onFermer} titre={titre} sousTitre={sousTitre} large titreClasse="" entete={entete}>
      <div className="space-y-5">
        {/* sur téléphone : le graphique garde une taille lisible et défile de côté */}
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50/50 p-3 sm:p-4">
          <div className="min-w-[600px]">{graphique({ choix, onChoisir: choisirDepuisGraphique })}</div>
        </div>

        {resume.length > 0 && (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {resume.map((r) => (
              <div key={r.label} className="rounded-lg border border-slate-200 bg-white px-3 py-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{r.label}</p>
                <p className={`mt-0.5 text-lg font-semibold tabular-nums ${r.ton || 'text-slate-900'}`}>{r.valeur}</p>
                {r.detail && <p className="text-xs text-slate-400">{r.detail}</p>}
              </div>
            ))}
          </div>
        )}

        <section className="overflow-hidden rounded-lg border border-slate-200">
          <header className="border-b border-slate-200 bg-slate-50 px-4 py-2.5">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">Détail mois par mois</h3>
            <p className="mt-0.5 text-xs text-slate-500">{aide || 'Touche un mois pour voir chaque montant. En gris : à venir.'}</p>
          </header>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[28rem] text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-2 text-left font-semibold">Mois</th>
                  {colonnes.map((c) => (
                    <th key={c.id} className="px-2 py-2 text-right font-semibold last:pr-4">
                      <span className="inline-flex items-center gap-1">{c.couleur && <span className="h-2 w-2 rounded-sm" style={{ background: c.couleur }} />}{c.nom}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {mois.map((m) => {
                  const ouvertM = choix === m.cle
                  return [
                    <tr
                      key={m.cle} ref={(el) => { lignes.current[m.cle] = el }}
                      onClick={() => setChoix(ouvertM ? null : m.cle)}
                      className={`cursor-pointer border-b border-slate-100 hover:bg-slate-50 ${ouvertM ? 'bg-blue-50/60' : ''} ${m.prevu ? 'text-slate-400' : 'text-slate-800'}`}
                    >
                      <td className="px-4 py-2">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <ChevronRight size={14} className={`text-slate-400 transition-transform ${ouvertM ? 'rotate-90' : ''}`} />
                          {m.label}
                          {m.prevu && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-500">à venir</span>}
                        </span>
                      </td>
                      {colonnes.map((c) => <td key={c.id} className="px-2 py-2 text-right last:pr-4">{cellule(c, m.valeurs[c.id] || 0)}</td>)}
                    </tr>,
                    ouvertM && (
                      <tr key={`${m.cle}-detail`} className="border-b border-slate-200 bg-blue-50/30">
                        <td colSpan={colonnes.length + 1} className="px-4 py-2">
                          {m.elements.length ? (
                            <ul className="divide-y divide-slate-100">
                              {m.elements.map((e) => (
                                <li key={e.cle} className={`flex items-center gap-3 py-1.5 ${e.prevu ? 'opacity-60' : ''}`}>
                                  {e.couleur && <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: e.couleur }} />}
                                  <span className="min-w-0 flex-1">
                                    <span className="block truncate text-sm text-slate-800">{e.nom}</span>
                                    <span className="block text-xs text-slate-500">{dateLisible(e.date)}{e.sous ? ` · ${e.sous}` : ''}{e.prevu ? ' · à venir' : ''}</span>
                                  </span>
                                  <span className={`shrink-0 text-sm font-semibold tabular-nums ${e.montant < 0 ? 'text-red-600' : e.signe ? 'text-green-700' : 'text-slate-800'}`}>
                                    {e.signe ? (e.montant < 0 ? '− ' : '+ ') : ''}{euro(Math.abs(e.montant))}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          ) : <p className="py-1 text-sm text-slate-500">Rien ce mois-là.</p>}
                        </td>
                      </tr>
                    ),
                  ]
                })}
              </tbody>
              {pied && (
                <tfoot>
                  <tr className="bg-slate-900 text-white">
                    <td className="px-4 py-2 font-semibold">Total</td>
                    {colonnes.map((c) => (
                      <td key={c.id} className="px-2 py-2 text-right font-semibold tabular-nums last:pr-4">
                        {pied[c.id] == null ? '' : c.signe ? `${pied[c.id] > 0.005 ? '+' : pied[c.id] < -0.005 ? '−' : ''}${euroRond(Math.abs(pied[c.id]))}` : euroRond(pied[c.id])}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </section>
      </div>
    </Fenetre>
  )
}

// Chiffres clés d'une série de 12 mois : mois le plus haut / le plus bas
export function extremes(mois, cle) {
  const avec = mois.filter((m) => (m.valeurs[cle] || 0) !== 0)
  if (!avec.length) return { haut: null, bas: null }
  const tri = [...avec].sort((a, b) => b.valeurs[cle] - a.valeurs[cle])
  return { haut: tri[0], bas: tri[tri.length - 1] }
}
