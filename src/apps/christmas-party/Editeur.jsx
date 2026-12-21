import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowDown, ArrowUp, Check, Copy, ExternalLink, Eye, EyeOff, Pencil, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react'
import { BOUTONS, Forme } from './Formes.jsx'
import { enregistrerBanque, useBanque, useConnexion } from './acces.js'
import { CATEGORIES, DUREE_DEFAUT, QUESTIONS_DEPART, TYPES, completer, estJouable, nouvelleQuestion } from './questions.js'
import { formaterNombre } from './jeu.js'

// =============================================================
//  CHRISTMAS PARTY : l'éditeur de questions (culture, actu, perso).
//  Tout est enregistré dans la base : aucune modification de code à faire.
// =============================================================

const CATS = ['perso', 'culture', 'actu']
const IDS_DEPART = new Set(QUESTIONS_DEPART.map((x) => x.id))

export default function Editeur() {
  const { pret } = useConnexion()
  const { banque, supprimees, charge } = useBanque(pret)
  const [params, setParams] = useSearchParams()
  const cat = CATS.includes(params.get('cat')) ? params.get('cat') : 'perso'
  const [edition, setEdition] = useState(null)
  const [filtre, setFiltre] = useState('')
  const [etat, setEtat] = useState('')

  const liste = useMemo(() => banque.filter((x) => x.cat === cat && (!filtre || x.texte.toLowerCase().includes(filtre.toLowerCase()))), [banque, cat, filtre])

  async function sauver(nouvelle, nouvellesSupprimees = supprimees) {
    setEtat('Enregistrement…')
    try {
      await enregistrerBanque(nouvelle, nouvellesSupprimees)
      setEtat('Enregistré ✓')
      setTimeout(() => setEtat(''), 1500)
    } catch (e) {
      setEtat('Erreur : ' + (e.message || 'enregistrement impossible'))
    }
  }

  const remplacer = (x) => {
    const existe = banque.some((y) => y.id === x.id)
    sauver(existe ? banque.map((y) => (y.id === x.id ? x : y)) : [...banque, x])
  }
  const effacer = (x) => {
    if (!window.confirm('Supprimer cette question ?')) return
    sauver(banque.filter((y) => y.id !== x.id), IDS_DEPART.has(x.id) ? [...new Set([...supprimees, x.id])] : supprimees)
  }
  const deplacer = (x, sens) => {
    const memes = banque.filter((y) => y.cat === x.cat)
    const k = memes.findIndex((y) => y.id === x.id)
    const autre = memes[k + sens]
    if (!autre) return
    const l = [...banque]
    const a = l.findIndex((y) => y.id === x.id)
    const b = l.findIndex((y) => y.id === autre.id)
    ;[l[a], l[b]] = [l[b], l[a]]
    sauver(l)
  }
  const dupliquer = (x) => {
    const copie = { ...x, id: nouvelleQuestion(x.cat).id, texte: `${x.texte} (copie)` }
    const l = [...banque]
    l.splice(l.findIndex((y) => y.id === x.id) + 1, 0, copie)
    sauver(l)
  }
  const restaurer = () => {
    const ids = QUESTIONS_DEPART.filter((x) => x.cat === cat).map((x) => x.id)
    sauver(banque, supprimees.filter((id) => !ids.includes(id)))
  }
  const nbSupprimeesIci = supprimees.filter((id) => QUESTIONS_DEPART.find((x) => x.id === id)?.cat === cat).length

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-10 pb-20">
      <div className="flex flex-wrap items-center gap-3 mt-4">
        {CATS.map((c) => (
          <button key={c} onClick={() => setParams({ cat: c })}
            className={`party-bouton rounded-2xl px-5 py-3 font-semibold flex items-center gap-2 ${c === cat ? 'text-white shadow-lg' : 'party-verre text-slate-600'}`}
            style={c === cat ? { background: CATEGORIES[c].couleur } : {}}>
            {CATEGORIES[c].emoji} {CATEGORIES[c].long}
            <span className={`text-xs rounded-full px-2 py-0.5 ${c === cat ? 'bg-white/25' : 'bg-slate-100'}`}>{banque.filter((x) => x.cat === c).length}</span>
          </button>
        ))}
        <div className="ml-auto flex items-center gap-2 party-verre rounded-2xl px-4 py-2.5">
          <Search size={16} className="text-slate-400" />
          <input value={filtre} onChange={(e) => setFiltre(e.target.value)} placeholder="Chercher…" className="bg-transparent outline-none w-40" />
        </div>
        <button onClick={() => setEdition(nouvelleQuestion(cat, cat === 'perso' ? 'qcm' : 'qcm'))} className="party-bouton rounded-2xl bg-slate-900 text-white px-5 py-3 font-bold flex items-center gap-2"><Plus size={18} /> Nouvelle question</button>
      </div>
      <div className="flex items-center gap-4 mt-3 text-sm text-slate-500 min-h-[24px]">
        <span>{cat === 'perso' ? 'Les questions perso sont jouées dans l’ordre de la liste (flèches pour réordonner).' : 'Ces questions sont tirées au hasard ; l’ordre des réponses est mélangé à chaque partie.'}</span>
        {!charge && <span>Chargement…</span>}
        <span className="ml-auto font-semibold text-slate-700">{etat}</span>
      </div>

      <div className="mt-4 flex flex-col gap-2">
        {liste.map((x, k) => (
          <Ligne key={x.id} x={x} rang={k + 1} onEdit={() => setEdition(x)} onDel={() => effacer(x)} onDup={() => dupliquer(x)}
            onActif={() => remplacer({ ...x, actif: x.actif === false })} onHaut={() => deplacer(x, -1)} onBas={() => deplacer(x, 1)} />
        ))}
        {!liste.length && <p className="text-slate-500 py-10 text-center">Aucune question ici. Ajoute la première !</p>}
      </div>
      {nbSupprimeesIci > 0 && (
        <button onClick={restaurer} className="mt-6 text-sm text-slate-500 hover:text-slate-900 inline-flex items-center gap-2"><RotateCcw size={14} /> Remettre les {nbSupprimeesIci} question(s) d’origine supprimée(s)</button>
      )}
      {edition && <Formulaire initiale={edition} onAnnuler={() => setEdition(null)} onValider={(x) => { remplacer(x); setEdition(null) }} />}
    </div>
  )
}

