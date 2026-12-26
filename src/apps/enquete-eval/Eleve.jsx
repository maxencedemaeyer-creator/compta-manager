import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Volume2 } from 'lucide-react'
import { ECHELLES } from './questionnaire.js'
import { envoyerReponse, lireConfigUneFois, useConfig, useConnexion } from './acces.js'
import { decouper, estFinEtape, etapeDe, texteALire } from './parcours.js'
import { Arrivee, Chemin, ChoixCompagnon, Decor, Pause } from './Voyage.jsx'

// =============================================================
//  Parcours de l'élève : accueil → qui es-tu ? → compagnon → 1 question par écran → merci.
//  Les questions sont découpées en étapes de voyage avec une courte pause entre deux (parcours.js, Voyage.jsx).
//  Gros boutons, mots simples, échelles visuelles. Chaque question peut être passée.
// =============================================================

function lire(texte) {
  if (!('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(texte)
  u.lang = 'fr-FR'
  u.rate = 0.9
  window.speechSynthesis.speak(u)
}

// Résumé oral de la page d'accueil, pour les élèves qui lisent difficilement
const CONSIGNES_LUES = 'D’accord, je te lis tout. Ce n’est pas un test : il n’y a pas de bonne ou de mauvaise réponse, et pas de note. Pense aux évaluations de cette année, et réponds comme c’est vraiment pour toi. Seuls les adultes de l’école liront tes réponses, et ils verront ton nom. Tu peux passer une question si tu préfères ne pas répondre.'

const FOND = 'min-h-[100dvh] bg-gradient-to-b from-sky-50 via-white to-amber-50 text-slate-800'
const BOUTON = 'rounded-2xl bg-sky-600 px-6 py-3 text-lg font-bold text-white shadow-md active:scale-95 transition disabled:opacity-40'

// ---------- Échelles visuelles ----------
function EchelleVisuelle({ echelle, valeur, onChoisir }) {
  const e = ECHELLES[echelle] || ECHELLES.accord
  return (
    <div className="grid grid-cols-5 gap-2 sm:gap-3">
      {e.libelles.map((lib, i) => {
        const n = i + 1
        const actif = valeur === n
        return (
          <button
            key={n}
            type="button"
            onClick={() => onChoisir(n)}
            aria-pressed={actif}
            className={`flex flex-col items-center justify-between gap-2 rounded-2xl border-4 bg-white p-2 pb-3 shadow-sm transition active:scale-95 ${actif ? 'border-sky-500 bg-sky-50 scale-105' : 'border-transparent'}`}
            style={{ minHeight: 'clamp(132px, 24vh, 230px)' }}
          >
            <div className="flex h-16 items-end justify-center lg:h-24 2xl:h-28">
              {e.visuel === 'visages' && <span className="text-5xl leading-none lg:text-7xl 2xl:text-8xl">{e.emojis[i]}</span>}
              {e.visuel === 'barres' && (
                <div className="flex items-end gap-0.5">
                  {[1, 2, 3, 4, 5].map((b) => (
                    <div key={b} className="w-2.5 rounded-sm sm:w-3" style={{ height: 8 + b * 10, background: b <= n ? '#0ea5e9' : '#dbe4ee' }} />
                  ))}
                </div>
              )}
              {e.visuel === 'ronds' && <div className="rounded-full bg-sky-500" style={{ width: 14 + n * 9, height: 14 + n * 9, opacity: 0.35 + n * 0.13 }} />}
            </div>
            <span className="text-center text-[13px] font-semibold leading-tight sm:text-sm lg:text-base">{lib}</span>
          </button>
        )
      })}
    </div>
  )
}

function Curseur({ question, valeur, onChoisir }) {
  const [v, setV] = useState(valeur ?? 5)
  const touche = valeur !== undefined && valeur !== null
  const visage = ['😄', '😄', '🙂', '🙂', '😐', '😐', '😟', '😟', '😰', '😰', '😱'][v]
  const [bas, haut] = question.aide || ['Pas du tout', 'Énormément']
  const maj = (x) => { setV(x); onChoisir(x) }
  return (
    <div className="mx-auto max-w-lg rounded-3xl bg-white p-5 shadow-sm lg:max-w-2xl lg:p-8">
      <div className="text-center text-7xl lg:text-8xl">{visage}</div>
      <div className="mt-1 text-center text-3xl font-extrabold tabular-nums text-sky-700">{touche ? v : '?'}</div>
      <input
        type="range" min="0" max="10" step="1" value={v}
        onChange={(e) => maj(Number(e.target.value))}
        onPointerUp={() => maj(v)}
        onKeyUp={() => maj(v)}
        aria-label={question.texte}
        className="mt-3 h-10 w-full cursor-pointer accent-sky-600"
        style={{ touchAction: 'pan-y' }}
      />
      <div className="flex justify-between text-sm font-semibold text-slate-600"><span>{bas}</span><span className="text-right">{haut}</span></div>
      {!touche && <p className="mt-3 text-center text-sm text-slate-500">Touche la barre pour répondre 👆</p>}
    </div>
  )
}

function Choix({ question, valeur, onChoisir, multi }) {
  const options = question.options || []
  const choisi = (o) => (multi ? Array.isArray(valeur) && valeur.includes(o) : valeur === o)
  const clic = (o) => {
    if (!multi) return onChoisir(o)
    const liste = Array.isArray(valeur) ? valeur : []
    onChoisir(liste.includes(o) ? liste.filter((x) => x !== o) : [...liste, o])
  }
  return (
    <div className="mx-auto grid max-w-3xl gap-2 sm:grid-cols-2">
      {options.map((o) => (
        <button
          key={o} type="button" onClick={() => clic(o)} aria-pressed={choisi(o)}
          className={`flex items-center gap-3 rounded-2xl border-4 bg-white px-4 py-3 text-left text-lg font-semibold shadow-sm transition active:scale-[0.98] ${choisi(o) ? 'border-sky-500 bg-sky-50' : 'border-transparent'}`}
        >
          <span className={`flex h-7 w-7 shrink-0 items-center justify-center border-2 ${multi ? 'rounded-md' : 'rounded-full'} ${choisi(o) ? 'border-sky-600 bg-sky-600 text-white' : 'border-slate-300'}`}>
            {choisi(o) && <Check size={18} strokeWidth={4} />}
          </span>
          {o}
        </button>
      ))}
    </div>
  )
}

// ---------- Page ----------
export default function Eleve({ retour, base }) {
  const { pret, erreur } = useConnexion()
  const { config, charge } = useConfig(pret)
  const questions = useMemo(() => config.questions.filter((q) => q.actif !== false), [config.questions])

  const [etape, setEtape] = useState('accueil') // accueil | identite | compagnon | quiz | envoi | merci
  const [identite, setIdentite] = useState({ prenom: '', nom: '', classe: '', autre: '' })
  const [reponses, setReponses] = useState({})
  const [i, setI] = useState(0)
  const etapes = useMemo(() => decouper(questions.length), [questions.length])
  const [compagnon, setCompagnon] = useState('')
  const [pause, setPause] = useState(null) // numéro de l'étape qui vient de finir, ou null
  const [lecture, setLecture] = useState(false) // lire chaque question à voix haute
  const debut = useRef(0)
  const [finies, setFinies] = useState([]) // étapes dont la pause a déjà été vue (retour en arrière)
  const [problemeEnvoi, setProblemeEnvoi] = useState('')
  const delai = useRef(null)
  useEffect(() => () => { clearTimeout(delai.current); window.speechSynthesis?.cancel() }, [])

  const classe = identite.classe === '__autre' ? identite.autre.trim() : identite.classe
  const identiteOk = identite.prenom.trim() && identite.nom.trim() && classe

  const q = questions[i]
  const v = q ? reponses[q.id] : undefined
  const repondu = q && (q.type === 'texte' ? true : q.type === 'multi' ? Array.isArray(v) && v.length > 0 : v !== undefined && v !== null && v !== '')

  const numero = etapeDe(etapes, i)
  const lieu = etapes[pause ?? numero]

  // Question suivante, avec une pause si l'étape se termine (une seule fois par étape)
  const avancer = () => {
    window.speechSynthesis?.cancel()
    if (estFinEtape(etapes, i) && !finies.includes(numero)) {
      setFinies([...finies, numero])
      setPause(numero)
    }
    setI(i + 1)
  }
  const suivant = () => {
    clearTimeout(delai.current)
    if (i + 1 >= questions.length) envoyer()
    else avancer()
  }
  const choisir = (val, auto = false) => {
    setReponses((r) => ({ ...r, [q.id]: val }))
    if (auto && i + 1 < questions.length) {
      clearTimeout(delai.current)
      delai.current = setTimeout(avancer, 350)
    }
  }
  // Lecture automatique de chaque nouvelle question (si l'élève l'a demandée)
  const aLire = lecture && etape === 'quiz' && pause === null ? q : null
  useEffect(() => { if (aLire) lire(texteALire(aLire)) }, [aLire])

  const passer = () => {
    setReponses((r) => { const { [q.id]: _, ...reste } = r; return reste })
    suivant()
  }

  async function envoyer(dernieres = reponses) {
    setEtape('envoi')
    setProblemeEnvoi('')
    try {
      // On reprend le questionnaire à jour au moment de l'envoi (le prof a pu le modifier)
      const cfg = await lireConfigUneFois().catch(() => config)
      await envoyerReponse({
        nom: identite.nom.trim(), prenom: identite.prenom.trim(), classe,
        passation: cfg.passation,
        reponses: nettoyer(dernieres, questions),
        questionnaire: questions,
        dureeSec: Math.round((Date.now() - debut.current) / 1000),
      })
      setEtape('merci')
    } catch (e) {
      setProblemeEnvoi(e.message || 'Envoi impossible')
      setEtape('quiz')
    }
  }

  function recommencer() {
    setIdentite({ prenom: '', nom: '', classe: '', autre: '' })
    setReponses({})
    setI(0)
    setLecture(false)
    setCompagnon('')
    setPause(null)
    setFinies([])
    setEtape('accueil')
  }

  if (erreur) return <div className={`${FOND} flex items-center justify-center p-6 text-center`}>Connexion impossible : {erreur}</div>
  if (!pret || !charge) return <div className={`${FOND} flex items-center justify-center text-lg`}>Un instant…</div>

  const enVoyage = etape === 'quiz' || etape === 'envoi'
  return (
    <div className={`${FOND} font-['Lexend',system-ui,sans-serif]`} style={enVoyage && lieu ? { backgroundImage: `linear-gradient(${lieu.fond[0]}, ${lieu.fond[1]})` } : undefined}>
      {enVoyage && lieu && <Decor lieu={lieu} />}
      <div className="relative mx-auto flex min-h-[100dvh] max-w-5xl flex-col justify-center px-4 py-3">
        {etape === 'accueil' && (
          <div className="text-center">
            {retour && <Link to={retour} className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500"><ArrowLeft size={16} />Retour</Link>}
            <div className="text-7xl">🎒</div>
            <h1 className="mt-3 text-3xl font-extrabold text-sky-800">Le grand voyage</h1>
            <p className="mt-1 text-lg text-slate-600">{etapes.length} étapes pour parler des évaluations</p>
            <div className="mx-auto mt-5 max-w-md space-y-3 rounded-3xl bg-white p-5 text-left text-lg shadow-sm">
              <p>👋 Ici, <b>ce n’est pas un test</b>. Il n’y a <b>pas de bonne ou de mauvaise réponse</b>, et il n’y a pas de note.</p>
              <p>On veut juste savoir comment tu te sens avant une évaluation, pour mieux t’aider.</p>
              <p>🗓️ Pense aux <b>évaluations de cette année</b> (interros, contrôles, bilans). Réponds comme c’est <b>vraiment</b> pour toi, pas comme il faudrait.</p>
              <p>🔒 Tes réponses sont lues seulement par les adultes de l’école (ils verront ton nom).</p>
              <p>Tu peux passer une question si tu préfères ne pas répondre.</p>
            </div>
            {'speechSynthesis' in window && (
              <button type="button" aria-pressed={lecture} onClick={() => { if (lecture) window.speechSynthesis.cancel(); else lire(CONSIGNES_LUES); setLecture(!lecture) }}
                className={`mt-4 inline-flex items-center gap-2 rounded-2xl border-4 bg-white px-5 py-2.5 text-lg font-semibold shadow-sm ${lecture ? 'border-sky-500 bg-sky-50 text-sky-800' : 'border-transparent'}`}>
                <Volume2 size={22} />{lecture ? 'Je te lis tout ✓' : 'Lis-moi les questions'}
              </button>
            )}
            <br />
            <button type="button" className={`${BOUTON} mt-6`} onClick={() => setEtape('identite')}>C’est parti ! <ArrowRight className="ml-1 inline" size={22} /></button>
            <div className="mt-10"><Link to={`${base}/enseignant`} className="text-xs text-slate-400">Espace enseignant</Link></div>
          </div>
        )}

        {etape === 'identite' && (
          <div>
            <h2 className="text-center text-2xl font-extrabold text-sky-800">Qui es-tu ?</h2>
            <div className="mx-auto mt-5 max-w-md space-y-4">
              <label className="block"><span className="text-lg font-semibold">Ton prénom</span>
                <input value={identite.prenom} onChange={(e) => setIdentite({ ...identite, prenom: e.target.value })} autoComplete="off" className="mt-1 w-full rounded-2xl border-4 border-transparent bg-white p-3 text-xl shadow-sm outline-none focus:border-sky-400" />
              </label>
              <label className="block"><span className="text-lg font-semibold">Ton nom</span>
                <input value={identite.nom} onChange={(e) => setIdentite({ ...identite, nom: e.target.value })} autoComplete="off" className="mt-1 w-full rounded-2xl border-4 border-transparent bg-white p-3 text-xl shadow-sm outline-none focus:border-sky-400" />
              </label>
              <div>
                <div className="text-lg font-semibold">Ta classe</div>
                <div className="mt-1 flex flex-wrap gap-2">
                  {[...config.classes, '__autre'].map((c) => (
                    <button key={c} type="button" onClick={() => setIdentite({ ...identite, classe: c })} aria-pressed={identite.classe === c}
                      className={`rounded-2xl border-4 bg-white px-5 py-2 text-xl font-bold shadow-sm ${identite.classe === c ? 'border-sky-500 bg-sky-50' : 'border-transparent'}`}>
                      {c === '__autre' ? 'Autre' : c}
                    </button>
                  ))}
                </div>
                {identite.classe === '__autre' && (
                  <input value={identite.autre} onChange={(e) => setIdentite({ ...identite, autre: e.target.value })} placeholder="Écris ta classe" className="mt-2 w-full rounded-2xl border-4 border-transparent bg-white p-3 text-xl shadow-sm outline-none focus:border-sky-400" />
                )}
              </div>
              <div className="flex justify-between pt-3">
                <button type="button" className="rounded-2xl px-4 py-3 text-slate-500" onClick={() => setEtape('accueil')}><ArrowLeft className="mr-1 inline" size={18} />Retour</button>
                <button type="button" className={BOUTON} disabled={!identiteOk || questions.length === 0} onClick={() => setEtape('compagnon')}>Suivant <ArrowRight className="ml-1 inline" size={22} /></button>
              </div>
            </div>
          </div>
        )}

        {etape === 'compagnon' && <ChoixCompagnon onChoisir={(c) => { setCompagnon(c); debut.current = Date.now(); setEtape('quiz') }} />}

        {enVoyage && pause !== null && <Pause key={pause} etapes={etapes} finie={pause} compagnon={compagnon} onContinuer={() => setPause(null)} />}

        {enVoyage && pause === null && q && (
          <div>
            <Chemin etapes={etapes} numero={numero} i={i} total={questions.length} compagnon={compagnon} />

            <div key={q.id} className="ee-entree">
            <div className="flex items-start justify-center gap-3 px-1 py-3">
              <h2 className="text-center text-xl font-extrabold leading-snug sm:text-2xl lg:text-3xl">{q.texte}</h2>
              <button type="button" onClick={() => lire(texteALire(q))} aria-label="Écouter la question" className="mt-0.5 shrink-0 rounded-full bg-white p-2.5 text-sky-700 shadow"><Volume2 size={22} /></button>
            </div>

            <div className="mt-2">
              {q.type === 'echelle' && <EchelleVisuelle echelle={q.echelle} valeur={v} onChoisir={(n) => choisir(n, true)} />}
              {q.type === 'curseur' && <Curseur key={q.id} question={q} valeur={v} onChoisir={(n) => choisir(n)} />}
              {q.type === 'choix' && <Choix question={q} valeur={v} onChoisir={(o) => choisir(o, true)} />}
              {q.type === 'multi' && <Choix question={q} valeur={v} multi onChoisir={(l) => choisir(l)} />}
              {q.type === 'texte' && (
                <textarea value={v || ''} onChange={(e) => choisir(e.target.value)} rows={4} maxLength={400} placeholder="Écris ici…"
                  className="mx-auto block w-full max-w-xl rounded-2xl border-4 border-transparent bg-white p-3 text-lg shadow-sm outline-none focus:border-sky-400" />
              )}
            </div>
            </div>

            {problemeEnvoi && <p className="mt-4 rounded-xl bg-red-50 p-3 text-center text-red-700">L’envoi n’a pas marché ({problemeEnvoi}). Appuie encore sur « Envoyer ».</p>}

            <div className="mt-5 flex items-center justify-between">
              <button type="button" disabled={i === 0 || etape === 'envoi'} onClick={() => { clearTimeout(delai.current); setI(i - 1) }} className="rounded-2xl px-4 py-3 text-slate-500 disabled:opacity-30"><ArrowLeft className="mr-1 inline" size={18} />Avant</button>
              {q.type !== 'texte' && <button type="button" disabled={etape === 'envoi'} onClick={passer} className="text-sm text-slate-400 underline">Je préfère passer</button>}
              {(['curseur', 'multi', 'texte'].includes(q.type) || i + 1 >= questions.length) && (
                <button type="button" className={BOUTON} disabled={(!repondu && q.type !== 'texte') || etape === 'envoi'} onClick={suivant}>
                  {etape === 'envoi' ? 'Envoi…' : i + 1 >= questions.length ? 'Envoyer' : 'Suivant'}
                </button>
              )}
              {!(['curseur', 'multi', 'texte'].includes(q.type) || i + 1 >= questions.length) && <span className="w-24" />}
            </div>
          </div>
        )}

        {etape === 'merci' && (
          <div className="text-center">
            <Arrivee etapes={etapes} compagnon={compagnon} />
            <h2 className="mt-3 text-3xl font-extrabold text-emerald-700">Merci {identite.prenom} !</h2>
            <p className="mx-auto mt-4 max-w-md text-lg">Tu es arrivé·e dans les étoiles, avec tous tes souvenirs. Tes réponses sont bien envoyées.</p>
            <p className="mx-auto mt-3 max-w-md rounded-2xl bg-white p-4 text-base shadow-sm">💬 Si tu te sens stressé·e ou mal à l’aise, tu peux en parler à ton enseignant·e quand tu veux. Ce n’est jamais bête d’en parler.</p>
            <button type="button" className={`${BOUTON} mt-8`} onClick={recommencer}>Un autre élève</button>
          </div>
        )}

        {enVoyage && !q && <p className="pt-10 text-center">Il n’y a pas de questions pour le moment.</p>}
      </div>
    </div>
  )
}

// Ne garde que des réponses valides, sans valeur vide (Firestore refuse `undefined`)
function nettoyer(reponses, questions) {
  const res = {}
  for (const q of questions) {
    const v = reponses[q.id]
    if (v === undefined || v === null || v === '') continue
    if (Array.isArray(v) && !v.length) continue
    res[q.id] = typeof v === 'string' ? v.trim() : v
  }
  return res
}
