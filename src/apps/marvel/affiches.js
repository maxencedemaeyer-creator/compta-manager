import { useEffect, useState } from 'react'
import { CLE_LOCALE_AFFICHES, LARGEUR_AFFICHE } from './reglages.js'

// =============================================================
//  MARVEL : les affiches des films.
//  Chargées depuis l'API publique de Wikipédia (en anglais : c'est là que les affiches
//  sont hébergées), en une seule requête, puis gardées sur l'appareil.
//  Rien à installer, pas de clé : il suffit que `wiki` soit le bon titre d'article (films.js).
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

// { idFilm: urlAffiche } (vide au tout premier chargement, le temps de la requête)
export function useAffiches(films) {
  const [urls, setUrls] = useState(() => lireCache().urls)

  useEffect(() => {
    const cache = lireCache()
    const manque = films.some((f) => !cache.urls[f.id])
    // tout est là : on rafraîchit tous les mois ; une affiche manque (film à venir) : une fois par jour
    if (Date.now() - cache.date < (manque ? UN_JOUR : UN_JOUR * 30)) return
    let annule = false
    chargerAffiches(films)
      .then((nouvelles) => {
        if (annule) return
        const tout = { ...cache.urls, ...nouvelles }
        setUrls(tout)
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
