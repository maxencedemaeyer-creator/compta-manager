import { freinAntiRobot, origineAutorisee } from './_lecture.js'
import { traduireMotEnPhrase, traduireTextes, verifierDemande } from './_traduction.js'

// =============================================================
//  Fonction traduction de l'appli « Lis-moi » (Vercel, côté serveur)
//  Reçoit { textes, de, vers } → { traductions }, ou { mot, avant, apres, de, vers } → { mot, phrase }.
//  La clé reste ici, cachée. Le texte n'est ni enregistré ni écrit dans les journaux.
// =============================================================
// Une classe entière sort souvent par la même adresse : limite large
const LIMITES = { demandes: 1500, caracteres: 300000 }

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ erreur: 'Méthode non autorisée' })
  if (!origineAutorisee(req)) return res.status(403).json({ erreur: 'Accès refusé' })

  let corps = req.body
  if (typeof corps === 'string') {
    try {
      corps = JSON.parse(corps)
    } catch {
      corps = null
    }
  }
  const d = verifierDemande(corps)
  if (d.erreur) return res.status(400).json({ erreur: d.erreur })
  if (freinAntiRobot(req, d.caracteres, LIMITES)) return res.status(429).json({ erreur: 'Beaucoup de traductions en ce moment : réessaie dans quelques minutes.' })

  try {
    const r = d.mot ? await traduireMotEnPhrase(d.mot, d.avant, d.apres, d.de, d.vers) : { traductions: await traduireTextes(d.textes, d.de, d.vers) }
    return res.status(200).json(r)
  } catch (e) {
    if (e.message === 'CONFIG') return res.status(500).json({ erreur: 'Le traducteur n’est pas encore configuré (clé manquante dans Vercel).' })
    console.error('Traducteur :', e.message)
    if (e.statut === 429) return res.status(429).json({ erreur: 'Trop de traductions en ce moment : réessaie dans une minute.' })
    if (e.statut === 402) return res.status(429).json({ erreur: 'Le traducteur a atteint sa limite du mois.' })
    return res.status(502).json({ erreur: 'Le traducteur ne répond pas. Réessaie dans un instant.' })
  }
}
