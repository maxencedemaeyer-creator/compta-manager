import { useMemo, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { decalerJour, jourDe, periode } from './dates.js'
import { EVENEMENTS } from './agenda/evenements.js'
import { bientot, lundiDe, semaine } from './agenda/semaine.js'
import { useConcerts, useMatchs } from './acces.js'
import { enEvenements, grouper } from '../concerts/liste.js'
import { FUSEAU } from './reglages.js'
import { degrade, neon } from './Visuel.jsx'

// =============================================================
//  CALENDRIER : les événements de la semaine (lundi → dimanche).
//  Contour néon = un favori joue ou court.
// =============================================================
const TYPES = { velo: 'Vélo', cyclocross: 'Cyclo-cross', foot: 'Foot', trail: 'Trail', darts: 'Fléchettes', boxe: 'Boxe', tennis: 'Tennis', nba: 'NBA', nfl: 'NFL', padel: 'Padel', f1: 'Formule 1', concert: 'Concert', cinema: 'Cinéma', autre: 'Sport' }

const enLettres = (jour, options) => new Intl.DateTimeFormat('fr-BE', { timeZone: 'UTC', ...options }).format(new Date(`${jour}T12:00:00Z`))
const jourEtHeure = (ms) => ({ jour: jourDe(new Date(ms)), heure: new Intl.DateTimeFormat('fr-BE', { timeZone: FUSEAU, hour: '2-digit', minute: '2-digit' }).format(ms) })
const jourSemaine = (j) => enLettres(j, { weekday: 'long', day: 'numeric', month: 'long' })
const jourMois = (j) => enLettres(j, { day: 'numeric', month: 'long' })

function Evenement({ e, date }) {
  const quand = date || (e.fin !== e.debut ? `jusqu’au ${jourMois(e.fin)}` : e.heure.replace(':', 'h'))
  return (
    <li className={`rounded-2xl px-3.5 py-3 ${e.favori ? 'presse-actif' : 'border-2 border-neutral-200'}`} style={e.favori ? { '--neon': degrade(e.type), '--lueur': neon(e.type)[1] } : undefined}>
      <div className="flex items-center justify-between gap-3 text-[13px] text-neutral-700">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: degrade(e.type) }} />{TYPES[e.type]}</span>
        {quand && <span className="font-semibold text-black">{quand}</span>}
      </div>
      <p className="presse-titre mt-1 text-[17px] font-semibold leading-snug text-black">{e.titre}{e.score && <span className="ml-2">{e.score}</span>}</p>
      <p className="text-[14px] leading-snug text-neutral-700">{e.detail}</p>
      {e.avec.length > 0 && <p className="mt-1 text-[14px] font-semibold text-black">Avec {e.avec.join(' et ')}</p>}
    </li>
  )
}

const Bloc = ({ titre, children }) => (
  <section className="mt-5">
    <h2 className="presse-titre text-[15px] font-semibold text-black first-letter:uppercase">{titre}</h2>
    <ul className="mt-2 space-y-2">{children}</ul>
  </section>
)

export default function Calendrier() {
  const aujourdhui = jourDe(new Date())
  const [lundi, setLundi] = useState(() => lundiDe(aujourdhui))
  const [voirPasses, setVoirPasses] = useState(false)
  const matchs = useMatchs()
  const { listes, choix } = useConcerts()
  const evenements = useMemo(() => [...EVENEMENTS, ...matchs, ...enEvenements(grouper(listes, aujourdhui), choix, jourEtHeure)], [matchs, listes, choix, aujourdhui])
  const { enCours, jours, passes } = semaine(evenements, lundi, aujourdhui)
  const suite = bientot(evenements, lundi)
  const actuelle = lundi === lundiDe(aujourdhui)
  const cle = (e) => e.debut + e.titre
  const nomJour = (j) => (j === aujourdhui ? 'Aujourd’hui' : j === decalerJour(aujourdhui, 1) ? 'Demain' : jourSemaine(j))
  const fleche = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-neutral-100'
  const bouger = (n) => {
    setLundi(decalerJour(lundi, n))
    setVoirPasses(false)
  }

  return (
    <main className="mx-auto max-w-2xl px-4 pb-[max(4rem,env(safe-area-inset-bottom))]">
      <div className="mt-2 flex items-center justify-between">
        <button type="button" onClick={() => bouger(-7)} aria-label="Semaine précédente" className={fleche}><ChevronLeft className="h-5 w-5" /></button>
        <p className="text-center" aria-live="polite">
          <span className="presse-titre block text-[17px] font-semibold leading-tight">{actuelle ? 'Cette semaine' : periode(lundi, decalerJour(lundi, 6))}</span>
          {actuelle && <span className="text-[13px] text-neutral-700">{periode(lundi, decalerJour(lundi, 6))}</span>}
        </p>
        <button type="button" onClick={() => bouger(7)} aria-label="Semaine suivante" className={fleche}><ChevronRight className="h-5 w-5" /></button>
      </div>

      {enCours.length > 0 && <Bloc titre="En cours">{enCours.map((e) => <Evenement key={cle(e)} e={e} />)}</Bloc>}
      {jours.map(({ jour, liste }) => <Bloc key={jour} titre={nomJour(jour)}>{liste.map((e) => <Evenement key={cle(e)} e={e} />)}</Bloc>)}
      {!enCours.length && !jours.length && <p className="py-10 text-center text-neutral-700">Rien de prévu {passes.length ? 'd’ici dimanche' : 'cette semaine-là'}.</p>}

      {passes.length > 0 && (
        <section className="mt-5">
          <button type="button" onClick={() => setVoirPasses(!voirPasses)} aria-expanded={voirPasses} className="flex min-h-11 w-full items-center justify-between rounded-xl bg-neutral-100 px-4 text-left text-[15px] font-semibold text-black hover:bg-neutral-200">
            Déjà passé cette semaine ({passes.length})
            <ChevronDown className={`h-5 w-5 transition-transform ${voirPasses ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
          {voirPasses && <ul className="mt-2 space-y-2">{passes.map((e) => <Evenement key={cle(e)} e={e} date={jourMois(e.debut)} />)}</ul>}
        </section>
      )}

      {suite.length > 0 && (
        <section className="mt-8">
          <h2 className="presse-titre text-[15px] font-semibold text-black">Bientôt</h2>
          <ul className="mt-1">
            {suite.map((e) => (
              <li key={cle(e)} className="flex items-baseline gap-3 border-b border-neutral-200 py-2.5 last:border-0">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: degrade(e.type) }} />
                <span className="min-w-0 flex-1 text-[15px] font-medium leading-snug">{e.titre}</span>
                <span className="shrink-0 text-[14px] text-neutral-700">{jourMois(e.debut)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}
