import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Maximize2 } from 'lucide-react'
import Decor, { Confettis } from './Decor.jsx'
import { Avatar, Forme, boutonsDe } from './Formes.jsx'
import { lirePartieServeur, majJoueur, rejoindre, repondre, useConnexion, useJoueurs, usePartie, useReponses } from './acces.js'
import { dureeChrono } from './regie.js'
import { useChrono } from './chrono.js'
import { AVATARS, COULEURS, VISIBLE_STOP, classer, nombreDepuis, totaux } from './jeu.js'
import { CATEGORIES, LONGUEUR_COURSE } from './questions.js'
import { CHUTE_MS, VITESSE, attrape, delaiReflexe, objets } from './minijeux.js'
import { CHEMIN_PUBLIC, CLE_LOCALE_JOUEUR, DECOMPTE_MS, SUSPENSE_MS } from './reglages.js'

// =============================================================
//  CHRISTMAS PARTY : le téléphone des joueurs = une manette.
//  Adresse publique (sans code PIN) : /party/<CODE>
// =============================================================

const vibrer = (ms) => { try { navigator.vibrate?.(ms) } catch { /* rien */ } }

function lireMoi() {
  try { return JSON.parse(localStorage.getItem(CLE_LOCALE_JOUEUR)) || {} } catch { return {} }
}

export default function Joueur() {
  const { code: brut } = useParams()
  const code = (brut || '').toUpperCase()
  const { pret, uid, erreur } = useConnexion()
  if (!code) return <Cadre><EntrerCode /></Cadre>
  if (erreur) return <Cadre><Message titre="Connexion impossible" texte={erreur} /></Cadre>
  if (!pret) return <Cadre><Message titre="Connexion…" /></Cadre>
  return <Partie code={code} uid={uid} />
}

function Cadre({ children, fond = true }) {
  return (
    <div className="party fixed inset-0 overflow-hidden party-sans-selection" style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
      {fond && <Decor flocons={14} />}
      <div className="relative h-full">{children}</div>
    </div>
  )
}

function Message({ titre, texte, emoji = '✦' }) {
  return (
    <div className="h-full flex flex-col items-center justify-center text-center px-8">
      <span className="text-6xl party-respire">{emoji}</span>
      <p className="party-titre text-3xl font-black mt-6">{titre}</p>
      {texte && <p className="text-lg text-slate-500 mt-3 max-w-xs">{texte}</p>}
    </div>
  )
}

function EntrerCode() {
  const [code, setCode] = useState('')
  const naviguer = useNavigate()
  return (
    <form className="h-full flex flex-col items-center justify-center px-8" onSubmit={(e) => { e.preventDefault(); if (code.length === 4) naviguer(`${CHEMIN_PUBLIC}/${code}`) }}>
      <p className="party-titre text-4xl font-black text-center leading-none">Christmas<br /><span className="party-texte-ruban">Party</span></p>
      <p className="text-slate-500 mt-8">Le code est affiché sur la télé</p>
      <input
        value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4))}
        className="mt-4 w-64 text-center party-titre text-5xl font-black tracking-[0.3em] rounded-3xl bg-white/80 border border-white py-5 outline-none focus:ring-4 ring-rose-200"
        placeholder="ABCD" autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} style={{ fontSize: 44 }}
      />
      <button className="party-bouton mt-6 w-64 rounded-3xl bg-slate-900 text-white py-5 text-xl font-bold disabled:opacity-30" disabled={code.length !== 4}>Entrer</button>
    </form>
  )
}

function Partie({ code, uid }) {
  const p = usePartie(code, true)
  const joueurs = useJoueurs(code, true)
  const moi = joueurs.find((j) => j.uid === uid)
  if (p === undefined) return <Cadre><Message titre="Recherche de la partie…" /></Cadre>
  if (p === null) return <Cadre><Message emoji="🤔" titre={`Pas de partie « ${code} »`} texte="Vérifie le code affiché sur la télé." /></Cadre>
  if (!moi) return <Cadre><Rejoindre code={code} uid={uid} joueurs={joueurs} /></Cadre>
  return <EnJeuSynchro p={p} code={code} moi={moi} joueurs={joueurs} />
}

