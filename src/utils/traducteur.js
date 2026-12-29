// =============================================================
//  Appli « Lis-moi » : traducteur français ↔ anglais (Max, déc. 2026)
//  C'est le traducteur de Firefox (Bergamot / Mozilla) : libre, gratuit, sans compte ni limite.
//  Il calcule SUR la tablette : le texte de l'élève n'est envoyé nulle part.
//  La première fois, chaque sens télécharge ≈ 26 Mo, gardés ensuite sur la tablette
//  (« Cache Storage ») : après, il traduit même sans internet.
//   - traduireTexte(texte, sens)          : ligne par ligne, la mise en page est gardée
//   - traduireMot(texte, debut, fin, …)   : un mot DANS sa phrase (« pain » → « bread »)
//   - langueDe(texte)                     : 'fr' ou 'en'
//  Ajouter une langue : une entrée dans MODELES (liste des modèles : fichier db/models.json
//  du même dépôt Mozilla) et son nom dans LANGUES. Rien d'autre à changer.
// =============================================================
import { sansMarques, typeLigne } from './miseEnPage.js'

const MOTEUR = '/lecture/traduction/v1/translator-worker.js'
const BASE_MODELES = '/lecture/traduction/modeles/'
const CACHE = 'lis-moi-traduction-v1'

export const LANGUES = {
  fr: { nom: 'Français', drapeau: '🇫🇷', voix: 'fr-FR' },
  en: { nom: 'Anglais', drapeau: '🇬🇧', voix: 'en-GB' },
}
// empreinte = SHA-256 du fichier décompressé (un fichier abîmé ou changé est refusé)
const MODELES = {
  'fr-en': {
    dossier: 'fr-en/retrain_hr_EFgIftH_RrCyzl5gjemVNg/exported/',
    model: { nom: 'model.fren.intgemm.alphas.bin.gz', taille: 23175075, empreinte: '15f997bc0d13808b0b0fbd0786e684a3c8a52adcd8071844b76123fdacbf2b90' },
    shortlist: { nom: 'lex.50.50.fren.s2t.bin.gz', taille: 2649934, empreinte: '87c6752ea908f5f0347c10ac0cf7d80d9c2f4f20c81c90168f3e8230b56d4440' },
    vocab: { nom: 'vocab.fren.spm.gz', taille: 409706, empreinte: '783abf3abe075afdf8d85d233994bef2c3a064e935ab1bed946820aff6ac002a' },
  },
  'en-fr': {
    dossier: 'en-fr/retrain_hr_NLIxDbE1TBGyOTI-zwZagw/exported/',
    model: { nom: 'model.enfr.intgemm.alphas.bin.gz', taille: 23045432, empreinte: '6322e296d4fecfe395a8d5723da4ec37ecbe6d7613bb1dfcf4b28e2a47498b68' },
    shortlist: { nom: 'lex.50.50.enfr.s2t.bin.gz', taille: 2297334, empreinte: '2585ed98d3af0bc949865aedeb390493d591f56870814376e73e4144c41ed059' },
    vocab: { nom: 'vocab.enfr.spm.gz', taille: 409706, empreinte: '783abf3abe075afdf8d85d233994bef2c3a064e935ab1bed946820aff6ac002a' },
  },
}
export const cleSens = (de, vers) => `${de}-${vers}`

