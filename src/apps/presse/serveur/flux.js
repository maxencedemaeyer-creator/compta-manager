import { lireAnecdotes } from './anecdotes.js'
import { MEDIAS_EXCLUS, TITRES_EXCLUS } from '../reglages.js'

// =============================================================
//  Lecture des flux RSS / Atom (sans dépendance)
// =============================================================
const ENTITES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', ccedil: 'ç', rsquo: '’', lsquo: '‘', laquo: '«', raquo: '»', hellip: '…', ndash: '–', mdash: '—' }

function decoder(texte) {
  return texte.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (tout, code) => {
    if (code[0] !== '#') return ENTITES[code.toLowerCase()] ?? tout
    const n = /^#x/i.test(code) ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10)
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ''
  })
}

const sansCdata = (t) => t.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')

// Texte lisible : balises retirées (y compris celles écrites en entités), espaces regroupés
export function nettoyer(brut) {
  const texte = decoder(sansCdata(brut || '')).replace(/<[^>]*>/g, ' ')
  return decoder(texte).replace(/\s+/g, ' ').trim()
}

function balise(bloc, nom) {
  const m = bloc.match(new RegExp(`<${nom}(?:\\s[^>]*)?>([\\s\\S]*?)</${nom}>`, 'i'))
  return m ? m[1] : ''
}

function lienDe(bloc) {
  const rss = decoder(sansCdata(balise(bloc, 'link'))).trim()
  const atom = bloc.match(/<link\b(?![^>]*rel=["'](?:self|edit|enclosure)["'])[^>]*href=["']([^"']+)["']/i)
  const lien = rss || (atom ? decoder(atom[1]) : '')
  return /^https?:\/\//i.test(lien) ? lien : ''
}

// Photo de l'article (https seulement), sinon ''
function imageDe(bloc) {
  const balises = [...(bloc.match(/<media:(?:content|thumbnail)\b[^>]*>/gi) || []), ...(bloc.match(/<enclosure\b[^>]*>/gi) || [])]
  for (const b of balises) {
    if (/(?:type|medium)=["'](?:video|audio)/i.test(b)) continue
    const url = decoder((b.match(/\burl=["']([^"']+)["']/i) || [])[1] || '')
    if (/^https:\/\//i.test(url)) return url
  }
  return ''
}

export function couper(texte, max) {
  if (texte.length <= max) return texte
  return `${texte.slice(0, max).replace(/\s+\S*$/, '')}…`
}

export function lireFlux(xml, source) {
  const blocs = xml.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) || []
  const articles = []
  for (const bloc of blocs) {
    let titre = nettoyer(balise(bloc, 'title'))
    const lien = lienDe(bloc)
    const date = new Date(nettoyer(balise(bloc, 'pubDate') || balise(bloc, 'published') || balise(bloc, 'dc:date') || balise(bloc, 'updated')))
    if (!titre || TITRES_EXCLUS.test(titre) || !lien || Number.isNaN(date.getTime())) continue
    let media = source.nom
    let resume = nettoyer(balise(bloc, 'description') || balise(bloc, 'summary'))
    if (source.google) {
      // Google : « Titre - Média », et une description qui ne fait que répéter le titre
      media = nettoyer(balise(bloc, 'source')) || media
      if (titre.endsWith(` - ${media}`)) titre = titre.slice(0, -media.length - 3)
      resume = ''
      if (MEDIAS_EXCLUS.some((m) => media.includes(m))) continue
    }
    resume = resume.replace(/The post .*? appeared first on [^.]*\.\s*/, '') // formule automatique de WordPress
    articles.push({ titre: couper(titre, 220), resume: couper(resume, 260), lien, media, rubrique: source.rubrique, paru: date.toISOString(), image: imageDe(bloc) })
  }
  // Une même image sur plusieurs articles = le logo du média, pas une photo
  const fois = {}
  for (const a of articles) fois[a.image] = (fois[a.image] || 0) + 1
  return articles.map((a) => (fois[a.image] > 2 ? { ...a, image: '' } : a))
}

const cleTitre = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

// Réunit deux listes sans doublon (même lien ou même titre : Google et le flux direct donnent le même article).
// Le doublon complète l'article déjà connu : photo, résumé et lien direct du média.
export function fusionner(anciens, nouveaux) {
  const connus = new Map()
  const sortie = []
  for (const a of [...anciens, ...nouveaux]) {
    const cles = [a.lien.split('#')[0], cleTitre(a.titre)]
    const deja = connus.get(cles[0]) || connus.get(cles[1])
    if (deja) {
      if (!deja.image && a.image) Object.assign(deja, { image: a.image, lien: a.lien })
      if (!deja.resume && a.resume) deja.resume = a.resume
      continue
    }
    const copie = { ...a }
    cles.forEach((c) => connus.set(c, copie))
    sortie.push(copie)
  }
  return sortie
}

// Lit toutes les sources en parallèle. Une source en panne n'empêche pas les autres.
export async function lireSources(sources, { delaiMs = 9000 } = {}) {
  const resultats = await Promise.all(
    sources.map(async (source) => {
      try {
        const rep = await fetch(source.url, {
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RevueDePresse/1.0)', Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*' },
          signal: AbortSignal.timeout(delaiMs),
        })
        if (!rep.ok) throw new Error(`HTTP ${rep.status}`)
        const octets = await rep.arrayBuffer()
        const debut = new TextDecoder('latin1').decode(octets.slice(0, 200))
        const encodage = (debut.match(/encoding=["']([\w-]+)["']/i) || [])[1] || 'utf-8'
        const lecture = source.anecdotes ? lireAnecdotes : lireFlux
        const articles = lecture(new TextDecoder(encodage).decode(octets), source).slice(0, source.max)
        if (!articles.length && !source.google) throw new Error('flux vide')
        return { articles }
      } catch (e) {
        console.error(`Presse, source ${source.id} :`, e.message)
        return { articles: [], panne: source.id }
      }
    })
  )
  return { articles: fusionner([], resultats.flatMap((r) => r.articles)), pannes: resultats.map((r) => r.panne).filter(Boolean) }
}
