import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowUpRight, Heart, Ticket } from 'lucide-react'
import { useConcerts, useGouts } from './acces.js'
import { ajouterGout, goutsActuels, retirerGout } from './gouts.js'
import { Categorie } from './Gouts.jsx'
import { avis, choixDe, choixIndispo, grouper, lieuDe, SALLES, ventesAVenir } from './concerts/liste.js'
import { jourDe } from './dates.js'
import { FUSEAU } from './reglages.js'
import { degrade, neon } from './Visuel.jsx'

// =============================================================
//  CONCERTS : ouvertures de ventes d'abord, puis les dates.
//  « Ça m'intéresse » garde le concert (et l'ajoute au calendrier),
//  « Pas dispo » le met de côté (sauf nouvelle date),
//  « Pas pour moi » le range : il ne revient plus.
// =============================================================
const PAR_PAGE = 40
const NEON = { '--neon': degrade('concert'), '--lueur': neon('concert')[1] }
const date = (jour, options) => new Intl.DateTimeFormat('fr-BE', { timeZone: 'UTC', ...options }).format(new Date(`${jour}T12:00:00Z`))
const jourCourt = (j) => date(j, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const momentVente = (ms) => new Intl.DateTimeFormat('fr-BE', { timeZone: FUSEAU, weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(ms)
const ETATS = { complet: 'Complet', derniers: 'Derniers tickets', reporte: 'Reporté' }

function Choix({ g, valeur, choisir }) {
  const bouton = 'flex h-11 flex-auto items-center justify-center gap-1 whitespace-nowrap rounded-full px-1.5 text-[13px] font-semibold'
  const range = (actif) => `${bouton} ${actif ? 'bg-black text-white' : 'border-2 border-neutral-200 text-neutral-700 hover:border-neutral-400'}`
  return (
    <div className="mt-3 flex flex-wrap gap-1.5">
      <button type="button" aria-pressed={valeur === 'oui'} aria-label={`Ça m’intéresse : ${g.artiste}`} onClick={() => choisir(g.cle, valeur === 'oui' ? '' : 'oui')} style={valeur === 'oui' ? NEON : undefined} className={`${bouton} ${valeur === 'oui' ? 'presse-actif text-black' : 'border-2 border-neutral-200 text-black hover:border-neutral-400'}`}>
        <Heart className="h-4 w-4" fill={valeur === 'oui' ? '#ff2ee6' : 'none'} aria-hidden="true" />Ça m’intéresse
      </button>
      <button type="button" aria-pressed={valeur === 'indispo'} aria-label={`Pas dispo : ${g.artiste}`} onClick={() => choisir(g.cle, valeur === 'indispo' ? '' : choixIndispo(g))} className={range(valeur === 'indispo')}>
        Pas dispo
      </button>
      <button type="button" aria-pressed={valeur === 'non'} aria-label={`Pas pour moi : ${g.artiste}`} onClick={() => choisir(g.cle, valeur === 'non' ? '' : 'non')} className={range(valeur === 'non')}>
        {valeur === 'non' ? 'Écarté' : 'Pas pour moi'}
      </button>
    </div>
  )
}

function Carte({ g, valeur, choisir, ventes = [] }) {
  const { favori, pourquoi, mentions } = g.avis
  const complet = g.dates.every((d) => d.etat === 'complet')
  return (
    <li className={`rounded-2xl px-3.5 py-3 ${favori || ventes.length ? 'presse-actif' : 'border-2 border-neutral-200'}`} style={favori || ventes.length ? NEON : undefined}>
      <div className="flex items-center justify-between gap-3 text-[13px] text-neutral-700">
        <span>{lieuDe(g)}{g.genres.length > 0 && `, ${g.genres.slice(0, 2).join(', ')}`}</span>
        <span className="shrink-0 font-semibold text-black">{favori ? 'Pour toi' : g.nouveau ? 'Nouveau' : ''}</span>
      </div>
      <p className={`presse-titre mt-1 text-[17px] font-semibold leading-snug ${complet ? 'text-neutral-600' : 'text-black'}`}>{g.artiste}</p>
      {mentions.length > 0 && (
        <ul className="mt-1.5 flex flex-wrap gap-1.5" aria-label="Mentions">
          {mentions.map((m) => <li key={m} className="rounded-full bg-black px-2.5 py-0.5 text-[13px] font-semibold text-white">{m === '€€€' ? <><span aria-hidden="true">€€€</span><span className="sr-only">Souvent plus de 80 €</span></> : m}</li>)}
        </ul>
      )}
      {pourquoi && <p className="mt-1 text-[15px] leading-snug text-neutral-700">{pourquoi}</p>}
      {ventes.map((v) => <p key={v.nom + v.le} className="mt-1 text-[15px] font-semibold text-black">{v.nom} : {momentVente(v.le)}</p>)}
      <ul className="mt-0.5">
        {g.dates.map((d) => (
          <li key={d.jour}>
            <a href={d.lien} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1 text-[15px] text-neutral-800 underline decoration-neutral-300 underline-offset-4 hover:decoration-black">
              {jourCourt(d.jour)}<ArrowUpRight className="h-3.5 w-3.5" aria-label="Voir les billets" />
            </a>
            {ETATS[d.etat] && <span className={`ml-2 inline-block rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${d.etat === 'complet' ? 'bg-red-700 text-white' : 'bg-amber-200 text-black'}`}>{ETATS[d.etat]}</span>}
          </li>
        ))}
      </ul>
      <Choix g={g} valeur={valeur} choisir={choisir} />
    </li>
  )
}

const Filtre = ({ nom, valeur, changer, options }) => (
  <select aria-label={nom} value={valeur} onChange={(e) => changer(e.target.value)} className="h-11 min-w-0 flex-1 rounded-xl border-2 border-neutral-200 bg-white px-3 text-base text-black">
    <option value="">{nom}</option>
    {options.map(([id, texte]) => <option key={id} value={id}>{texte}</option>)}
  </select>
)

function DejaVus({ gouts, enregistrer, erreur, fermer }) {
  return (
    <main className="mx-auto max-w-2xl px-4 pb-[max(4rem,env(safe-area-inset-bottom))]">
      <button type="button" onClick={fermer} className="mt-3 flex min-h-11 items-center gap-1.5 text-[15px] font-semibold text-black"><ArrowLeft className="h-4 w-4" aria-hidden="true" />Retour aux concerts</button>
      {erreur && <p role="alert" className="mt-3 text-[15px] font-semibold text-red-700">Le changement n’a pas pu être enregistré. Réessaie.</p>}
      <Categorie c={goutsActuels(gouts).find((c) => c.id === 'vus')} ajouter={(id, t) => enregistrer(ajouterGout(gouts, id, t))} retirer={(id, t) => enregistrer(retirerGout(gouts, id, t))} />
    </main>
  )
}

export default function Concerts() {
  const { listes, choix, choisir, etat, erreurChoix } = useConcerts()
  const { gouts, etat: etatGouts, enregistrer, erreur: erreurGouts } = useGouts()
  const [vus, setVus] = useState(false)
  const [vue, setVue] = useState('tri')
  const [salle, setSalle] = useState('')
  const [style, setStyle] = useState('')
  const [combien, setCombien] = useState(PAR_PAGE)
  const maintenant = Date.now()
  // Artistes refusés, classique, comédies musicales et festivals : jamais montrés, sauf si le concert a été choisi
  const groupes = useMemo(() => {
    const elements = (id) => goutsActuels(gouts).find((c) => c.id === id).elements
    const [favoris, refuses] = [elements('musique'), [...elements('artistesRefuses'), ...elements('jamais')]]
    return grouper(listes, jourDe(new Date())).map((g) => ({ ...g, avis: avis(g, favoris, refuses), choix: choixDe(g, choix) })).filter((g) => !g.avis.refuse || g.choix === 'oui')
  }, [listes, gouts, choix])
  const styles = useMemo(() => [...new Set(groupes.flatMap((g) => g.genres))].sort((a, b) => a.localeCompare(b)), [groupes])

  if (etat !== 'prete') return <p className="px-6 py-20 text-center text-lg text-neutral-700" role="status">{{ chargement: 'Ouverture des agendas…', vide: 'Les agendas des salles arrivent demain matin.', erreur: 'Les concerts n’ont pas pu être chargés. Vérifie ta connexion et rouvre l’onglet.' }[etat]}</p>

  if (vus) return <DejaVus gouts={gouts} enregistrer={enregistrer} erreur={erreurGouts} fermer={() => setVus(false)} />

  const passe = (g) => (!salle || g.salle === salle) && (!style || g.genres.includes(style))
  const ventes = groupes.filter((g) => !['non', 'indispo'].includes(g.choix) && passe(g) && ventesAVenir(g, maintenant).length).sort((a, b) => ventesAVenir(a, maintenant)[0].le - ventesAVenir(b, maintenant)[0].le)
  const listesVues = {
    tri: groupes.filter((g) => !g.choix),
    nouveaux: groupes.filter((g) => !g.choix && g.nouveau),
    oui: groupes.filter((g) => g.choix === 'oui'),
    indispo: groupes.filter((g) => g.choix === 'indispo'),
    non: groupes.filter((g) => g.choix === 'non'),
  }
  const onglets = [['tri', 'À trier'], ['nouveaux', 'Nouveaux'], ['oui', 'Mes concerts'], ['indispo', 'Pas dispo'], ['non', 'Écartés']].filter(([id]) => id === 'tri' || id === 'oui' || listesVues[id].length || id === vue)
  // Tes artistes, puis ceux qui leur ressemblent, puis le reste par date
  const visibles = listesVues[vue].filter(passe).sort((a, b) => a.avis.rang - b.avis.rang)
  const mois = Object.entries(visibles.slice(0, combien).reduce((m, g) => {
    const nom = g.avis.rang < 2 ? 'Tes artistes' : g.avis.rang === 2 ? 'À découvrir' : date(g.dates[0].jour, { month: 'long', year: 'numeric' })
    return { ...m, [nom]: [...(m[nom] || []), g] }
  }, {}))
  const filtrer = (poser) => (v) => {
    poser(v)
    setCombien(PAR_PAGE)
  }
  const titre = 'presse-titre text-[17px] font-semibold text-black first-letter:uppercase'

  return (
    <main className="mx-auto max-w-2xl px-4 pb-[max(4rem,env(safe-area-inset-bottom))]">
      <div className="mt-3 flex gap-2">
        <Filtre nom="Toutes les salles" valeur={salle} changer={filtrer(setSalle)} options={Object.entries(SALLES)} />
        <Filtre nom="Tous les styles" valeur={style} changer={filtrer(setStyle)} options={styles.map((s) => [s, s])} />
      </div>
      {etatGouts === 'prete' && <button type="button" onClick={() => setVus(true)} className="mt-2 flex min-h-11 items-center gap-1.5 text-[15px] font-semibold text-black underline decoration-neutral-300 underline-offset-4 hover:decoration-black"><Ticket className="h-4 w-4" aria-hidden="true" />Artistes déjà vus ({goutsActuels(gouts).find((c) => c.id === 'vus').elements.length})</button>}
      {erreurChoix && <p role="alert" className="mt-3 text-[15px] font-semibold text-red-700">Ton choix n’a pas pu être enregistré. Réessaie.</p>}

      <section className="mt-5">
        <h2 className={titre}>Ouverture des ventes</h2>
        {ventes.length
          ? <ul className="mt-2 space-y-2">{ventes.map((g) => <Carte key={g.cle} g={g} valeur={g.choix} choisir={choisir} ventes={ventesAVenir(g, maintenant)} />)}</ul>
          : <p className="mt-1 text-[15px] text-neutral-700">Aucune vente annoncée pour l’instant.</p>}
      </section>

      <section className="mt-7">
        <h2 className={titre}>Dates des concerts</h2>
        <div className="presse-defile -mx-4 mt-1 flex gap-1.5 overflow-x-auto px-4 py-2" role="group" aria-label="Classement">
          {onglets.map(([id, nom]) => (
            <button key={id} type="button" aria-pressed={id === vue} onClick={() => filtrer(setVue)(id)} style={id === vue ? NEON : undefined} className={`h-10 shrink-0 rounded-full px-3 text-sm font-semibold ${id === vue ? 'presse-actif text-black' : 'border-2 border-neutral-200 text-neutral-700 hover:border-neutral-400'}`}>{nom} ({listesVues[id].length})</button>
          ))}
        </div>
        {!visibles.length && <p className="py-8 text-center text-neutral-700">{vue === 'oui' && !salle && !style ? 'Appuie sur « Ça m’intéresse » pour garder un concert ici.' : 'Aucun concert ici.'}</p>}
        {mois.map(([nom, liste]) => (
          <section key={nom} className="mt-4">
            <h3 className="text-[15px] font-semibold text-black first-letter:uppercase">{nom}</h3>
            <ul className="mt-2 space-y-2">{liste.map((g) => <Carte key={g.cle} g={g} valeur={g.choix} choisir={choisir} />)}</ul>
          </section>
        ))}
        {visibles.length > combien && <button type="button" onClick={() => setCombien(combien + PAR_PAGE)} className="mt-4 min-h-11 w-full rounded-xl bg-neutral-100 px-4 text-[15px] font-semibold text-black hover:bg-neutral-200">Voir plus ({visibles.length - combien})</button>}
      </section>
    </main>
  )
}