// ---------- Fichiers des modèles ----------
async function decompresser(octets) {
  if (typeof DecompressionStream === 'function') return new Response(new Blob([octets]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const { gunzipSync } = await import('fflate') // vieux navigateur
  const u = gunzipSync(new Uint8Array(octets))
  return u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength)
}
async function empreinteDe(octets) {
  const h = await crypto.subtle.digest('SHA-256', octets)
  return [...new Uint8Array(h)].map((o) => o.toString(16).padStart(2, '0')).join('')
}
async function fichierModele(chemin, { empreinte }, onOctets) {
  const url = new URL(BASE_MODELES + chemin, location.href).href
  let cache = null
  try {
    cache = await caches.open(CACHE)
  } catch {
    /* navigation privée : on télécharge simplement */
  }
  let octets = await cache?.match(url).then((r) => r?.arrayBuffer()).catch(() => null)
  const deja = !!octets
  if (deja) onOctets(octets.byteLength)
  else {
    const rep = await fetch(url)
    if (!rep.ok) throw new Error(`Traducteur : téléchargement impossible (${rep.status}).`)
    const lecteur = rep.body?.getReader?.()
    if (lecteur) {
      const morceaux = []
      for (;;) {
        const { done, value } = await lecteur.read()
        if (done) break
        morceaux.push(value)
        onOctets(value.length)
      }
      octets = await new Blob(morceaux).arrayBuffer()
    } else octets = await rep.arrayBuffer()
  }
  // (selon le serveur, le navigateur a parfois déjà décompressé le fichier)
  const tete = new Uint8Array(octets, 0, 2)
  const clair = tete[0] === 0x1f && tete[1] === 0x8b ? await decompresser(octets) : octets
  if (globalThis.crypto?.subtle && (await empreinteDe(clair)) !== empreinte) {
    await cache?.delete(url).catch(() => {})
    throw new Error('Traducteur : fichier abîmé pendant le téléchargement. Réessaie.')
  }
  if (!deja && cache) cache.put(url, new Response(octets)).catch(() => {})
  return clair
}

/** Ce sens de traduction est-il déjà gardé sur la tablette ? */
export async function traducteurDejaGarde(de, vers) {
  const m = MODELES[cleSens(de, vers)]
  try {
    const cache = await caches.open(CACHE)
    return !!(await cache.match(new URL(BASE_MODELES + m.dossier + m.model.nom, location.href).href))
  } catch {
    return false
  }
}

// ---------- Moteur (worker) ----------
let moteur = null
const sensPrets = new Map() // « fr-en » → promesse
const suivis = new Map() // « fr-en » → écouteurs du téléchargement

function obtenirMoteur() {
  moteur ??= (async () => {
    const w = new Worker(MOTEUR)
    const attentes = new Map()
    let n = 0
    w.onmessage = ({ data }) => {
      const a = attentes.get(data.id)
      attentes.delete(data.id)
      if (data.error) a?.rejeter(new Error(data.error.message || 'Le traducteur a eu un problème.'))
      else a?.resoudre(data.result)
    }
    w.onerror = () => {
      for (const a of attentes.values()) a.rejeter(new Error('Le traducteur ne fonctionne pas sur cet appareil.'))
      attentes.clear()
      moteur = null
      sensPrets.clear()
    }
    const appeler = (name, args, transfert = []) =>
      new Promise((resoudre, rejeter) => {
        const id = ++n
        attentes.set(id, { resoudre, rejeter })
        w.postMessage({ id, name, args }, transfert)
      })
    await appeler('initialize', [{ cacheSize: 0 }])
    return appeler
  })()
  moteur.catch(() => (moteur = null))
  return moteur
}

/** Prépare un sens de traduction. onProgression(0 → 1) pendant le premier téléchargement. */
export function preparerTraducteur(de, vers, onProgression) {
  const cle = cleSens(de, vers)
  const m = MODELES[cle]
  if (!m) return Promise.reject(new Error('Cette langue n’est pas encore disponible.'))
  if (!suivis.has(cle)) suivis.set(cle, new Set())
  const ecouteurs = suivis.get(cle)
  if (onProgression) ecouteurs.add(onProgression)
  if (!sensPrets.has(cle)) {
    const p = (async () => {
      const parties = [m.model, m.shortlist, m.vocab]
      const total = parties.reduce((t, f) => t + f.taille, 0)
      let recus = 0
      const [appeler, model, shortlist, vocab] = await Promise.all([
        obtenirMoteur(),
        ...parties.map((f) =>
          fichierModele(m.dossier + f.nom, f, (n) => {
            recus += n
            for (const e of ecouteurs) e(Math.min(0.99, recus / total))
          })
        ),
      ])
      await appeler('loadTranslationModel', [{ from: de, to: vers }, { model, shortlist, vocabs: [vocab] }], [model, shortlist, vocab])
      return appeler
    })()
    sensPrets.set(cle, p)
    p.catch(() => sensPrets.delete(cle)).finally(() => ecouteurs.clear())
  }
  return sensPrets.get(cle)
}

// Consignes d'école : le traducteur (écrit pour des pages web) prend « Souligne » pour un nom,
// mais comprend très bien « Soulignez »
const CONSIGNES = 'souligne|relie|entoure|coche|recopie|colorie|barre|encadre|complète|réponds|écris|lis|observe|indique|numérote|classe|trouve|cherche|dessine|découpe|colle|conjugue|remplace|transforme|explique|compare|calcule|choisis|note|cite|surligne|associe|corrige'
const IRREGULIERES = { réponds: 'répondez', écris: 'écrivez', lis: 'lisez', choisis: 'choisissez' }
const RE_CONSIGNE = new RegExp(`(^|[.!?:]\\s+|\\bet\\s+)(${CONSIGNES})(?=\\s+(?:le|la|les|l['’]|un|une|des|du|de|dans|en|par|chaque|ce|cette|ces|au|aux|à|puis|avec|sur|si|ton|ta|tes|toutes?|tous|bien|correctement|chacune?|\\d+)(?![\\p{L}]))`, 'giu')
export const vouvoyerConsignes = (t) =>
  t.replace(RE_CONSIGNE, (tout, avant, verbe) => {
    const v = verbe.toLowerCase()
    // « et classe » : seulement si la phrase commence déjà par une consigne
    if (/^et\s/i.test(avant) && !new RegExp(`^(?:${CONSIGNES})\\s`, 'iu').test(t)) return tout
    const vous = IRREGULIERES[v] || v + 'z'
    return avant + (verbe[0] === v[0] ? vous : vous[0].toUpperCase() + vous.slice(1))
  })

async function traduire(textes, de, vers, html = false) {
  const appeler = await preparerTraducteur(de, vers)
  const r = await appeler('translate', [{ models: [{ from: de, to: vers }], texts: textes.map((text) => ({ text, html })) }])
  return r.map((x) => x.target.text.trim())
}

// ---------- Texte entier ----------
const memoire = new Map() // « fr-en|ligne » → traduction (déjà faite pendant cette visite)

/** Découpe un texte de Lis-moi en lignes à traduire : [{ type, niveau, puce, source }] */
export function lignesATraduire(texte) {
  return (texte || '')
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => {
      const { type, niveau, marque, debutMarque } = typeLigne(l)
      const puce = type === 'liste' || type === 'tiret' ? l.slice(debutMarque, marque).trim() : ''
      return { type, niveau, puce, source: sansMarques(l.slice(marque)).replace(/\u2028/g, ' ').replace(/\s+/g, ' ').trim() }
    })
    .filter((l) => l.source)
}

