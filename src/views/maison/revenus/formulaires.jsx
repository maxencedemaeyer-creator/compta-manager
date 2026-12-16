import { useState } from 'react'
import { FREQUENCES, aujourdhui, prixA } from '../depenses/depensesCalc.js'
import { ApercuDates } from '../depenses/formulaires.jsx'
import { BoutonPrincipal, Champ, champClass, lireMontant } from '../commun/composants.jsx'
import { PERSONNES, estPonctuel, estUnique } from './revenusCalc.js'

// =============================================================
//  Formulaire d'un revenu (dans une fenêtre Modal).
//  (Les formulaires « le montant a changé » et « arrêter » sont ceux des
//   dépenses : depenses/formulaires.jsx, avec revenu={true}.)
// =============================================================
export function FormulaireRevenu({ revenu, onEnregistrer, enCours }) {
  const edition = !!revenu
  const [type, setType] = useState(edition && estPonctuel(revenu) ? 'ponctuel' : 'regulier')
  // prime / divers : une seule fois, ou récurrent (chaque année…)
  const [repet, setRepet] = useState(edition && !estUnique(revenu) ? 'recurrent' : 'unique')
  const [qui, setQui] = useState(revenu?.quiGagne || PERSONNES[0].id)
  const [nom, setNom] = useState(revenu?.nom || '')
  const [freq, setFreq] = useState(revenu?.frequence && revenu.frequence !== 'ponctuel' ? revenu.frequence : 'mensuel')
  const [debut, setDebut] = useState(revenu?.debut || aujourdhui())
  // une rentrée « une seule fois » n'a qu'un montant : il se modifie ici (pas d'historique de montants)
  const [montant, setMontant] = useState(edition ? String(prixA(revenu, revenu.debut)).replace('.', ',') : '')
  const [fin, setFin] = useState(revenu?.fin || '')
  const [note, setNote] = useState(revenu?.note || '')
  const [erreur, setErreur] = useState('')

  const isPonctuel = type === 'ponctuel'
  const unique = isPonctuel && repet === 'unique' // un seul versement
  function choisirRepet(r) {
    setRepet(r)
    // une prime récurrente revient le plus souvent chaque année
    if (r === 'recurrent' && (!edition || estUnique(revenu)) && freq === 'mensuel') setFreq('annuel')
  }

  function valider() {
    if (!nom.trim()) return setErreur('Donne un nom à ce revenu (ex. Salaire).')
    if (!debut) return setErreur(unique ? 'Indique la date de la rentrée.' : 'Indique la date du premier versement.')
    if (!unique && fin && fin < debut) return setErreur('La date de fin est avant le premier versement.')
    const champs = { nom: nom.trim(), quiGagne: qui, prime: isPonctuel, frequence: unique ? 'ponctuel' : freq, debut, fin: unique ? '' : fin, note: note.trim() }
    if (!edition) {
      const m = lireMontant(montant)
      if (!(m >= 0)) return setErreur('Indique le montant (ex. 2 450).')
      champs.tarifs = [{ id: 'depart', depuis: debut, montant: m }]
    } else if (unique) {
      // un seul versement : un seul montant, à la date de la rentrée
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
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">Type de revenu</span>
          <div className="grid grid-cols-2 gap-2">
            {[
              ['regulier', 'Régulier', 'Salaire, pension, allocation… (chaque mois, chaque année…)'],
              ['ponctuel', 'Prime / divers', 'Prime, remboursement, pécule… (une fois ou récurrent, jamais lissé)'],
            ].map(([id, titre, aide]) => (
              <button key={id} type="button" onClick={() => setType(id)} className={`rounded-md p-3 text-left ring-1 ${type === id ? 'bg-blue-50 ring-blue-500' : 'bg-white ring-slate-300'}`}>
                <span className="block text-sm font-semibold text-slate-800">{titre}</span>
                <span className="mt-0.5 block text-xs text-slate-500">{aide}</span>
              </button>
            ))}
          </div>
          {isPonctuel && (
            <div className="mt-2 grid grid-cols-2 gap-2" role="group" aria-label="Répétition">
              {[
                ['unique', 'Une seule fois'],
                ['recurrent', 'Récurrent'],
              ].map(([id, titre]) => (
                <button key={id} type="button" onClick={() => choisirRepet(id)} className={`rounded-md px-3 py-2 text-sm font-semibold ring-1 ${repet === id ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white text-slate-700 ring-slate-300'}`}>
                  {titre}
                </button>
              ))}
            </div>
          )}
          {isPonctuel && repet === 'recurrent' && <span className="mt-1 block text-xs text-slate-500">Ex. prime de fin d’année, pécule de vacances : comptés dans « Primes et divers » chaque fois qu’ils tombent, sans être lissés.</span>}
        </div>

      <div>
        <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">Qui gagne</span>
        <div className="grid grid-cols-3 gap-2">
          {PERSONNES.map((p) => (
            <button
              key={p.id} type="button" onClick={() => setQui(p.id)}
              className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-2.5 text-sm font-semibold ring-1 ${qui === p.id ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white text-slate-700 ring-slate-300'}`}
            >
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: p.couleur }} />
              {p.id === 'couple' ? 'Les deux' : p.nom}
            </button>
          ))}
        </div>
        {qui === 'couple' && <span className="mt-1 block text-xs text-slate-500">Rentrée du couple : comptée dans les revenus de la maison, sans la mettre au nom de l’un ou de l’autre.</span>}
      </div>

      <Champ label="Nom du revenu">
        <input className={champClass} value={nom} onChange={(e) => setNom(e.target.value)} placeholder={isPonctuel ? 'Prime, 13e mois, remboursement…' : 'Salaire, allocations, indemnités vélo…'} autoFocus={!edition} />
      </Champ>

      {!unique && (
        <Champ label="Fréquence">
          <select className={champClass} value={freq} onChange={(e) => setFreq(e.target.value)}>
            {FREQUENCES.filter((x) => x.id !== 'ponctuel').map((x) => <option key={x.id} value={x.id}>{x.nom}</option>)}
          </select>
        </Champ>
      )}

      <Champ
        label={unique ? 'Date de la rentrée' : 'Premier versement'}
        aide={unique ? 'Une date dans le futur est comptée « à venir » jusqu’à ce jour-là.' : 'Le jour du mois de cette date sert pour tous les versements suivants.'}
      >
        <input type="date" className={champClass} value={debut} onChange={(e) => setDebut(e.target.value)} />
      </Champ>

      {(!edition || unique) && (
        <Champ label={unique ? 'Montant' : 'Montant à ce moment-là'} aide={unique ? undefined : "Plus tard, quand le montant change (augmentation, index…), tu ajoutes un nouveau montant : les versements passés gardent le leur."}>
          <div className="relative">
            <input className={`${champClass} pr-10`} inputMode="decimal" value={montant} onChange={(e) => setMontant(e.target.value)} placeholder="2 450" />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">€</span>
          </div>
        </Champ>
      )}

      {!unique && (
        <>
          <Champ label="Date du dernier versement (facultatif)" aide="Cette date est incluse. Laisse vide si ça continue (CDI, pension…).">
            <div className="flex gap-2">
              <input type="date" className={champClass} value={fin} min={debut} onChange={(e) => setFin(e.target.value)} />
              {fin && <button type="button" onClick={() => setFin('')} className="shrink-0 rounded-md px-3 text-sm font-semibold text-slate-500 ring-1 ring-slate-200">Effacer</button>}
            </div>
          </Champ>

          {debut && <ApercuDates freq={freq} debut={debut} fin={fin} mot="versement" montant={edition ? null : lireMontant(montant)} />}
        </>
      )}

      <Champ label="Note (facultatif)">
        <input className={champClass} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Employeur, référence…" />
      </Champ>

      {erreur && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{erreur}</p>}
      <BoutonPrincipal onClick={valider} disabled={enCours} className="w-full">{edition ? 'Enregistrer' : 'Ajouter ce revenu'}</BoutonPrincipal>
    </div>
  )
}