// =============================================================
//  Synchronisation du téléphone.
//  • En mode automatique, le téléphone n'attend pas le signal de la régie : à la fin du
//    décompte d'annonce, il affiche lui-même les boutons (même numéro de tentative que celui
//    que la régie va écrire), puis garde son chrono quand le vrai signal arrive.
//  • S'il reste bloqué (veille, réseau lent), il relit la partie directement sur le serveur.
//  • L'écran est maintenu allumé pendant la partie.
// =============================================================
function EnJeuSynchro({ p: recu, code, moi, joueurs }) {
  const [serveur, setServeur] = useState(null)
  const p = serveur && (serveur.majLe || 0) > (recu.majLe || 0) ? serveur : recu
  const intro = useChrono(p.phase === 'intro' ? p.chrono : null, 100)
  const ancre = useRef(null)
  const defi = p.defis?.[p.i]
  const tSuivant = (p.tentatives?.[p.i] || 0) + 1
  const anticipe = p.phase === 'intro' && !!defi && p.auto !== false && !p.pause && !!p.chrono?.attente && !!p.chrono?.enCours && intro.fini
  if (anticipe && !(ancre.current?.i === p.i && ancre.current?.t === tSuivant && ancre.current?.v === p.chrono.v)) {
    const d = dureeChrono(defi)
    ancre.current = { i: p.i, t: tSuivant, v: p.chrono.v, vReel: null, depuis: Date.now(), chrono: { v: `local-${p.i}-${tSuivant}-${p.chrono.v}`, enCours: true, resteMs: d, dureeMs: d } }
  }
  const a = ancre.current
  let vue = p
  if (anticipe && a) vue = { ...p, phase: 'question', t: tSuivant, chrono: a.chrono }
  else if (p.phase === 'question' && a && a.i === p.i && a.t === p.t && !p.pause) {
    if (a.vReel === null) a.vReel = p.chrono?.v
    if (p.chrono?.v === a.vReel) vue = { ...p, chrono: a.chrono } // même départ que l'affichage anticipé
  }

  const anticipeRef = useRef(false)
  anticipeRef.current = anticipe

  // Relecture sur le serveur : au retour de veille, et toutes les 3 s si on attend le signal depuis trop longtemps
  useEffect(() => {
    let fini = false
    const relire = () => lirePartieServeur(code).then((d) => { if (!fini && d) setServeur(d) }).catch(() => {})
    const visible = () => { if (document.visibilityState === 'visible') relire() }
    document.addEventListener('visibilitychange', visible)
    window.addEventListener('online', relire)
    const id = setInterval(() => {
      if (anticipeRef.current && Date.now() - (ancre.current?.depuis || 0) > 2500) relire()
    }, 3000)
    return () => { fini = true; clearInterval(id); document.removeEventListener('visibilitychange', visible); window.removeEventListener('online', relire) }
  }, [code])

  useEcranAllume()
  return <EnJeu p={vue} code={code} moi={moi} joueurs={joueurs} />
}

// Plein écran : vrai plein écran sur Android ; sur iPhone (Safari ne le permet pas pour une page),
// le bouton explique comment masquer la barre d'outils. Caché si déjà en plein écran ou ouvert depuis l'écran d'accueil.
const enPleinEcran = () => !!(document.fullscreenElement || document.webkitFullscreenElement)
function BoutonPleinEcran({ grand = false }) {
  const el = document.documentElement
  const possible = !!(el.requestFullscreen || el.webkitRequestFullscreen)
  const [plein, setPlein] = useState(enPleinEcran)
  const [aide, setAide] = useState(false)
  useEffect(() => {
    const maj = () => setPlein(enPleinEcran())
    document.addEventListener('fullscreenchange', maj)
    document.addEventListener('webkitfullscreenchange', maj)
    return () => { document.removeEventListener('fullscreenchange', maj); document.removeEventListener('webkitfullscreenchange', maj) }
  }, [])
  const autonome = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone
  if (plein || autonome) return null
  function activer(e) {
    e.stopPropagation()
    if (!possible) { setAide((x) => !x); return }
    const r = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen()
    Promise.resolve(r).catch(() => setAide(true))
  }
  return (
    <span className="relative inline-flex">
      <button onClick={activer} className={`party-bouton inline-flex items-center gap-2 rounded-full bg-white/80 shadow-sm text-slate-700 ${grand ? 'px-5 py-3 text-base font-bold' : 'p-2'}`} aria-label="Plein écran">
        <Maximize2 size={grand ? 20 : 16} />{grand && 'Plein écran'}
      </button>
      {aide && (
        <span className={`absolute z-50 ${grand ? 'top-full mt-3 left-1/2 -translate-x-1/2' : 'top-full mt-2 right-0'} w-64 rounded-2xl bg-slate-900 text-white text-sm leading-snug p-3 shadow-xl text-left`}>
          Sur iPhone : touche <b>« aA »</b> (ou ☰) à gauche de l’adresse, puis <b>« Masquer la barre d’outils »</b>.
        </span>
      )}
    </span>
  )
}