/** Traduit tout le texte ; onLignes(lignes traduites jusqu'ici) au fur et à mesure. */
export async function traduireTexte(texte, de, vers, { onLignes = () => {}, annule = () => false } = {}) {
  const lignes = lignesATraduire(texte).map((l) => ({ ...l, cible: memoire.get(`${de}-${vers}|${l.source}`) ?? null }))
  onLignes([...lignes])
  const aFaire = lignes.filter((l) => l.cible === null)
  while (aFaire.length && !annule()) {
    // petits lots : les premières lignes s'affichent tout de suite
    const lot = []
    let taille = 0
    while (aFaire.length && lot.length < 6 && (!lot.length || taille + aFaire[0].source.length < 700)) {
      taille += aFaire[0].source.length
      lot.push(aFaire.shift())
    }
    // rien à traduire (« ______ », « 12 ») : recopié tel quel
    const vrais = lot.filter((l) => /\p{L}/u.test(l.source))
    const res = vrais.length ? await traduire(vrais.map((l) => (nbMots(l.source) === 1 ? l.source.toLowerCase() : de === 'fr' ? vouvoyerConsignes(l.source) : l.source)), de, vers) : []
    for (const l of lot) {
      const k = vrais.indexOf(l)
      l.cible = k < 0 ? l.source : nbMots(l.source) === 1 ? motSeul(l.source, res[k], de, vers) : res[k]
      memoire.set(`${de}-${vers}|${l.source}`, l.cible)
    }
    if (memoire.size > 2000) memoire.clear()
    onLignes([...lignes])
  }
  return lignes
}