function Ligne({ x, rang, onEdit, onDel, onDup, onActif, onHaut, onBas }) {
  const ok = estJouable(x)
  let detail = TYPES[x.type]?.nom
  if (x.type === 'qcm') detail = (x.choix || []).filter(Boolean).map((c, k) => (k === x.bonne ? `✓ ${c}` : c)).join(' · ')
  if (x.type === 'vraifaux') detail = x.bonne === 0 ? '✓ Vrai' : '✓ Faux'
  if (x.type === 'estimation') detail = `✓ ${formaterNombre(x.reponse)} ${x.unite || ''}`
  return (
    <div className={`party-verre rounded-2xl px-4 py-3 flex items-center gap-4 group ${x.actif === false ? 'opacity-45' : ''}`}>
      <span className="text-xs text-slate-400 w-6 party-chiffres">{rang}</span>
      <span className="text-[11px] font-bold uppercase tracking-wider rounded-lg px-2 py-1 bg-white text-slate-500 w-[74px] text-center shrink-0">{TYPES[x.type]?.court}</span>
      <button onClick={onEdit} className="flex-1 min-w-0 text-left">
        <p className="font-semibold truncate">{x.texte || <i className="text-slate-400">(sans texte)</i>}</p>
        <p className="text-sm text-slate-500 truncate">{detail}{!ok && <span className="text-rose-600"> · incomplète</span>}</p>
      </button>
      {x.source?.url && <a href={x.source.url} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-slate-900" title={x.source.nom}><ExternalLink size={16} /></a>}
      <div className="flex items-center gap-1 text-slate-400">
        <button onClick={onHaut} className="p-1.5 hover:text-slate-900" title="Monter"><ArrowUp size={16} /></button>
        <button onClick={onBas} className="p-1.5 hover:text-slate-900" title="Descendre"><ArrowDown size={16} /></button>
        <button onClick={onActif} className="p-1.5 hover:text-slate-900" title={x.actif === false ? 'Réactiver' : 'Ne plus jouer cette question'}>{x.actif === false ? <EyeOff size={16} /> : <Eye size={16} />}</button>
        <button onClick={onDup} className="p-1.5 hover:text-slate-900" title="Dupliquer"><Copy size={16} /></button>
        <button onClick={onEdit} className="p-1.5 hover:text-slate-900" title="Modifier"><Pencil size={16} /></button>
        <button onClick={onDel} className="p-1.5 hover:text-rose-600" title="Supprimer"><Trash2 size={16} /></button>
      </div>
    </div>
  )
}

function Formulaire({ initiale, onAnnuler, onValider }) {
  const [x, setX] = useState(() => completer(initiale))
  const maj = (patch) => setX((y) => completer({ ...y, ...patch }))
  const ok = estJouable(x)
  const champ = 'w-full rounded-2xl bg-white border border-slate-200 px-4 py-3 outline-none focus:ring-4 ring-slate-200'
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/30 backdrop-blur-sm flex items-start justify-center overflow-y-auto p-4 lg:p-10" onMouseDown={(e) => { if (e.target === e.currentTarget) onAnnuler() }}>
      <div className="party w-full max-w-2xl rounded-[32px] bg-[#fbfaf8] shadow-2xl p-7">
        <div className="flex items-center">
          <p className="party-titre font-black text-2xl">{initiale.texte ? 'Modifier la question' : 'Nouvelle question'}</p>
          <button onClick={onAnnuler} className="ml-auto text-slate-400 hover:text-slate-900"><X /></button>
        </div>

        <p className="text-sm font-semibold text-slate-500 mt-6 mb-2">Catégorie</p>
        <div className="flex gap-2">
          {CATS.map((c) => (
            <button key={c} onClick={() => maj({ cat: c })} className={`party-bouton rounded-xl px-4 py-2 text-sm font-semibold ${x.cat === c ? 'text-white' : 'bg-white text-slate-600 border border-slate-200'}`} style={x.cat === c ? { background: CATEGORIES[c].couleur } : {}}>
              {CATEGORIES[c].emoji} {CATEGORIES[c].long}
            </button>
          ))}
        </div>

        <p className="text-sm font-semibold text-slate-500 mt-5 mb-2">Type de réponse</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {Object.entries(TYPES).map(([id, t]) => (
            <button key={id} onClick={() => maj({ type: id, duree: DUREE_DEFAUT[id] })} className={`party-bouton rounded-xl px-3 py-3 text-left ${x.type === id ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200'}`}>
              <p className="font-bold text-sm">{t.nom}</p>
              <p className={`text-xs mt-0.5 ${x.type === id ? 'text-white/70' : 'text-slate-500'}`}>{t.aide}</p>
            </button>
          ))}
        </div>

        <p className="text-sm font-semibold text-slate-500 mt-5 mb-2">Question</p>
        <textarea value={x.texte} onChange={(e) => maj({ texte: e.target.value })} rows={2} className={champ} placeholder={x.type === 'qui' ? 'Qui de nous… ?' : 'Ta question'} autoFocus />

        {x.type === 'qcm' && (
          <>
            <p className="text-sm font-semibold text-slate-500 mt-5 mb-2">Réponses <span className="font-normal">(clique sur le rond de la bonne réponse ; 2 à 4 réponses)</span></p>
            <div className="grid sm:grid-cols-2 gap-2">
              {x.choix.map((c, k) => (
                <div key={k} className="flex items-center gap-2 rounded-2xl p-1.5 pr-2" style={{ background: `${BOUTONS[k].couleur}18` }}>
                  <span className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: BOUTONS[k].couleur }}><Forme forme={BOUTONS[k].forme} taille={20} /></span>
                  <input value={c} onChange={(e) => { const choix = [...x.choix]; choix[k] = e.target.value; maj({ choix }) }} placeholder={`Réponse ${k + 1}`} className="flex-1 min-w-0 bg-white rounded-xl px-3 py-2 outline-none" />
                  <button onClick={() => maj({ bonne: k })} title="Bonne réponse" className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${x.bonne === k ? 'bg-emerald-500 text-white' : 'bg-white border border-slate-300 text-transparent'}`}><Check size={16} /></button>
                </div>
              ))}
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-600 mt-3">
              <input type="checkbox" checked={!!x.ordreFixe} onChange={(e) => maj({ ordreFixe: e.target.checked })} /> Garder les réponses dans cet ordre (sinon mélangées)
            </label>
          </>
        )}
        {x.type === 'vraifaux' && (
          <div className="flex gap-2 mt-5">
            {['Vrai', 'Faux'].map((t, k) => (
              <button key={t} onClick={() => maj({ bonne: k })} className={`party-bouton flex-1 rounded-2xl py-4 font-bold ${x.bonne === k ? (k === 0 ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white') : 'bg-white border border-slate-200'}`}>{x.bonne === k ? '✓ ' : ''}{t}</button>
            ))}
          </div>
        )}
        {x.type === 'estimation' && (
          <div className="flex gap-2 mt-5">
            <input type="number" value={x.reponse} onChange={(e) => maj({ reponse: Number(e.target.value) })} className={champ} placeholder="La bonne valeur" />
            <input value={x.unite || ''} onChange={(e) => maj({ unite: e.target.value })} className={`${champ} max-w-[160px]`} placeholder="Unité (km, ans…)" />
          </div>
        )}
        {x.type === 'qui' && <p className="text-sm text-slate-500 mt-3">Toujours 10 secondes, puis le résultat. Les joueurs votent pour quelqu’un de la partie. Ceux qui votent comme la majorité gagnent 500 points, et l’élu est annoncé sur la télé.</p>}

        <div className="grid sm:grid-cols-[140px_1fr] gap-3 mt-5">
          <div>
            <p className="text-sm font-semibold text-slate-500 mb-2">Temps (s)</p>
            <input type="number" min={5} max={90} value={x.duree} onChange={(e) => maj({ duree: Math.max(5, Math.min(90, Number(e.target.value) || 20)) })} className={champ} />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-500 mb-2">Source (facultatif : affichée avec un QR code)</p>
            <div className="flex gap-2">
              <input value={x.source?.nom || ''} onChange={(e) => maj({ source: { ...(x.source || {}), nom: e.target.value } })} className={`${champ} max-w-[150px]`} placeholder="RTBF, Le Soir…" />
              <input value={x.source?.url || ''} onChange={(e) => maj({ source: { ...(x.source || {}), url: e.target.value.trim() } })} className={champ} placeholder="https://…" />
            </div>
          </div>
        </div>

        <p className="text-sm font-semibold text-slate-500 mt-5 mb-2">💡 Le saviez-vous ? <span className="font-normal">(facultatif : une anecdote affichée avec la réponse)</span></p>
        <textarea value={x.info || ''} onChange={(e) => maj({ info: e.target.value })} rows={2} className={champ} placeholder="Une info marrante sur la réponse…" />

        <div className="flex items-center gap-3 mt-8">
          {!ok && <span className="text-sm text-rose-600">Il manque le texte ou la bonne réponse.</span>}
          <button onClick={onAnnuler} className="ml-auto rounded-2xl px-5 py-3 font-semibold text-slate-600 hover:bg-white">Annuler</button>
          <button disabled={!ok} onClick={() => onValider({ ...x, texte: x.texte.trim(), info: (x.info || '').trim() || null, source: x.source?.url ? x.source : null })} className="party-bouton rounded-2xl bg-slate-900 text-white px-6 py-3 font-bold disabled:opacity-30">Enregistrer</button>
        </div>
      </div>
    </div>
  )
}
