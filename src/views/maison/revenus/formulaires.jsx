import { useState } from 'react'
import { FREQUENCES, aujourdhui } from '../depenses/depensesCalc.js'
import { ApercuDates } from '../depenses/formulaires.jsx'
import { BoutonPrincipal, Champ, champClass, lireMontant } from '../commun/composants.jsx'
import { PERSONNES } from './revenusCalc.js'

// =============================================================
//  Formulaire d'un revenu (dans une fenêtre Modal).
//  (Les formulaires « le montant a changé » et « arrêter » sont ceux des
//   dépenses : depenses/formulaires.jsx, avec revenu={true}.)
// =============================================================
export function FormulaireRevenu({ revenu, onEnregistrer, enCours }) {
  const edition = !!revenu
  const [qui, setQui] = useState(revenu?.quiGagne || PERSONNES[0].id)
  const [nom, setNom] = useState(revenu?.nom || '')
  const [freq, setFreq] = useState(revenu?.frequence || 'mensuel')
  const [debut, setDebut] = useState(revenu?.debut || aujourdhui())
  const [montant, setMontant] = useState('')
  const [fin, setFin] = useState(revenu?.fin || '')
  const [note, setNote] = useState(revenu?.note || '')
  const [erreur, setErreur] = useState('')

  function valider() {
    if (!nom.trim()) return setErreur('Donne un nom à ce revenu (ex. Salaire).')
    if (!debut) return setErreur('Indique la date du premier versement.')
    if (fin && fin < debut) return setErreur('La date de fin est avant le premier versement.')
    const champs = { nom: nom.trim(), quiGagne: qui, frequence: freq, debut, fin, note: note.trim() }
    if (!edition) {
      const m = lireMontant(montant)
      if (!(m >= 0)) return setErreur('Indique le montant (ex. 2 450).')
      champs.tarifs = [{ id: 'depart', depuis: debut, montant: m }]
    }
    setErreur('')
    onEnregistrer(champs)
  }

  return (
    <div className="space-y-4">
      <div>
        <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">Qui gagne</span>
        <div className="grid grid-cols-2 gap-2">
          {PERSONNES.map((p) => (
            <button
              key={p.id} type="button" onClick={() => setQui(p.id)}
              className={`flex items-center justify-center gap-2 rounded-md px-3 py-2.5 text-sm font-semibold ring-1 ${qui === p.id ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white text-slate-700 ring-slate-300'}`}
            >
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: p.couleur }} />
              {p.nom}
            </button>
          ))}
        </div>
      </div>

      <Champ label="Nom du revenu">
        <input className={champClass} value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Salaire, allocations, indemnités vélo…" autoFocus={!edition} />
      </Champ>

      <Champ label="Fréquence">
        <select className={champClass} value={freq} onChange={(e) => setFreq(e.target.value)}>
          {FREQUENCES.map((f) => <option key={f.id} value={f.id}>{f.nom}</option>)}
        </select>
      </Champ>

      <Champ label="Premier versement" aide="Le jour du mois de cette date sert pour tous les versements suivants.">
        <input type="date" className={champClass} value={debut} onChange={(e) => setDebut(e.target.value)} />
      </Champ>

      {!edition && (
        <Champ label="Montant à ce moment-là" aide="Plus tard, quand le montant change (augmentation, index…), tu ajoutes un nouveau montant : les versements passés gardent le leur.">
          <div className="relative">
            <input className={`${champClass} pr-10`} inputMode="decimal" value={montant} onChange={(e) => setMontant(e.target.value)} placeholder="2 450" />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">€</span>
          </div>
        </Champ>
      )}

      <Champ label="Date du dernier versement (facultatif)" aide="Cette date est incluse. Laisse vide si ça continue (CDI, pension…).">
        <div className="flex gap-2">
          <input type="date" className={champClass} value={fin} min={debut} onChange={(e) => setFin(e.target.value)} />
          {fin && <button type="button" onClick={() => setFin('')} className="shrink-0 rounded-md px-3 text-sm font-semibold text-slate-500 ring-1 ring-slate-200">Effacer</button>}
        </div>
      </Champ>

      {debut && <ApercuDates freq={freq} debut={debut} fin={fin} mot="versement" montant={edition ? null : lireMontant(montant)} />}

      <Champ label="Note (facultatif)">
        <input className={champClass} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Employeur, référence…" />
      </Champ>

      {erreur && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{erreur}</p>}
      <BoutonPrincipal onClick={valider} disabled={enCours} className="w-full">{edition ? 'Enregistrer' : 'Ajouter ce revenu'}</BoutonPrincipal>
    </div>
  )
}
