import { useState } from 'react'
import { CATEGORIES, FREQUENCES, aujourdhui } from './maisonCalc.js'
import { BoutonPrincipal, Champ, champClass, lireMontant } from './composants.jsx'

// =============================================================
//  Formulaires de Compta Maison (dans une fenêtre Modal)
// =============================================================

function Erreur({ texte }) {
  return texte ? <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{texte}</p> : null
}

// ---------- Créer / modifier un poste ----------
export function FormulairePoste({ poste, onEnregistrer, enCours }) {
  const edition = !!poste
  const [nom, setNom] = useState(poste?.nom || '')
  const [cat, setCat] = useState(poste?.categorie || 'abonnements')
  const [mode, setMode] = useState(poste?.mode || 'fixe')
  const [freq, setFreq] = useState(poste?.frequence || 'mensuel')
  const [debut, setDebut] = useState(poste?.debut || aujourdhui())
  const [prix, setPrix] = useState('')
  const [note, setNote] = useState(poste?.note || '')
  const [erreur, setErreur] = useState('')

  function valider() {
    if (!nom.trim()) return setErreur('Donne un nom à ce poste (ex. Verisure).')
    if (!debut) return setErreur('Indique la date de début.')
    const champs = { nom: nom.trim(), categorie: cat, debut, note: note.trim() }
    if (!edition) {
      champs.mode = mode
      if (mode === 'fixe') {
        const m = lireMontant(prix)
        if (!(m >= 0)) return setErreur('Indique le montant (ex. 34,90).')
        champs.frequence = freq
        champs.tarifs = [{ id: 'depart', depuis: debut, montant: m }]
      } else {
        champs.frequence = 'ponctuel'
      }
    } else if (poste.mode === 'fixe') {
      champs.frequence = freq
    }
    setErreur('')
    onEnregistrer(champs)
  }

  return (
    <div className="space-y-4">
      <Champ label="Nom">
        <input className={champClass} value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Verisure, électricité, assurance habitation…" autoFocus={!edition} />
      </Champ>

      <div>
        <span className="mb-1.5 block text-sm font-semibold text-slate-700">Catégorie</span>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.id} type="button" onClick={() => setCat(c.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium ring-1 ${cat === c.id ? 'bg-slate-800 text-white ring-slate-800' : 'bg-white text-slate-600 ring-slate-200'}`}
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.couleur }} />
              {c.nom}
            </button>
          ))}
        </div>
      </div>

      {!edition && (
        <div>
          <span className="mb-1.5 block text-sm font-semibold text-slate-700">Type de dépense</span>
          <div className="grid grid-cols-2 gap-2">
            {[
              ['fixe', 'Montant fixe', 'Abonnement, assurance… (le prix change de temps en temps)'],
              ['variable', 'Factures variables', 'Énergie, eau… (je note chaque facture)'],
            ].map(([id, titre, aide]) => (
              <button
                key={id} type="button" onClick={() => setMode(id)}
                className={`rounded-2xl p-3 text-left ring-1 ${mode === id ? 'bg-emerald-50 ring-emerald-500' : 'bg-white ring-slate-200'}`}
              >
                <span className="block text-sm font-semibold text-slate-800">{titre}</span>
                <span className="mt-0.5 block text-xs text-slate-500">{aide}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {(mode === 'fixe') && (
        <Champ label="Fréquence">
          <select className={champClass} value={freq} onChange={(e) => setFreq(e.target.value)}>
            {FREQUENCES.map((f) => <option key={f.id} value={f.id}>{f.nom}</option>)}
          </select>
        </Champ>
      )}

      <Champ
        label={mode === 'fixe' ? 'Premier paiement' : 'Début du suivi'}
        aide={mode === 'fixe' && !edition ? 'La date du premier paiement suivi : le jour du mois sert pour toutes les échéances.' : undefined}
      >
        <input type="date" className={champClass} value={debut} onChange={(e) => setDebut(e.target.value)} />
      </Champ>

      {!edition && mode === 'fixe' && (
        <Champ label="Montant à ce moment-là" aide="Plus tard, quand le prix change, tu ajouteras un « nouveau tarif » : les paiements passés gardent leur prix.">
          <div className="relative">
            <input className={`${champClass} pr-10`} inputMode="decimal" value={prix} onChange={(e) => setPrix(e.target.value)} placeholder="34,90" />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">€</span>
          </div>
        </Champ>
      )}

      <Champ label="Note (facultatif)">
        <input className={champClass} value={note} onChange={(e) => setNote(e.target.value)} placeholder="N° de contrat, fournisseur…" />
      </Champ>

      <Erreur texte={erreur} />
      <BoutonPrincipal onClick={valider} disabled={enCours} className="w-full">{edition ? 'Enregistrer' : 'Ajouter ce poste'}</BoutonPrincipal>
    </div>
  )
}

// ---------- Nouveau tarif (augmentation ou baisse) ----------
export function FormulaireTarif({ poste, tarif, onEnregistrer, enCours }) {
  const [depuis, setDepuis] = useState(tarif?.depuis || aujourdhui())
  const [montant, setMontant] = useState(tarif ? String(tarif.montant).replace('.', ',') : '')
  const [erreur, setErreur] = useState('')

  function valider() {
    const m = lireMontant(montant)
    if (!(m >= 0)) return setErreur('Indique le nouveau montant.')
    if (!depuis) return setErreur('Indique la date d’effet.')
    if (poste.debut && depuis < poste.debut) return setErreur('Cette date est avant le début du poste.')
    setErreur('')
    onEnregistrer({ id: tarif?.id, depuis, montant: m })
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">
        Les paiements <strong>avant</strong> cette date gardent l’ancien prix : ta comptabilité passée ne change pas.
      </p>
      <Champ label="Nouveau montant">
        <div className="relative">
          <input className={`${champClass} pr-10`} inputMode="decimal" value={montant} onChange={(e) => setMontant(e.target.value)} placeholder="39,90" autoFocus />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">€</span>
        </div>
      </Champ>
      <Champ label="À partir du">
        <input type="date" className={champClass} value={depuis} onChange={(e) => setDepuis(e.target.value)} />
      </Champ>
      <Erreur texte={erreur} />
      <BoutonPrincipal onClick={valider} disabled={enCours} className="w-full">Enregistrer</BoutonPrincipal>
    </div>
  )
}

// ---------- Facture réelle (postes variables) ----------
export function FormulaireReleve({ releve, onEnregistrer, enCours }) {
  const [date, setDate] = useState(releve?.date || aujourdhui())
  const [montant, setMontant] = useState(releve ? String(releve.montant).replace('.', ',') : '')
  const [note, setNote] = useState(releve?.note || '')
  const [erreur, setErreur] = useState('')

  function valider() {
    const m = lireMontant(montant)
    if (!(m >= 0)) return setErreur('Indique le montant de la facture.')
    if (!date) return setErreur('Indique la date.')
    setErreur('')
    onEnregistrer({ id: releve?.id, date, montant: m, note: note.trim() })
  }

  return (
    <div className="space-y-4">
      <Champ label="Montant de la facture">
        <div className="relative">
          <input className={`${champClass} pr-10`} inputMode="decimal" value={montant} onChange={(e) => setMontant(e.target.value)} placeholder="128,40" autoFocus />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">€</span>
        </div>
      </Champ>
      <Champ label="Date">
        <input type="date" className={champClass} value={date} onChange={(e) => setDate(e.target.value)} />
      </Champ>
      <Champ label="Note (facultatif)">
        <input className={champClass} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Relevé de novembre, régularisation…" />
      </Champ>
      <Erreur texte={erreur} />
      <BoutonPrincipal onClick={valider} disabled={enCours} className="w-full">Enregistrer</BoutonPrincipal>
    </div>
  )
}

// ---------- Arrêter un poste ----------
export function FormulaireFin({ onEnregistrer, enCours }) {
  const [fin, setFin] = useState(aujourdhui())
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">Le poste n’est plus compté après cette date. Tout ce qui a été payé avant reste dans les totaux.</p>
      <Champ label="Dernier jour">
        <input type="date" className={champClass} value={fin} onChange={(e) => setFin(e.target.value)} />
      </Champ>
      <BoutonPrincipal onClick={() => fin && onEnregistrer(fin)} disabled={enCours} className="w-full">Arrêter ce poste</BoutonPrincipal>
    </div>
  )
}