function useEcranAllume() {
  useEffect(() => {
    let verrou = null
    let fini = false
    const demander = () => {
      if (document.visibilityState !== 'visible' || verrou) return
      navigator.wakeLock?.request?.('screen').then((v) => {
        if (fini) { v.release(); return }
        verrou = v
        v.addEventListener?.('release', () => { verrou = null })
      }).catch(() => {})
    }
    demander()
    document.addEventListener('visibilitychange', demander)
    document.addEventListener('pointerdown', demander) // certains navigateurs exigent un geste
    return () => { fini = true; verrou?.release?.(); document.removeEventListener('visibilitychange', demander); document.removeEventListener('pointerdown', demander) }
  }, [])
}

function Rejoindre({ code, uid, joueurs }) {
  const avant = lireMoi()
  const [nom, setNom] = useState(avant.nom || '')
  const pris = new Set(joueurs.map((j) => j.avatar))
  const [avatar, setAvatar] = useState(avant.avatar && !pris.has(avant.avatar) ? avant.avatar : AVATARS.find((a) => !pris.has(a)) || AVATARS[0])
  const [envoi, setEnvoi] = useState(false)
  async function valider(e) {
    e.preventDefault()
    const n = nom.trim().slice(0, 16)
    if (!n) return
    setEnvoi(true)
    const couleur = COULEURS[joueurs.length % COULEURS.length]
    try { localStorage.setItem(CLE_LOCALE_JOUEUR, JSON.stringify({ nom: n, avatar })) } catch { /* rien */ }
    try { await rejoindre(code, uid, { nom: n, avatar, couleur }) } catch { setEnvoi(false) }
  }
  return (
    <form onSubmit={valider} className="h-full flex flex-col px-6 pt-10 pb-6">
      <p className="party-titre text-sm font-bold text-slate-400 tracking-widest">PARTIE {code}</p>
      <p className="party-titre text-4xl font-black mt-2 leading-tight">Salut ! <br />C’est quoi ton nom ?</p>
      <input
        value={nom} onChange={(e) => setNom(e.target.value)} maxLength={16} autoFocus
        className="mt-6 w-full rounded-3xl bg-white/85 border border-white px-6 py-4 text-2xl font-semibold outline-none focus:ring-4 ring-rose-200"
        placeholder="Ton prénom" style={{ fontSize: 22 }}
      />
      <p className="mt-6 text-slate-500 font-semibold">Choisis ton avatar</p>
      <div className="mt-3 grid grid-cols-5 gap-2 overflow-y-auto">
        {AVATARS.map((a) => (
          <button type="button" key={a} disabled={pris.has(a)} onClick={() => setAvatar(a)}
            className={`party-bouton aspect-square rounded-2xl text-3xl flex items-center justify-center ${a === avatar ? 'bg-slate-900 shadow-lg scale-105' : 'bg-white/70'} disabled:opacity-20`}>
            {a}
          </button>
        ))}
      </div>
      <button className="party-bouton mt-auto w-full rounded-3xl party-ruban text-white py-5 text-xl font-black shadow-xl disabled:opacity-40" disabled={!nom.trim() || envoi}>
        {envoi ? 'Connexion…' : 'Je joue !'}
      </button>
    </form>
  )
}

