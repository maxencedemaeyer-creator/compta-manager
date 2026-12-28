import { useEffect, useState } from 'react'
import { CLE_LOCALE_AFFICHES, LARGEUR_AFFICHE } from './reglages.js'
import { AFFICHES } from './affiches-adresses.js'

// =============================================================
//  MARVEL : les affiches des films.
//  Les adresses sont écrites dans affiches-adresses.js (images de Wikipédia anglais).
//  Seulement pour un titre qui n'y est pas encore : l'appli demande l'affiche à l'API
//  publique de Wikipédia (titre d'article `wiki` de films.js) et la garde sur l'appareil.
// =============================================================

const API = 'https://en.wikipedia.org/w/api.php'
const UN_JOUR = 24 * 3600 * 1000

function lireCache() {
  try {
    return JSON.parse(localStorage.getItem(CLE_LOCALE_AFFICHES)) || { date: 0, urls: {} }
  } catch {
    return { date: 0, urls: {} }
  }
}

// Requête Wikipédia → { titreWiki: url }
export function lireReponse(json) {
  const q = json?.query || {}
  // titre demandé → titre final (normalisation puis redirection)
  const vers = {}
  for (const n of q.normalized || []) vers[n.from] = n.to
  for (const r of q.redirects || []) vers[r.from] = r.to
  const final = (t) => {
    let x = t
    for (let i = 0; i < 3 && vers[x]; i++) x = vers[x]
    return x
  }
  const parTitre = {}
  for (const p of Object.values(q.pages || {})) {
    if (p.thumbnail?.source) parTitre[p.title] = p.thumbnail.source
  }
  return { final, parTitre }
}

export async function chargerAffiches(films) {
  const titres = films.map((f) => f.wiki)
  const resultat = {}
  for (let i = 0; i < titres.length; i += 50) {
    const lot = titres.slice(i, i + 50)
    const params = new URLSearchParams({
      action: 'query', prop: 'pageimages', piprop: 'thumbnail', pithumbsize: String(LARGEUR_AFFICHE),
      pilicense: 'any', redirects: '1', format: 'json', origin: '*', titles: lot.join('|'),
    })
    const rep = await fetch(`${API}?${params}`)
    if (!rep.ok) throw new Error(`Wikipédia : ${rep.status}`)
    const { final, parTitre } = lireReponse(await rep.json())
    for (const f of films) {
      if (lot.includes(f.wiki) && parTitre[final(f.wiki)]) resultat[f.id] = parTitre[final(f.wiki)]
    }
  }
  return resultat
}

// { idFilm: urlAffiche }
export function useAffiches(tous) {
  const [urls, setUrls] = useState(() => ({ ...lireCache().urls, ...AFFICHES }))

  useEffect(() => {
    const films = tous.filter((f) => !AFFICHES[f.id])
    if (!films.length) return
    const cache = lireCache()
    const manque = films.some((f) => !cache.urls[f.id])
    // tout est là : on rafraîchit tous les mois ; une affiche manque (film à venir) : une fois par jour
    if (Date.now() - cache.date < (manque ? UN_JOUR : UN_JOUR * 30)) return
    let annule = false
    chargerAffiches(films)
      .then((nouvelles) => {
        if (annule) return
        const tout = { ...cache.urls, ...nouvelles }
        setUrls({ ...tout, ...AFFICHES })
        try {
          localStorage.setItem(CLE_LOCALE_AFFICHES, JSON.stringify({ date: Date.now(), urls: tout }))
        } catch {
          /* rien */
        }
      })
      .catch((e) => console.warn('Marvel : affiches indisponibles', e))
    return () => {
      annule = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return urls
}
