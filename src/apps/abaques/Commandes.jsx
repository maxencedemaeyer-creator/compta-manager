import { useState } from 'react'
import { Eraser, RotateCcw, Check } from 'lucide-react'
import { colonnesDe, colonneRef } from './donnees.js'

// =============================================================
//  ABAQUES : le panneau de commandes (afficher / masquer / couleurs / poser un nombre)
// =============================================================

function Groupe({ titre, children }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500 mb-2">{titre}</p>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  )
}

function Interrupteur({ actif, onChange, children }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={actif}
      onClick={() => onChange(!actif)}
      className={`flex items-center gap-2 pl-2 pr-3.5 h-11 rounded-full border text-sm font-bold transition active:scale-95 ${
        actif ? 'bg-violet-600 border-violet-600 text-white' : 'bg-white border-slate-300 text-slate-500'
      }`}
    >
      <span className={`w-6 h-6 rounded-full flex items-center justify-center ${actif ? 'bg-white/25' : 'bg-slate-100'}`}>
        {actif && <Check size={15} />}
      </span>
      {children}
    </button>
  )
}

function Choix({ valeurs, valeur, onChange }) {
  return (
    <div className="inline-flex rounded-full bg-slate-100 p-1">
      {valeurs.map(([id, nom]) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          className={`h-9 px-4 rounded-full text-sm font-bold transition active:scale-95 ${
            valeur === id ? 'bg-white shadow text-violet-700' : 'text-slate-500'
          }`}
        >
          {nom}
        </button>
      ))}
    </div>
  )
}

const LIGNES = [
  ['tout', 'Tout'],
  ['ref', 'Unité seule'],
  ['rien', 'Masqué'],
]

