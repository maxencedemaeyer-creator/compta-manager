import { Component } from 'react'

// Après un nouveau déploiement, un onglet resté ouvert sur l'ancienne version réclame des
// fichiers qui n'existent plus (Vercel renvoie alors la page d'accueil : « 'text/html' is not a
// valid JavaScript MIME type », « Failed to fetch dynamically imported module »…).
// Dans ce cas, on recharge simplement la page — une seule fois par 30 secondes (anti-boucle).
const CLE_RECHARGE = 'cm_rechargement_fichier_perdu'
export function estErreurDeVersion(erreur) {
  const message = String(erreur?.message || erreur || '')
  return /not a valid JavaScript MIME type|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS/i.test(message)
}
export function rechargerSiVersionPerdue(erreur) {
  if (!estErreurDeVersion(erreur)) return false
  try {
    const dernier = Number(sessionStorage.getItem(CLE_RECHARGE) || 0)
    if (Date.now() - dernier < 30000) return false
    sessionStorage.setItem(CLE_RECHARGE, String(Date.now()))
  } catch {
    /* stockage indisponible : on recharge quand même une fois */
  }
  window.location.reload()
  return true
}
// Vite signale lui-même un fichier introuvable pendant un chargement à la demande
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (e) => {
    if (rechargerSiVersionPerdue(e.payload || 'Failed to fetch dynamically imported module')) e.preventDefault()
  })
}

// Filet de sécurité global : si une erreur JS empêche l'affichage normal de
// l'app, on montre le message d'erreur exact au lieu d'une page blanche.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null, rechargement: false }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    if (rechargerSiVersionPerdue(error)) {
      this.setState({ rechargement: true }) // la page se recharge : on n'affiche rien entre-temps
      return
    }
    console.error("Erreur non gérée dans l'application :", error, info)
  }

  render() {
    if (this.state.error && this.state.rechargement) return null
    if (this.state.error) {
      return (
        <div className="min-h-dvh flex items-center justify-center px-6 bg-slate-50">
          <div className="max-w-md w-full text-center">
            <p className="text-lg font-semibold text-slate-900 mb-3">
              Une erreur a empêché l'affichage de la page
            </p>
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 whitespace-pre-wrap text-left">
              {this.state.error.message || String(this.state.error)}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 text-sm text-blue-600 underline"
            >
              Recharger la page
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
