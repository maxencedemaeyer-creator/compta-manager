// =============================================================
//  Logique du jeu des CC (aucune dépendance : fonctions pures,
//  testées dans logique.test.js).
//
//  Une phrase s'écrit avec des accolades autour de chaque CC :
//      Je dors {dans le canapé|lieu}.
//  (le mot après | est l'identifiant de la catégorie, voir categories.js)
// =============================================================

const DEB = ''
const FIN = ''

export function melanger(liste, hasard = Math.random) {
  const a = [...liste]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export const majuscule = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s)

// ---------- Phrases balisées ----------

export function parserPhrase(source) {
  const re = /\{([^|{}]+)\|([a-z]+)\}/g
  const morceaux = []
  const ccs = []
  let dernier = 0
  let m
  while ((m = re.exec(source)) !== null) {
    if (m.index > dernier) morceaux.push({ texte: source.slice(dernier, m.index) })
    const cc = { i: ccs.length, texte: m[1], cat: m[2] }
    ccs.push(cc)
    morceaux.push({ cc: cc.i, texte: cc.texte, cat: cc.cat })
    dernier = m.index + m[0].length
  }
  if (dernier < source.length) morceaux.push({ texte: source.slice(dernier) })
  return { source, morceaux, ccs }
}

// Enlève UN CC (repéré par son marqueur) en soignant virgules, espaces et majuscule.
function retirerMarque(s, i) {
  const M = `${DEB}${i}${FIN}`
  const echap = M.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  // 1. CC en début de phrase : on enlève aussi la virgule qui le suit
  if (s.startsWith(M)) return s.slice(M.length).replace(/^\s*,?\s*/, '')
  // 2. CC en fin de phrase (avant . ! ? … ou fin) : on enlève la virgule qui le précède
  const fin = new RegExp(`[\\s,]*${echap}(?=\\s*(?:[.!?…]|$))`)
  if (fin.test(s)) return s.replace(fin, '')
  // 3. CC entre deux virgules
  const incise = new RegExp(`,\\s*${echap}\\s*,`)
  if (incise.test(s)) return s.replace(incise, (_m, pos) => (s[pos - 1] === FIN ? ',' : ''))
  // 4. CC suivi d'une virgule
  const virg = new RegExp(`\\s*${echap}\\s*(?=,)`)
  if (virg.test(s)) return s.replace(virg, '')
  // 5. CC au milieu, sans virgule
  return s.replace(new RegExp(`\\s*${echap}\\s*`), ' ')
}

// Recompose la phrase sans les CC retirés (`retires` = ensemble d'indices).
// Résultat : liste de segments { texte } ou { cc, cat, texte } (CC encore présents).
export function composer(parsed, retires = new Set()) {
  let s = parsed.morceaux.map((m) => (m.cc !== undefined ? `${DEB}${m.cc}${FIN}` : m.texte)).join('')
  for (const i of [...retires].sort((a, b) => b - a)) s = retirerMarque(s, i)
  s = s.replace(/[ \t]{2,}/g, ' ').trim()
  const segments = []
  const re = new RegExp(`${DEB}(\\d+)${FIN}`, 'g')
  let dernier = 0
  let m
  while ((m = re.exec(s)) !== null) {
    if (m.index > dernier) segments.push({ texte: s.slice(dernier, m.index) })
    const cc = parsed.ccs[Number(m[1])]
    segments.push({ cc: cc.i, cat: cc.cat, texte: cc.texte })
    dernier = m.index + m[0].length
  }
  if (dernier < s.length) segments.push({ texte: s.slice(dernier) })
  // La phrase commence toujours par une majuscule
  if (segments.length) segments[0] = { ...segments[0], texte: majuscule(segments[0].texte) }
  return segments
}

export const texteDe = (segments) => segments.map((s) => s.texte).join('')

