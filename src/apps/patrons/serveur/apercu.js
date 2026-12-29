import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'

// =============================================================
//  Aperçu d'un lien (côté serveur) : lit la page et en sort le titre
//  et l'image principale, comme les aperçus de WhatsApp.
//  Sécurité : seules les adresses publiques sont lues (jamais le
//  réseau interne du serveur), à chaque redirection aussi.
// =============================================================
const AGENT = 'Mozilla/5.0 (compatible; ApercuDeLien/1.0)'
const PAGE_MAX = 3 * 1024 * 1024
const IMAGE_MAX = 3 * 1024 * 1024 // la réponse Vercel est limitée à 4,5 Mo
const REDIRECTIONS_MAX = 6

export function ipPrivee(ip) {
  const v = String(ip).toLowerCase()
  if (isIP(v) === 4) {
    const [a, b, c] = v.split('.').map(Number)
    return (
      a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && (b === 168 || (b === 0 && c === 0))) ||
      (a === 198 && (b === 18 || b === 19))
    )
  }
  // IPv6 : seules les adresses publiques ordinaires (2000::/3) passent
  return isIP(v) !== 6 || !/^[23][0-9a-f]{3}:/.test(v) || v.startsWith('2002:') || v.startsWith('2001:0:') || v.startsWith('2001::')
}

export async function adressePublique(url, resoudre = (h) => lookup(h, { all: true })) {
  const u = new URL(url)
  if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password) return false
  if (u.port && !['80', '443'].includes(u.port)) return false
  const hote = u.hostname.replace(/^\[|\]$/g, '')
  if (isIP(hote)) return !ipPrivee(hote)
  if (!hote.includes('.')) return false
  const adresses = await resoudre(hote)
  return adresses.length > 0 && adresses.every((a) => !ipPrivee(a.address))
}

async function telecharger(url, { accept, max, signal, tronquer = false, outils }) {
  let adresse = url
  for (let i = 0; i <= REDIRECTIONS_MAX; i++) {
    if (!(await adressePublique(adresse, outils.resoudre))) throw new Error('Adresse refusée')
    const rep = await outils.fetch(adresse, {
      redirect: 'manual',
      headers: { 'User-Agent': AGENT, Accept: accept, 'Accept-Language': 'fr-BE,fr;q=0.9,en;q=0.6' },
      signal,
    })
    if (rep.status >= 300 && rep.status < 400 && rep.headers.get('location')) {
      await rep.body?.cancel()
      adresse = new URL(rep.headers.get('location'), adresse).href
      continue
    }
    if (!rep.ok) {
      await rep.body?.cancel()
      return { ok: false, url: adresse }
    }
    const morceaux = []
    let taille = 0
    for await (const m of rep.body) {
      morceaux.push(m)
      taille += m.length
      if (taille > max) {
        if (tronquer) break
        throw new Error('Trop lourd')
      }
    }
    return { ok: true, url: adresse, type: rep.headers.get('content-type') || '', donnees: Buffer.concat(morceaux) }
  }
  throw new Error('Trop de redirections')
}

const ENTITES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', acirc: 'â', ccedil: 'ç', ocirc: 'ô', icirc: 'î', ucirc: 'û', ugrave: 'ù', rsquo: '’', lsquo: '‘', laquo: '«', raquo: '»', ndash: '–', mdash: '—', hellip: '…' }
export function decoder(texte) {
  return String(texte || '')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (tout, code) => {
      if (code[0] !== '#') return ENTITES[code.toLowerCase()] ?? tout
      const n = /^#x/i.test(code) ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10)
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ''
    })
    .replace(/\s+/g, ' ')
    .trim()
}

