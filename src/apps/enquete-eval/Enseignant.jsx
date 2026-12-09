import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ChevronDown, ClipboardCopy, Download, FlaskConical, Lock, Trash2 } from 'lucide-react'
import { BLOCS, COMPOSITES, INDICES, couleurIndice, nomIndice, scienceIndice, sensIndice, texteReponse } from './questionnaire.js'
import { REFERENCES, REFS_METHODE, citationApa, refsCourtes } from './references.js'
import { CODE_ENSEIGNANT, MIN_POUR_CORRELATION } from './reglages.js'
import { PROFILS, arrondi, correlationsAvecStress, enrichir, fiabilites, forceMots, hypotheses, indiceParChoix, kruskalWallis, lectureAlpha, matriceIndices, questionsConnues, questionsUtiles, repartition, resumeParBloc, resumeQualite, stressParChoix, stressParGroupe } from './analyse.js'
import { construireFeuilles, fabriquerXlsx, telecharger, TYPE_XLSX, versCsv } from './exportExcel.js'
import { supprimerReponse, useConfig, useConnexion, useReponses } from './acces.js'
import { Barres, Jauge, MatriceCorrelations, NuageStressPrepa } from './graphiques.jsx'
import EditeurQuestions from './EditeurQuestions.jsx'

const CLE_SESSION = 'enqueteEvalProf'
// Blocs présents dans les questions, dans l'ordre logique de BLOCS
const blocsDe = (questions) => Object.keys(BLOCS).filter((b) => questions.some((q) => q.bloc === b))
const CARTE = 'rounded-xl border border-slate-200 bg-white p-3.5'

function Code({ onOk, retour }) {
  const [v, setV] = useState('')
  const [faux, setFaux] = useState(false)
  const essayer = (e) => {
    e.preventDefault()
    if (v === CODE_ENSEIGNANT) { sessionStorage.setItem(CLE_SESSION, '1'); onOk() } else { setFaux(true); setV('') }
  }
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-slate-100 p-4">
      <form onSubmit={essayer} className="w-full max-w-xs rounded-3xl bg-white p-6 text-center shadow">
        <Lock className="mx-auto text-sky-700" size={36} />
        <h1 className="mt-2 text-xl font-bold">Espace enseignant</h1>
        <p className="text-sm text-slate-500">Enquête sur les évaluations</p>
        <input type="password" inputMode="numeric" autoFocus value={v} onChange={(e) => { setV(e.target.value); setFaux(false) }} placeholder="Code" aria-label="Code"
          className="mt-4 w-full rounded-xl border border-slate-300 p-3 text-center text-2xl tracking-[0.4em]" />
        {faux && <p className="mt-2 text-sm text-red-600">Ce n’est pas le bon code.</p>}
        <button className="mt-4 w-full rounded-xl bg-sky-600 py-3 font-bold text-white">Entrer</button>
        {retour && <Link to={retour} className="mt-4 inline-block text-xs text-slate-400">← Retour</Link>}
      </form>
    </div>
  )
}

// Petite ligne « formulation scientifique » sous une question
function Sci({ q }) {
  if (!q.sci?.formulation) return null
  return <div className="mt-0.5 text-xs italic leading-snug text-indigo-700">🔬 {q.sci.formulation}{q.sci.refs?.length ? <span className="not-italic text-slate-400"> — {refsCourtes(q.sci.refs)}</span> : null}</div>
}

function Tuile({ cle, moyenne, n, science }) {
  const c = couleurIndice(cle)
  return (
    <div className={CARTE}>
      <div className="flex items-baseline justify-between gap-2">
        <div className="text-sm font-semibold" style={{ color: c }}>{nomIndice(cle)}</div>
        <div className="text-2xl font-extrabold tabular-nums">{moyenne === null ? '—' : Math.round(moyenne)}</div>
      </div>
      <Jauge valeur={moyenne} couleur={c} />
      <div className="mt-1.5 text-[11px] leading-tight text-slate-500">{sensIndice(cle)} · n = {n}</div>
      {science && scienceIndice(cle)?.construit && <div className="mt-1 text-[11px] italic leading-tight text-indigo-700">🔬 {scienceIndice(cle).construit}</div>}
    </div>
  )
}

