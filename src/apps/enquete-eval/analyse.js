import { BLOCS_INDICE, COMPOSITES, INDICES, avecScience, codeReponse, controleReussi, nomIndice, compteDansIndice, niveauDeClasse, noteSur100, texteReponse } from './questionnaire.js'
import { MIN_POUR_CORRELATION, SECONDES_MIN_PAR_QUESTION, SEUILS } from './reglages.js'

// =============================================================
//  ENQUÊTE ÉVAL : calculs (aucune dépendance, testable seul).
//  Une « réponse » = { nom, prenom, classe, passation, date, reponses: {idQuestion: valeur}, questionnaire: [...] }
// =============================================================

const moyenne = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)
export const arrondi = (x, d = 1) => (x === null || x === undefined || Number.isNaN(x) ? null : Math.round(x * 10 ** d) / 10 ** d)

// Questions utiles pour une réponse : celles qu'elle a enregistrées (elle se décrit elle-même),
// sinon celles du questionnaire actuel.
export function questionsDe(reponse, questionsActuelles) {
  return Array.isArray(reponse.questionnaire) && reponse.questionnaire.length ? reponse.questionnaire : questionsActuelles
}

// Questions à montrer dans les résultats : celles affichées aujourd'hui + toute question qui a reçu une réponse
export function questionsUtiles(lignes, questionsActuelles) {
  const aDesReponses = (q) => lignes.some((l) => { const v = l.reponses?.[q.id]; return v !== undefined && v !== null && v !== '' })
  return questionsConnues(lignes, questionsActuelles).filter((q) => (q.actif !== false && !q.supprimee) || aDesReponses(q))
}

// Toutes les questions rencontrées : celles d'aujourd'hui d'abord, puis les anciennes (supprimées depuis).
export function questionsConnues(reponses, questionsActuelles) {
  const vues = new Map(questionsActuelles.map((q) => [q.id, avecScience(q)]))
  for (const r of reponses) {
    for (const q of r.questionnaire || []) if (!vues.has(q.id)) vues.set(q.id, avecScience({ ...q, supprimee: true }))
  }
  return [...vues.values()]
}

// Indices de 0 à 100 : un par bloc (moyenne des notes de ses questions ; il faut au moins la moitié
// des réponses) + les indices composés « stress » et « pression » (moyenne de toutes les questions de leurs blocs).
export function indices(reponse, questionsActuelles) {
  // Les questions masquées aux élèves ne comptent pas (sinon elles « manquent » toujours)
  const qs = questionsDe(reponse, questionsActuelles).filter((q) => q.actif !== false)
  const notesDe = (blocs) => qs
    .filter((q) => blocs.includes(q.bloc) && compteDansIndice(q))
    .map((q) => noteSur100(q, reponse.reponses?.[q.id]))
  const calcul = (blocs) => {
    const toutes = notesDe(blocs)
    const notes = toutes.filter((n) => n !== null)
    return toutes.length && notes.length >= toutes.length / 2 ? moyenne(notes) : null
  }
  const res = {}
  for (const bloc of BLOCS_INDICE) res[bloc] = calcul([bloc])
  for (const [cle, c] of Object.entries(COMPOSITES)) res[cle] = calcul(c.blocs)
  return res
}

// ---------- Profils (règles simples et visibles, à discuter) ----------
export const PROFILS = {
  serein_prepare: {
    nom: 'Serein·e et préparé·e', couleur: '#2a9d8f',
    piste: 'Rien à corriger : ces élèves peuvent servir d’exemples de méthodes (que font-ils pour étudier ?).',
  },
  serein_sans_effort: {
    nom: 'Serein·e sans étudier', couleur: '#3b82c4',
    piste: 'À l’aise pour l’instant. À surveiller si la difficulté augmente : sans méthode, la marche peut être haute en secondaire.',
  },
  stresse_prepare: {
    nom: 'Stressé·e malgré la préparation', couleur: '#e9a23b',
    piste: 'Stress souvent lié à la pression (parents, soi-même) plutôt qu’au manque de travail : relaxation, droit à l’erreur, communication aux parents.',
  },
  stresse_peu_prepare: {
    nom: 'Stressé·e et peu préparé·e', couleur: '#e4572e',
    piste: 'Cercle « je stresse → j’évite d’étudier → je stresse encore plus » : apprendre à planifier et à étudier par petites étapes, repères concrets avant l’évaluation.',
  },
  entre_deux: {
    nom: 'Entre-deux', couleur: '#8a8f98',
    piste: 'Profil intermédiaire : regarder les réponses une par une.',
  },
}