export default function Commandes({
  page,
  abaques,
  reglages,
  changer,
  reinitialiser,
  actif,
  onActif,
  etat,
  onPoser,
  onEffacer,
  onToutCacher,
}) {
  const [texte, setTexte] = useState('')
  const [uniteChoisie, setUniteChoisie] = useState({}) // par abaque : index de la colonne des unités
  const colonnes = colonnesDe(actif)
  const unite = uniteChoisie[actif.id] ?? colonneRef(actif).index
  const aDesEquiv = abaques.some((a) => colonnesDe(a).some((c) => c.equiv))

  const poser = (e) => {
    e.preventDefault()
    onPoser(texte, unite)
  }

  const basculerGrandeur = (id) => {
    const present = reglages.grandeurs.includes(id)
    if (present && reglages.grandeurs.length === 1) return // au moins un abaque
    // On garde toujours l'ordre masses, longueurs, capacités
    changer({ grandeurs: page.abaques.filter((g) => (g === id ? !present : reglages.grandeurs.includes(g))) })
  }

  return (
    <div className="bg-white border-b border-slate-200 px-6 py-5 grid gap-x-10 gap-y-5 md:grid-cols-2 xl:grid-cols-3">
      <Groupe titre="Afficher">
        <Interrupteur actif={reglages.titre} onChange={(v) => changer({ titre: v })}>Titre</Interrupteur>
        {abaques.some((a) => a.groupesVisibles) && (
          <Interrupteur actif={reglages.classes} onChange={(v) => changer({ classes: v })}>Classes</Interrupteur>
        )}
        <Interrupteur actif={reglages.lunette} onChange={(v) => changer({ lunette: v })}>Lunette de conversion</Interrupteur>
        <Interrupteur actif={reglages.corps} onChange={(v) => changer({ corps: v })}>Cases</Interrupteur>
        {aDesEquiv && (
          <Interrupteur actif={reglages.equiv} onChange={(v) => changer({ equiv: v })}>Autres unités</Interrupteur>
        )}
      </Groupe>

      <Groupe titre="Symboles des colonnes">
        <Choix valeurs={LIGNES} valeur={reglages.symboles} onChange={(v) => changer({ symboles: v })} />
      </Groupe>

      <Groupe titre="Noms des colonnes">
        <Choix valeurs={LIGNES} valeur={reglages.noms} onChange={(v) => changer({ noms: v })} />
        {(reglages.symboles !== 'tout' || reglages.noms !== 'tout') && (
          <button
            type="button"
            onClick={onToutCacher}
            className="flex items-center gap-1.5 h-9 px-3 rounded-full border border-slate-300 text-sm font-bold text-slate-600 active:scale-95"
          >
            <RotateCcw size={15} /> Re-masquer
          </button>
        )}
      </Groupe>

      <Groupe titre="Couleurs">
        <Choix
          valeurs={[['feuille', 'Comme la feuille'], ['arc', 'Toutes les colonnes'], ['aucune', 'Sans']]}
          valeur={reglages.couleurs}
          onChange={(v) => changer({ couleurs: v })}
        />
      </Groupe>

      {page.id === 'grandeurs' && (
        <Groupe titre="Grandeurs affichées">
          {page.abaques.map((id) => (
            <Interrupteur key={id} actif={reglages.grandeurs.includes(id)} onChange={() => basculerGrandeur(id)}>
              {{ masses: 'Masses', longueurs: 'Longueurs', capacites: 'Capacités' }[id]}
            </Interrupteur>
          ))}
        </Groupe>
      )}

      <div className="md:col-span-2 xl:col-span-3 rounded-2xl bg-violet-50 border border-violet-100 p-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-violet-700 mb-2">Poser un nombre</p>
        <form onSubmit={poser} className="flex flex-wrap items-center gap-3">
          {abaques.length > 1 && (
            <Choix valeurs={abaques.map((a) => [a.id, a.titre.replace('Les ', '')])} valeur={actif.id} onChange={onActif} />
          )}
          <input
            value={texte}
            onChange={(e) => setTexte(e.target.value)}
            inputMode="decimal"
            placeholder="ex. 2 345,67"
            aria-label="Nombre à poser dans l’abaque"
            className="h-11 w-44 rounded-xl border border-slate-300 bg-white px-4 text-lg font-bold text-slate-800 outline-none focus:border-violet-500"
          />
          <label className="flex items-center gap-2 text-sm text-slate-600">
            chiffre des unités dans la colonne
            <select
              value={unite}
              onChange={(e) => setUniteChoisie((u) => ({ ...u, [actif.id]: Number(e.target.value) }))}
              className="h-11 rounded-xl border border-slate-300 bg-white px-3 font-bold text-slate-800"
            >
              {colonnes.map((c) => (
                <option key={c.id} value={c.index}>
                  {c.symbole} — {c.nom}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="h-11 px-5 rounded-xl bg-violet-600 text-white font-bold active:scale-95">
            Poser
          </button>
          {etat && (
            <button
              type="button"
              onClick={() => { setTexte(''); onEffacer() }}
              className="flex items-center gap-1.5 h-11 px-4 rounded-xl border border-slate-300 bg-white text-slate-600 font-bold active:scale-95"
            >
              <Eraser size={17} /> Effacer
            </button>
          )}
        </form>
        {etat?.erreur && <p className="mt-2 text-sm font-bold text-rose-600">Ce n’est pas un nombre : écris par exemple 2345,67</p>}
        {etat?.depasse && !etat.erreur && <p className="mt-2 text-sm font-bold text-amber-700">Certains chiffres ne tiennent pas dans l’abaque.</p>}
        <p className="mt-2 text-xs text-slate-500">Fais glisser la lunette (ou touche une colonne) : la virgule s’y déplace et le nombre se relit dans la nouvelle unité. Toucher la lunette en fait le nouveau point de départ.</p>
      </div>

      <div className="md:col-span-2 xl:col-span-3 -mt-2">
        <button type="button" onClick={reinitialiser} className="text-xs font-bold text-slate-400 underline underline-offset-2">
          Remettre tous les réglages par défaut
        </button>
      </div>
    </div>
  )
}