function Vue({ lignes, questions, science }) {
  const resume = resumeParBloc(lignes)
  const stressBins = useMemo(() => {
    const bins = ['0-20', '20-40', '40-60', '60-80', '80-100'].map((l) => ({ libelle: l, n: 0 }))
    const xs = lignes.map((l) => l.ind.stress).filter((x) => x !== null)
    xs.forEach((x) => { bins[Math.min(4, Math.floor(x / 20))].n += 1 })
    return bins.map((b) => ({ ...b, pct: xs.length ? (b.n / xs.length) * 100 : 0 }))
  }, [lignes])
  const parNiveau = stressParGroupe(lignes, 'niveau')
  const parClasse = stressParGroupe(lignes, 'classe')
  const blocsAffiches = blocsDe(questions)
  return (
    <div className="space-y-3">
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7">{resume.map((r) => <Tuile key={r.bloc} cle={r.bloc} moyenne={r.moyenne} n={r.n} science={science} />)}</div>
      <div className="grid gap-3 lg:grid-cols-2">
        <div className={CARTE}>
          <h3 className="mb-3 font-bold">Combien d’élèves à chaque niveau de stress ?</h3>
          <Barres parts={stressBins} couleur="#e4572e" />
        </div>
        <div className={CARTE}>
          <h3 className="mb-3 font-bold">Stress moyen par niveau et par classe</h3>
          <Barres parts={[...parNiveau, ...parClasse].map((g) => ({ libelle: `${g.groupe} (n=${g.n})`, n: Math.round(g.moyenne), pct: 0 }))} couleur="#e4572e" pourcent={false} />
          <p className="mt-2 text-xs text-slate-500">Indice moyen de 0 à 100.</p>
        </div>
      </div>
      <div className={CARTE}>
        <h3 className="mb-1 font-bold">Réponses question par question</h3>
        <p className="mb-3 text-xs text-slate-500">Une barre = le nombre d’élèves qui ont choisi cette réponse.</p>
        {blocsAffiches.map((bloc) => (
          <details key={bloc} className="border-t border-slate-100 py-2">
            <summary className="cursor-pointer text-sm font-semibold" style={{ color: BLOCS[bloc].couleur }}>{BLOCS[bloc].nom} <span className="font-normal text-slate-400">· {science && BLOCS[bloc].sci?.construit ? BLOCS[bloc].sci.construit : BLOCS[bloc].description}</span></summary>
            <div className="mt-3 grid gap-x-10 gap-y-4 xl:grid-cols-2">
              {questions.filter((q) => q.bloc === bloc && q.type !== 'texte').map((q) => {
                const { parts, total } = repartition(lignes, q)
                return (
                  <div key={q.id}>
                    <div className="mb-1.5 text-sm font-medium">{q.texte} <span className="text-xs font-normal text-slate-400">({total} réponses)</span>{science && <Sci q={q} />}</div>
                    <Barres parts={parts} couleur={BLOCS[bloc].couleur} />
                  </div>
                )
              })}
              {questions.filter((q) => q.bloc === bloc && q.type === 'texte').map((q) => (
                <div key={q.id}>
                  <div className="mb-1.5 text-sm font-medium">{q.texte}{science && <Sci q={q} />}</div>
                  <ul className="list-disc pl-5 text-sm text-slate-700">{lignes.filter((l) => l.reponses?.[q.id]).map((l) => <li key={l.id}>{l.reponses[q.id]} <span className="text-slate-400">— {l.prenom}, {l.classe}</span></li>)}</ul>
                </div>
              ))}
            </div>
          </details>
        ))}
      </div>
    </div>
  )
}

function Profils({ lignes, questions }) {
  const avecProfil = lignes.filter((l) => l.profil)
  const quand = questions.find((q) => q.id === 'etude_quand')
  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="space-y-3">
      <div className={CARTE}>
        <h3 className="font-bold">Carte des élèves : préparation × stress</h3>
        <p className="mb-2 text-xs text-slate-500">Un point = un élève (survole-le pour voir son nom). Les pointillés sont les seuils des profils.</p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 pb-2 text-xs">{Object.entries(PROFILS).map(([k, p]) => <span key={k} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: p.couleur }} />{p.nom}</span>)}</div>
        <NuageStressPrepa lignes={lignes} />
      </div>
      <PressionEtEtude lignes={lignes} quand={quand} />
      </div>
      <div className="grid content-start gap-3 md:grid-cols-2">
        {Object.entries(PROFILS).map(([k, p]) => {
          const membres = avecProfil.filter((l) => l.profil === k)
          const moy = (cle) => { const xs = membres.map((l) => l.ind[cle]).filter((x) => x !== null); return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null }
          return (
            <div key={k} className={CARTE} style={{ borderTop: `4px solid ${p.couleur}` }}>
              <div className="flex items-baseline justify-between"><h3 className="font-bold">{p.nom}</h3><span className="text-2xl font-extrabold tabular-nums">{membres.length}<span className="ml-1 text-sm font-normal text-slate-500">({avecProfil.length ? Math.round((membres.length / avecProfil.length) * 100) : 0} %)</span></span></div>
              <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                {['stress', 'pression', 'preparation', 'autoeval', 'methodes', 'confiance', 'soutien'].map((c) => <span key={c} className="rounded-full bg-slate-100 px-2 py-0.5">{nomIndice(c).replace(' (global)', '').replace(' (globale)', '')} {moy(c) === null ? '—' : Math.round(moy(c))}</span>)}
              </div>
              <p className="mt-2 text-sm text-slate-600">💡 <i>Piste à discuter :</i> {p.piste}</p>
              {membres.length > 0 && <details className="mt-2 text-sm"><summary className="cursor-pointer text-slate-500">Voir les élèves</summary><p className="mt-1 text-slate-700">{membres.map((l) => `${l.prenom} ${l.nom} (${l.classe})`).join(' · ')}</p></details>}
            </div>
          )
        })}
      </div>
      <p className="text-xs text-slate-500 xl:col-span-2">Les profils croisent l’indice de stress et l’indice de préparation avec des seuils fixes (réglables dans <code>reglages.js</code>). Ce sont des repères pour discuter, pas des diagnostics.</p>
    </div>
  )
}

