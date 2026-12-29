// =============================================================
//  Appli « Lis-moi » : corriger une lecture hésitante avec le dictionnaire français
//  Le moteur donne, pour chaque lettre, sa certitude et les autres lettres possibles.
//  Quand un mot n'existe pas ET qu'une de ses lettres est incertaine, on regarde si une
//  autre lecture possible donne un vrai mot (accents surtout : « foret » → « forêt »).
//  Une lettre sûre n'est jamais changée : les noms propres et les fautes de l'élève restent.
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

  let corriges = 0
  for (const l of lignes) {
    const incertains = []
    for (const { mot, lettres } of morceaux(l)) {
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