// ---------- En jeu ----------
function EnJeu({ p, code, moi, joueurs }) {
  const defi = p.defis?.[p.i]
  const chrono = useChrono(p.phase === 'question' ? p.chrono : null, 50)
  const scores = totaux(p.resultats, p.phase === 'question' || p.phase === 'intro' ? p.i - 1 : p.i)
  const cl = classer(joueurs, scores)
  const monRang = cl.find((j) => j.uid === moi.uid)
  const enTete = (
    <div className="absolute top-0 left-0 right-0 z-20 flex items-center gap-3 px-4 pt-3">
      <Avatar joueur={moi} taille={40} />
      <span className="font-bold truncate">{moi.nom}</span>
      <span className="ml-auto"><BoutonPleinEcran /></span>
      <span className="party-titre font-black party-chiffres text-lg">{scores[moi.uid] || 0}<span className="text-xs text-slate-400 ml-1">pts</span></span>
    </div>
  )

  let vue
  if (p.statut === 'lobby' || p.phase === 'lobby' || !p.phase) vue = <Lobby code={code} moi={moi} />
  else if (p.phase === 'fin') vue = <Fin rang={monRang} total={cl.length} />
  else if (p.phase === 'bilan') vue = <Message emoji={['🥇', '🥈', '🥉'][monRang?.rang - 1] || '✦'} titre={`${monRang?.rang || '–'}e sur ${cl.length}`} texte="Fin de la manche ! Regarde le classement et les trophées sur la télé." />
  else if (!defi) vue = <Message titre="Regarde la télé 📺" />
  else if (p.phase === 'intro') vue = <IntroJoueur defi={defi} />
  else if (p.phase === 'question') vue = <QuestionJoueur key={`${p.i}-${p.t}`} p={p} code={code} defi={defi} moi={moi} joueurs={joueurs} chrono={chrono} />
  else if (p.phase === 'revelation') vue = <ResultatJoueur p={p} defi={defi} moi={moi} rang={monRang} total={cl.length} />

  const plein = p.phase === 'question' && defi?.cat === 'jeu'
  return (
    <Cadre fond={!plein}>
      {!plein && enTete}
      <div key={`${p.phase}-${p.i}-${p.t || 0}`} className="absolute inset-0">{vue}</div>
      {p.pause && (
        <div className="absolute inset-0 z-50 bg-white/70 backdrop-blur-xl flex flex-col items-center justify-center">
          <span className="text-6xl">⏸</span><p className="party-titre text-3xl font-black mt-4">Pause</p>
        </div>
      )}
    </Cadre>
  )
}

function Lobby({ code, moi }) {
  const [edition, setEdition] = useState(false)
  return (
    <div className="h-full flex flex-col items-center justify-center text-center px-8">
      <div className="party-pop"><Avatar joueur={moi} taille={140} anneau /></div>
      <p className="party-titre text-3xl font-black mt-8">Tu es dans la partie !</p>
      <p className="text-slate-500 mt-3">Ton nom est sur la télé. On attend les autres…</p>
      {!edition ? (
        <button className="mt-10 text-sm text-slate-400 underline" onClick={() => setEdition(true)}>Changer d’avatar</button>
      ) : (
        <div className="mt-6 grid grid-cols-5 gap-2">
          {AVATARS.map((a) => (
            <button key={a} className="party-bouton w-12 h-12 rounded-xl bg-white/80 text-2xl" onClick={() => { majJoueur(code, moi.uid, { avatar: a }); setEdition(false) }}>{a}</button>
          ))}
        </div>
      )}
    </div>
  )
}

function IntroJoueur({ defi }) {
  const cat = CATEGORIES[defi.cat]
  const jeu = defi.cat === 'jeu'
  return (
    <div className="h-full flex flex-col items-center justify-center text-center px-8">
      <span className="text-7xl party-pop">{jeu ? defi.emoji : cat.emoji}</span>
      <p className="party-titre text-sm font-bold tracking-widest mt-6" style={{ color: cat.couleur }}>DÉFI {defi.numero}/10 · {cat.nom.toUpperCase()}</p>
      <p className="party-titre text-3xl font-black mt-2">{jeu ? defi.titre : 'Prépare-toi…'}</p>
      {jeu && <p className="text-slate-600 mt-4 leading-relaxed">{defi.regle}</p>}
      {jeu && (defi.type === 'course' || defi.type === 'attrape') && <p className="mt-8 text-5xl party-sautille">📱↔️</p>}
      {jeu && <div className="mt-8"><BoutonPleinEcran grand /></div>}
      {!jeu && <p className="text-slate-500 mt-3">La question arrive sur la télé</p>}
    </div>
  )
}