// ---------- Un mot ----------
const nbMots = (t) => (t.match(/[\p{L}\p{N}]+/gu) || []).length
// Le traducteur est fait pour des phrases : quelques mots très courants, seuls, le trompent
const MOTS_SEULS = {
  'fr-en': { chat: 'cat', four: 'oven', facteur: 'postman', car: 'because', souligne: 'underline', complète: 'complete', relie: 'match', entoure: 'circle', coche: 'tick', recopie: 'copy' },
  'en-fr': { cat: 'chat', chat: 'discuter', bat: 'chauve-souris', match: 'relier', circle: 'entourer', tick: 'cocher' },
}
function motSeul(source, cible, de, vers) {
  const connu = MOTS_SEULS[cleSens(de, vers)]?.[source.toLowerCase().replace(/[^\p{L}'’-]/gu, '')]
  let t = (connu || cible).replace(/[.\s]+$/, '')
  const majuscule = /^\p{Lu}/u.test(source)
  if (!majuscule && t !== 'I') t = t.charAt(0).toLowerCase() + t.slice(1)
  else if (majuscule) t = t.charAt(0).toUpperCase() + t.slice(1)
  return t
}
const echapper = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const desechapper = (t) => t.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')

/**
 * Traduit le mot texte[debut, fin[ dans sa phrase [phrase.debut, phrase.fin[ : le mot est balisé
 * et le moteur dit où il est passé dans la phrase traduite. → { mot, phrase }
 */
export async function traduireMot(texte, debut, fin, phrase, de, vers) {
  const propre = (t) => echapper(sansMarques(t).replace(/\u2028/g, ' '))
  const mot = texte.slice(debut, fin)
  const avant = propre(texte.slice(phrase.debut, debut)).replace(/^\s*(?:(?:\^\^|&gt;&gt;)\s+)?(?:#+|[•●▪◦*·])\s+/, '')
  const apres = propre(texte.slice(fin, phrase.fin))
  if (!/\p{L}/u.test(avant + apres)) {
    const [t] = await traduire([mot.toLowerCase()], de, vers)
    return { mot: motSeul(mot, t, de, vers), phrase: null }
  }
  const [html, seul] = await Promise.all([traduire([`${avant}<b>${propre(mot)}</b>${apres}`], de, vers, true), traduire([mot.toLowerCase()], de, vers)])
  const morceaux = [...html[0].matchAll(/<b>(.*?)<\/b>/gs)].map((m) => desechapper(m[1]).replace(/^[\s.,;:!?"“”]+|[\s.,;:!?"“”]+$/g, '')).filter(Boolean)
  let t = morceaux.join(' … ')
  // balise perdue, ou étalée sur la moitié de la phrase : on préfère le mot traduit seul
  if (!t || nbMots(t) > nbMots(mot) + 3) t = motSeul(mot, seul[0], de, vers)
  return { mot: t, phrase: desechapper(html[0]).trim() }
}

// ---------- Langue d'un texte ----------
const PETITS_MOTS = {
  fr: new Set('le la les un une des de du et est dans que qui il elle on nous vous je tu ne pas pour avec sur ce cette son sa ses au aux en par plus mais ou où sont était'.split(' ')),
  en: new Set('the a an of and is in that who he she it we you i not for with on this his her their at by more but or are was were to my your they have has be do does'.split(' ')),
}
export function langueDe(texte) {
  const mots = (sansMarques(texte || '').toLowerCase().match(/\p{L}+/gu) || []).slice(0, 600)
  const compte = (l) => mots.filter((m) => PETITS_MOTS[l].has(m)).length
  const accents = mots.filter((m) => /[àâçéèêëîïôùûœ]/.test(m)).length
  return compte('en') > compte('fr') + accents ? 'en' : 'fr'
}

// ---------- Voix ----------
// Anglais : la voix de l'appareil (iPad, Android, ordinateur en ont toutes une bonne)
export function dire(texte, langue, { vitesse = 0.9, onFin = () => {} } = {}) {
  const synthese = globalThis.speechSynthesis
  if (!synthese) return false
  synthese.cancel()
  const voix = LANGUES[langue].voix
  const u = new SpeechSynthesisUtterance(texte)
  u.lang = voix
  u.rate = vitesse
  const dispo = synthese.getVoices().filter((v) => v.lang.replace('_', '-').startsWith(langue))
  u.voice = dispo.find((v) => v.lang.replace('_', '-') === voix && v.localService) || dispo.find((v) => v.lang.replace('_', '-') === voix) || dispo[0] || null
  u.onend = onFin
  u.onerror = onFin
  synthese.speak(u)
  return true
}
export const seTaire = () => globalThis.speechSynthesis?.cancel()