export function profilDe(ind) {
  const { stress, preparation } = ind
  if (stress === null || preparation === null) return null
  const stresse = stress >= SEUILS.stressEleve
  const serein = stress <= SEUILS.stressFaible
  const prepare = preparation >= SEUILS.prepaHaute
  const peu = preparation <= SEUILS.prepaBasse
  if (serein && prepare) return 'serein_prepare'
  if (serein && peu) return 'serein_sans_effort'
  if (stresse && prepare) return 'stresse_prepare'
  if (stresse && peu) return 'stresse_peu_prepare'
  return 'entre_deux'
}

// ---------- Qualité des données (Meade & Craig, 2012) ----------
// • taux : part des questions affichées qui ont reçu une réponse
// • lignesDroites : même réponse à toutes les échelles (≥ 10 réponses) → réponses peut-être données sans lire
// • tropRapide : moins de 2 s par question en moyenne (Huang et al., 2012) ; null si durée inconnue
// • attention : item de contrôle réussi (true / false / null si absent)
export function qualiteDe(reponse, questionsActuelles) {
  const qs = questionsDe(reponse, questionsActuelles).filter((q) => q.actif !== false && q.type !== 'texte')
  const val = (q) => reponse.reponses?.[q.id]
  const repondu = qs.filter((q) => { const v = val(q); return v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length) })
  const echelles = qs.filter((q) => q.type === 'echelle' && q.controle === undefined).map(val).filter((v) => v !== undefined && v !== null && v !== '')
  const qc = qs.find((q) => q.controle !== undefined)
  const attention = qc ? controleReussi(qc, val(qc)) : null
  const lignesDroites = echelles.length >= 10 && new Set(echelles.map(Number)).size === 1
  const dureeSec = Number(reponse.dureeSec) || null
  const tropRapide = dureeSec && repondu.length ? dureeSec / repondu.length < SECONDES_MIN_PAR_QUESTION : null
  return {
    dureeSec,
    tropRapide,
    taux: qs.length ? repondu.length / qs.length : null,
    lignesDroites,
    attention,
    douteuse: lignesDroites || attention === false || tropRapide === true,
  }
}

// Une ligne enrichie par élève : indices + profil + niveau + qualité
export function enrichir(reponses, questionsActuelles) {
  return reponses.map((r) => {
    const ind = indices(r, questionsActuelles)
    return {
      ...r,
      niveau: niveauDeClasse(r.classe),
      ind,
      profil: profilDe(ind),
      pressionForte: ind.pression !== null && ind.pression >= SEUILS.pressionHaute,
      qualite: qualiteDe(r, questionsActuelles),
    }
  })
}

// ---------- Fiabilité : α de Cronbach (Cronbach, 1951) ----------
// Calculé sur les élèves ayant répondu à tous les items de l'indice (suppression listwise).
// α = k/(k-1) · (1 − Σ variances des items / variance du total). Repères (Taber, 2018) :
// ≥ 0,80 bon ; ≥ 0,70 acceptable ; ≥ 0,60 limite (tolérable pour 2-3 items) ; < 0,60 faible.
const variance = (xs) => {
  const m = moyenne(xs)
  return xs.length > 1 ? xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1) : 0
}
export function alphaCronbach(lignes, questions, blocs) {
  const items = questions.filter((q) => blocs.includes(q.bloc) && compteDansIndice(q) && !q.supprimee && q.actif !== false)
  const k = items.length
  if (k < 2) return { alpha: null, k, n: 0, items }
  const completes = lignes
    .map((l) => items.map((q) => noteSur100(q, l.reponses?.[q.id])))
    .filter((v) => v.every((x) => x !== null))
  const n = completes.length
  if (n < MIN_POUR_CORRELATION) return { alpha: null, k, n, items }
  const sommeVar = items.reduce((a, _, j) => a + variance(completes.map((v) => v[j])), 0)
  const varTotal = variance(completes.map((v) => v.reduce((a, b) => a + b, 0)))
  const alpha = varTotal === 0 ? null : (k / (k - 1)) * (1 - sommeVar / varTotal)
  return { alpha, k, n, items }
}

export function lectureAlpha(a) {
  if (a === null || a === undefined) return 'non calculable'
  return a >= 0.8 ? 'bon' : a >= 0.7 ? 'acceptable' : a >= 0.6 ? 'limite' : 'faible'
}

// α de chaque indice (blocs et composites)
export function fiabilites(lignes, questions) {
  return INDICES.map((cle) => ({ cle, ...alphaCronbach(lignes, questions, COMPOSITES[cle]?.blocs || [cle]) }))
}