// ---------- Répondre ----------
function QuestionJoueur({ p, code, defi, moi, joueurs, chrono }) {
  const mesRep = useReponses(code, p.i, p.t, true).filter((r) => r.uid === moi.uid)
  const [envoye, setEnvoye] = useState(null)
  const deja = envoye || mesRep[0]
  const ouvert = !p.pause && chrono.reste > 0

  async function envoyer(donnees) {
    if (deja || !ouvert) return
    vibrer(25)
    const r = { ...donnees, ms: Math.round(chrono.ecoule), q: defi.id ?? null }
    setEnvoye(r)
    try { await repondre(code, p.i, p.t, moi.uid, r) } catch { setEnvoye(null) }
  }

  if (defi.cat === 'jeu') return <MiniJeu p={p} code={code} defi={defi} moi={moi} chrono={chrono} />
  if (deja) return <Message emoji="✓" titre="Réponse envoyée" texte="Regarde la télé pour la suite…" />
  if (!ouvert && !p.pause) return <Message emoji="⏱" titre="Temps écoulé !" />

  const barre = (
    <div className="absolute top-[60px] left-4 right-4 h-1.5 rounded-full bg-slate-200 overflow-hidden">
      <div className="h-full bg-slate-900" style={{ width: `${(chrono.reste / chrono.duree) * 100}%` }} />
    </div>
  )

  if (defi.type === 'qcm' || defi.type === 'vraifaux') {
    const boutons = boutonsDe(defi)
    return (
      <div className="h-full pt-[76px] pb-4 px-4 flex flex-col">
        {barre}
        <div className={`flex-1 grid gap-3 ${boutons.length > 2 ? 'grid-cols-2 grid-rows-2' : 'grid-rows-2'}`}>
          {boutons.map((b, k) => (
            <button key={k} onPointerDown={() => envoyer({ choix: k })}
              className="party-bouton rounded-[28px] flex flex-col items-center justify-center gap-2 text-white shadow-lg"
              style={{ background: `linear-gradient(145deg, ${b.couleur}, ${b.fonce})` }}>
              <Forme forme={b.forme} taille={boutons.length > 2 ? 64 : 80} />
              {defi.type === 'vraifaux' && <span className="party-titre text-3xl font-black">{b.nom}</span>}
            </button>
          ))}
        </div>
      </div>
    )
  }

  if (defi.type === 'qui') {
    return (
      <div className="h-full pt-[76px] pb-4 px-4 flex flex-col">
        {barre}
        <p className="party-titre font-black text-xl text-center mb-3">Qui de nous… ? 👀</p>
        <div className="flex-1 grid grid-cols-2 gap-3 overflow-y-auto content-start">
          {joueurs.map((j) => (
            <button key={j.uid} onClick={() => envoyer({ choix: j.uid })} className="party-bouton rounded-3xl bg-white/85 py-4 flex flex-col items-center gap-2 shadow-sm">
              <Avatar joueur={j} taille={56} />
              <span className="font-bold truncate max-w-full px-2">{j.nom}{j.uid === moi.uid ? ' (moi)' : ''}</span>
            </button>
          ))}
        </div>
      </div>
    )
  }

  if (defi.type === 'estimation') return <Estimation barre={barre} unite={defi.unite} envoyer={envoyer} />
  return null
}

function Estimation({ barre, unite, envoyer }) {
  const [texte, setTexte] = useState('')
  const n = nombreDepuis(texte)
  const touche = (t) => {
    vibrer(8)
    if (t === '⌫') return setTexte((x) => x.slice(0, -1))
    if (t === ',' && texte.includes(',')) return
    setTexte((x) => (x + t).slice(0, 12))
  }
  const affiche = texte ? Number(nombreDepuis(texte.replace(/,$/, ''))).toLocaleString('fr-BE') + (texte.endsWith(',') ? ',' : '') : ''
  return (
    <div className="h-full pt-[76px] pb-4 px-4 flex flex-col">
      {barre}
      <div className="rounded-3xl bg-white/85 py-5 text-center">
        <span className="party-titre text-5xl font-black party-chiffres">{affiche || <span className="text-slate-300">0</span>}</span>
        {unite && <span className="text-2xl text-slate-500 ml-2">{unite}</span>}
      </div>
      <div className="flex-1 grid grid-cols-3 gap-2 mt-3">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '⌫'].map((t) => (
          <button key={t} onClick={() => touche(t)} className="party-bouton rounded-2xl bg-white/70 party-titre text-3xl font-bold">{t}</button>
        ))}
      </div>
      <button disabled={!Number.isFinite(n)} onClick={() => envoyer({ nombre: n })} className="party-bouton mt-3 rounded-3xl bg-violet-600 text-white py-5 text-xl font-black disabled:opacity-30">Valider</button>
    </div>
  )
}

