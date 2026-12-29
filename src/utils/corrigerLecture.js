// =============================================================
//  Appli « Lis-moi » : corriger une lecture hésitante avec le dictionnaire français
//  Le moteur donne, pour chaque lettre, sa certitude et les autres lettres possibles.
//  Quand un mot n'existe pas ET qu'une de ses lettres est incertaine, on regarde si une
//  autre lecture possible donne un vrai mot (accents surtout : « foret » → « forêt »).
//  Une lettre sûre n'est changée que dans les confusions propres au moteur, sur un mot en minuscules
//  qui n'existe pas, et si un seul vrai mot convient : accent (« flüte » → « flûte »), « œ » lu « ce »
//  (« ceuvre » → « œuvre »), espace oubliée (« actusde » → « actus de »). Les noms propres restent.
//  Marque aussi, ligne par ligne, les mots encore incertains (soulignés à l'écran).
// =============================================================
const MOT = /\p{L}+/gu
const SUR = 0.92 // au-dessus : le moteur est sûr de sa lettre
const sansAccent = (c) => c.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

function meilleurMot(lettres, dico) {
  // positions hésitantes et leurs autres lectures (des lettres, dans la même casse)
  const choix = []
  lettres.forEach((l, i) => {
    for (const [c, p] of l.alt || []) {
      if (!/^\p{L}$/u.test(c)) continue
      const majuscule = l.c !== l.c.toLowerCase()
      if (majuscule !== (c !== c.toLowerCase()) && i > 0) continue
      const rapport = p / Math.max(l.p, 1e-6)
      if (rapport < (sansAccent(c) === sansAccent(l.c) ? 0.03 : 0.12)) continue
      choix.push({ i, c, p, rapport })
    }
  })
  let meilleur = null
  const essayer = (changes) => {
    const m = lettres.map((l) => l.c)
    let note = 1
    for (const x of changes) {
      m[x.i] = x.c
      note *= x.rapport
    }
    if (dico.has(m.join('').toLowerCase()) && (!meilleur || note > meilleur.note)) meilleur = { note, changes }
  }
  for (const a of choix) {
    essayer([a])
    for (const b of choix) if (b.i > a.i) essayer([a, b])
  }
  return meilleur?.changes || null
}

// Mots du dictionnaire qui ne diffèrent que par les accents (deux lettres changées au plus)
const ACCENTS = { a: 'aàâ', c: 'cç', e: 'eéèêë', i: 'iîï', o: 'oôö', u: 'uùûü' }
function variantes(mot, dico) {
  const base = [...mot].map(sansAccent)
  const trouves = new Set()
  const essayer = (m) => {
    const t = m.join('')
    if (t !== mot && dico.has(t)) trouves.add(t)
  }
  for (const depart of [base, [...mot]]) {
    if (depart.some((c) => c.length !== 1)) continue
    essayer(depart)
    for (let i = 0; i < depart.length; i++)
      for (const a of ACCENTS[base[i]] || '') {
        const m = [...depart]
        m[i] = a
        essayer(m)
        for (let k = i + 1; k < depart.length; k++)
          for (const b of ACCENTS[base[k]] || '') essayer(Object.assign([...m], { [k]: b }))
      }
  }
  return [...trouves]
}
const PETITS = new Set('à a y de du et la le les un une des en au aux il on ne se ce sa si ou où qui que par sur est'.split(' '))
/** Mot inconnu lu avec assurance : le vrai mot (ou les deux mots collés), ou null. */
export function motProche(mot, dico, xs = null) {
  if (mot.length < 3 || mot !== mot.toLowerCase() || dico.has(mot)) return null
  const v = variantes(mot, dico)
  // orthographe de 1990, correcte elle aussi : « fraicheur », « connaitre », « gout », « aout »
  if (v.some((x) => x.length === mot.length && [...x].every((c, i) => c === mot[i] || (c === 'î' && mot[i] === 'i') || (c === 'û' && mot[i] === 'u')))) return null
  if (v.length === 1 && v[0].length === mot.length) return v[0]
  if (v.length) return null
  for (const m of mot.matchAll(/(?=[co]e)/g)) {
    const t = mot.slice(0, m.index) + 'œ' + mot.slice(m.index + 2)
    if (dico.has(t)) return t
  }
  // deux mots collés : coupés là où les lettres sont les plus écartées
  if (mot.length < 6 || !xs) return null
  const ecarts = xs.slice(1).map((x, i) => x - xs[i])
  const normal = [...ecarts].sort((a, b) => a - b)[ecarts.length >> 1]
  let mieux = null
  for (let i = 1; i < mot.length; i++) {
    const [a, b] = [mot.slice(0, i), mot.slice(i)]
    if (!dico.has(a) && !PETITS.has(a)) continue
    if (!dico.has(b) && !PETITS.has(b)) continue
    if ((a.length < 4 && !PETITS.has(a)) || (b.length < 4 && !PETITS.has(b)) || Math.max(a.length, b.length) < 4) continue
    const e = ecarts[i - 1] / normal
    if (e > 1.15 && (!mieux || e > mieux.e)) mieux = { e, t: a + ' ' + b }
  }
  return mieux?.t || null
}