function attributs(balise) {
  const a = {}
  for (const m of balise.matchAll(/([a-z][\w:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi)) a[m[1].toLowerCase()] ??= m[2] ?? m[3] ?? m[4]
  return a
}

function imagesJsonLd(html) {
  const trouvees = []
  const prendre = (v) => {
    if (typeof v === 'string') trouvees.push(v)
    else if (Array.isArray(v)) v.forEach(prendre)
    else if (v?.url || v?.contentUrl) prendre(v.url || v.contentUrl)
  }
  const visiter = (o, prof = 0) => {
    if (!o || typeof o !== 'object' || prof > 6) return
    if (Array.isArray(o)) return o.forEach((x) => visiter(x, prof + 1))
    const types = [o['@type']].flat()
    if (types.some((t) => /Product|Article|BlogPosting|HowTo|WebPage|VideoObject/.test(t))) prendre(o.image || o.thumbnailUrl)
    if (o['@graph']) visiter(o['@graph'], prof + 1)
  }
  for (const m of html.matchAll(/<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      visiter(JSON.parse(m[1]))
    } catch {
      /* bloc illisible */
    }
  }
  return trouvees
}

// Page HTML → { titre, images: [adresses complètes, la meilleure d'abord] }
export function lirePage(html, url) {
  const metas = {}
  for (const m of html.matchAll(/<meta\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi)) {
    const a = attributs(m[0])
    const cle = (a.property || a.name || a.itemprop || '').toLowerCase()
    if (cle && a.content) (metas[cle] ??= []).push(decoder(a.content))
  }
  const images = [
    ...(metas['og:image:secure_url'] || []), ...(metas['og:image'] || []), ...(metas['og:image:url'] || []),
    ...(metas['twitter:image'] || []), ...(metas['twitter:image:src'] || []), ...imagesJsonLd(html), ...(metas.image || []),
  ]
  // Rien d'annoncé par le site : les premières photos de l'article
  if (!images.length) {
    const corps = html.slice(Math.max(0, html.search(/<(article|main)\b/i)))
    for (const m of corps.matchAll(/<img\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi)) {
      const a = attributs(m[0])
      const src = decoder(a['data-src'] || a['data-lazy-src'] || a.src)
      if (/^data:|\.svg|\.gif|logo|icon|avatar|pixel|sprite/i.test(src) || !src || (a.width && Number(a.width) < 200)) continue
      images.push(src)
      if (images.length >= 3) break
    }
  }
  const completes = []
  for (const i of images) {
    try {
      const u = new URL(i, url).href
      if (/^https?:/.test(u) && !completes.includes(u)) completes.push(u)
    } catch {
      /* adresse d'image illisible */
    }
  }
  const titre = metas['og:title']?.[0] || metas['twitter:title']?.[0] || decoder(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1])
  // Pages d'attente ou de refus : leur titre n'est pas celui du modèle
  const inutile = /^(just a moment|attention required|access denied|un instant|instagram|facebook|pinterest|log ?in|robot|403|404|etsy\.com$|page not found|page introuvable)/i.test(titre)
  // Page de connexion (Instagram, Facebook) : ni le titre ni le logo ne servent à rien
  if (/^(connexion|se connecter|log ?in|sign in|inloggen|aanmelden)\b/i.test(titre)) return { titre: '', images: [] }
  return { titre: inutile ? '' : titre.slice(0, 200), images: completes }
}

function texteDe({ donnees, type }) {
  const jeu = type.match(/charset=["']?([\w-]+)/i)?.[1] || donnees.subarray(0, 4096).toString('latin1').match(/<meta[^>]+charset=["']?([\w-]+)/i)?.[1] || 'utf-8'
  try {
    return new TextDecoder(jeu).decode(donnees)
  } catch {
    return donnees.toString('utf8')
  }
}

// Services officiels d'aperçu (oEmbed) des sites qui montrent mal leurs pages
export function serviceApercu(url) {
  const h = new URL(url).hostname.replace(/^(www|m)\./, '')
  const q = encodeURIComponent(url)
  if (h === 'youtube.com' || h === 'youtu.be') return `https://www.youtube.com/oembed?format=json&url=${q}`
  if (/(^|\.)pinterest\.[a-z.]+$/.test(h)) return `https://www.pinterest.com/oembed.json?url=${q}`
  if (/(^|\.)tiktok\.com$/.test(h)) return `https://www.tiktok.com/oembed?url=${q}`
  return null
}

const ESSAIS_IMAGES = 4
export async function apercu(url, { fetch: aller = fetch, resoudre } = {}) {
  const outils = { fetch: aller, resoudre }
  const signal = AbortSignal.timeout(18000)
  const delai = (ms) => AbortSignal.any([signal, AbortSignal.timeout(ms)])
  let titre = ''
  const images = []
  let finale = url

  const parService = async (adresse) => {
    const service = serviceApercu(adresse)
    if (!service) return
    try {
      const rep = await telecharger(service, { accept: 'application/json', max: 500000, signal: delai(6000), outils })
      if (!rep.ok) return
      const infos = JSON.parse(rep.donnees.toString('utf8'))
      titre ||= decoder(infos.title).slice(0, 200)
      if (/^https:/.test(infos.thumbnail_url || '')) images.push(infos.thumbnail_url)
    } catch {
      /* on essaiera la page elle-même */
    }
  }

  await parService(url)
  if (!images.length) {
    try {
      const page = await telecharger(url, { accept: 'text/html,application/xhtml+xml,image/*;q=0.8', max: PAGE_MAX, signal: delai(9000), tronquer: true, outils })
      finale = page.url
      if (page.ok && /^image\//i.test(page.type)) images.push(page.url)
      else if (page.ok && /html/i.test(page.type)) {
        const infos = lirePage(texteDe(page), page.url)
        titre ||= infos.titre
        images.push(...infos.images)
      }
    } catch {
      /* site injoignable : le lien est gardé quand même */
    }
    // Lien court (pin.it, vm.tiktok.com) : on connaît maintenant la vraie adresse
    if (!images.length && finale !== url) await parService(finale)
  }

  for (const adresse of images.slice(0, ESSAIS_IMAGES)) {
    try {
      const img = await telecharger(adresse, { accept: 'image/webp,image/jpeg,image/png,image/*;q=0.8', max: IMAGE_MAX, signal: delai(7000), outils })
      const type = img.ok && img.type.split(';')[0].trim().toLowerCase()
      if (!/^image\/(jpeg|jpg|png|webp|gif|avif)$/.test(type) || img.donnees.length < 500) continue
      return { titre, image: `data:${type};base64,${img.donnees.toString('base64')}` }
    } catch {
      /* image suivante */
    }
  }
  return { titre, image: null }
}