// Résumé de la qualité de l'échantillon
export function resumeQualite(lignes) {
  const n = lignes.length
  const durees = lignes.map((l) => l.qualite?.dureeSec).filter(Boolean).sort((a, b) => a - b)
  const taux = lignes.map((l) => l.qualite?.taux).filter((x) => x !== null && x !== undefined)
  return {
    n,
    tauxMoyen: taux.length ? moyenne(taux) : null,
    dureeMediane: durees.length ? (durees[Math.floor((durees.length - 1) / 2)] + durees[Math.ceil((durees.length - 1) / 2)]) / 2 : null,
    tropRapides: lignes.filter((l) => l.qualite?.tropRapide),
    attentionRatee: lignes.filter((l) => l.qualite?.attention === false),
    lignesDroites: lignes.filter((l) => l.qualite?.lignesDroites),
    douteuses: lignes.filter((l) => l.qualite?.douteuse),
  }
}

// ---------- Statistiques ----------
function rangs(xs) {
  const idx = xs.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0])
  const r = new Array(xs.length)
  for (let i = 0; i < idx.length; ) {
    let j = i
    while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j += 1
    const rang = (i + j) / 2 + 1
    for (let k = i; k <= j; k += 1) r[idx[k][1]] = rang
    i = j + 1
  }
  return r
}

function pearson(x, y) {
  const mx = moyenne(x), my = moyenne(y)
  let sxy = 0, sxx = 0, syy = 0
  for (let i = 0; i < x.length; i += 1) {
    sxy += (x[i] - mx) * (y[i] - my)
    sxx += (x[i] - mx) ** 2
    syy += (y[i] - my) ** 2
  }
  return sxx === 0 || syy === 0 ? null : sxy / Math.sqrt(sxx * syy)
}

function erfc(x) {
  // Approximation d'Abramowitz-Stegun (précision ~1e-7)
  const z = Math.abs(x)
  const t = 1 / (1 + 0.5 * z)
  const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))))
  return x >= 0 ? r : 2 - r
}

// Corrélation de Spearman (rangs) entre deux séries, avec p approchée (transformation de Fisher).
// Renvoie null si moins de MIN_POUR_CORRELATION paires complètes ou si une série ne varie pas.
export function spearman(a, b) {
  const x = [], y = []
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== null && a[i] !== undefined && b[i] !== null && b[i] !== undefined) { x.push(a[i]); y.push(b[i]) }
  }
  const n = x.length
  if (n < MIN_POUR_CORRELATION) return null
  const rho = pearson(rangs(x), rangs(y))
  if (rho === null) return null
  const borne = Math.min(Math.abs(rho), 0.9999)
  const z = Math.atanh(borne) * Math.sqrt((n - 3) / 1.06)
  return { rho, n, p: erfc(z / Math.SQRT2) }
}

export function forceMots(rho) {
  const a = Math.abs(rho)
  const f = a < 0.1 ? 'aucun lien' : a < 0.3 ? 'lien faible' : a < 0.5 ? 'lien moyen' : 'lien fort'
  return f
}

// ---------- Variables pour croiser ----------
// Chaque variable = { cle, nom, bloc, valeurs: [number|null par élève] }
export function variables(lignes, questions) {
  const vars = []
  for (const cle of INDICES) {
    vars.push({ cle: `indice:${cle}`, nom: `Indice « ${nomIndice(cle)} »`, bloc: cle, indice: true, valeurs: lignes.map((l) => l.ind[cle]) })
  }
  for (const q of questions) {
    if (!(q.type === 'echelle' || q.type === 'curseur' || (q.type === 'choix' && q.ordonne))) continue
    if (q.controle !== undefined) continue
    vars.push({
      cle: `q:${q.id}`, nom: q.texte, bloc: q.bloc, question: q,
      valeurs: lignes.map((l) => noteSur100(q, l.reponses?.[q.id])),
    })
  }
  return vars
}

// Correction pour comparaisons multiples (Benjamini & Hochberg, 1995). En testant ~30 liens, 1 ou 2 sortent
// « significatifs » (p < 0,05) par pur hasard : on limite la part attendue de fausses découvertes à 5 %.
export function pAjustees(ps) {
  const ordre = ps.map((p, i) => [p, i]).sort((a, b) => b[0] - a[0])
  const res = new Array(ps.length)
  let min = 1
  ordre.forEach(([p, i], k) => {
    min = Math.min(min, (p * ps.length) / (ps.length - k))
    res[i] = min
  })
  return res
}

