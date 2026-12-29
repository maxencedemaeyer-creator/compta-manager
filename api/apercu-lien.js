import { freinAntiRobot, origineAutorisee } from './_lecture.js'
import { apercu } from '../src/apps/patrons/serveur/apercu.js'

// =============================================================
//  Aperçu d'un lien pour « Patrons et modèles » : { url } → { titre, image }
//  (image en base64, réduite ensuite par le téléphone). Réponse 200 même
//  sans image : certains sites refusent de montrer leur page.
// =============================================================
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ erreur: 'Méthode non autorisée' })
  if (!origineAutorisee(req)) return res.status(403).json({ erreur: 'Accès refusé' })
  if (freinAntiRobot(req, 0)) return res.status(429).json({ erreur: 'Réessaie dans quelques minutes.' })

  const url = req.body?.url
  if (typeof url !== 'string' || url.length > 3000 || !/^https?:\/\//i.test(url) || !URL.canParse(url)) {
    return res.status(400).json({ erreur: 'Lien invalide' })
  }
  try {
    return res.status(200).json(await apercu(url))
  } catch (e) {
    console.error('Aperçu de lien :', e.message)
    return res.status(200).json({ titre: '', image: null })
  }
}