// ---------- Résultat perso ----------
function ResultatJoueur({ p, defi, moi, rang, total }) {
  const [montre, setMontre] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setMontre(true), SUSPENSE_MS)
    return () => clearTimeout(id)
  }, [])
  if (!montre) return <Message emoji="🥁" titre="Regarde la télé…" />
  const res = p.resultats?.[p.i]
  const g = res?.gains?.[moi.uid]
  const aJoue = res?.rep?.[moi.uid] || g !== undefined
  let titre = 'Raté…'
  let emoji = '😬'
  let fond = 'from-rose-100 to-rose-50'
  if (!aJoue) { titre = 'Pas de réponse'; emoji = '💤'; fond = 'from-slate-100 to-white' }
  else if (g > 0) { titre = defi.type === 'qui' ? 'Comme la majorité !' : defi.cat === 'jeu' ? 'Bien joué !' : 'Bonne réponse !'; emoji = '🎉'; fond = 'from-emerald-100 to-emerald-50' }
  else if (defi.type === 'qui') { titre = 'Pas comme les autres'; emoji = '🙃' }
  return (
    <div className={`h-full flex flex-col items-center justify-center text-center px-8 bg-gradient-to-b ${fond}`}>
      {g > 0 && <Confettis nombre={30} />}
      <span className="text-7xl party-pop">{emoji}</span>
      <p className="party-titre text-3xl font-black mt-6">{titre}</p>
      {g > 0 && <p className="party-titre text-5xl font-black text-emerald-600 mt-4 party-pop party-chiffres">+{g}</p>}
      <p className="text-slate-500 mt-6">Tu es <b className="text-slate-800">{rang?.rang || '–'}e</b> sur {total}</p>
    </div>
  )
}

function Fin({ rang, total }) {
  return (
    <div className="h-full flex flex-col items-center justify-center text-center px-8">
      {rang?.rang <= 3 && <Confettis nombre={50} />}
      <span className="text-8xl party-pop">{['🥇', '🥈', '🥉'][rang?.rang - 1] || '🎄'}</span>
      <p className="party-titre text-4xl font-black mt-6">{rang?.rang || '–'}e sur {total}</p>
      <p className="party-titre text-2xl text-slate-500 mt-2 party-chiffres">{rang?.score || 0} points</p>
      <p className="text-slate-500 mt-8">Merci d’avoir joué ! Joyeux Noël ✦</p>
    </div>
  )
}

// ---------- Mini-jeux (manette) ----------
function useEnvoiRegulier(code, p, uid, pas = 200) {
  const dernier = useRef(0)
  const enAttente = useRef(null)
  const minuterie = useRef(null)
  useEffect(() => () => clearTimeout(minuterie.current), [])
  return (donnees, forcer = false) => {
    enAttente.current = { ...(enAttente.current || {}), ...donnees }
    const maintenant = performance.now()
    const partir = () => {
      dernier.current = performance.now()
      const d = enAttente.current
      enAttente.current = null
      repondre(code, p.i, p.t, uid, { ...d, q: p.defis?.[p.i]?.id ?? null }).catch(() => {})
    }
    clearTimeout(minuterie.current)
    if (forcer || maintenant - dernier.current >= pas) partir()
    else minuterie.current = setTimeout(partir, pas - (maintenant - dernier.current))
  }
}

function MiniJeu({ p, code, defi, moi, chrono }) {
  const temps = chrono.ecoule - DECOMPTE_MS // temps de jeu (négatif pendant le décompte)
  const actif = !p.pause && temps >= 0 && chrono.reste > 0
  const envoyer = useEnvoiRegulier(code, p, moi.uid)
  const props = { defi, moi, chrono, temps, actif, envoyer }
  let corps = null
  if (defi.type === 'course') corps = <MancheCourse {...props} />
  if (defi.type === 'attrape') corps = <MancheAttrape {...props} />
  if (defi.type === 'tape') corps = <MancheTape {...props} />
  if (defi.type === 'reflexe') corps = <MancheReflexe {...props} />
  if (defi.type === 'stop') corps = <MancheStop {...props} />
  return (
    <div className="absolute inset-0 bg-slate-950 text-white">
      {corps}
      {temps < 0 && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/80 pointer-events-none">
          <span key={Math.ceil(-temps / 1000)} className="party-titre text-[140px] font-black party-pop">{Math.max(1, Math.ceil(-temps / 1000))}</span>
        </div>
      )}
      {chrono.reste <= 0 && <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/85"><p className="party-titre text-4xl font-black">Terminé ! 📺</p></div>}
    </div>
  )
}

