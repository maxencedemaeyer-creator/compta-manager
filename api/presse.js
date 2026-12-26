import { origineAutorisee } from './_lecture.js'
import { ouvrirBase } from '../src/apps/presse/serveur/base.js'
import { preparer } from '../src/apps/presse/serveur/edition.js'

// =============================================================
//  Fonction « Revue de presse » (Vercel, côté serveur)
//  - GET  : passages planifiés (vercel.json → crons), ramasse les articles
//           et prépare le condensé de la veille ;
//  - POST : ouverture de l'appli, prépare le condensé s'il manque.
//  Le condensé est écrit dans Firebase ; l'appli le lit là-bas.
//  Variables Vercel : MISTRAL_API_KEY (sans elle : titres bruts),
//  CRON_SECRET (facultatif : réserve le GET à Vercel).
// =============================================================
function passagePlanifie(req) {
  const secret = process.env.CRON_SECRET
  if (secret) return req.headers.authorization === `Bearer ${secret}`
  return /^vercel-cron\//.test(req.headers['user-agent'] || '')
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).json({ erreur: 'Méthode non autorisée' })
  const tache = req.method === 'GET'
  if (tache ? !passagePlanifie(req) : !origineAutorisee(req)) return res.status(403).json({ erreur: 'Accès refusé' })
  try {
    const hote = req.headers['x-forwarded-host'] || req.headers.host
    return res.status(200).json(await preparer(ouvrirBase(`https://${hote}/`), { tache }))
  } catch (e) {
    console.error('Presse :', e.message)
    return res.status(502).json({ erreur: 'La revue de presse n’a pas pu être préparée. Réessaie dans un instant.' })
  }
}
