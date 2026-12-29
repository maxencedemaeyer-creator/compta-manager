// =============================================================
//  Outils sur les liens : retrouver les adresses dans un texte collé
//  (un lien, un message WhatsApp ou toute une discussion), les
//  nettoyer, et deviner un nom quand le site n'en donne pas.
// =============================================================
const SUIVI = /^(utm_.*|fbclid|gclid|igsh|igshid|mibextid|si|_branch_match_id|epik|srsltid|mc_cid|mc_eid)$/i

// Adresse propre (sans les codes de suivi publicitaire), ou null
export function nettoyerLien(saisie) {
  let texte = String(saisie || '').trim()
  // On ferme les parenthèses et la ponctuation collées à la fin du lien
  texte = texte.replace(/[.,;:!?…»”"'*\]]+$/, '')
  if (texte.endsWith(')') && !texte.includes('(')) texte = texte.slice(0, -1)
  if (!texte) return null
  if (!/^https?:\/\//i.test(texte)) texte = `https://${texte}`
  try {
    const u = new URL(texte)
    if (!/^[^.]+(\.[^.]+)*\.[a-z][a-z0-9-]+$/i.test(u.hostname)) return null
    for (const cle of [...u.searchParams.keys()]) if (SUIVI.test(cle)) u.searchParams.delete(cle)
    return u.href
  } catch {
    return null
  }
}

// Pour reconnaître deux fois le même lien
export function cleDeLien(url) {
  try {
    const u = new URL(nettoyerLien(url))
    return `${u.hostname.replace(/^(www|m)\./, '')}${u.pathname.replace(/\/+$/, '')}${u.search}`
  } catch {
    return String(url)
  }
}

// Tous les liens d'un texte, sans doublon
export function extraireLiens(texte) {
  const brut = String(texte || '').trim()
  let trouves = brut.match(/(?:https?:\/\/|www\.)[^\s<>"«»]+/gi) || []
  if (!trouves.length && brut && !/\s/.test(brut) && !brut.includes('@') && brut.includes('.')) trouves = [brut]
  const vus = new Map()
  for (const t of trouves) {
    const url = nettoyerLien(t)
    if (url && !vus.has(cleDeLien(url))) vus.set(cleDeLien(url), url)
  }
  return [...vus.values()]
}

// Lien reçu du menu Partager de l'iPhone (raccourci Apple) : …/patrons?lien=<lien ou texte>
// Accepte aussi un lien que le raccourci n'aurait pas encodé (avec ses propres « & » et « # »).
export function lienPartage(recherche, ancre = '') {
  const brut = String(recherche || '').match(/[?&]lien=(.*)$/s)?.[1]
  if (!brut) return ''
  if (/^https?:\/\//i.test(brut)) return brut + ancre
  try {
    return decodeURIComponent(brut)
  } catch {
    return brut
  }
}

// « www.pinterest.com » → « Pinterest »
export function nomDuSite(url) {
  try {
    const hote = new URL(url).hostname.toLowerCase()
    if (hote === 'youtu.be') return 'YouTube'
    if (hote === 'pin.it') return 'Pinterest'
    const connus = { youtube: 'YouTube', tiktok: 'TikTok' }
    const morceaux = hote.replace(/^(www|m|fr|be)\./, '').split('.')
    const doubles = ['co', 'com', 'org']
    const nom = morceaux.length > 2 && !doubles.includes(morceaux.at(-2)) ? morceaux.at(-2) : morceaux[0]
    return connus[nom] || nom.charAt(0).toUpperCase() + nom.slice(1)
  } catch {
    return ''
  }
}

// « …/patron-robe-fillette-gratuit.html » → « Patron robe fillette gratuit » ('' si rien de lisible)
export function nomDepuisLien(url) {
  try {
    const parties = new URL(url).pathname.split('/').filter(Boolean).reverse()
    for (const p of parties) {
      const mots = decodeURIComponent(p)
        .replace(/\.(html?|php|aspx?|pdf)$/i, '')
        .replace(/[-_+]+/g, ' ')
        .replace(/\b\d{4,}\b/g, '')
        .replace(/\s+/g, ' ')
        .trim()
      if (mots.includes(' ') && /[a-zà-ÿ]{3}/i.test(mots)) return mots.charAt(0).toUpperCase() + mots.slice(1)
    }
  } catch {
    /* adresse illisible */
  }
  return ''
}

// Nom affiché : celui de Julie, sinon celui du site, sinon deviné
export function titreAffiche(p) {
  return p.titre || p.titreSite || nomDepuisLien(p.url) || `Modèle ${p.site || nomDuSite(p.url)}`.trim()
}