function Moitie({ cote, actif, surAppui, surLache, couleur, children }) {
  return (
    <button
      onPointerDown={(e) => { e.preventDefault(); if (actif) surAppui?.() }}
      onPointerUp={() => surLache?.()} onPointerLeave={() => surLache?.()} onPointerCancel={() => surLache?.()}
      onContextMenu={(e) => e.preventDefault()}
      className="flex-1 h-full flex items-center justify-center active:brightness-125 transition-[filter] party-sans-selection"
      style={{ background: `linear-gradient(${cote === 'g' ? '90deg' : '270deg'}, ${couleur}, ${couleur}55)` }}
    >
      {children}
    </button>
  )
}

function MancheCourse({ moi, temps, actif, envoyer }) {
  const [pas, setPas] = useState(0)
  const dernierCote = useRef(null)
  const fini = pas >= LONGUEUR_COURSE
  const appui = (cote) => {
    if (!actif || fini || cote === dernierCote.current) return
    dernierCote.current = cote
    vibrer(6)
    setPas((n) => {
      const s = n + 1
      if (s >= LONGUEUR_COURSE) envoyer({ valeur: s, finiMs: Math.round(temps) }, true)
      else envoyer({ valeur: s })
      return s
    })
  }
  const attendu = dernierCote.current === 'g' ? 'd' : 'g'
  return (
    <div className="absolute inset-0 flex">
      <Moitie cote="g" actif={actif} surAppui={() => appui('g')} couleur={attendu === 'g' ? '#f43f5e' : '#334155'}><span className="party-titre text-6xl font-black">G</span></Moitie>
      <Moitie cote="d" actif={actif} surAppui={() => appui('d')} couleur={attendu === 'd' ? '#3b82f6' : '#334155'}><span className="party-titre text-6xl font-black">D</span></Moitie>
      <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none flex items-center gap-2 bg-black/40 rounded-full px-4 py-1">
        <span>{moi.avatar}</span><span className="party-titre font-black party-chiffres">{Math.min(100, Math.round((pas / LONGUEUR_COURSE) * 100))} %</span>
      </div>
      {fini && <div className="absolute inset-0 flex items-center justify-center bg-emerald-600/90"><p className="party-titre text-4xl font-black">🏁 Arrivé !</p></div>}
    </div>
  )
}