export function corrigerLecture(ocr, dico) {
  const lignes = ocr.lignes.map((l) => ({ ...l, lettres: l.lettres?.map((x) => ({ ...x })) }))
  const morceaux = (l) => {
    // (une « lettre » du moteur peut compter plusieurs caractères : on ne corrige alors rien)
    if (!l.lettres || l.lettres.length !== l.texte.length) return []
    return [...l.texte.matchAll(MOT)].map((m) => ({ debut: m.index, mot: m[0], lettres: l.lettres.slice(m.index, m.index + m[0].length) }))
  }
  // texte dans une autre langue (leçon d'anglais) : le dictionnaire français n'a rien à dire
  let connus = 0
  let tous = 0
  if (dico)
    for (const l of lignes)
      for (const { mot } of morceaux(l))
        if (mot.length >= 3) {
          tous++
          if (dico.has(mot.toLowerCase())) connus++
        }
  const francais = !!dico && tous > 0 && connus / tous > 0.6

  // un mot coupé en fin de ligne (« prome- / nade ») n'est pas un mot : ses deux bouts restent tels quels
  const coupures = lignes.some((l) => /\p{L}[-‐]\s*$/u.test(l.texte))

  let corriges = 0
  for (const l of lignes) {
    const incertains = []
    for (const { debut, mot, lettres } of morceaux(l)) {
      const fin = debut + mot.length
      const bout = /^[-‐]?\s*$/.test(l.texte.slice(fin)) && /[-‐]\s*$/.test(l.texte)
      const apresCoupure = coupures && !l.texte.slice(0, debut).trim()
      const compose = l.texte[debut - 1] === '-' || l.texte[fin] === '-'
      const p = Math.min(...lettres.map((x) => x.p))
      const proche = francais && !bout && !apresCoupure && !compose && (p >= SUR || !meilleurMot(lettres, dico)) && motProche(mot, dico, lettres.map((x) => x.x))
      if (proche) {
        // (une case peut recevoir deux caractères « s d », ou aucun : la ligne est recomposée à la fin)
        const cs = [...proche]
        const e = proche.indexOf(' ')
        if (e > 0) lettres[e - 1].c += ' '
        else if (cs.length === lettres.length) cs.forEach((c, i) => (lettres[i].c = c))
        else {
          const k = cs.indexOf('œ')
          lettres.forEach((x, i) => (x.c = i === k + 1 ? '' : cs[i > k ? i - 1 : i]))
        }
        corriges++
        continue
      }
      const pMin = Math.min(...lettres.map((x) => x.p))
      if (pMin >= SUR) continue
      const connu = francais && dico.has(mot.toLowerCase())
      if (francais && !connu && mot.length >= 3) {
        const changes = meilleurMot(lettres, dico)
        if (changes) {
          for (const { i, c } of changes) lettres[i].c = c
          corriges++
          continue
        }
      }
      // encore incertain : à vérifier par l'élève (un mot d'une lettre ne se souligne pas)
      if (mot.length >= 2 && pMin < (connu ? 0.35 : 0.6)) incertains.push(mot)
    }
    if (l.lettres && l.lettres.length === l.texte.length) {
      // trait d'union de fin de ligne lu comme un point : « ap. / porter » → « ap- / porter »
      const der = l.lettres[l.lettres.length - 1]
      const tiret = der?.c === '.' && (der.alt || []).find(([c]) => c === '-')
      const avant = /(\p{L}+)\.$/u.exec(l.texte)?.[1]
      if (francais && tiret && avant && tiret[1] / der.p > 0.1 && !dico.has(avant.toLowerCase())) der.c = '-'
      l.texte = l.lettres.map((x) => x.c).join('')
      l.incertains = incertains
    }
    delete l.lettres
  }
  return { ...ocr, lignes, corriges }
}
