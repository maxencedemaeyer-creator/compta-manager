import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft, ChevronLeft, ChevronRight, ExternalLink, Flag, LogOut, MonitorPlay, Music, Pause, Play, VolumeX, Plus, RefreshCw, Shuffle, Trash2, Tv, UserX, Users,
} from 'lucide-react'
import Ecran, { Logo } from './Ecran.jsx'
import QR from './QR.jsx'
import { Avatar, boutonsDe } from './Formes.jsx'
import {
  creerPartie, definirActuelle, majPartie, useActuelle, listerParties, retirerJoueur, supprimerPartie, useBanque, useConnexion, useJoueurs, usePartie, useReponses,
} from './acces.js'
import { useChrono } from './chrono.js'
import { useRegie } from './regie.js'
import { classer, formaterNombre, nouveauCode, totaux } from './jeu.js'
import { CATEGORIES, TRAME, TYPES } from './questions.js'
import { CHEMIN_PUBLIC } from './reglages.js'
import { activerSon } from './sons.js'

// =============================================================
//  CHRISTMAS PARTY : centre de contrôle (PC ou téléphone de l'animateur).
// =============================================================

export const lienJoueur = (code) => `${window.location.origin}${CHEMIN_PUBLIC}/${code}`

export function EnTete({ base, retour, actif }) {
  const onglets = [
    { id: 'parties', nom: 'Parties', to: base },
    { id: 'questions', nom: 'Questions', to: `${base}/questions` },
    { id: 'ecran', nom: 'Écran TV', to: `${base}/aide-ecran` },
  ]
  return (
    <header className="relative z-10 flex items-center gap-6 px-6 lg:px-10 py-5">
      <Link to={retour} className="w-11 h-11 rounded-2xl party-verre flex items-center justify-center text-slate-600 hover:text-slate-900"><ArrowLeft size={20} /></Link>
      <div className="party-titre font-black text-2xl leading-none">Christmas <span className="party-texte-ruban">Party</span></div>
      <nav className="ml-auto flex gap-1 party-verre rounded-2xl p-1">
        {onglets.map((o) => (
          <Link key={o.id} to={o.to} className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${actif === o.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-white'}`}>{o.nom}</Link>
        ))}
      </nav>
    </header>
  )
}

// ---------- Liste des parties ----------
export function Accueil({ base, retour }) {
  const { pret } = useConnexion()
  const { banque } = useBanque(pret)
  const [parties, setParties] = useState(null)
  const [cree, setCree] = useState(false)
  const naviguer = useNavigate()
  const recharger = () => listerParties().then(setParties).catch(() => setParties([]))
  useEffect(() => { if (pret) recharger() }, [pret])

  async function nouvelle() {
    setCree(true)
    for (let essai = 0; essai < 5; essai++) {
      const code = nouveauCode()
      try {
        await creerPartie(code, { statut: 'lobby', phase: 'lobby', defis: [], resultats: {}, utilises: [], manche: 0, i: -1, pause: false })
        naviguer(`${base}/partie/${code}`)
        return
      } catch { /* code déjà pris : on retente */ }
    }
    setCree(false)
  }

  const compte = (cat) => banque.filter((x) => x.cat === cat && x.actif !== false).length
  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-10 pb-16">
      <div className="grid lg:grid-cols-[1.3fr_1fr] gap-6 mt-4">
        <button onClick={nouvelle} disabled={cree || !pret} className="party-bouton text-left rounded-[36px] p-10 bg-slate-900 text-white relative overflow-hidden min-h-[260px] disabled:opacity-60">
          <div className="absolute -right-10 -top-10 w-72 h-72 rounded-full party-ruban opacity-40 blur-3xl" />
          <span className="relative w-14 h-14 rounded-2xl bg-white text-slate-900 flex items-center justify-center"><Plus size={28} /></span>
          <p className="relative party-titre text-4xl font-black mt-8">{cree ? 'Création…' : 'Nouvelle partie'}</p>
          <p className="relative text-white/70 mt-2 max-w-md">Ouvre la salle d’attente avec le QR code. Les manches de 10 défis sont tirées au fur et à mesure, sans fin.</p>
        </button>
        <div className="party-verre rounded-[36px] p-8">
          <p className="party-titre font-bold text-lg">La trame d’une manche</p>
          <div className="flex gap-1.5 mt-4">
            {TRAME.map((c, k) => <span key={k} title={CATEGORIES[c].long} className="flex-1 h-10 rounded-xl flex items-center justify-center text-lg" style={{ background: CATEGORIES[c].doux }}>{CATEGORIES[c].emoji}</span>)}
          </div>
          <div className="grid grid-cols-2 gap-3 mt-6 text-sm">
            {['culture', 'actu', 'perso'].map((c) => (
              <Link key={c} to={`${base}/questions?cat=${c}`} className="rounded-2xl bg-white/70 px-4 py-3 hover:bg-white">
                <span className="text-slate-500">{CATEGORIES[c].emoji} {CATEGORIES[c].long}</span>
                <p className="party-titre font-black text-2xl">{compte(c)}</p>
              </Link>
            ))}
            <div className="rounded-2xl bg-white/70 px-4 py-3"><span className="text-slate-500">🎮 Mini-jeux</span><p className="party-titre font-black text-2xl">4</p></div>
          </div>
          {compte('perso') < 8 && <p className="text-sm text-rose-600 mt-4">Ajoute tes questions perso : il en faut 4 par manche.</p>}
        </div>
      </div>

      <div className="flex items-center mt-12 mb-4">
        <p className="party-titre font-black text-2xl">Parties enregistrées</p>
        <button onClick={recharger} className="ml-auto text-slate-500 hover:text-slate-900"><RefreshCw size={18} /></button>
      </div>
      {parties === null && <p className="text-slate-500">Chargement…</p>}
      {parties?.length === 0 && <p className="text-slate-500">Aucune partie pour l’instant.</p>}
      <div className="grid md:grid-cols-2 gap-4">
        {parties?.map((x) => {
          const d = x.defis?.[x.i]
          return (
            <div key={x.code} className="party-verre rounded-3xl p-5 flex items-center gap-5">
              <span className="party-titre font-black text-2xl tracking-widest bg-slate-900 text-white rounded-2xl px-4 py-3">{x.code}</span>
              <div className="flex-1 min-w-0">
                <p className="font-semibold">{x.statut === 'lobby' ? 'Salle d’attente' : x.statut === 'fin' ? 'Terminée' : `Manche ${d?.manche || x.manche} · défi ${d?.numero || '–'}/10`}</p>
                <p className="text-sm text-slate-500">{new Date(x.creeLe).toLocaleString('fr-BE', { dateStyle: 'medium', timeStyle: 'short' })}</p>
              </div>
              <Link to={`${base}/partie/${x.code}`} className="party-bouton rounded-2xl bg-slate-900 text-white px-4 py-2.5 font-semibold text-sm">Reprendre</Link>
              <button onClick={async () => { if (window.confirm(`Supprimer la partie ${x.code} ?`)) { await supprimerPartie(x.code); recharger() } }} className="text-slate-400 hover:text-rose-600"><Trash2 size={18} /></button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ---------- Pilotage d'une partie ----------
const LIBELLES = {
  lobby: 'Lancer la partie',
  intro: 'Lancer le défi',
  question: 'Révéler maintenant',
  revelation: 'Défi suivant',
  bilan: 'Manche suivante',
}

export function Pilotage({ base }) {
  const { code } = useParams()
  const { pret } = useConnexion()
  const p = usePartie(code, pret)
  const joueurs = useJoueurs(code, pret)
  const reponses = useReponses(code, p?.i, p?.t, pret)
  const { banque } = useBanque(pret)
  const chrono = useChrono(p?.chrono)
  const r = useRegie({ code, p, joueurs, banque, reponses, reste: chrono.reste })
  const naviguer = useNavigate()

  useEffect(() => { if (pret && code) definirActuelle(code).catch(() => {}) }, [pret, code])

  // Raccourcis clavier : espace / → = suivant, ← = précédent, P = pause
  useEffect(() => {
    const touche = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return
      if (e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); r.suivant() }
      if (e.key === 'ArrowLeft') { e.preventDefault(); r.precedent() }
      if (e.key.toLowerCase() === 'p') r.basculerPause()
      if (e.key.toLowerCase() === 'a') r.basculerAuto()
    }
    window.addEventListener('keydown', touche)
    return () => window.removeEventListener('keydown', touche)
  })

  if (p === undefined) return <p className="p-10 text-slate-500">Chargement de la partie…</p>
  if (p === null) return <p className="p-10">Partie introuvable. <Link className="underline" to={base}>Retour</Link></p>

  const defi = p.defis?.[p.i]
  const phase = p.statut === 'lobby' ? 'lobby' : p.phase
  const scores = totaux(p.resultats)
  const cl = classer(joueurs, scores)
  const prochains = defi ? p.defis.filter((d, k) => d.manche === defi.manche && k > p.i) : []
  const libelle = phase === 'revelation' && defi?.numero === 10 ? 'Voir le classement' : LIBELLES[phase]

  return (
    <div className="px-6 lg:px-10 pb-10 grid xl:grid-cols-[1fr_400px] gap-6">
      <div className="min-w-0">
        <div className="rounded-[28px] overflow-hidden shadow-2xl ring-1 ring-black/5 aspect-video bg-white">
          <Ecran p={p} joueurs={joueurs} reponses={reponses} lienJoueur={lienJoueur(code)} apercu />
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button onClick={r.precedent} disabled={phase === 'lobby'} className="party-bouton party-verre rounded-2xl h-14 px-5 flex items-center gap-2 font-semibold disabled:opacity-30" title="Précédent (←)"><ChevronLeft size={20} /> Retour</button>
          <button onClick={r.basculerPause} className={`party-bouton rounded-2xl h-14 px-5 flex items-center gap-2 font-semibold ${p.pause ? 'bg-amber-400 text-slate-900' : 'party-verre'}`} title="Pause (P)">
            {p.pause ? <><Play size={20} /> Reprendre</> : <><Pause size={20} /> Pause</>}
          </button>
          {phase !== 'fin' && (
            <button onClick={r.suivant} className="party-bouton rounded-2xl h-14 px-7 flex items-center gap-2 font-bold bg-slate-900 text-white shadow-lg flex-1 min-w-[240px] justify-center" title="Suivant (espace)">
              {libelle} <ChevronRight size={20} />
            </button>
          )}
          <button onClick={r.basculerAuto} className={`party-bouton rounded-2xl h-14 px-4 flex items-center gap-2 font-semibold ${r.auto ? 'bg-emerald-500 text-white' : 'party-verre text-slate-600'}`} title="Mode automatique (A)">
            <span className={`w-9 h-5 rounded-full relative transition ${r.auto ? 'bg-white/40' : 'bg-slate-300'}`}><span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${r.auto ? 'left-[18px]' : 'left-0.5'}`} /></span>
            Auto
          </button>
          <button onClick={() => majPartie(code, { musique: p.musique === false })} className="party-bouton party-verre rounded-2xl h-14 w-14 flex items-center justify-center" title="Musique de fond sur la télé">
            {p.musique === false ? <VolumeX size={20} className="text-slate-400" /> : <Music size={20} />}
          </button>
          {phase === 'intro' && (
            <button onClick={r.remplacer} className="party-bouton party-verre rounded-2xl h-14 px-5 flex items-center gap-2 font-semibold" title="Tirer une autre question de la même catégorie"><Shuffle size={18} /> Changer ce défi</button>
          )}
          {phase === 'fin' ? (
            <button onClick={r.rouvrir} className="party-bouton party-verre rounded-2xl h-14 px-5 font-semibold">Rouvrir la partie</button>
          ) : (
            <button onClick={() => { if (window.confirm('Afficher le podium final ?')) r.terminer() }} className="party-bouton party-verre rounded-2xl h-14 px-5 flex items-center gap-2 font-semibold" title="Podium final"><Flag size={18} /> Podium</button>
          )}
          <button onClick={() => naviguer(base)} className="party-bouton party-verre rounded-2xl h-14 px-5 flex items-center gap-2 font-semibold text-slate-600" title="La partie reste enregistrée"><LogOut size={18} /> Quitter</button>
        </div>
        <p className="text-xs text-slate-400 mt-3">
          {p.chrono?.attente && chrono.enCours && !p.pause && <b className="text-emerald-600 mr-2 party-chiffres">Suite automatique dans {Math.ceil(chrono.reste / 1000)} s ·</b>}
          {p.pause && <b className="text-amber-600 mr-2">En pause : Play ou Suivant pour repartir ·</b>}
          Raccourcis : <b>espace</b> ou <b>→</b> suivant · <b>←</b> retour · <b>P</b> pause · <b>A</b> auto. « Quitter » garde tout : « Reprendre » revient exactement ici.
        </p>

        {defi && phase !== 'lobby' && <FicheDefi defi={defi} phase={phase} reponses={reponses} joueurs={joueurs} resultat={p.resultats?.[p.i]} nbRep={r.nbRep} />}
      </div>

      <aside className="flex flex-col gap-5">
        <div className="party-verre rounded-[28px] p-5 flex items-center gap-5">
          <div className="bg-white rounded-2xl p-2"><QR texte={lienJoueur(code)} taille={96} /></div>
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-widest text-slate-400">Code de la partie</p>
            <p className="party-titre font-black text-4xl tracking-widest">{code}</p>
            <a href={lienJoueur(code)} target="_blank" rel="noreferrer" className="text-sm text-slate-500 hover:text-slate-900 inline-flex items-center gap-1">Jouer aussi <ExternalLink size={13} /></a>
          </div>
        </div>
        <Link to={`${base}/ecran`} target="_blank" className="party-bouton rounded-[28px] p-5 bg-gradient-to-br from-rose-500 to-amber-400 text-white flex items-center gap-4 shadow-lg">
          <Tv size={28} />
          <div>
            <p className="font-bold">Ouvrir l’écran de projection</p>
            <p className="text-sm text-white/85">Nouvel onglet à mettre en plein écran sur la télé</p>
          </div>
        </Link>

        <div className="party-verre rounded-[28px] p-5">
          <p className="font-bold flex items-center gap-2"><Users size={18} /> Joueurs ({joueurs.length})</p>
          <div className="mt-3 flex flex-col gap-1.5 max-h-[360px] overflow-y-auto">
            {cl.map((j) => (
              <div key={j.uid} className="flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-white/70 group">
                <span className="w-6 text-sm text-slate-400 party-chiffres">{j.rang}</span>
                <Avatar joueur={j} taille={34} />
                <span className="font-semibold truncate flex-1">{j.nom}</span>
                <span className="party-titre font-bold party-chiffres">{j.score}</span>
                <button onClick={() => { if (window.confirm(`Retirer ${j.nom} de la partie ?`)) retirerJoueur(code, j.uid) }} className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-600"><UserX size={16} /></button>
              </div>
            ))}
            {!joueurs.length && <p className="text-sm text-slate-500">Personne encore : scanne le QR code !</p>}
          </div>
        </div>

        {prochains.length > 0 && (
          <div className="party-verre rounded-[28px] p-5">
            <p className="font-bold">Suite de la manche {defi.manche}</p>
            <div className="mt-3 flex flex-col gap-2">
              {prochains.map((d) => (
                <div key={`${d.id}-${d.numero}`} className="flex items-center gap-3 text-sm">
                  <span className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0" style={{ background: CATEGORIES[d.cat].doux }}>{d.cat === 'jeu' ? d.emoji : CATEGORIES[d.cat].emoji}</span>
                  <span className="text-slate-400 w-5 party-chiffres">{d.numero}</span>
                  <span className="truncate text-slate-700">{d.texte}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </aside>
    </div>
  )
}

function FicheDefi({ defi, phase, reponses, joueurs, resultat, nbRep }) {
  const cat = CATEGORIES[defi.cat]
  let bonne = null
  if (defi.type === 'qcm') bonne = defi.choix[defi.bonne]
  if (defi.type === 'vraifaux') bonne = defi.bonne === 0 ? 'Vrai' : 'Faux'
  if (defi.type === 'estimation') bonne = `${formaterNombre(defi.reponse)} ${defi.unite || ''}`
  const boutons = boutonsDe(defi)
  return (
    <div className="mt-6 party-verre rounded-[28px] p-6">
      <div className="flex items-center gap-3 text-sm">
        <span className="rounded-full px-3 py-1 font-bold text-white" style={{ background: cat.couleur }}>{cat.emoji} {cat.nom}</span>
        <span className="text-slate-500">Manche {defi.manche} · défi {defi.numero}/10 · {defi.cat === 'jeu' ? 'mini-jeu' : TYPES[defi.type]?.nom} · {defi.duree} s</span>
        <span className="ml-auto text-slate-500">{phase === 'question' ? `${nbRep}/${joueurs.length} ${defi.cat === 'jeu' ? 'ont fini' : 'ont répondu'}` : ''}</span>
      </div>
      <p className="party-titre font-bold text-2xl mt-4">{defi.texte}</p>
      {bonne != null && <p className="mt-3 text-emerald-700 font-semibold">✓ Réponse : {bonne} <span className="text-slate-400 font-normal">(visible ici seulement)</span></p>}
      {defi.type === 'qcm' && (
        <div className="grid grid-cols-2 gap-2 mt-4">
          {defi.choix.map((c, k) => (
            <div key={k} className="rounded-xl px-3 py-2 text-sm text-white font-semibold" style={{ background: boutons[k]?.couleur, opacity: k === defi.bonne ? 1 : 0.55 }}>{c}</div>
          ))}
        </div>
      )}
      {defi.cat === 'jeu' && <p className="mt-2 text-slate-600">{defi.regle}</p>}
      {defi.source?.url && <a href={defi.source.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">Source : {defi.source.nom} <ExternalLink size={13} /></a>}
      {phase === 'intro' && defi.cat === 'jeu' && <p className="mt-4 text-sm text-amber-700">Les mini-jeux attendent ton « Lancer le défi » : laisse le temps de tourner les téléphones.</p>}
      {phase === 'revelation' && resultat && <p className="mt-4 text-sm text-slate-500">{Object.values(resultat.gains || {}).filter((g) => g > 0).length} joueur(s) ont marqué des points.</p>}
      {phase === 'question' && reponses.length === 0 && <p className="mt-4 text-sm text-slate-400">En attente des réponses…</p>}
    </div>
  )
}

// ---------- Aide « projeter sur la télé » ----------
export function AideEcran({ base }) {
  const tv = `${window.location.origin}${CHEMIN_PUBLIC}/tv`
  return (
    <div className="max-w-5xl mx-auto px-6 lg:px-10 pb-16">
      <div className="rounded-[36px] overflow-hidden shadow-xl aspect-video bg-white mt-4 relative">
        <div className="absolute inset-0 flex items-center justify-center"><Logo taille={70} /></div>
      </div>
      <div className="grid md:grid-cols-2 gap-5 mt-8">
        <div className="party-verre rounded-[28px] p-7">
          <p className="party-titre font-black text-xl flex items-center gap-2"><Tv size={22} /> Avec le navigateur de la Samsung</p>
          <ol className="mt-4 space-y-2 text-slate-700 list-decimal pl-5">
            <li>Sur la télé, ouvre l’appli <b>Internet</b>.</li>
            <li>Tape l’adresse : <b className="break-all">{tv.replace(/^https?:\/\//, '')}</b> (pas de code à entrer).</li>
            <li>Ajoute-la en favori pour la retrouver en un clic.</li>
            <li>Clique une fois n’importe où sur l’écran : le son et le plein écran s’activent.</li>
          </ol>
          <p className="text-sm text-slate-500 mt-4">L’écran suit tout seul la partie ouverte dans ton centre de contrôle.</p>
        </div>
        <div className="party-verre rounded-[28px] p-7">
          <p className="party-titre font-black text-xl flex items-center gap-2"><MonitorPlay size={22} /> Depuis le PC</p>
          <ol className="mt-4 space-y-2 text-slate-700 list-decimal pl-5">
            <li>Branche le PC en HDMI (ou duplique l’écran avec Smart View / Miracast).</li>
            <li>Ouvre <Link to={`${base}/ecran`} target="_blank" className="underline font-semibold">l’écran de projection</Link> dans une fenêtre sur la télé, en plein écran (F11).</li>
            <li>Garde le centre de contrôle sur l’écran du PC.</li>
          </ol>
        </div>
      </div>
    </div>
  )
}

// ---------- Écran de projection plein écran ----------
export function EcranProjection({ code: codeFixe }) {
  const { pret } = useConnexion()
  const [son, setSon] = useState(false)
  const [code, setCode] = useState(codeFixe || null)
  const actuelle = useActuelle(pret && !codeFixe)
  useEffect(() => { if (!codeFixe && actuelle) setCode(actuelle) }, [actuelle, codeFixe])
  const p = usePartie(code, pret)
  const joueurs = useJoueurs(code, pret)
  const reponses = useReponses(code, p?.i, p?.t, pret)

  async function activer() {
    activerSon()
    setSon(true)
    try { await document.documentElement.requestFullscreen?.() } catch { /* pas grave */ }
  }

  // Empêche la veille de l'écran quand c'est possible
  useEffect(() => {
    let verrou = null
    navigator.wakeLock?.request?.('screen').then((v) => { verrou = v }).catch(() => {})
    return () => { verrou?.release?.() }
  }, [])

  return (
    <div className="fixed inset-0 bg-[#f8f6f3]" style={{ cursor: son ? 'none' : 'pointer' }} onPointerDown={() => { if (!son) activer() }}>
      <Ecran p={p || null} joueurs={joueurs} reponses={reponses} lienJoueur={code ? lienJoueur(code) : ''} son={son} />
      {!son && (
        <span className="absolute top-3 right-3 z-50 rounded-full bg-slate-900/70 text-white text-xs px-2.5 py-1 pointer-events-none" style={{ fontFamily: 'system-ui' }}>
          🔇 clic = son
        </span>
      )}
    </div>
  )
}