// Corrélations de toutes les variables avec l'indice de stress, triées par force
export function correlationsAvecStress(lignes, questions) {
  const vars = variables(lignes, questions)
  const stress = vars.find((v) => v.cle === 'indice:stress')
  if (!stress) return []
  const liens = vars
    // on retire le stress lui-même, ses 3 volets et leurs questions : ils « expliquent » trivialement l'indice
    .filter((v) => v !== stress && !COMPOSITES.stress.blocs.includes(v.bloc) && v.bloc !== 'stress')
    .map((v) => ({ variable: v, res: spearman(v.valeurs, stress.valeurs) }))
    .filter((c) => c.res)
  const ajustees = pAjustees(liens.map((c) => c.res.p))
  return liens
    .map((c, i) => ({ ...c, res: { ...c.res, pAjustee: ajustees[i] } }))
    .sort((a, b) => Math.abs(b.res.rho) - Math.abs(a.res.rho))
}

export function matriceIndices(lignes, cles = INDICES) {
  return cles.map((a) => cles.map((b) => (a === b ? { rho: 1, n: lignes.filter((l) => l.ind[a] !== null).length, p: 0 } : spearman(lignes.map((l) => l.ind[a]), lignes.map((l) => l.ind[b])))))
}

// Phrases d'hypothèses (prudentes) à partir des corrélations avec le stress
export function hypotheses(correlations, { seuil = 0.25, max = 8 } = {}) {
  return correlations
    .filter((c) => Math.abs(c.res.rho) >= seuil && c.res.pAjustee < 0.05)
    .slice(0, max)
    .map((c) => {
      const plus = c.res.rho > 0
      const nom = c.variable.indice ? c.variable.nom.replace(/^Indice/, 'l’indice') : `« ${c.variable.nom.replace(/\s*\(.*?\)\s*$/, '')} »`
      return {
        texte: `Plus ${nom} est élevé, ${plus ? 'plus' : 'moins'} le stress est élevé.`,
        rho: c.res.rho, n: c.res.n, p: c.res.p, force: forceMots(c.res.rho),
      }
    })
}

// Stress moyen par réponse à une question à choix (comparaison de groupes)
export function stressParChoix(lignes, q) {
  const groupes = new Map()
  for (const l of lignes) {
    const v = l.reponses?.[q.id]
    const st = l.ind.stress
    if (v === undefined || v === null || v === '' || st === null) continue
    for (const choix of Array.isArray(v) ? v : [v]) {
      if (!groupes.has(choix)) groupes.set(choix, [])
      groupes.get(choix).push(st)
    }
  }
  const ordre = q.options || []
  return [...groupes.entries()]
    .map(([choix, xs]) => ({ choix, n: xs.length, moyenne: moyenne(xs) }))
    .sort((a, b) => ordre.indexOf(a.choix) - ordre.indexOf(b.choix))
}

// Comparaison du stress selon une propriété de l'élève (niveau, classe, profil…)
export function stressParGroupe(lignes, cle) {
  const g = new Map()
  for (const l of lignes) {
    const k = l[cle]
    if (!k || l.ind.stress === null) continue
    if (!g.has(k)) g.set(k, [])
    g.get(k).push(l.ind.stress)
  }
  return [...g.entries()].map(([groupe, xs]) => ({ groupe, n: xs.length, moyenne: moyenne(xs) })).sort((a, b) => String(a.groupe).localeCompare(String(b.groupe)))
}

// Répartition des réponses à une question : [{ libelle, n, pct }]
export function repartition(lignes, q) {
  const compte = new Map()
  let total = 0
  const ajoute = (cle) => { compte.set(cle, (compte.get(cle) || 0) + 1) }
  for (const l of lignes) {
    const v = l.reponses?.[q.id]
    if (v === undefined || v === null || v === '') continue
    total += 1
    if (q.type === 'multi') (Array.isArray(v) ? v : []).forEach(ajoute)
    else if (q.type === 'curseur') ajoute(Number(v))
    else ajoute(q.type === 'echelle' ? Number(v) : v)
  }
  let cles
  if (q.type === 'echelle') cles = [1, 2, 3, 4, 5]
  else if (q.type === 'curseur') cles = Array.from({ length: 11 }, (_, i) => i)
  else cles = q.options || []
  return {
    total,
    parts: cles.map((cle) => ({
      cle,
      libelle: q.type === 'echelle' ? texteReponse(q, cle) : String(cle),
      n: compte.get(cle) || 0,
      pct: total ? ((compte.get(cle) || 0) / total) * 100 : 0,
    })),
  }
}

export function resumeParBloc(lignes) {
  return INDICES.map((bloc) => {
    const xs = lignes.map((l) => l.ind[bloc]).filter((x) => x !== null)
    return { bloc, n: xs.length, moyenne: moyenne(xs), mediane: xs.length ? [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] : null }
  })
}

export { codeReponse }
