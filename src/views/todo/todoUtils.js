// =============================================================
//  À faire : petites fonctions pures (dates, tri, « qui »)
//  Aucune dépendance au reste du site.
// =============================================================

// Qui peut être responsable d'une tâche
export const QUI = [
  { id: 'maxence', nom: 'Maxence', lettre: 'M' },
  { id: 'julie', nom: 'Julie', lettre: 'J' },
  { id: 'les-deux', nom: 'Les deux', lettre: '♥' },
]

export function trouverQui(id) {
  return QUI.find((q) => q.id === id) || QUI[2]
}

// Date du jour au format AAAA-MM-JJ (heure locale)
export function aujourdhui(maintenant = new Date()) {
  const m = String(maintenant.getMonth() + 1).padStart(2, '0')
  const j = String(maintenant.getDate()).padStart(2, '0')
  return `${maintenant.getFullYear()}-${m}-${j}`
}

function enJours(iso) {
  const [a, m, j] = iso.split('-').map(Number)
  return Math.round(Date.UTC(a, m - 1, j) / 86400000)
}

// Nombre de jours entre aujourd'hui et une date (négatif = passé)
export function joursRestants(iso, ref = aujourdhui()) {
  if (!iso) return null
  return enJours(iso) - enJours(ref)
}

export function dateCourte(iso, ref = aujourdhui()) {
  if (!iso) return ''
  const [a, m, j] = iso.split('-').map(Number)
  const d = new Date(a, m - 1, j)
  const memeAnnee = a === Number(ref.slice(0, 4))
  return d.toLocaleDateString('fr-BE', { day: 'numeric', month: 'short', ...(memeAnnee ? {} : { year: 'numeric' }) })
}

// Étiquette d'échéance : texte + ton (retard / aujourdhui / bientot / calme)
export function etiquetteEcheance(iso, ref = aujourdhui()) {
  const n = joursRestants(iso, ref)
  if (n === null) return null
  if (n < 0) return { texte: n === -1 ? 'Hier' : `En retard de ${-n} j`, ton: 'retard' }
  if (n === 0) return { texte: "Aujourd'hui", ton: 'aujourdhui' }
  if (n === 1) return { texte: 'Demain', ton: 'bientot' }
  if (n <= 7) return { texte: `Dans ${n} jours`, ton: 'bientot' }
  return { texte: dateCourte(iso, ref), ton: 'calme' }
}

// Fenêtre de prise de rendez-vous : une date, ou « du … au … »
export function texteFenetre(debut, fin, ref = aujourdhui()) {
  if (debut && fin && debut !== fin) return `entre le ${dateCourte(debut, ref)} et le ${dateCourte(fin, ref)}`
  const seule = debut || fin
  return seule ? `le ${dateCourte(seule, ref)}` : ''
}

// État de la fenêtre : 'avant' (pas encore ouverte), 'ouverte', 'derniers-jours', 'passee'
export function etatFenetre(debut, fin, ref = aujourdhui()) {
  const d = debut || fin
  const f = fin || debut
  if (!d) return null
  if (joursRestants(d, ref) > 0) return 'avant'
  if (joursRestants(f, ref) < 0) return 'passee'
  return joursRestants(f, ref) <= 2 ? 'derniers-jours' : 'ouverte'
}

// Tri : échéance la plus proche d'abord, sans échéance à la fin, puis plus récentes
export function trierAFaire(taches) {
  const cle = (t) => t.echeance || t.rdvFin || t.rdvDebut || ''
  return [...taches].sort((a, b) => {
    const ca = cle(a)
    const cb = cle(b)
    if (ca && cb && ca !== cb) return ca < cb ? -1 : 1
    if (ca && !cb) return -1
    if (!ca && cb) return 1
    return (b.creeLeMs || 0) - (a.creeLeMs || 0)
  })
}

// Une tâche concerne-t-elle ce filtre ? ('tous' | 'maxence' | 'julie' | 'les-deux')
export function correspond(tache, filtre) {
  if (filtre === 'tous') return true
  if (filtre === 'les-deux') return tache.qui === 'les-deux'
  return tache.qui === filtre || tache.qui === 'les-deux'
}

const MESSAGES = [
  'Bravo, une de moins ! 🎉',
  'Yes ! Quelle efficacité 💪',
  'Et hop, c’est fait ✨',
  'Gagné ! Pause café ? ☕',
  'Superbe équipe 💚💗',
  'Une victoire de plus 🏆',
]
export function messageBravo(i = Math.floor(Math.random() * MESSAGES.length)) {
  return MESSAGES[i % MESSAGES.length]
}
