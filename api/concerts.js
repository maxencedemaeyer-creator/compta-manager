import { origineAutorisee } from './_lecture.js'
import { bilan, majConcerts } from '../src/apps/concerts/serveur/agendas.js'
import { ouvrirBase } from '../src/apps/concerts/serveur/base.js'

// =============================================================
//  Fonction « Concerts » (Vercel, côté serveur) : relit les agendas des salles.
//  Appelée par les passages planifiés (vercel.json → crons), ou à la main
//  depuis le site avec ?maj=1. Les agendas lus il y a peu ne sont pas relus.
//  CRON_SECRET (facultatif) : réserve les passages planifiés à Vercel.
// =============================================================
function passagePlanifie(req) {
  const secret = process.env.CRON_SECRET
  if (secret) return req.headers.authorization === `Bearer ${secret}`
  return /^vercel-cron\//.test(req.headers['user-agent'] || '')
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'GET') return res.status(405).json({ erreur: 'Méthode non autorisée' })
  if (!(req.query?.maj ? origineAutorisee(req) : passagePlanifie(req))) return res.status(403).json({ erreur: 'Accès refusé' })
  try {
    const base = ouvrirBase(`https://${req.headers['x-forwarded-host'] || req.headers.host}/`)
    const nbConcerts = await majConcerts(base)
    return res.status(200).json({ nbConcerts, ...(await bilan(base)) })
  } catch (e) {
    console.error('Concerts :', e.message)
    return res.status(502).json({ erreur: 'Les agendas des salles n’ont pas pu être relus.' })
  }
}