function PressionEtEtude({ lignes, quand }) {
  return (
    <>
      <div className={CARTE}>
        <h3 className="font-bold">Pression forte (maison, classe ou soi-même)</h3>
        <p className="text-sm text-slate-600">{lignes.filter((l) => l.pressionForte).length} élève(s) ont un indice de pression ≥ 60 : {lignes.filter((l) => l.pressionForte).map((l) => `${l.prenom} ${l.nom}`).join(', ') || 'aucun'}.</p>
      </div>
      {quand && (
        <div className={CARTE}>
          <h3 className="mb-1 font-bold">Qui étudie, quand, et quel stress ?</h3>
          <p className="mb-3 text-xs text-slate-500">Stress moyen (0-100) selon le moment où l’élève commence à étudier.</p>
          <Barres parts={stressParChoix(lignes, quand).map((g) => ({ libelle: `${g.choix} (n=${g.n})`, n: Math.round(g.moyenne), pct: 0 }))} couleur="#e4572e" pourcent={false} />
        </div>
      )}
    </>
  )
}

const virgule = (x, d = 2) => x.toFixed(d).replace('.', ',')
const texteP = (p) => (p < 0.001 ? 'p < 0,001' : `p = ${virgule(p, 3)}`)

// Résultat d'un test de Kruskal-Wallis, en clair
function LigneKW({ kw }) {
  if (!kw) return <p className="mt-1 text-xs text-slate-400">Test non calculable (trop peu d’élèves par groupe).</p>
  const net = kw.p < 0.05
  return (
    <p className={`mt-1 text-xs ${net ? 'text-emerald-700' : 'text-slate-500'}`}>
      Kruskal-Wallis : H({kw.ddl}) = {virgule(kw.H)}, {texteP(kw.p)}, ε² = {virgule(kw.eps2)} (effet {kw.effet}), N = {kw.N}.{' '}
      {net ? <b>Les groupes diffèrent nettement.</b> : 'Pas de différence nette entre les groupes.'}
    </p>
  )
}

function BarresGroupes({ g, couleur }) {
  return <Barres parts={g.map((x) => ({ libelle: `${x.choix} (n=${x.n})`, n: Math.round(x.moyenne), pct: 0 }))} couleur={couleur} pourcent={false} />
}

