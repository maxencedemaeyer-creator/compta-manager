import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLeft, Maximize, Minimize, Pencil, Presentation, Search, SlidersHorizontal, X } from 'lucide-react'
import { ABAQUES, PAGES, colonneRef, colonnesDe, nombreDeCases } from './donnees.js'
import { lireNombre, placerNombre } from './nombres.js'
import { useReglages } from './reglages.js'
import Abaque from './Abaque.jsx'
import Commandes from './Commandes.jsx'
import ZoneTravail from './ZoneTravail.jsx'
import '@fontsource/chewy/latin-400.css'
import './abaques.css'

// =============================================================
//  ABAQUES : l'application (nombres, grandeurs, surfaces, volumes)
//  Pensée pour la projection en classe : tableau en grand, commandes
//  repliables, mode « présentation » sans aucun bouton.
//
//  Props : `retour` = adresse du bouton de retour (par défaut l'accueil),
//          `base`   = adresse de l'appli (les onglets y sont ajoutés).
// =============================================================
export default function AbaquesApp({ retour = '/maxence', base = '/abaques' }) {
  const { page: pageId } = useParams()
  const page = PAGES.find((p) => p.id === pageId)
  const { reglages, changer, reinitialiser } = useReglages()
  const [revele, setRevele] = useState(() => new Set())
  const [nombres, setNombres] = useState({}) // par abaque : le nombre posé
  const [lunettes, setLunettes] = useState({}) // par abaque : { pos, depart } (colonnes)
  const [actifId, setActifId] = useState(null)
  const [commandesOuvertes, setCommandesOuvertes] = useState(false)
  const [presentation, setPresentation] = useState(false)
  const [plein, setPlein] = useState(false)
  const [zoneOuverte, setZoneOuverte] = useState(false)

  // Les abaques visibles de l'écran (pour « Grandeurs » : ceux que le prof a gardés)
  const abaques = useMemo(() => {
    if (!page) return []
    // Grandeurs : un seul abaque à la fois (choisi par les pastilles), pour garder de grandes cases à écrire à la main
    const ids = page.id === 'grandeurs' ? [page.abaques.includes(reglages.grandeur) ? reglages.grandeur : page.abaques[0]] : page.abaques
    return ids.map((id) => ABAQUES[id])
  }, [page, reglages.grandeur])

  const actif = abaques.find((a) => a.id === actifId) || abaques[0]

  // Changer d'écran : on repart de zéro (cellules révélées, nombres posés)
  useEffect(() => {
    setRevele(new Set())
    setNombres({})
    setLunettes({})
    setActifId(null)
  }, [pageId])

  useEffect(() => {
    const suivre = () => setPlein(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', suivre)
    return () => document.removeEventListener('fullscreenchange', suivre)
  }, [])

  // Échap quitte aussi le mode présentation
  useEffect(() => {
    if (!presentation) return undefined
    const sortir = (e) => e.key === 'Escape' && setPresentation(false)
    window.addEventListener('keydown', sortir)
    return () => window.removeEventListener('keydown', sortir)
  }, [presentation])

  // Pastilles « Lunette » et « Zone » : toujours à l'écran (barre du haut, et en mode présentation)
  const pastille = (Icone, libelle, actif, couleur, onClick, classes) => (
    <button
      type="button"
      role="switch"
      aria-checked={actif}
      onClick={onClick}
      className={`h-11 pl-3 pr-3 rounded-full border flex items-center gap-2 font-sans font-bold text-sm transition active:scale-95 ${
        actif ? `${couleur} text-white shadow` : 'bg-white border-slate-300 text-slate-500'
      } ${classes}`}
    >
      <Icone size={18} /> <span className="ab-libelle">{libelle}</span>
    </button>
  )
  const pastilleLunette = (classes) =>
    pastille(Search, 'Lunette', reglages.lunette, 'bg-rose-500 border-rose-500', () => changer({ lunette: !reglages.lunette }), classes)
  const pastilleZone = (classes) =>
    pastille(Pencil, 'Zone', zoneOuverte, 'bg-sky-600 border-sky-600', () => setZoneOuverte((o) => !o), classes)

  // Les pastilles Masses / Longueurs / Capacités (onglet Grandeurs)
  const choixGrandeur = (classes) => (
    <div className={`shrink-0 flex gap-2 font-sans ${classes}`} role="tablist" aria-label="Grandeur">
      {page?.id === 'grandeurs' &&
        page.abaques.map((id) => {
          const a = ABAQUES[id]
          const choisi = a.id === abaques[0]?.id
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={choisi}
              onClick={() => changer({ grandeur: id })}
              style={choisi ? { background: a.couleur } : undefined}
              className={`h-11 px-6 rounded-full border-2 text-lg font-bold transition active:scale-95 ${
                choisi ? 'border-slate-700 text-slate-900' : 'border-slate-200 bg-white text-slate-500'
              }`}
            >
              {a.titre.replace('Les ', '').replace(/^./, (c) => c.toUpperCase())}
            </button>
          )
        })}
    </div>
  )

  if (!page) return <Navigate to={`${base}/nombres`} replace />

  const basculerPleinEcran = () => {
    if (document.fullscreenElement) document.exitFullscreen?.()
    else document.documentElement.requestFullscreen?.()
  }

  const revelerCellule = (cle) => setRevele((r) => new Set(r).add(cle))
  const toutCacher = () => setRevele(new Set())
  const changerReglage = (morceau) => {
    if ('symboles' in morceau || 'noms' in morceau) setRevele(new Set())
    changer(morceau)
  }

  // ----- Nombre posé dans l'abaque actif -----
  const poser = (texte, uniteIndex) => {
    const colonne = colonnesDe(actif)[uniteIndex]
    const resultat = placerNombre(texte, colonne.derniereCase, nombreDeCases(actif))
    setNombres((n) => ({
      ...n,
      [actif.id]: resultat.erreur
        ? { ...resultat, cases: [], version: Date.now() }
        : { ...resultat, version: Date.now() },
    }))
    if (!resultat.erreur && actif.id !== 'nombres') setLunettes((l) => ({ ...l, [actif.id]: { pos: uniteIndex, depart: uniteIndex } }))
  }
  const effacer = () => setNombres((n) => ({ ...n, [actif.id]: undefined }))
  // La lunette (et donc la virgule) : position actuelle et colonne de départ
  const lunetteDe = (abaque) => lunettes[abaque.id] || { pos: colonneRef(abaque).index, depart: colonneRef(abaque).index }
  const deplacerVirgule = (abaque, index) => {
    if (abaque.id === 'nombres') return // lunette fixe sur l'abaque des nombres
    setLunettes((l) => ({ ...l, [abaque.id]: { ...lunetteDe(abaque), pos: index } }))
    setActifId(abaque.id)
  }
  const ancrerDepart = (abaque) => {
    if (abaque.id === 'nombres') return
    const { pos } = lunetteDe(abaque)
    setLunettes((l) => ({ ...l, [abaque.id]: { pos, depart: pos } }))
  }

  const etatDe = (abaque) => {
    const n = nombres[abaque.id]
    return n && !n.erreur ? n : null
  }

  return (
    <div className="h-dvh overflow-hidden bg-white text-slate-900 flex flex-col" style={{ fontFamily: "'Chewy', system-ui, sans-serif" }}>
      {!presentation && (
        <header className="shrink-0 flex items-center gap-3 px-4 py-3 bg-white border-b border-slate-200">
          <Link to={retour} aria-label="Retour à l’accueil" className="w-11 h-11 rounded-xl border border-slate-300 flex items-center justify-center text-slate-600 hover:bg-slate-50 active:scale-95">
            <ArrowLeft size={22} />
          </Link>
          <h1 className="text-3xl leading-none mr-3">Abaques</h1>
          <nav className="flex gap-1.5 overflow-x-auto min-w-0" aria-label="Abaques">
            {PAGES.map((p) => (
              <Link
                key={p.id}
                to={`${base}/${p.id}`}
                className={`h-11 px-5 rounded-full flex items-center text-xl whitespace-nowrap transition active:scale-95 ${
                  p.id === page.id ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {p.nom}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex gap-2">
            {pastilleZone('')}
            {pastilleLunette('')}
            <button
              type="button"
              onClick={() => setCommandesOuvertes((o) => !o)}
              aria-expanded={commandesOuvertes}
              className={`h-11 px-4 rounded-xl border flex items-center gap-2 font-sans font-bold text-sm active:scale-95 ${
                commandesOuvertes ? 'bg-violet-50 border-violet-300 text-violet-700' : 'border-slate-300 text-slate-600'
              }`}
            >
              <SlidersHorizontal size={18} /> <span className="ab-libelle">Réglages</span>
            </button>
            <button type="button" onClick={() => { setCommandesOuvertes(false); setPresentation(true) }} className="h-11 px-4 rounded-xl border border-slate-300 text-slate-600 flex items-center gap-2 font-sans font-bold text-sm active:scale-95">
              <Presentation size={18} /> <span className="ab-libelle">Présenter</span>
            </button>
            <button type="button" onClick={basculerPleinEcran} aria-label={plein ? 'Quitter le plein écran' : 'Plein écran'} className="w-11 h-11 rounded-xl border border-slate-300 text-slate-600 flex items-center justify-center active:scale-95">
              {plein ? <Minimize size={18} /> : <Maximize size={18} />}
            </button>
          </div>
        </header>
      )}

      {!presentation && commandesOuvertes && (
        <div className="font-sans max-h-[55dvh] overflow-auto shrink-0">
          <Commandes
            page={page}
            abaques={abaques}
            reglages={reglages}
            changer={changerReglage}
            reinitialiser={reinitialiser}
            actif={actif}
            onActif={setActifId}
            etat={nombres[actif.id]}
            onPoser={poser}
            onEffacer={effacer}
            onToutCacher={toutCacher}
          />
        </div>
      )}

      {!presentation && page.id === 'grandeurs' && choixGrandeur('justify-center pt-3')}

      <main className="flex-1 min-h-0 flex flex-col gap-[1.2vh] px-[1.6vw] py-[1.2vh]">
        {abaques.map((abaque) => {
          const etat = etatDe(abaque)
          const colonnes = colonnesDe(abaque)
          const lun = lunetteDe(abaque)
          const lecture = etat ? lireNombre(etat.cases, colonnes[lun.pos].derniereCase) : null
          const depart = etat ? lireNombre(etat.cases, colonnes[lun.depart].derniereCase) : null
          const unite = (index) => (abaque.id === 'nombres' ? '' : colonnes[index].symbole)
          return (
            <section key={abaque.id} className="flex-1 min-h-0 flex flex-col">
              <Abaque
                abaque={abaque}
                reglages={reglages}
                revele={revele}
                onRevele={revelerCellule}
                etat={etat}
                onColonne={(c) => deplacerVirgule(abaque, c.index)}
                lunette={reglages.lunette ? lun : null}
                onLunette={(index) => deplacerVirgule(abaque, index)}
                onAncrer={() => ancrerDepart(abaque)}
                virgule={lun.pos}
                actif={abaques.length > 1 && abaque.id === actif.id}
                onActif={() => setActifId(abaque.id)}
              />
              {lecture && (
                <p className="shrink-0 mt-[1.2vh] text-center text-[min(3vw,5.5vh)] leading-tight">
                  {depart.texte} <span className="text-slate-500">{unite(lun.depart)}</span>
                  {lun.pos !== lun.depart && (
                    <>
                      <span className="mx-[1vw] text-rose-600">=</span>
                      {lecture.texte} <span className="text-slate-500">{unite(lun.pos)}</span>
                    </>
                  )}
                </p>
              )}
            </section>
          )
        })}
      </main>

      {presentation && choixGrandeur('fixed bottom-3 left-3 opacity-60 hover:opacity-100')}
      {presentation && pastilleLunette('fixed bottom-3 right-16 opacity-60 hover:opacity-100')}
      {presentation && pastilleZone('fixed bottom-3 right-[10.5rem] opacity-60 hover:opacity-100')}

      {/* Reste montée même fermée : les notes écrites ne sont pas perdues */}
      <ZoneTravail ouverte={zoneOuverte} onFermer={() => setZoneOuverte(false)} />
      {presentation && (
        <button
          type="button"
          onClick={() => setPresentation(false)}
          aria-label="Quitter la présentation"
          className="fixed bottom-3 right-3 w-10 h-10 rounded-full bg-slate-900/10 hover:bg-slate-900/30 text-slate-500 flex items-center justify-center transition"
        >
          <X size={18} />
        </button>
      )}
    </div>
  )
}
