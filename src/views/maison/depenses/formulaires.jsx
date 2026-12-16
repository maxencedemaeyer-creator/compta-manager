import { useState } from 'react'
import { CATEGORIES, FREQUENCES, apercuEcheances, aujourdhui, categoriesDe, dateLisible, effetTarif, euro } from './depensesCalc.js'
import { BoutonPrincipal, Champ, champClass, lireMontant } from '../commun/composants.jsx'

// =============================================================
//  Formulaires de Compta Maison (dans une fenêtre Modal)
// =============================================================

function Erreur({ texte }) {
  return texte ? <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{texte}</p> : null
}

// ---------- Créer / modifier un poste ----------
// `modele` : poste à dupliquer (le formulaire est pré-rempli mais crée un NOUVEAU poste)
export function FormulairePoste({ poste: existant, modele, prixModele, beneficiaires = [], onEnregistrer, enCours }) {
  const edition = !!existant
  const poste = existant || modele
  const [nom, setNom] = useState(modele ? `${modele.nom} (copie)` : poste?.nom || '')
  const [cats, setCats] = useState(poste ? categoriesDe(poste) : ['abonnements'])
  const [qui, setQui] = useState(poste?.beneficiaire || '')
  const [fin, setFin] = useState(poste?.fin || '')
  const [mode, setMode] = useState(poste?.mode || 'fixe')
  const [freq, setFreq] = useState(poste?.frequence || 'mensuel')
  const [debut, setDebut] = useState(poste?.debut || aujourdhui())
  const [prix, setPrix] = useState(prixModele != null ? String(prixModele).replace('.', ',') : '')
  const [note, setNote] = useState(poste?.note || '')
  const [erreur, setErreur] = useState('')

  function valider() {
    if (!nom.trim()) return setErreur('Donne un nom à ce poste (ex. Verisure).')
    if (mode === 'fixe' && !debut) return setErreur('Indique la date du premier paiement.')
    if (!cats.length) return setErreur('Choisis au moins une catégorie.')
    if (mode === 'fixe' && fin && fin < debut) return setErreur('La date de fin est avant le début.')
    const champs = { nom: nom.trim(), categories: cats, categorie: cats[0], beneficiaire: qui.trim(), fin, debut: mode === 'fixe' ? debut : poste?.debut || '', note: note.trim() }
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
        <span className="mb-1.5 block text-sm font-semibold text-slate-700">Catégories</span>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => {
            const rang = cats.indexOf(c.id)
            return (
              <button
                key={c.id} type="button"
                onClick={() => setCats(rang >= 0 ? cats.filter((x) => x !== c.id) : [...cats, c.id])}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium ring-1 ${rang >= 0 ? 'bg-slate-800 text-white ring-slate-800' : 'bg-white text-slate-600 ring-slate-200'}`}
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.couleur }} />
                {c.nom}
                {rang === 0 && cats.length > 1 && <span className="rounded bg-white/20 px-1 text-[10px] uppercase">principale</span>}
              </button>
            )
          })}
        </div>
        <span className="mt-1 block text-xs text-slate-500">Tu peux en choisir plusieurs. La première choisie est la principale (couleur et graphiques).</span>
      </div>

      <Champ label="À qui je paie (facultatif)" aide="Organisme, banque, fournisseur… Les noms déjà utilisés sont proposés.">
        <input className={champClass} value={qui} onChange={(e) => setQui(e.target.value)} placeholder="Belfius, Proximus, Ethias…" list="maison-beneficiaires" autoComplete="off" />
        <datalist id="maison-beneficiaires">{beneficiaires.map((b) => <option key={b} value={b} />)}</datalist>
        {beneficiaires.length > 0 && (
          <span className="mt-2 flex flex-wrap gap-1.5">
            {beneficiaires.slice(0, 8).map((b) => (
              <button key={b} type="button" onClick={() => setQui(b)} className={`rounded-md px-2 py-1 text-xs font-medium ring-1 ${qui === b ? 'bg-blue-50 text-blue-700 ring-blue-400' : 'bg-white text-slate-600 ring-slate-200'}`}>{b}</button>
            ))}
          </span>
        )}
      </Champ>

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
                className={`rounded-lg p-3 text-left ring-1 ${mode === id ? 'bg-blue-50 ring-blue-500' : 'bg-white ring-slate-200'}`}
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

      {mode === 'fixe' && (
        <Champ label="Premier paiement" aide="Le jour du mois de cette date sert pour toutes les échéances suivantes.">
          <input type="date" className={champClass} value={debut} onChange={(e) => setDebut(e.target.value)} />
        </Champ>
      )}

      {!edition && mode === 'fixe' && (
        <Champ label="Montant à ce moment-là" aide="Plus tard, quand le prix change, tu ajouteras un « nouveau tarif » : les paiements passés gardent leur prix.">
          <div className="relative">
            <input className={`${champClass} pr-10`} inputMode="decimal" value={prix} onChange={(e) => setPrix(e.target.value)} placeholder="34,90" />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">€</span>
          </div>
        </Champ>
      )}

      <Champ
        label={mode === 'fixe' ? 'Date du dernier paiement (facultatif)' : 'Fin du suivi (facultatif)'}
        aide={mode === 'fixe'
          ? 'Cette date est incluse : un paiement prévu ce jour-là est compté. Pour un crédit ou un contrat qui s’arrête. Laisse vide si ça continue.'
          : 'Plus aucune facture n’est attendue après cette date. Laisse vide si ça continue.'}
      >
        <div className="flex gap-2">
          <input type="date" className={champClass} value={fin} min={mode === 'fixe' ? debut : undefined} onChange={(e) => setFin(e.target.value)} />
          {fin && <button type="button" onClick={() => setFin('')} className="shrink-0 rounded-md px-3 text-sm font-semibold text-slate-500 ring-1 ring-slate-200">Effacer</button>}
        </div>
      </Champ>

      {mode === 'fixe' && debut && <ApercuDates freq={freq} debut={debut} fin={fin} montant={edition ? null : lireMontant(prix)} />}

      <Champ label="Note (facultatif)">
        <input className={champClass} value={note} onChange={(e) => setNote(e.target.value)} placeholder="N° de contrat, référence…" />
      </Champ>

      <Erreur texte={erreur} />
      <BoutonPrincipal onClick={valider} disabled={enCours} className="w-full">{edition ? 'Enregistrer' : 'Ajouter ce poste'}</BoutonPrincipal>
    </div>
  )
}

// ---------- Nouveau tarif (augmentation ou baisse) ----------
export function FormulaireTarif({ poste, tarif, onEnregistrer, enCours, revenu = false }) {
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
        {revenu ? 'Les versements' : 'Les paiements'} <strong>avant</strong> cette date gardent {revenu ? 'l’ancien montant' : 'l’ancien prix'} : ta comptabilité passée ne change pas.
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
      <EffetTarif poste={poste} depuis={depuis} revenu={revenu} onChoisir={setDepuis} />
      <Erreur texte={erreur} />
      <BoutonPrincipal onClick={valider} disabled={enCours} className="w-full">Enregistrer</BoutonPrincipal>
    </div>
  )
}

// Montre noir sur blanc quel paiement prend le nouveau montant, et lequel le garde ancien
// (piège fréquent : une prime reçue le 1er, montant corrigé le 16 → la prime déjà reçue gardait l'ancien montant)
function EffetTarif({ poste, depuis, revenu, onChoisir }) {
  const { premier, avant } = effetTarif(poste, depuis)
  const mot = revenu ? 'versement' : 'paiement'
  if (!premier && !avant) return null
  return (
    <div className="space-y-2 rounded-md bg-slate-50 px-3 py-2.5 text-sm text-slate-600 ring-1 ring-slate-200">
      {premier
        ? <p>Premier {mot} au nouveau montant : <strong className="text-slate-900">{dateLisible(premier.date)}</strong>.</p>
        : <p>Aucun {mot} après cette date : le nouveau montant ne servira pas.</p>}
      {avant && (
        <div>
          <p>Le {mot} du <strong className="text-slate-900">{dateLisible(avant.date)}</strong> ({euro(avant.montant)}) garde l’ancien montant.</p>
          <button type="button" onClick={() => onChoisir(avant.date)} className="mt-1.5 rounded-md bg-white px-2.5 py-1.5 text-xs font-semibold text-blue-700 ring-1 ring-blue-200 hover:bg-blue-50">
            Appliquer aussi au {mot} du {dateLisible(avant.date)}
          </button>
        </div>
      )}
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
export function FormulaireFin({ onEnregistrer, enCours, revenu = false }) {
  const [fin, setFin] = useState(aujourdhui())
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">{revenu ? 'Ce revenu' : 'Le poste'} n’est plus compté après cette date. Tout ce qui a {revenu ? 'été perçu' : 'été payé'} avant reste dans les totaux.</p>
      <Champ label="Dernier jour">
        <input type="date" className={champClass} value={fin} onChange={(e) => setFin(e.target.value)} />
      </Champ>
      <BoutonPrincipal onClick={() => fin && onEnregistrer(fin)} disabled={enCours} className="w-full">{revenu ? 'Arrêter ce revenu' : 'Arrêter ce poste'}</BoutonPrincipal>
    </div>
  )
}

// Les dates calculées, écrites en clair, pour repérer tout de suite une erreur de saisie
const RYTHMES = { 1: 'chaque mois', 2: 'tous les 2 mois', 3: 'chaque trimestre', 6: 'chaque semestre', 12: 'chaque année' }
export function ApercuDates({ freq, debut, fin, montant, mot = 'paiement' }) {
  if (fin && fin < debut) return <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">La date de fin est avant le premier paiement.</p>
  const a = apercuEcheances({ frequence: freq, debut, fin, montant: Number.isFinite(montant) ? montant : 0 })
  if (!a) return null
  let texte
  if (!a.pas) texte = `Un seul ${mot}, le ${dateLisible(debut)}.`
  else if (a.nombre === null) texte = `1er ${mot} le ${dateLisible(debut)}, puis ${RYTHMES[a.pas]} (le ${a.jour}${a.jour > 28 ? ' ou fin de mois' : ''}), sans date de fin.`
  else if (a.nombre === 0) texte = `Aucun ${mot} entre ces deux dates.`
  else
    texte = `${a.nombre} ${mot}${a.nombre > 1 ? 's' : ''} : du ${dateLisible(a.premiere)} au ${dateLisible(a.derniere)} (dernier ${mot})${
      montant > 0 ? `, soit ${euro(a.total)} au total` : ''
    }.`
  return <p className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600"><strong className="text-slate-800">Calendrier :</strong> {texte}</p>
}