function MancheAttrape({ defi, moi, chrono, actif, envoyer }) {
  const liste = useMemo(() => objets(defi.graine || 1, defi.duree * 1000), [defi.graine, defi.duree])
  const etat = useRef({ x: 0.5, dir: 0, score: 0, fait: new Set(), avant: null })
  const [, setTic] = useState(0)
  const [flash, setFlash] = useState(null)
  const actifRef = useRef(actif)
  actifRef.current = actif
  useEffect(() => {
    let id
    const boucle = (maintenant) => {
      const e = etat.current
      const dt = e.avant == null ? 0 : Math.min(50, maintenant - e.avant)
      e.avant = maintenant
      const temps = chrono.duree - chrono.lire() - DECOMPTE_MS
      if (actifRef.current) {
        if (e.dir) {
          e.x = Math.max(0.1, Math.min(0.9, e.x + e.dir * VITESSE * dt))
          envoyer({ x: Math.round(e.x * 1000) / 1000 })
        }
        for (const o of liste) {
          if (e.fait.has(o.id) || o.t + CHUTE_MS > temps) continue
          e.fait.add(o.id)
          if (attrape(o, e.x)) {
            e.score += o.points
            vibrer(o.points > 0 ? 15 : 80)
            setFlash({ k: o.id, p: o.points })
            envoyer({ valeur: e.score, x: e.x })
          }
        }
      }
      setTic((x) => (x + 1) % 1000)
      id = requestAnimationFrame(boucle)
    }
    id = requestAnimationFrame(boucle)
    return () => cancelAnimationFrame(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liste])
  useEffect(() => {
    if (chrono.reste <= 0) envoyer({ valeur: etat.current.score, termine: true }, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chrono.reste <= 0])
  const e = etat.current
  return (
    <div className="absolute inset-0 flex">
      <Moitie cote="g" actif={actif} surAppui={() => { e.dir = -1 }} surLache={() => { if (e.dir === -1) e.dir = 0 }} couleur="#0ea5e9"><span className="text-7xl">◀</span></Moitie>
      <Moitie cote="d" actif={actif} surAppui={() => { e.dir = 1 }} surLache={() => { if (e.dir === 1) e.dir = 0 }} couleur="#10b981"><span className="text-7xl">▶</span></Moitie>
      <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none text-center">
        <p className="party-titre text-5xl font-black party-chiffres">{e.score}</p>
        {flash && <p key={flash.k} className={`party-titre text-2xl font-black party-pop ${flash.p > 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{flash.p > 0 ? `+${flash.p}` : flash.p}</p>}
      </div>
      <div className="absolute bottom-4 left-6 right-6 h-3 rounded-full bg-white/20 pointer-events-none">
        <span className="absolute -top-8 -translate-x-1/2 text-3xl" style={{ left: `${e.x * 100}%` }}>{moi.avatar}</span>
      </div>
    </div>
  )
}

function MancheTape({ chrono, actif, envoyer }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (chrono.reste <= 0) envoyer({ valeur: n, termine: true }, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chrono.reste <= 0])
  return (
    <button
      onPointerDown={(e) => { e.preventDefault(); if (!actif) return; vibrer(5); setN((x) => { envoyer({ valeur: x + 1 }); return x + 1 }) }}
      className="absolute inset-0 flex flex-col items-center justify-center party-sans-selection active:bg-orange-500 bg-orange-600 transition-colors"
    >
      <span className="party-titre text-[120px] font-black leading-none party-chiffres">{n}</span>
      <span className="party-titre text-2xl font-black mt-4 opacity-80">TAPE ! TAPE ! TAPE !</span>
    </button>
  )
}

function MancheStop({ temps, actif, envoyer }) {
  const [res, setRes] = useState(null)
  const tap = (e) => {
    e.preventDefault()
    if (!actif || res != null) return
    const v = Math.round(temps)
    vibrer(40)
    setRes(v)
    envoyer({ valeur: v, termine: true }, true)
  }
  const visible = temps < VISIBLE_STOP
  return (
    <button onPointerDown={tap} className="absolute inset-0 flex flex-col items-center justify-center party-sans-selection" style={{ background: res != null ? '#0f172a' : '#be123c' }}>
      {res == null ? (
        <>
          <span className="party-titre text-7xl font-black party-chiffres">{visible ? (Math.max(0, temps) / 1000).toFixed(2).replace('.', ',') : '?,??'}</span>
          <span className="party-titre text-6xl font-black mt-8">STOP</span>
          <span className="text-lg opacity-80 mt-4">Tape pile à 10,00 s</span>
        </>
      ) : (
        <>
          <span className="party-titre text-7xl font-black party-chiffres">{(res / 1000).toFixed(2).replace('.', ',')} s</span>
          <span className="text-lg opacity-80 mt-4">Regarde la télé 📺</span>
        </>
      )}
    </button>
  )
}

function MancheReflexe({ defi, temps, actif, envoyer }) {
  const delai = delaiReflexe(defi)
  const [res, setRes] = useState(null)
  const vert = temps >= delai
  const tap = (e) => {
    e.preventDefault()
    if (!actif || res) return
    if (!vert) { vibrer(200); setRes({ rate: true }); envoyer({ rate: true, termine: true }, true); return }
    const v = Math.round(temps - delai)
    vibrer(30)
    setRes({ valeur: v })
    envoyer({ valeur: v, termine: true }, true)
  }
  const fond = res ? (res.rate ? '#be123c' : '#0f172a') : vert ? '#16a34a' : '#dc2626'
  return (
    <button onPointerDown={tap} className="absolute inset-0 flex flex-col items-center justify-center party-sans-selection" style={{ background: fond }}>
      {!res && <span className="party-titre text-5xl font-black">{vert ? 'TAPE !' : 'Attends…'}</span>}
      {res?.rate && <span className="party-titre text-4xl font-black">Trop tôt ! 😅</span>}
      {res && !res.rate && <span className="party-titre text-6xl font-black party-chiffres">{res.valeur} ms</span>}
    </button>
  )
}
