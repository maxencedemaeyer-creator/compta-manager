import { useState } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, Plus, RotateCcw, Save, Trash2 } from 'lucide-react'
import { BLOCS, ECHELLES, QUESTIONS_PAR_DEFAUT, TYPES, nouvelIdQuestion } from './questionnaire.js'
import { enregistrerConfig } from './acces.js'

// Volet repliable : modifier / supprimer / ajouter / ordonner les questions.
// Les réponses déjà reçues gardent leur propre copie des questions : les modifier ne casse rien.

const CHAMP = 'w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm'

function CarteQuestion({ q, i, total, nbReponses, onChange, onSupprimer, onBouger }) {
  const [ouvert, setOuvert] = useState(false)
  const maj = (patch) => onChange({ ...q, ...patch })
  const aOptions = q.type === 'choix' || q.type === 'multi'
  return (
    <li className={`rounded-xl border ${q.actif === false ? 'border-slate-200 bg-slate-50 opacity-70' : 'border-slate-200 bg-white'}`}>
      <div className="flex items-center gap-2 p-2.5">
        <span className="w-7 shrink-0 text-center text-xs text-slate-400">{i + 1}</span>
        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: BLOCS[q.bloc]?.couleur }} title={BLOCS[q.bloc]?.nom} />
        <button type="button" onClick={() => setOuvert(!ouvert)} className="min-w-0 flex-1 text-left">
          <div className="truncate text-sm font-medium">{q.texte || <i className="text-slate-400">(question vide)</i>}</div>
          <div className="text-xs text-slate-500">{BLOCS[q.bloc]?.nom} · {TYPES[q.type]}{q.actif === false ? ' · masquée aux élèves' : ''}</div>
        </button>
        <button type="button" disabled={i === 0} onClick={() => onBouger(-1)} className="rounded p-1 text-slate-500 disabled:opacity-25" aria-label="Monter"><ArrowUp size={16} /></button>
        <button type="button" disabled={i === total - 1} onClick={() => onBouger(1)} className="rounded p-1 text-slate-500 disabled:opacity-25" aria-label="Descendre"><ArrowDown size={16} /></button>
        <button type="button" onClick={() => setOuvert(!ouvert)} className="rounded p-1 text-slate-500" aria-label="Modifier"><ChevronDown size={16} className={ouvert ? 'rotate-180' : ''} /></button>
      </div>
      {ouvert && (
        <div className="space-y-3 border-t border-slate-100 p-3">
          <label className="block text-xs font-semibold text-slate-600">Question (ce que lit l’élève)
            <textarea rows={2} className={`${CHAMP} mt-1 font-normal`} value={q.texte} onChange={(e) => maj({ texte: e.target.value })} />
          </label>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block text-xs font-semibold text-slate-600">Bloc (ce que ça mesure)
              <select className={`${CHAMP} mt-1 font-normal`} value={q.bloc} onChange={(e) => maj({ bloc: e.target.value })}>
                {Object.entries(BLOCS).map(([k, b]) => <option key={k} value={k}>{b.nom}</option>)}
              </select>
            </label>
            <label className="block text-xs font-semibold text-slate-600">Type de réponse
              <select className={`${CHAMP} mt-1 font-normal`} value={q.type} onChange={(e) => maj({ type: e.target.value, echelle: e.target.value === 'echelle' ? (q.echelle || 'accord') : q.echelle, options: ['choix', 'multi'].includes(e.target.value) ? (q.options?.length ? q.options : ['Oui', 'Non']) : q.options })}>
                {Object.entries(TYPES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
              </select>
            </label>
            {q.type === 'echelle' && (
              <label className="block text-xs font-semibold text-slate-600">Échelle
                <select className={`${CHAMP} mt-1 font-normal`} value={q.echelle || 'accord'} onChange={(e) => maj({ echelle: e.target.value })}>
                  {Object.entries(ECHELLES).map(([k, e]) => <option key={k} value={k}>{e.nom}</option>)}
                </select>
              </label>
            )}
          </div>
          {aOptions && (
            <label className="block text-xs font-semibold text-slate-600">Choix proposés (un par ligne)
              <textarea rows={Math.min(8, (q.options?.length || 2) + 1)} className={`${CHAMP} mt-1 font-normal`} value={(q.options || []).join('\n')} onChange={(e) => maj({ options: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean) })} />
            </label>
          )}
          {q.type === 'choix' && (
            <label className="flex items-start gap-2 text-xs text-slate-600">
              <input type="checkbox" checked={!!q.ordonne} onChange={(e) => maj({ ordonne: e.target.checked })} className="mt-0.5" />
              <span>Les choix vont du plus petit au plus grand (dans l’ordre écrit ci-dessus) : la réponse compte alors dans l’indice du bloc. Les <b>facteurs « Haut = … »</b> doivent suivre le même sens que le bloc.</span>
            </label>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-4 text-xs text-slate-600">
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={q.actif !== false} onChange={(e) => maj({ actif: e.target.checked })} />Affichée aux élèves</label>
              {['echelle', 'curseur'].includes(q.type) && <label className="flex items-center gap-1.5"><input type="checkbox" checked={q.scoreBloc !== false} onChange={(e) => maj({ scoreBloc: e.target.checked })} />Compte dans l’indice</label>}
            </div>
            <button type="button" onClick={() => onSupprimer(nbReponses)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"><Trash2 size={14} />Supprimer</button>
          </div>
          <p className="text-[11px] text-slate-400">Identifiant : <code>{q.id}</code> (colonne dans Excel)</p>
        </div>
      )}
    </li>
  )
}

export default function EditeurQuestions({ config, nbReponses }) {
  const [ouvert, setOuvert] = useState(false)
  const [brouillon, setBrouillon] = useState(null)
  const [message, setMessage] = useState('')
  const [enCours, setEnCours] = useState(false)
  const b = brouillon || config
  const modifie = brouillon !== null

  const modifier = (patch) => { setBrouillon({ ...b, ...patch }); setMessage('') }
  const changerQuestion = (i, q) => modifier({ questions: b.questions.map((x, k) => (k === i ? q : x)) })
  const bouger = (i, d) => {
    const qs = [...b.questions]
    ;[qs[i], qs[i + d]] = [qs[i + d], qs[i]]
    modifier({ questions: qs })
  }
  const supprimer = (i) => {
    const q = b.questions[i]
    const txt = `Supprimer la question « ${q.texte.slice(0, 60)} » ?` + (nbReponses ? `\n\nLes ${nbReponses} réponses déjà reçues gardent leurs données (elles resteront dans l’export).` : '')
    if (window.confirm(txt)) modifier({ questions: b.questions.filter((_, k) => k !== i) })
  }
  const ajouter = () => modifier({ questions: [...b.questions, { id: nouvelIdQuestion(b.questions), bloc: 'contexte', type: 'echelle', echelle: 'accord', texte: '', actif: true }] })

  async function enregistrer() {
    const vides = b.questions.filter((q) => !q.texte.trim())
    if (vides.length) return setMessage('Une question n’a pas de texte.')
    const sansChoix = b.questions.find((q) => ['choix', 'multi'].includes(q.type) && (q.options || []).length < 2)
    if (sansChoix) return setMessage(`Il faut au moins 2 choix pour : « ${sansChoix.texte.slice(0, 50)} ».`)
    setEnCours(true)
    try {
      await enregistrerConfig({ questions: b.questions, classes: b.classes, passation: b.passation })
      setBrouillon(null)
      setMessage('✅ Enregistré. Les élèves verront ces questions.')
    } catch (e) {
      setMessage(`Erreur : ${e.message}`)
    }
    setEnCours(false)
  }

  return (
    <details className="rounded-2xl border border-slate-200 bg-white" open={ouvert} onToggle={(e) => setOuvert(e.currentTarget.open)}>
      <summary className="cursor-pointer select-none px-4 py-3 text-base font-bold">⚙️ Modifier le questionnaire <span className="text-sm font-normal text-slate-500">({config.questions.filter((q) => q.actif !== false).length} questions affichées)</span></summary>
      <div className="space-y-4 border-t border-slate-100 p-4">
        {nbReponses > 0 && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Il y a déjà {nbReponses} réponse(s). Pour pouvoir comparer, évite de changer le sens d’une question en cours d’enquête : ajoute plutôt une nouvelle question.</p>}

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-xs font-semibold text-slate-600">Nom de la passation (ex. « Décembre 2026 »). Permet de refaire l’enquête plus tard et de comparer.
            <input className={`${CHAMP} mt-1 font-normal`} value={b.passation} onChange={(e) => modifier({ passation: e.target.value })} placeholder="Décembre 2026" />
          </label>
          <label className="block text-xs font-semibold text-slate-600">Classes proposées aux élèves (séparées par des virgules)
            <input className={`${CHAMP} mt-1 font-normal`} value={b.classes.join(', ')} onChange={(e) => modifier({ classes: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} />
          </label>
        </div>

        <ul className="space-y-2">
          {b.questions.map((q, i) => (
            <CarteQuestion key={q.id} q={q} i={i} total={b.questions.length} nbReponses={nbReponses}
              onChange={(nq) => changerQuestion(i, nq)} onSupprimer={() => supprimer(i)} onBouger={(d) => bouger(i, d)} />
          ))}
        </ul>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={ajouter} className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"><Plus size={16} />Ajouter une question</button>
          <button type="button" onClick={() => { if (window.confirm('Remplacer tout le questionnaire par celui de départ ?')) modifier({ questions: QUESTIONS_PAR_DEFAUT }) }} className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm text-slate-500"><RotateCcw size={16} />Questionnaire de départ</button>
          <div className="flex-1" />
          {modifie && <button type="button" onClick={() => { setBrouillon(null); setMessage('') }} className="rounded-xl px-3 py-2 text-sm text-slate-500">Annuler</button>}
          <button type="button" disabled={!modifie || enCours} onClick={enregistrer} className="inline-flex items-center gap-1 rounded-xl bg-sky-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40"><Save size={16} />{enCours ? 'Enregistrement…' : 'Enregistrer'}</button>
        </div>
        {message && <p className="text-sm">{message}</p>}
      </div>
    </details>
  )
}