// Comparaison de groupes : un indice au choix × chaque question à choix
function ComparaisonGroupes({ lignes, questions }) {
  const [cle, setCle] = useState('stress')
  return (
    <div className={CARTE}>
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <h3 className="font-bold">Comparaison de groupes :</h3>
        <select value={cle} onChange={(e) => setCle(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm" aria-label="Indice comparé">
          {INDICES.map((c) => <option key={c} value={c}>{nomIndice(c)}</option>)}
        </select>
      </div>
      <p className="mb-3 text-xs text-slate-500">Moyenne de l’indice (0-100) des élèves ayant choisi chaque réponse. Test de Kruskal-Wallis (comparaison de groupes sur les rangs, robuste aux petits effectifs) et taille d’effet ε². Groupes de moins de 2 élèves ignorés dans le test ; attention aux petits n.</p>
      <div className="space-y-5">
        {questions.map((q) => {
          const g = indiceParChoix(lignes, q, cle)
          if (!g.length) return null
          const kw = q.type === 'choix' ? kruskalWallis(g.map((x) => x.valeurs)) : null
          return (
            <div key={q.id}>
              <div className="mb-1 text-sm font-medium">{q.texte}</div>
              <BarresGroupes g={g} couleur={couleurIndice(cle)} />
              {q.type === 'choix' ? <LigneKW kw={kw} /> : <p className="mt-1 text-xs text-slate-400">Plusieurs choix possibles : groupes qui se recouvrent, pas de test.</p>}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// Hypothèse « fratrie » : rang dans la fratrie × pression des parents (et stress)
function Fratrie({ lignes, q }) {
  const pp = indiceParChoix(lignes, q, 'pression_parents')
  const st = indiceParChoix(lignes, q, 'stress')
  if (!pp.length) return null
  return (
    <div className={CARTE} style={{ borderTop: `4px solid ${couleurIndice('pression_parents')}` }}>
      <h3 className="font-bold">Hypothèse : la place dans la fratrie et la pression des parents</h3>
      <p className="mb-3 text-xs text-slate-500">Les parents investiraient davantage (et attendraient plus) des aîné·es et des enfants uniques (Hotz & Pantano, 2015 ; Falbo & Polit, 1986 ; Downey, 1995).</p>
      <div className="grid gap-4 md:grid-cols-2">
        <div><div className="mb-1 text-sm font-semibold" style={{ color: couleurIndice('pression_parents') }}>Pression des parents (moyenne 0-100)</div><BarresGroupes g={pp} couleur={couleurIndice('pression_parents')} /><LigneKW kw={kruskalWallis(pp.map((x) => x.valeurs))} /></div>
        <div><div className="mb-1 text-sm font-semibold" style={{ color: couleurIndice('stress') }}>Stress (moyenne 0-100)</div><BarresGroupes g={st} couleur={couleurIndice('stress')} /><LigneKW kw={kruskalWallis(st.map((x) => x.valeurs))} /></div>
      </div>
    </div>
  )
}

function Facteurs({ lignes, questions }) {
  const assez = lignes.length >= MIN_POUR_CORRELATION
  const corr = useMemo(() => (assez ? correlationsAvecStress(lignes, questions) : []), [lignes, questions, assez])
  const hyp = hypotheses(corr)
  const matrice = useMemo(() => (assez ? matriceIndices(lignes) : null), [lignes, assez])
  const choixQuestions = questions.filter((q) => ['choix', 'multi'].includes(q.type) && !q.ordonne)
  if (!assez) return <div className={CARTE}>Il faut au moins {MIN_POUR_CORRELATION} réponses pour calculer des liens (là : {lignes.length}).</div>
  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <div className="space-y-3">
      <div className={CARTE}>
        <h3 className="mb-2 font-bold">Hypothèses à discuter</h3>
        {hyp.length === 0 ? <p className="text-sm text-slate-500">Aucun lien assez net pour l’instant (avec peu d’élèves, c’est normal).</p> : (
          <ul className="space-y-1.5 text-sm">{hyp.map((h) => <li key={h.texte}>• {h.texte} <span className="text-slate-400">({h.force}, ρ = {h.rho.toFixed(2).replace('.', ',')}, n = {h.n})</span></li>)}</ul>
        )}
        <p className="mt-3 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-800">⚠ Une corrélation montre que deux choses vont ensemble, pas que l’une <b>cause</b> l’autre (ex. un enfant stressé étudie peut-être plus <i>parce qu’il</i> est stressé). Avec ~80 élèves, seuls les liens moyens à forts sont fiables. Ce sont des pistes pour votre réflexion.</p>
      </div>
      <div className={CARTE}>
        <h3 className="mb-1 font-bold">Qu’est-ce qui va avec le stress ? (du lien le plus fort au plus faible)</h3>
        <p className="mb-3 text-xs text-slate-500">ρ de Spearman entre l’indice de stress et chaque facteur. À droite (orange) : plus le facteur est élevé, plus le stress l’est. À gauche (bleu) : l’inverse.</p>
        <div className="space-y-1">
          {corr.slice(0, 20).map((c) => (
            <div key={c.variable.cle} className="flex items-center gap-2 text-sm">
              <div className="w-1/2 min-w-0 truncate text-right text-slate-600" title={c.variable.question?.sci?.formulation || scienceIndice(c.variable.bloc)?.construit || c.variable.nom}>{c.variable.nom}</div>
              <div className="relative h-4 flex-1 rounded bg-slate-50">
                <div className="absolute inset-y-0 left-1/2 w-px bg-slate-300" />
                <div className="absolute inset-y-0 rounded" style={{ background: c.res.rho >= 0 ? '#e4572e' : '#3b82c4', opacity: c.res.p < 0.05 ? 1 : 0.35, left: c.res.rho >= 0 ? '50%' : `${50 + c.res.rho * 50}%`, width: `${Math.abs(c.res.rho) * 50}%` }} />
              </div>
              <div className="w-28 shrink-0 text-xs tabular-nums text-slate-500">{c.res.rho.toFixed(2).replace('.', ',')} · {forceMots(c.res.rho).replace('lien ', '')}</div>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">Barres pâles = lien pas assez net (p ≥ 0,05).</p>
      </div>
      </div>
      <div className="space-y-3">
      {questions.find((q) => q.id === 'fratrie') && <Fratrie lignes={lignes} q={questions.find((q) => q.id === 'fratrie')} />}
      <div className={CARTE}>
        <h3 className="mb-2 font-bold">Les indices entre eux</h3>
        <div className="overflow-x-auto"><MatriceCorrelations blocs={INDICES} matrice={matrice} /></div>
      </div>
      <ComparaisonGroupes lignes={lignes} questions={choixQuestions} />
      </div>
    </div>
  )
}

function Reponses({ lignes, questions, science }) {
  const [ouvert, setOuvert] = useState(null)
  const tri = [...lignes].sort((a, b) => String(a.classe).localeCompare(String(b.classe)) || String(a.nom).localeCompare(String(b.nom)))
  const supprimer = (l) => { if (window.confirm(`Supprimer la réponse de ${l.prenom} ${l.nom} ?`)) supprimerReponse(l.id) }
  const n = (x) => (x === null || x === undefined ? '—' : Math.round(x))
  return (
    <div className={`${CARTE} overflow-x-auto`}>
      <table className="w-full text-sm">
        <thead><tr className="border-b text-left text-xs text-slate-500"><th className="py-2">Élève</th><th>Classe</th><th>Stress</th><th>Pression</th><th>Prépa.</th><th>Profil</th><th /></tr></thead>
        <tbody>
          {tri.map((l) => {
            const qs = (l.questionnaire?.length ? l.questionnaire : questions).filter((q) => q.actif !== false || l.reponses?.[q.id] !== undefined)
            return [
              <tr key={l.id} className="border-b border-slate-100">
                <td className="py-2 font-medium"><button type="button" className="inline-flex items-center gap-1" onClick={() => setOuvert(ouvert === l.id ? null : l.id)}><ChevronDown size={14} className={ouvert === l.id ? 'rotate-180' : ''} />{l.prenom} {l.nom}</button>{l.qualite?.douteuse && <span className="ml-1.5 rounded bg-amber-100 px-1.5 text-[10px] font-semibold text-amber-800" title={l.qualite.attention === false ? 'Contrôle d’attention raté' : 'Même réponse à toutes les échelles'}>à vérifier</span>}</td>
                <td>{l.classe}</td><td className="tabular-nums">{n(l.ind.stress)}</td><td className="tabular-nums">{n(l.ind.pression)}</td><td className="tabular-nums">{n(l.ind.preparation)}</td>
                <td>{l.profil && <span className="inline-flex items-center gap-1 text-xs"><span className="h-2 w-2 rounded-full" style={{ background: PROFILS[l.profil].couleur }} />{PROFILS[l.profil].nom}</span>}</td>
                <td className="text-right"><button type="button" onClick={() => supprimer(l)} className="p-1 text-slate-400 hover:text-red-600" aria-label="Supprimer"><Trash2 size={15} /></button></td>
              </tr>,
              ouvert === l.id && (
                <tr key={`${l.id}-d`} className="bg-slate-50"><td colSpan={7} className="p-3">
                  <dl className="grid gap-x-6 gap-y-1 text-xs sm:grid-cols-2">
                    {qs.map((q) => <div key={q.id} className="flex gap-2"><dt className="text-slate-500">{q.texte}{science && <Sci q={q} />}</dt><dd className="ml-auto shrink-0 text-right font-semibold">{texteReponse(q, l.reponses?.[q.id]) || '—'}</dd></div>)}
                  </dl>
                  <p className="mt-2 text-[11px] text-slate-400">Envoyé le {l.date ? new Date(l.date).toLocaleString('fr-BE') : '?'}{l.passation ? ` · passation « ${l.passation} »` : ''}</p>
                </td></tr>
              ),
            ]
          })}
          {!tri.length && <tr><td colSpan={7} className="py-6 text-center text-slate-400">Aucune réponse pour le moment.</td></tr>}
        </tbody>
      </table>
    </div>
  )
}

function Export({ lignes, questions }) {
  const [anonyme, setAnonyme] = useState(false)
  const date = new Date().toISOString().slice(0, 10)
  const feuilles = () => construireFeuilles(lignes, questions, { anonymiser: anonyme })
  const xlsx = () => telecharger(`enquete-evaluations-${date}.xlsx`, fabriquerXlsx(feuilles()), TYPE_XLSX)
  const csv = () => telecharger(`enquete-evaluations-${date}.csv`, versCsv(feuilles()[0].lignes), 'text/csv;charset=utf-8')
  const json = () => {
    const connues = questionsConnues(lignes, questions)
    const blocs = Object.fromEntries(INDICES.map((c) => [c, { nom: nomIndice(c), sens: sensIndice(c), ...(COMPOSITES[c] ? { blocs: COMPOSITES[c].blocs } : {}), sci: scienceIndice(c) }]))
    const donnees = { exporteLe: new Date().toISOString(), indices: blocs, references: REFERENCES, questions: connues, reponses: lignes.map(({ ind, profil, pressionForte, niveau, ...l }) => ({ ...l, niveau, indices: ind, profil, ...(anonyme ? { nom: '', prenom: '' } : {}) })) }
    telecharger(`enquete-evaluations-${date}.json`, JSON.stringify(donnees, null, 2), 'application/json')
  }
  const B = 'inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold'
  return (
    <div className={`${CARTE} space-y-4`}>
      <p className="text-sm text-slate-600">{lignes.length} réponse(s) dans la sélection actuelle (filtres en haut).</p>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={anonyme} onChange={(e) => setAnonyme(e.target.checked)} />Anonymiser (remplacer nom et prénom par un code élève : E001, E002…)</label>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={xlsx} disabled={!lignes.length} className={`${B} bg-emerald-600 text-white disabled:opacity-40`}><Download size={18} />Excel complet (.xlsx)</button>
        <button type="button" onClick={csv} disabled={!lignes.length} className={`${B} border border-slate-300`}><Download size={18} />CSV (réponses)</button>
        <button type="button" onClick={json} disabled={!lignes.length} className={`${B} border border-slate-300`}><Download size={18} />JSON (données brutes)</button>
      </div>
      <div className="rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
        <b>Le fichier Excel contient 8 feuilles :</b> <i>Réponses</i> (1 ligne par élève, réponses codées 1-5 / 0-10), <i>Réponses (long)</i> (1 ligne par élève et par question, avec la formulation scientifique : idéal pour un tableau croisé dynamique), <i>Indices</i> (scores 0-100, profil et qualité de la réponse), <i>Questions</i> (dictionnaire : texte élève ↔ formulation scientifique, construit, références, codage), <i>Construits</i> (définition de chaque indice et fiabilité α de Cronbach), <i>Résumé</i> (répartition par question), <i>Corrélations</i> et <i>Références</i> (bibliographie APA).
      </div>
    </div>
  )
}

const couleurAlpha = (a) => (a === null || a === undefined ? '#94a3b8' : a >= 0.8 ? '#15803d' : a >= 0.7 ? '#65a30d' : a >= 0.6 ? '#d97706' : '#dc2626')

function Methode({ lignes, questions }) {
  const fia = useMemo(() => fiabilites(lignes, questions), [lignes, questions])
  const qual = resumeQualite(lignes)
  const blocs = blocsDe(questions)
  const refsUtilisees = new Set(REFS_METHODE)
  questions.forEach((q) => (q.sci?.refs || []).forEach((r) => refsUtilisees.add(r)))
  INDICES.forEach((c) => (scienceIndice(c)?.refs || []).forEach((r) => refsUtilisees.add(r)))
  const biblio = [...refsUtilisees].sort((a, b) => citationApa(a).localeCompare(citationApa(b)))
  const pct = (x) => (x === null ? '—' : `${Math.round(x * 100)} %`)
  return (
    <div className="space-y-3">
      <div className={`${CARTE} text-sm leading-relaxed text-slate-700`}>
        <h3 className="mb-1 font-bold">Démarche</h3>
        <p>Questionnaire auto-rapporté pour élèves de 10-12 ans. Chaque question <b>simple</b> (lue par l’élève) est liée à une <b>formulation scientifique</b> (construit, définition opérationnelle, références). Les items sont <b>adaptés</b> d’instruments publiés (CTAS, MTAS, TAICA, PISA, CAPS, PALS, CASSS, SRCM…) et des méta-analyses de von der Embse et al. (2018) et Robson et al. (2023) : ce n’est <b>pas</b> une version validée de ces échelles, d’où le calcul de la fiabilité sur vos propres données.</p>
        <p className="mt-1">Choix pour cet âge : échelles à 5 points entièrement étiquetées et illustrées, aucun item inversé, une idée par phrase, période de référence explicite, item de contrôle d’attention, questions sociodémographiques en fin de questionnaire (Borgers et al., 2000, 2004 ; Marsh, 1986 ; Mellor & Moore, 2014 ; Meade & Craig, 2012 ; Steele & Aronson, 1995).</p>
        <p className="mt-1 text-xs text-slate-500">Limites : mesure déclarative (désirabilité sociale, élèves nommés), variance commune à la méthode (Podsakoff et al., 2003), échantillon d’une école, données transversales (corrélations ≠ causalité).</p>
      </div>

      <div className="grid gap-3 xl:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
        <div className={`${CARTE} overflow-x-auto`}>
          <h3 className="mb-1 font-bold">Construits mesurés et fiabilité (α de Cronbach)</h3>
          <p className="mb-2 text-xs text-slate-500">α calculé sur les élèves ayant répondu à tous les items de l’indice (n). Repères : ≥ 0,80 bon · ≥ 0,70 acceptable · ≥ 0,60 limite (tolérable pour 2-3 items) · &lt; 0,60 faible (Taber, 2018). Il faut au moins 10 réponses complètes.</p>
          <table className="w-full text-sm">
            <thead><tr className="border-b text-left text-xs text-slate-500"><th className="py-1.5">Indice</th><th>Construit scientifique</th><th className="text-right">k</th><th className="px-2 text-right">α</th><th className="text-right">n</th><th className="pl-3">Références</th></tr></thead>
            <tbody>
              {fia.map((f) => {
                const sci = scienceIndice(f.cle) || {}
                return (
                  <tr key={f.cle} className={`border-b border-slate-100 align-top ${COMPOSITES[f.cle] ? 'bg-slate-50 font-semibold' : ''}`}>
                    <td className="py-1.5 pr-2" style={{ color: couleurIndice(f.cle) }}>{nomIndice(f.cle)}</td>
                    <td className="pr-2"><div>{sci.construit}</div><div className="text-xs font-normal text-slate-500">{sci.definition}</div></td>
                    <td className="text-right tabular-nums">{f.k}</td>
                    <td className="px-2 text-right tabular-nums" style={{ color: couleurAlpha(f.alpha) }}>{f.alpha === null ? '—' : f.alpha.toFixed(2).replace('.', ',')}<div className="text-[10px] font-normal">{lectureAlpha(f.alpha)}</div></td>
                    <td className="text-right tabular-nums">{f.n}</td>
                    <td className="pl-3 text-xs font-normal text-slate-500">{refsCourtes(sci.refs)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className={`${CARTE} space-y-2 text-sm`}>
          <h3 className="font-bold">Qualité des données</h3>
          <p>{qual.n} réponse(s) · taux moyen de réponse aux questions : <b>{pct(qual.tauxMoyen)}</b></p>
          <p>Contrôle d’attention raté : <b>{qual.attentionRatee.length}</b>{qual.attentionRatee.length ? ` (${qual.attentionRatee.map((l) => `${l.prenom} ${l.nom}`).join(', ')})` : ''}</p>
          <p>Même réponse à toutes les échelles : <b>{qual.lignesDroites.length}</b>{qual.lignesDroites.length ? ` (${qual.lignesDroites.map((l) => `${l.prenom} ${l.nom}`).join(', ')})` : ''}</p>
          <p className="text-xs text-slate-500">Ces réponses sont marquées « à vérifier ». Avant de conclure, regardez-les une à une (un enfant peut aussi rater le contrôle par simple distraction) ; le filtre « Exclure les réponses douteuses » permet de comparer les résultats avec et sans elles (Meade & Craig, 2012).</p>
        </div>
      </div>

      <div className={CARTE}>
        <h3 className="mb-1 font-bold">Dictionnaire des items : question simple ↔ formulation scientifique</h3>
        {blocs.map((bloc) => (
          <details key={bloc} className="border-t border-slate-100 py-2">
            <summary className="cursor-pointer text-sm font-semibold" style={{ color: BLOCS[bloc].couleur }}>{BLOCS[bloc].nom} <span className="font-normal text-slate-500">· {BLOCS[bloc].sci?.construit}</span></summary>
            {BLOCS[bloc].sci && <p className="mt-1 text-xs text-slate-500">{BLOCS[bloc].sci.definition} {BLOCS[bloc].sci.cadre && <i>Cadre : {BLOCS[bloc].sci.cadre}.</i>}</p>}
            <table className="mt-2 w-full text-sm">
              <thead><tr className="text-left text-xs text-slate-500"><th className="w-28 py-1">Id</th><th className="w-[38%]">Ce que lit l’élève</th><th>Formulation scientifique</th></tr></thead>
              <tbody>
                {questions.filter((q) => q.bloc === bloc).map((q) => (
                  <tr key={q.id} className="border-t border-slate-100 align-top">
                    <td className="py-1.5 pr-2 font-mono text-xs text-slate-500">{q.id}{q.supprimee ? ' (retirée)' : ''}</td>
                    <td className="pr-3">{q.texte}</td>
                    <td><div className="font-medium text-indigo-800">{q.sci?.construit || '—'}</div><div className="text-slate-600">{q.sci?.formulation}</div>{q.sci?.note && <div className="text-xs italic text-slate-500">{q.sci.note}</div>}<div className="text-xs text-slate-400">{refsCourtes(q.sci?.refs)}</div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        ))}
      </div>

      <div className={CARTE}>
        <h3 className="mb-2 font-bold">Références (APA 7)</h3>
        <ol className="space-y-1 pl-5 text-xs leading-relaxed text-slate-700" style={{ listStyle: 'disc' }}>
          {biblio.map((r) => <li key={r}>{citationApa(r)}</li>)}
        </ol>
      </div>
    </div>
  )
}

const ONGLETS = [['vue', 'Vue d’ensemble'], ['profils', 'Profils'], ['facteurs', 'Facteurs et liens'], ['reponses', 'Réponses'], ['methode', '🔬 Méthode'], ['export', 'Exporter']]

export default function Enseignant({ retour, base, baseEleve = base, sansCode = false }) {
  const [ok, setOk] = useState(() => sansCode || sessionStorage.getItem(CLE_SESSION) === '1')
  const { pret, erreur } = useConnexion()
  const { config } = useConfig(ok && pret)
  const { reponses, chargement, erreur: erreurLecture } = useReponses(ok && pret)
  const [onglet, setOnglet] = useState('vue')
  const [filtre, setFiltre] = useState({ passation: '', classe: '', sansDouteuses: false })
  const [science, setScience] = useState(() => localStorage.getItem('enqueteEvalScience') === '1')
  const basculerScience = () => { localStorage.setItem('enqueteEvalScience', science ? '0' : '1'); setScience(!science) }
  const [copie, setCopie] = useState(false)

  const toutes = useMemo(() => enrichir(reponses, config.questions), [reponses, config.questions])
  const passations = [...new Set(toutes.map((l) => l.passation || ''))].sort()
  const classes = [...new Set(toutes.map((l) => l.classe))].sort()
  const lignes = toutes.filter((l) => (!filtre.passation || (l.passation || '') === (filtre.passation === '__sans' ? '' : filtre.passation)) && (!filtre.classe || l.classe === filtre.classe) && (!filtre.sansDouteuses || !l.qualite?.douteuse))
  const questions = useMemo(() => questionsUtiles(lignes, config.questions), [lignes, config.questions])
  const lien = `${window.location.origin}${baseEleve}/eleve`

  if (!ok) return <Code onOk={() => setOk(true)} retour={retour || `${base}`} />
  if (erreur || erreurLecture) return <div className="p-6 text-center text-red-700">Problème de connexion : {erreur || erreurLecture}</div>

  return (
    <div className="min-h-[100dvh] bg-slate-100 text-slate-800">
      <header className="bg-sky-800 px-4 py-2.5 text-white">
        <div className="mx-auto flex max-w-[1800px] flex-wrap items-center gap-3 xl:px-2">
          <Link to={base} className="rounded-lg p-1.5 hover:bg-white/10" aria-label="Retour"><ArrowLeft size={20} /></Link>
          <div className="mr-auto">
            <h1 className="text-lg font-extrabold">Enquête évaluations · centre enseignant</h1>
            <p className="text-sm text-sky-100">{chargement ? 'Chargement…' : `${toutes.length} élève(s) ont répondu`}{config.passation ? ` · passation « ${config.passation} »` : ''}</p>
          </div>
          <button type="button" onClick={() => { navigator.clipboard?.writeText(lien); setCopie(true); setTimeout(() => setCopie(false), 1800) }} className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-sm font-semibold hover:bg-white/25">
            <ClipboardCopy size={16} />{copie ? 'Lien copié !' : 'Copier le lien pour les élèves'}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1800px] space-y-3 px-4 py-3 xl:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <nav className="flex flex-wrap gap-1.5">
            {ONGLETS.map(([k, n]) => <button key={k} type="button" onClick={() => setOnglet(k)} className={`rounded-full px-4 py-2 text-sm font-semibold ${onglet === k ? 'bg-sky-700 text-white' : 'bg-white text-slate-600'}`}>{n}</button>)}
          </nav>
          <div className="ml-auto flex flex-wrap items-center gap-2 text-sm">
            <button type="button" onClick={basculerScience} aria-pressed={science} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold ${science ? 'bg-indigo-600 text-white' : 'bg-white text-indigo-700'}`} title="Afficher sous chaque question sa formulation scientifique"><FlaskConical size={15} />Vue scientifique</button>
            {toutes.some((l) => l.qualite?.douteuse) && <label className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2 py-1.5"><input type="checkbox" checked={filtre.sansDouteuses} onChange={(e) => setFiltre({ ...filtre, sansDouteuses: e.target.checked })} />Exclure les réponses douteuses ({toutes.filter((l) => l.qualite?.douteuse).length})</label>}
            {passations.length > 1 && (
              <select value={filtre.passation} onChange={(e) => setFiltre({ ...filtre, passation: e.target.value })} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5" aria-label="Passation">
                <option value="">Toutes les passations</option>
                {passations.map((p) => <option key={p || '__sans'} value={p || '__sans'}>{p || '(sans nom)'}</option>)}
              </select>
            )}
            <select value={filtre.classe} onChange={(e) => setFiltre({ ...filtre, classe: e.target.value })} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5" aria-label="Classe">
              <option value="">Toutes les classes</option>
              {classes.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        {lignes.length === 0 && !chargement && onglet !== 'reponses' && onglet !== 'export' && onglet !== 'methode' ? (
          <div className={`${CARTE} text-center text-slate-500`}>Aucune réponse pour le moment. Donne le lien aux élèves : <code className="break-all">{lien}</code></div>
        ) : (
          <>
            {onglet === 'vue' && <Vue lignes={lignes} questions={questions} science={science} />}
            {onglet === 'profils' && <Profils lignes={lignes} questions={questions} />}
            {onglet === 'facteurs' && <Facteurs lignes={lignes} questions={questions} />}
            {onglet === 'reponses' && <Reponses lignes={lignes} questions={config.questions} science={science} />}
            {onglet === 'methode' && <Methode lignes={lignes} questions={questions} />}
            {onglet === 'export' && <Export lignes={lignes} questions={config.questions} />}
          </>
        )}

        <EditeurQuestions config={config} nbReponses={toutes.length} />
      </main>
    </div>
  )
}