// Phrase sans AUCUN CC
export const phraseSansCC = (parsed) => texteDe(composer(parsed, new Set(parsed.ccs.map((c) => c.i))))

// ---------- Découpage en mots cliquables (volet « Retrouve ») ----------
// Renvoie des éléments { k: 'mot' | 'ponct' | 'esp', t, cc, id }
export function tokeniser(parsed) {
  const out = []
  let id = 0
  const poser = (el) => out.push(el)
  for (const m of parsed.morceaux) {
    const cc = m.cc !== undefined ? m.cc : -1
    const re = /(\s+)|(\S+)/g
    let r
    while ((r = re.exec(m.texte)) !== null) {
      if (r[1]) {
        poser({ k: 'esp', t: ' ' })
        continue
      }
      const [, avant, coeur, apres] = r[2].match(/^([«(“"]*)(.*?)([.,;:!?…»)”"]*)$/u)
      if (avant) poser({ k: 'ponct', t: avant })
      if (coeur) poser({ k: 'mot', t: coeur, cc, id: id++ })
      if (apres) {
        // espace insécable avant ! ? ; :
        const prec = out[out.length - 1]
        if (!coeur && prec?.k === 'esp' && /^[!?;:»]/.test(apres)) prec.t = ' '
        poser({ k: 'ponct', t: apres })
      }
    }
  }
  return out
}

// Pour chaque CC : l'ensemble des identifiants de ses mots
export function motsParCC(tokens, nbCC) {
  const res = Array.from({ length: nbCC }, () => new Set())
  for (const t of tokens) if (t.k === 'mot' && t.cc >= 0) res[t.cc].add(t.id)
  return res
}

export function memeEnsemble(a, b) {
  if (a.size !== b.size) return false
  for (const x of a) if (!b.has(x)) return false
  return true
}

// ---------- Manches ----------
// Choisit `n` phrases dont tous les CC sont dans `cats`, en variant les catégories.
export function tirerManche(phrases, cats, n = 8, hasard = Math.random) {
  const ok = phrases.filter((p) => p.ccs.every((c) => cats.includes(c.cat)))
  const groupes = new Map()
  for (const p of melanger(ok, hasard)) {
    const c = p.ccs[0].cat
    if (!groupes.has(c)) groupes.set(c, [])
    groupes.get(c).push(p)
  }
  const files = melanger([...groupes.values()], hasard)
  const res = []
  while (res.length < n && files.some((f) => f.length)) {
    for (const f of files) if (f.length && res.length < n) res.push(f.shift())
  }
  return melanger(res, hasard)
}

// ---------- Volet « Complète » ----------
// item = { phrase: 'Le chat dort ___.', cc: [[texte, cat], …], pieges: [texte | [texte, pourquoi], …] }
export function preparerItem(item) {
  const [avant, apres] = item.phrase.split('___')
  return {
    ...item,
    avant,
    apres,
    debut: avant.trim() === '',
    ccs: item.cc.map(([texte, cat]) => ({ texte, cat })),
    pieges: item.pieges.map((p) => (Array.isArray(p) ? { texte: p[0], pourquoi: p[1] } : { texte: p })),
  }
}

// Fabrique une question à partir d'un item.
//  mode 'cc'  : « Complète avec un CC » → 1 CC + des groupes de mots qui n'en sont pas
//  mode 'cat' : « Complète avec un CC de … » → 1 CC de la bonne catégorie + d'autres choix
// Renvoie null si l'item ne convient pas aux catégories choisies.
export function fabriquerQuestion(item, cats, mode, hasard = Math.random) {
  const dispo = item.ccs.filter((c) => cats.includes(c.cat))
  if (!dispo.length) return null
  const corrige = (c) => ({ texte: c.texte, cat: c.cat, bon: true })
  if (mode === 'cc') {
    const bon = melanger(dispo, hasard)[0]
    const mauvais = melanger(item.pieges, hasard)
      .slice(0, 3)
      .map((p) => ({ texte: p.texte, pourquoi: p.pourquoi, bon: false }))
    return { item, mode, cible: null, choix: melanger([corrige(bon), ...mauvais], hasard) }
  }
  const cible = melanger(dispo, hasard)[0]
  const autresCC = melanger(
    item.ccs.filter((c) => c.cat !== cible.cat && cats.includes(c.cat)),
    hasard,
  ).slice(0, 3)
  const mauvais = autresCC.map((c) => ({ texte: c.texte, cat: c.cat, bon: false }))
  const complement = melanger(item.pieges, hasard)
    .slice(0, 3 - mauvais.length)
    .map((p) => ({ texte: p.texte, pourquoi: p.pourquoi, bon: false }))
  return { item, mode, cible: cible.cat, choix: melanger([corrige(cible), ...mauvais, ...complement], hasard) }
}

export function tirerQuestions(items, cats, n = 8, hasard = Math.random) {
  const res = []
  for (const item of melanger(items, hasard)) {
    if (res.length >= n) break
    const mode = hasard() < 0.5 ? 'cc' : 'cat'
    const q = fabriquerQuestion(item, cats, mode, hasard) || fabriquerQuestion(item, cats, mode === 'cc' ? 'cat' : 'cc', hasard)
    if (q) res.push(q)
  }
  return res
}

// ---------- Volet « Atelier » ----------
// def = { noyau: 'le chat / dort', fin: '.', ccs: [{ texte, cat, long?, fin?, actif? }] }
//  '/' marque l'endroit où un CC court peut s'insérer entre le sujet et le verbe.
//  long : CC long (subordonnée) → seulement au début ou à la fin
//  fin  : CC qui ne se place qu'à la fin (ex. conséquence)
export function preparerAtelier(def) {
  const mots = []
  let milieu = null
  for (const w of def.noyau.trim().split(/\s+/)) {
    if (w === '/') milieu = mots.length
    else mots.push(w)
  }
  const n = mots.length
  const ccs = def.ccs.map((c, i) => {
    const places = c.fin ? [n] : c.long || milieu === null ? [0, n] : [0, milieu, n]
    return { ...c, i, places }
  })
  return { ...def, mots, milieu, n, ccs }
}

// positions = liste ordonnée de { i, gap } (les CC actuellement dans la phrase)
// Renvoie des éléments { k: 'mot' | 'cc' | 'virgule' | 'fin', t, i?, gap? }
export function composerAtelier(prep, positions) {
  const els = []
  for (let g = 0; g <= prep.n; g++) {
    for (const p of positions.filter((x) => x.gap === g)) {
      els.push({ k: 'cc', i: p.i, t: prep.ccs[p.i].texte, cat: prep.ccs[p.i].cat, gap: g })
    }
    if (g < prep.n) els.push({ k: 'mot', t: prep.mots[g] })
  }
  // virgules : après un CC en début de phrase, autour d'un CC placé au milieu, aucune à la fin
  const res = []
  els.forEach((el, idx) => {
    if (el.k === 'cc') {
      const debut = els.slice(0, idx).every((x) => x.k === 'cc')
      const fin = els.slice(idx + 1).every((x) => x.k === 'cc')
      const precedent = els[idx - 1]
      if (!debut && !fin && precedent && precedent.k === 'mot') res.push({ k: 'virgule' })
      res.push(el)
      if (!fin) res.push({ k: 'virgule' })
    } else res.push(el)
  })
  if (prep.fin) res.push({ k: 'fin', t: prep.fin })
  const premier = res.find((x) => x.k === 'mot' || x.k === 'cc')
  if (premier) premier.t = majuscule(premier.t)
  return res
}

export function texteAtelier(els) {
  return els
    .map((e) => (e.k === 'virgule' ? ',' : e.k === 'fin' ? e.t : ` ${e.t}`))
    .join('')
    .trim()
}
