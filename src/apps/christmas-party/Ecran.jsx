import { useEffect, useMemo, useRef, useState } from 'react'
import Decor, { Confettis } from './Decor.jsx'
import QR from './QR.jsx'
import Scene from './Scene.jsx'
import { Avatar, BOUTONS, Forme, VRAI_FAUX, boutonsDe } from './Formes.jsx'
import { CATEGORIES, LONGUEUR_COURSE, TRAME, TYPES } from './questions.js'
import { VISIBLE_STOP, classer, formaterNombre, totaux, trophees } from './jeu.js'
import { useChrono } from './chrono.js'
import { CHUTE_MS, EMOJI_OBJET, LARGEUR_TRAINEAU, objets } from './minijeux.js'
import { DECOMPTE_MS, SUSPENSE_MS } from './reglages.js'
import { musique, sons } from './sons.js'

// =============================================================
//  CHRISTMAS PARTY : l'écran de projection (télé), scène 1920 × 1080.
//  Il ne fait qu'afficher le document de la partie ; c'est la régie qui avance.
// =============================================================

export default function Ecran({ p, joueurs, reponses, lienJoueur, apercu = false, son = false }) {
  return (
    <Scene classe="bg-[#f8f6f3]">
      <div className="party absolute inset-0">
        <Decor flocons={apercu ? 12 : 40} />
        {p ? <Contenu p={p} joueurs={joueurs} reponses={reponses} lienJoueur={lienJoueur} apercu={apercu} son={son} /> : <Attente />}
      </div>
    </Scene>
  )
}

function Attente() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-6">
      <Logo taille={120} />
      <p className="text-3xl text-slate-500">En attente d’une partie… Lance-la depuis le centre de contrôle.</p>
    </div>
  )
}

export function Logo({ taille = 88 }) {
  return (
    <div className="party-titre font-black leading-[0.9] text-center" style={{ fontSize: taille }}>
      <span className="text-slate-900">Christmas</span>
      <br />
      <span className="party-texte-ruban">Party</span>
      <span className="inline-block align-top ml-2 party-respire" style={{ fontSize: taille * 0.45 }}>✦</span>
    </div>
  )
}

function Contenu({ p, joueurs, reponses, lienJoueur, apercu, son }) {
  const defi = p.defis?.[p.i]
  const chrono = useChrono(p.chrono)
  const parUid = useMemo(() => Object.fromEntries(joueurs.map((j) => [j.uid, j])), [joueurs])
  useSonsEcran(p, joueurs, reponses, chrono, apercu, son)

  let vue
  if (p.statut === 'lobby' || p.phase === 'lobby' || !p.phase) vue = <Lobby p={p} joueurs={joueurs} lien={lienJoueur} />
  else if (p.phase === 'fin') vue = <Podium p={p} joueurs={joueurs} />
  else if (p.phase === 'bilan') vue = <Bilan p={p} joueurs={joueurs} parUid={parUid} chrono={chrono} />
  else if (!defi) vue = <Attente />
  else if (p.phase === 'intro') vue = <Intro p={p} defi={defi} chrono={chrono} />
  else if (p.phase === 'question') vue = <Question p={p} defi={defi} joueurs={joueurs} reponses={reponses} chrono={chrono} parUid={parUid} />
  else if (p.phase === 'revelation') vue = <Revelation p={p} defi={defi} joueurs={joueurs} parUid={parUid} apercu={apercu} />

  return (
    <>
      <div key={`${p.phase}-${p.i}-${p.t || 0}`} className="absolute inset-0">{vue}</div>
      {p.pause && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-white/55 backdrop-blur-xl party-entre">
          <div className="w-40 h-40 rounded-[44px] bg-slate-900 text-white flex items-center justify-center gap-4 shadow-2xl">
            <span className="w-6 h-20 rounded-full bg-white" /><span className="w-6 h-20 rounded-full bg-white" />
          </div>
          <p className="party-titre text-7xl font-black mt-10">Petite pause</p>
          <p className="text-3xl text-slate-500 mt-4">On reprend dans un instant ☕</p>
        </div>
      )}
      {p.chrono?.attente && p.chrono.enCours && !p.pause && ['intro', 'revelation', 'bilan'].includes(p.phase) && (
        <div className="absolute bottom-0 left-0 right-0 h-2 z-30 bg-slate-900/5">
          <div className="h-full party-ruban" style={{ width: `${(chrono.reste / chrono.duree) * 100}%`, transition: 'width .1s linear' }} />
        </div>
      )}
      {p.statut !== 'lobby' && p.code && p.phase !== 'fin' && (
        <div className="absolute bottom-6 left-8 z-30 text-xl text-slate-400 party-titre">Rejoindre : code <b className="text-slate-600">{p.code}</b></div>
      )}
    </>
  )
}

// ---------- Sons et musique ----------
function useSonsEcran(p, joueurs, reponses, chrono, apercu, son) {
  const avant = useRef({ phase: null, nb: 0, sec: null, tous: null })
  const defi = p.defis?.[p.i]
  const enJeu = p.phase === 'question' && defi?.cat === 'jeu'

  // Musique de fond selon l'écran
  useEffect(() => {
    if (apercu || !son) return
    if (p.musique === false || p.pause) return musique.arreter()
    if (p.phase === 'fin') return musique.jouer('podium')
    if (p.phase === 'question') return musique.jouer(enJeu ? 'action' : 'reflexion')
    if (p.phase === 'revelation') return musique.courante() === 'reflexion' || musique.courante() === 'action' ? musique.arreter(0.3) : undefined
    musique.jouer('fete')
  }, [p.phase, p.pause, p.musique, enJeu, apercu, son])
  useEffect(() => {
    if (apercu || !son || p.phase !== 'revelation' || p.pause || p.musique === false) return
    const id = setTimeout(() => musique.jouer('fete'), SUSPENSE_MS + 1200)
    return () => clearTimeout(id)
  }, [p.phase, p.i, p.pause, p.musique, apercu, son])

  // Effets à chaque changement d'écran
  useEffect(() => {
    if (apercu) return
    const a = avant.current
    const cle = `${p.phase}-${p.i}-${p.t}`
    if (a.phase === cle) return
    a.phase = cle
    if (p.phase === 'intro') sons.annonce()
    if (p.phase === 'revelation') {
      sons.roulement()
      const marque = Object.values(p.resultats?.[p.i]?.gains || {}).some((g) => g > 0)
      const id = setTimeout(() => (marque ? sons.bonne : sons.rate)(), SUSPENSE_MS)
      return () => clearTimeout(id)
    }
    if (p.phase === 'bilan') sons.fanfare()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.phase, p.i, p.t, apercu])

  useEffect(() => {
    if (apercu) return
    if (joueurs.length > avant.current.nb) sons.rejoint()
    avant.current.nb = joueurs.length
  }, [joueurs.length, apercu])

  // Tout le monde a répondu
  const nb = new Set(reponses.map((r) => r.uid)).size
  useEffect(() => {
    if (apercu || p.phase !== 'question' || enJeu) return
    const cle = `${p.i}-${p.t}`
    if (joueurs.length && nb >= joueurs.length && avant.current.tous !== cle) {
      avant.current.tous = cle
      sons.tousOnt()
    }
  }, [nb, joueurs.length, p.phase, p.i, p.t, enJeu, apercu])

  // Tic-tac des dernières secondes, décompte des mini-jeux
  const sec = Math.ceil(chrono.reste / 1000)
  const decompte = enJeu ? Math.ceil((DECOMPTE_MS - chrono.ecoule) / 1000) : 0
  useEffect(() => {
    if (apercu || p.phase !== 'question' || !chrono.enCours) return
    const cle = `${sec}-${decompte}`
    if (cle === avant.current.sec) return
    avant.current.sec = cle
    if (enJeu && decompte >= 1 && decompte <= 3) return sons.bip()
    if (enJeu && decompte === 0) {
      if (avant.current.go !== `${p.i}-${p.t}`) { avant.current.go = `${p.i}-${p.t}`; sons.go() }
      return
    }
    if (sec > 0 && sec <= 5) (sec === 1 ? sons.dernier : sons.tic)()
  }, [sec, decompte, p.phase, chrono.enCours, enJeu, apercu])
}

// ---------- Lobby ----------
function Lobby({ p, joueurs, lien }) {
  const adresse = lien.replace(/^https?:\/\//, '')
  return (
    <div className="absolute inset-0 px-24 py-20 flex gap-20">
      <div className="flex-1 flex flex-col">
        <div className="flex items-center gap-4 text-2xl text-slate-500 party-entre">
          <span className="w-3 h-3 rounded-full bg-emerald-500 party-respire" /> Partie ouverte · {new Date().toLocaleDateString('fr-BE', { weekday: 'long', day: 'numeric', month: 'long' })}
        </div>
        <div className="mt-10 text-left party-entre" style={{ animationDelay: '.1s' }}>
          <div className="party-titre font-black leading-[0.88] text-[170px]">
            <span>Christmas</span><br /><span className="party-texte-ruban">Party</span>
          </div>
          <p className="text-4xl text-slate-500 mt-8 max-w-[900px] leading-snug">Quiz, défis en famille et mini-jeux. Ton téléphone devient ta manette.</p>
        </div>
        <div className="mt-auto">
          <div className="flex items-baseline gap-4 mb-6">
            <span className="party-titre text-6xl font-black party-chiffres">{joueurs.length}</span>
            <span className="text-3xl text-slate-500">{joueurs.length > 1 ? 'joueurs connectés' : 'joueur connecté'}</span>
          </div>
          <div className="flex flex-wrap gap-4 max-h-[300px] overflow-hidden">
            {joueurs.map((j) => (
              <div key={j.uid} className="party-pop party-verre rounded-full pl-2 pr-7 py-2 flex items-center gap-4">
                <Avatar joueur={j} taille={64} />
                <span className="text-3xl font-semibold">{j.nom}</span>
              </div>
            ))}
            {!joueurs.length && <p className="text-3xl text-slate-400">Les premiers joueurs vont apparaître ici…</p>}
          </div>
        </div>
      </div>
      <div className="w-[640px] flex flex-col items-center justify-center party-entre" style={{ animationDelay: '.2s' }}>
        <div className="party-verre rounded-[56px] p-14 w-full flex flex-col items-center">
          <p className="party-titre text-4xl font-bold">Scanne pour jouer</p>
          <div className="mt-10 p-8 bg-white rounded-[40px] shadow-inner">
            <QR texte={lien} taille={400} />
          </div>
          <p className="mt-10 text-2xl text-slate-500">ou va sur <b className="text-slate-800">{adresse.replace(/\/[A-Z]{4}$/, '')}</b></p>
          <div className="mt-6 flex gap-3">
            {p.code.split('').map((c, k) => (
              <span key={k} className="w-24 h-28 rounded-3xl bg-slate-900 text-white party-titre text-6xl font-black flex items-center justify-center">{c}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------- Bandeau du haut ----------
function Bandeau({ p, defi, droite }) {
  const cat = CATEGORIES[defi.cat]
  return (
    <div className="absolute top-10 left-16 right-16 flex items-center gap-6 z-10">
      <span className="rounded-full px-7 py-3 text-2xl font-bold text-white flex items-center gap-3" style={{ background: cat.couleur }}>
        <span>{cat.emoji}</span>{cat.nom}
      </span>
      <span className="text-2xl text-slate-500 party-titre">Manche {defi.manche} · Défi {defi.numero}/10</span>
      <Progression p={p} />
      <div className="ml-auto">{droite}</div>
    </div>
  )
}

function Progression({ p }) {
  const defi = p.defis?.[p.i]
  if (!defi) return null
  return (
    <div className="flex gap-2 ml-4">
      {TRAME.map((cat, k) => {
        const fait = k + 1 < defi.numero || (k + 1 === defi.numero && p.phase === 'revelation')
        const ici = k + 1 === defi.numero
        return (
          <span key={k} className="h-3 rounded-full transition-all" style={{ width: ici ? 44 : 18, background: fait || ici ? CATEGORIES[cat].couleur : '#e2e8f0', opacity: fait || ici ? 1 : 0.9 }} />
        )
      })}
    </div>
  )
}

// ---------- Annonce d'un défi ----------
function Intro({ defi, chrono }) {
  const cat = CATEGORIES[defi.cat]
  const jeu = defi.cat === 'jeu'
  const depart = chrono?.enCours ? Math.ceil(chrono.reste / 1000) : null
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-40">
      <p className="party-titre text-3xl text-slate-500 party-entre">Manche {defi.manche} · Défi {defi.numero} sur 10</p>
      <div className="mt-8 party-pop w-[220px] h-[220px] rounded-[64px] flex items-center justify-center text-[120px] shadow-2xl" style={{ background: `linear-gradient(145deg, ${cat.doux}, #fff)`, boxShadow: `0 40px 80px -30px ${cat.couleur}88` }}>
        {jeu ? defi.emoji : cat.emoji}
      </div>
      <p className="party-titre font-black mt-12 text-[110px] leading-none party-entre" style={{ color: cat.couleur, animationDelay: '.15s' }}>
        {jeu ? defi.titre : cat.long}
      </p>
      {jeu ? (
        <>
          <p className="text-4xl text-slate-600 mt-10 max-w-[1300px] leading-snug party-entre" style={{ animationDelay: '.3s' }}>{defi.regle}</p>
          {(defi.type === 'course' || defi.type === 'attrape') && (
            <p className="mt-10 text-3xl font-semibold rounded-full bg-slate-900 text-white px-10 py-4 party-entre flex items-center gap-4" style={{ animationDelay: '.45s' }}>
              <span className="inline-block party-sautille">📱</span> Téléphone à l’horizontale
            </p>
          )}
          {depart != null && depart > 0 && <p className="mt-8 party-titre text-4xl font-black text-slate-400 party-chiffres">Départ dans {depart} s</p>}
        </>
      ) : (
        <p className="text-4xl text-slate-500 mt-8 party-entre" style={{ animationDelay: '.3s' }}>{TYPES[defi.type]?.nom}{defi.type === 'qui' ? ' Vote pour quelqu’un !' : ''}</p>
      )}
    </div>
  )
}

// ---------- Chrono rond ----------
function Chrono({ reste, duree, taille = 150 }) {
  const r = 44
  const c = 2 * Math.PI * r
  const part = Math.max(0, Math.min(1, reste / duree))
  const sec = Math.ceil(reste / 1000)
  const urgent = sec <= 5
  return (
    <div className={`relative ${urgent && sec > 0 ? 'party-respire' : ''}`} style={{ width: taille, height: taille }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
        <circle cx="50" cy="50" r={r} fill="white" stroke="#e2e8f0" strokeWidth="8" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={urgent ? '#f43f5e' : '#0f172a'} strokeWidth="8" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - part)} style={{ transition: 'stroke-dashoffset .1s linear' }} />
      </svg>
      <span className={`absolute inset-0 flex items-center justify-center party-titre font-black party-chiffres ${urgent ? 'text-rose-500' : ''}`} style={{ fontSize: taille * 0.36 }}>{sec}</span>
    </div>
  )
}

function Repondus({ joueurs, reponses }) {
  const ont = new Set(reponses.map((r) => r.uid))
  return (
    <div className="party-verre rounded-full pl-6 pr-3 py-3 flex items-center gap-4">
      <span className="text-2xl party-chiffres"><b className="text-3xl">{joueurs.filter((j) => ont.has(j.uid)).length}</b> / {joueurs.length}</span>
      <div className="flex -space-x-3">
        {joueurs.slice(0, 14).map((j) => (
          <span key={j.uid} className="transition-all duration-300" style={{ opacity: ont.has(j.uid) ? 1 : 0.25, transform: ont.has(j.uid) ? 'scale(1)' : 'scale(.85)' }}>
            <Avatar joueur={j} taille={48} />
          </span>
        ))}
      </div>
    </div>
  )
}

function Source({ source }) {
  if (!source?.url) return null
  return (
    <div className="absolute bottom-8 right-12 z-20 party-verre rounded-3xl pl-6 pr-4 py-4 flex items-center gap-5">
      <div className="text-right">
        <p className="text-lg uppercase tracking-widest text-slate-400">Source</p>
        <p className="text-2xl font-semibold text-slate-700">{source.nom || 'En savoir plus'}</p>
        <p className="text-lg text-slate-400 max-w-[420px] truncate">{source.url.replace(/^https?:\/\/(www\.)?/, '')}</p>
      </div>
      <div className="bg-white p-2 rounded-xl"><QR texte={source.url} taille={110} /></div>
    </div>
  )
}

// ---------- Question en cours ----------
function Question({ p, defi, joueurs, reponses, chrono, parUid }) {
  if (defi.cat === 'jeu') return <MiniJeuEcran defi={defi} joueurs={joueurs} reponses={reponses} chrono={chrono} parUid={parUid} />
  return (
    <div className="absolute inset-0">
      <Bandeau p={p} defi={defi} droite={<Chrono reste={chrono.reste} duree={chrono.duree} />} />
      <div className="absolute top-[210px] left-24 right-24 text-center">
        <p className="party-titre font-bold leading-[1.12] text-slate-900 party-entre" style={{ fontSize: defi.texte.length > 90 ? 58 : defi.texte.length > 60 ? 68 : 78 }}>{defi.texte}</p>
      </div>
      <div className="absolute left-24 right-24 bottom-[130px]">
        <ZoneReponses defi={defi} joueurs={joueurs} />
      </div>
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20"><Repondus joueurs={joueurs} reponses={reponses} /></div>
      <Source source={defi.source} />
    </div>
  )
}

function ZoneReponses({ defi, joueurs, resultat, parUid }) {
  if (defi.type === 'qcm' || defi.type === 'vraifaux') {
    const boutons = boutonsDe(defi)
    const textes = defi.type === 'vraifaux' ? ['Vrai', 'Faux'] : defi.choix
    const compte = resultat?.detail?.compte
    const max = Math.max(1, ...(compte || [1]))
    return (
      <div className={`grid gap-6 ${boutons.length > 2 ? 'grid-cols-2' : 'grid-cols-2'}`}>
        {boutons.map((b, k) => {
          const bonne = resultat && k === defi.bonne
          const eteinte = resultat && !bonne
          return (
            <div
              key={k}
              className={`relative rounded-[36px] px-10 flex items-center gap-8 text-white party-entre ${bonne ? 'party-brille' : ''}`}
              style={{
                height: boutons.length > 2 ? 170 : 230, animationDelay: `${0.1 + k * 0.08}s`,
                background: `linear-gradient(135deg, ${b.couleur}, ${b.fonce})`,
                opacity: eteinte ? 0.28 : 1, transform: bonne ? 'scale(1.03)' : 'none', transition: 'all .5s',
                boxShadow: bonne ? `0 30px 60px -20px ${b.couleur}` : `0 18px 40px -24px ${b.fonce}`,
              }}
            >
              <span className="w-24 h-24 rounded-3xl bg-white/20 flex items-center justify-center shrink-0"><Forme forme={b.forme} taille={56} /></span>
              <span className="party-titre font-bold leading-tight" style={{ fontSize: String(textes[k]).length > 28 ? 38 : 48 }}>{textes[k]}</span>
              {bonne && <span className="w-16 h-16 rounded-full bg-white text-emerald-600 text-4xl font-black flex items-center justify-center shadow-xl party-pop shrink-0">✓</span>}
              {compte && (
                <span className="ml-auto flex items-center gap-4">
                  <span className="w-5 rounded-full bg-white/30 h-24 relative overflow-hidden"><span className="absolute bottom-0 left-0 right-0 bg-white party-barre" style={{ height: `${(compte[k] / max) * 100}%` }} /></span>
                  <span className="party-titre text-6xl font-black party-chiffres">{compte[k]}</span>
                </span>
              )}
            </div>
          )
        })}
      </div>
    )
  }
  if (defi.type === 'qui') {
    const votes = resultat?.detail?.votes || {}
    const elus = resultat?.detail?.elus || []
    return (
      <div className="flex flex-wrap justify-center gap-6">
        {joueurs.map((j, k) => (
          <div key={j.uid} className="party-verre rounded-[32px] px-6 py-5 flex flex-col items-center w-[200px] party-entre transition-all duration-500" style={{ animationDelay: `${k * 0.05}s`, opacity: resultat && !elus.includes(j.uid) ? 0.4 : 1, transform: elus.includes(j.uid) ? 'scale(1.12)' : 'none' }}>
            <div className="relative">
              <Avatar joueur={j} taille={96} anneau={elus.includes(j.uid)} />
              {elus.includes(j.uid) && <span className="absolute -top-9 left-1/2 -translate-x-1/2 text-6xl party-pop">👑</span>}
            </div>
            <span className="text-2xl font-semibold mt-3 truncate max-w-full">{j.nom}</span>
            {resultat && <span className="party-titre text-4xl font-black mt-1 party-chiffres">{votes[j.uid] || 0}</span>}
          </div>
        ))}
      </div>
    )
  }
  if (defi.type === 'estimation') {
    if (resultat) {
      const cl = resultat.detail?.classement || []
      return (
        <div className="flex items-end justify-center gap-16">
          <div className="text-center party-pop">
            <p className="text-3xl text-slate-500">La réponse</p>
            <p className="party-titre font-black text-[150px] leading-none text-violet-600 party-chiffres">{formaterNombre(defi.reponse)}<span className="text-6xl ml-4 text-slate-500">{defi.unite}</span></p>
          </div>
          <div className="flex flex-col gap-3 w-[640px]">
            {cl.slice(0, 4).map((r, k) => (
              <div key={r.uid} className="party-verre rounded-3xl px-6 py-3 flex items-center gap-5 party-entre" style={{ animationDelay: `${0.3 + k * 0.1}s` }}>
                <span className="party-titre text-3xl font-black w-10">{r.rang}</span>
                <Avatar joueur={parUid?.[r.uid]} taille={52} />
                <span className="text-2xl font-semibold flex-1 truncate">{parUid?.[r.uid]?.nom}</span>
                <span className="party-titre text-3xl party-chiffres">{formaterNombre(r.nombre)}</span>
              </div>
            ))}
          </div>
        </div>
      )
    }
    return (
      <div className="flex justify-center">
        <div className="party-verre rounded-[48px] px-20 py-10 flex items-center gap-8">
          <span className="party-titre text-[140px] font-black text-violet-500 leading-none party-respire">?</span>
          <span className="text-4xl text-slate-600 max-w-[700px]">Tape ton estimation sur ton téléphone{defi.unite ? ` (en ${defi.unite})` : ''}. Le plus proche gagne !</span>
        </div>
      </div>
    )
  }
  return null
}

// ---------- Réponse ----------
function Revelation({ p, defi, joueurs, parUid, apercu }) {
  const [montre, setMontre] = useState(apercu)
  useEffect(() => {
    if (apercu) return
    const id = setTimeout(() => setMontre(true), SUSPENSE_MS)
    return () => clearTimeout(id)
  }, [apercu])
  const resultat = p.resultats?.[p.i]
  const gains = resultat?.gains || {}
  const scores = totaux(p.resultats, p.i)
  const top = Object.entries(gains).filter(([uid, g]) => g > 0 && parUid[uid]).sort((a, b) => b[1] - a[1]).slice(0, 5)
  const jeu = defi.cat === 'jeu'
  if (!montre) return <Suspense defi={defi} />
  return (
    <div className="absolute inset-0">
      <Bandeau p={p} defi={defi} droite={<span className="party-titre text-3xl font-bold text-slate-500">Résultat</span>} />
      {!jeu && (
        <div className="absolute top-[180px] left-24 right-24 text-center">
          <p className="party-titre font-bold leading-[1.12] text-slate-800" style={{ fontSize: defi.texte.length > 90 ? 46 : 56 }}>{defi.texte}</p>
          {defi.type === 'qui' && resultat?.detail?.elus?.length > 0 && (
            <p className="text-4xl mt-6 text-rose-600 font-semibold party-pop">
              {listeNoms(resultat.detail.elus.map((u) => parUid[u]?.nom).filter(Boolean))} !
            </p>
          )}
        </div>
      )}
      <div className={`absolute left-24 right-24 ${jeu ? 'top-[180px]' : 'bottom-[200px]'}`}>
        {jeu ? <ClassementJeu defi={defi} resultat={resultat} parUid={parUid} /> : <ZoneReponses defi={defi} joueurs={joueurs} resultat={resultat} parUid={parUid} />}
      </div>
      <div className="absolute bottom-10 left-24 right-24 flex items-center justify-center gap-4">
        {top.map(([uid, g], k) => (
          <div key={uid} className="party-verre rounded-full pl-2 pr-6 py-2 flex items-center gap-3 party-pop" style={{ animationDelay: `${0.6 + k * 0.12}s` }}>
            <Avatar joueur={parUid[uid]} taille={52} />
            <span className="text-2xl font-semibold">{parUid[uid].nom}</span>
            <span className="party-titre text-2xl font-black text-emerald-600 party-chiffres">+{g}</span>
            <span className="text-xl text-slate-400 party-chiffres">· {scores[uid] || 0}</span>
          </div>
        ))}
        {!top.length && <p className="text-3xl text-slate-500">Personne n’a marqué… 🙈</p>}
      </div>
      {defi.info && (
        <div className="absolute top-[150px] right-16 w-[520px] party-verre rounded-[32px] p-7 party-pop z-20" style={{ animationDelay: '.8s' }}>
          <p className="text-lg uppercase tracking-widest text-amber-600 font-bold">💡 Le saviez-vous ?</p>
          <p className="text-2xl leading-snug mt-2 text-slate-700">{defi.info}</p>
        </div>
      )}
      <Source source={defi.source} />
    </div>
  )
}

// Écran de suspense avant la réponse
function Suspense({ defi }) {
  const cat = CATEGORIES[defi.cat]
  const texte = defi.cat === 'jeu' ? 'Les résultats…' : defi.type === 'qui' ? 'Et l’élu est…' : defi.type === 'estimation' ? 'La bonne valeur est…' : 'Et la bonne réponse est…'
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center">
      <div className="relative w-[260px] h-[260px]">
        {[0, 1, 2].map((k) => (
          <span key={k} className="absolute inset-0 rounded-full party-onde" style={{ border: `6px solid ${cat.couleur}`, animationDelay: `${k * 0.45}s` }} />
        ))}
        <span className="absolute inset-0 flex items-center justify-center text-[130px] party-tremble-long">{defi.cat === 'jeu' ? '🏁' : '🥁'}</span>
      </div>
      <p className="party-titre text-7xl font-black mt-14 party-entre">{texte}</p>
    </div>
  )
}

function ClassementJeu({ defi, resultat, parUid }) {
  const cl = (resultat?.detail?.classement || []).filter((r) => parUid[r.uid])
  const rates = (resultat?.detail?.rates || []).filter((u) => parUid[u])
  const val = (r) => {
    if (defi.type === 'course') return r.fini != null ? `${(r.fini / 1000).toFixed(2).replace('.', ',')} s` : `${Math.round((r.valeur / LONGUEUR_COURSE) * 100)} %`
    if (defi.type === 'reflexe') return `${Math.round(r.valeur)} ms`
    if (defi.type === 'tape') return `${r.valeur} tapes`
    if (defi.type === 'stop') return `${(r.valeur / 1000).toFixed(2).replace('.', ',')} s`
    return `${r.valeur} pts`
  }
  return (
    <div className="flex flex-col items-center">
      <p className="party-titre text-6xl font-black mb-10">{defi.emoji} {defi.titre}</p>
      <div className="grid grid-cols-2 gap-x-8 gap-y-4 w-[1400px]">
        {cl.slice(0, 10).map((r, k) => (
          <div key={r.uid} className="party-verre rounded-3xl px-6 py-4 flex items-center gap-5 party-entre" style={{ animationDelay: `${k * 0.07}s`, gridColumn: k < 2 ? undefined : undefined }}>
            <span className={`party-titre text-4xl font-black w-14 ${r.rang === 1 ? 'text-amber-500' : 'text-slate-400'}`}>{r.rang === 1 ? '🏆' : r.rang}</span>
            <Avatar joueur={parUid[r.uid]} taille={60} />
            <span className="text-3xl font-semibold flex-1 truncate">{parUid[r.uid].nom}</span>
            <span className="party-titre text-3xl party-chiffres">{val(r)}</span>
          </div>
        ))}
      </div>
      {rates.length > 0 && <p className="text-3xl text-slate-500 mt-8">Trop pressés : {rates.map((u) => parUid[u].nom).join(', ')} 😅</p>}
      {!cl.length && !rates.length && <p className="text-3xl text-slate-500">Personne n’a joué… 🙈</p>}
    </div>
  )
}

// ---------- Mini-jeux en direct ----------
function MiniJeuEcran({ defi, joueurs, reponses, chrono, parUid }) {
  const rep = Object.fromEntries(reponses.map((r) => [r.uid, r]))
  const decompte = chrono.ecoule < DECOMPTE_MS
  const resteJeu = Math.min(chrono.reste, chrono.duree - DECOMPTE_MS)
  return (
    <div className="absolute inset-0">
      <div className="absolute top-10 left-16 right-16 flex items-center gap-6 z-10">
        <span className="rounded-full px-7 py-3 text-2xl font-bold text-white" style={{ background: CATEGORIES.jeu.couleur }}>{defi.emoji} {defi.titre}</span>
        <span className="text-2xl text-slate-500 party-titre">Manche {defi.manche} · Défi {defi.numero}/10</span>
        <div className="ml-auto"><Chrono reste={resteJeu} duree={chrono.duree - DECOMPTE_MS} taille={120} /></div>
      </div>
      <div className="absolute top-[190px] left-16 right-16 bottom-14">
        {defi.type === 'course' && <Course joueurs={joueurs} rep={rep} />}
        {defi.type === 'attrape' && <Attrape defi={defi} joueurs={joueurs} rep={rep} chrono={chrono} />}
        {defi.type === 'tape' && <Barres joueurs={joueurs} rep={rep} />}
        {defi.type === 'reflexe' && <Reflexe joueurs={joueurs} rep={rep} />}
        {defi.type === 'stop' && <StopEcran joueurs={joueurs} rep={rep} temps={chrono.ecoule - DECOMPTE_MS} />}
      </div>
      {decompte && <Decompte ecoule={chrono.ecoule} />}
    </div>
  )
}

function Decompte({ ecoule }) {
  const n = Math.max(1, Math.ceil((DECOMPTE_MS - ecoule) / 1000))
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-white/40 backdrop-blur-sm">
      <span key={n} className="party-titre font-black text-[360px] leading-none party-pop party-texte-ruban">{n}</span>
    </div>
  )
}

function Course({ joueurs, rep }) {
  const h = Math.min(130, Math.floor(820 / Math.max(1, joueurs.length)))
  return (
    <div className="h-full flex flex-col justify-center gap-3">
      {joueurs.map((j) => {
        const r = rep[j.uid]
        const part = Math.min(1, (r?.valeur || 0) / LONGUEUR_COURSE)
        const fini = Number.isFinite(r?.finiMs)
        return (
          <div key={j.uid} className="flex items-center gap-6" style={{ height: h }}>
            <div className="w-[260px] flex items-center gap-3 shrink-0">
              <Avatar joueur={j} taille={Math.min(64, h - 16)} />
              <span className="text-2xl font-semibold truncate">{j.nom}</span>
            </div>
            <div className="relative flex-1 h-full rounded-3xl overflow-hidden" style={{ background: `linear-gradient(90deg, ${j.couleur}14, ${j.couleur}2a)` }}>
              <div className="absolute inset-y-0 right-24 w-3" style={{ background: 'repeating-linear-gradient(0deg, #0f172a 0 12px, #fff 12px 24px)' }} />
              <div className="absolute inset-y-0 left-0 rounded-3xl transition-all duration-300 ease-out" style={{ width: `calc(${part} * (100% - 120px) + 60px)`, background: `linear-gradient(90deg, transparent, ${j.couleur}40)` }} />
              <span className="absolute top-1/2 -translate-y-1/2 transition-all duration-300 ease-out" style={{ left: `calc(${part} * (100% - 120px))`, fontSize: Math.min(70, h * 0.62) }}>
                <span className="relative inline-block">
                  <span className="inline-block -scale-x-100">🛷</span>
                  <span className="absolute left-1/2 -translate-x-1/2" style={{ bottom: '58%', fontSize: '0.62em' }}>{j.avatar}</span>
                </span>
              </span>
              {fini && <span className="absolute right-6 top-1/2 -translate-y-1/2 party-titre text-3xl font-black party-pop">🏁 {(r.finiMs / 1000).toFixed(1).replace('.', ',')} s</span>}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function Attrape({ defi, joueurs, rep, chrono }) {
  const liste = useMemo(() => objets(defi.graine || 1, defi.duree * 1000), [defi.graine, defi.duree])
  const [, setTic] = useState(0)
  useEffect(() => {
    let id
    const boucle = () => { setTic((x) => x + 1); id = requestAnimationFrame(boucle) }
    id = requestAnimationFrame(boucle)
    return () => cancelAnimationFrame(id)
  }, [])
  const temps = Math.max(0, chrono.duree - chrono.lire() - DECOMPTE_MS)
  const visibles = liste.filter((o) => temps >= o.t && temps <= o.t + CHUTE_MS)
  const n = Math.max(1, joueurs.length)
  const colonnes = n > 6 ? Math.ceil(n / 2) : n
  return (
    <div className="h-full grid gap-4" style={{ gridTemplateColumns: `repeat(${colonnes}, 1fr)` }}>
      {joueurs.map((j) => {
        const r = rep[j.uid]
        const x = Number.isFinite(r?.x) ? r.x : 0.5
        return (
          <div key={j.uid} className="relative rounded-[32px] overflow-hidden party-verre">
            <div className="absolute inset-x-0 top-0 h-full" style={{ background: `linear-gradient(180deg, #fff0, ${j.couleur}22)` }} />
            <div className="absolute top-3 left-4 right-4 flex items-center gap-3 z-10">
              <Avatar joueur={j} taille={44} />
              <span className="text-xl font-semibold truncate flex-1">{j.nom}</span>
              <span className="party-titre text-3xl font-black party-chiffres">{r?.valeur || 0}</span>
            </div>
            {visibles.map((o) => (
              <span key={o.id} className="absolute -translate-x-1/2" style={{ left: `${o.x * 100}%`, top: `${8 + ((temps - o.t) / CHUTE_MS) * 78}%`, fontSize: n > 6 ? 34 : 46 }}>{EMOJI_OBJET[o.sorte]}</span>
            ))}
            <div className="absolute bottom-3 -translate-x-1/2 flex flex-col items-center transition-[left] duration-200 ease-out" style={{ left: `${x * 100}%`, width: `${LARGEUR_TRAINEAU * 100}%` }}>
              <span style={{ fontSize: n > 6 ? 30 : 40 }}>{j.avatar}</span>
              <span className="w-full h-3 rounded-full" style={{ background: j.couleur }} />
            </div>
          </div>
        )
      })}
    </div>
  )
}

function Barres({ joueurs, rep }) {
  const max = Math.max(40, ...joueurs.map((j) => rep[j.uid]?.valeur || 0))
  return (
    <div className="h-full flex items-end justify-center gap-6 pb-4">
      {joueurs.map((j) => {
        const v = rep[j.uid]?.valeur || 0
        return (
          <div key={j.uid} className="flex flex-col items-center gap-3 h-full justify-end" style={{ width: Math.min(150, 1700 / Math.max(1, joueurs.length) - 24) }}>
            <span className="party-titre text-4xl font-black party-chiffres">{v}</span>
            <div className="w-full rounded-t-[28px] party-barre" style={{ height: `${(v / max) * 72}%`, minHeight: 12, background: `linear-gradient(180deg, ${j.couleur}, ${j.couleur}99)` }} />
            <Avatar joueur={j} taille={64} />
            <span className="text-xl font-semibold truncate max-w-full">{j.nom}</span>
          </div>
        )
      })}
    </div>
  )
}

function StopEcran({ joueurs, rep, temps }) {
  const visible = temps >= 0 && temps < VISIBLE_STOP
  return (
    <div className="h-full flex flex-col items-center justify-center">
      <p className="party-titre text-[200px] font-black leading-none party-chiffres">{visible ? (temps / 1000).toFixed(2).replace('.', ',') : temps < 0 ? '0,00' : '?,??'}</p>
      <p className="party-titre text-4xl font-black mt-4 mb-12 text-slate-500">{temps < VISIBLE_STOP ? 'Arrêtez le chrono pile à 10,00 s !' : 'Le chrono a disparu… comptez dans votre tête ! 🤫'}</p>
      <div className="flex flex-wrap justify-center gap-6 max-w-[1600px]">
        {joueurs.map((j) => {
          const fait = !!rep[j.uid]
          return (
            <div key={j.uid} className="party-verre rounded-[32px] w-[200px] py-5 flex flex-col items-center transition-all duration-300" style={{ background: fait ? '#dcfce7' : undefined, opacity: fait ? 1 : 0.6 }}>
              <Avatar joueur={j} taille={72} />
              <span className="text-2xl font-semibold mt-3 truncate max-w-full px-2">{j.nom}</span>
              <span className="party-titre text-2xl font-black mt-1">{fait ? 'STOP ✋' : '…'}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Reflexe({ joueurs, rep }) {
  return (
    <div className="h-full flex flex-col items-center justify-center">
      <p className="party-titre text-5xl font-black mb-14 party-respire">Attention… les yeux sur vos téléphones !</p>
      <div className="flex flex-wrap justify-center gap-6 max-w-[1600px]">
        {joueurs.map((j) => {
          const r = rep[j.uid]
          return (
            <div key={j.uid} className="party-verre rounded-[32px] w-[220px] py-6 flex flex-col items-center transition-all duration-300" style={{ background: r ? (r.rate ? '#fee2e2' : '#dcfce7') : undefined }}>
              <Avatar joueur={j} taille={80} />
              <span className="text-2xl font-semibold mt-3 truncate max-w-full px-2">{j.nom}</span>
              <span className="party-titre text-3xl font-black mt-2 party-chiffres">{r ? (r.rate ? 'Trop tôt !' : `${Math.round(r.valeur)} ms`) : '…'}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ---------- Fin de manche ----------
function Bilan({ p, joueurs, parUid, chrono }) {
  const suite = chrono?.enCours && p.chrono?.attente ? Math.ceil(chrono.reste / 1000) : null
  const defi = p.defis?.[p.i]
  const manche = defi?.manche || p.manche
  const scores = totaux(p.resultats, p.i)
  const cl = classer(joueurs, scores)
  const { trophees: tr, elus, manchePts } = trophees(p.defis || [], p.resultats || {}, manche, joueurs)
  const max = Math.max(1, ...cl.map((j) => j.score))
  return (
    <div className="absolute inset-0 px-20 py-14 flex gap-14">
      <div className="flex-1 flex flex-col">
        <p className="party-titre text-3xl text-slate-500 party-entre">Fin de la manche {manche}</p>
        <p className="party-titre text-8xl font-black mt-2 party-entre">Le classement</p>
        {suite != null && suite > 0 && <p className="text-2xl text-slate-400 mt-3 party-chiffres">Manche suivante dans {suite} s</p>}
        <div className="mt-10 flex flex-col gap-3">
          {cl.slice(0, 8).map((j, k) => (
            <div key={j.uid} className="relative party-verre rounded-3xl px-6 py-3 flex items-center gap-5 overflow-hidden party-entre" style={{ animationDelay: `${0.2 + k * 0.09}s` }}>
              <div className="absolute inset-y-0 left-0 party-barre" style={{ width: `${(j.score / max) * 100}%`, background: `linear-gradient(90deg, ${j.couleur}10, ${j.couleur}30)` }} />
              <span className={`relative party-titre text-4xl font-black w-14 ${j.rang <= 3 ? '' : 'text-slate-400'}`}>{['🥇', '🥈', '🥉'][j.rang - 1] || j.rang}</span>
              <span className="relative"><Avatar joueur={j} taille={60} /></span>
              <span className="relative text-3xl font-semibold flex-1 truncate">{j.nom}</span>
              <span className="relative text-2xl text-emerald-600 font-semibold party-chiffres">+{manchePts[j.uid] || 0}</span>
              <span className="relative party-titre text-4xl font-black party-chiffres w-[180px] text-right">{j.score}</span>
            </div>
          ))}
          {cl.length > 8 && <p className="text-2xl text-slate-400 mt-2">… et {cl.length - 8} autres</p>}
        </div>
      </div>
      <div className="w-[720px] flex flex-col gap-4">
        <p className="party-titre text-4xl font-black mt-8 party-entre">Les trophées ✦</p>
        {tr.slice(0, 4).map((t, k) => (
          <div key={t.titre} className="party-verre rounded-[28px] px-6 py-4 flex items-center gap-5 party-pop" style={{ animationDelay: `${0.8 + k * 0.2}s` }}>
            <span className="text-6xl">{t.emoji}</span>
            <div className="flex-1 min-w-0">
              <p className="text-xl uppercase tracking-widest text-slate-400">{t.titre}</p>
              <p className="text-3xl font-bold truncate">{parUid[t.uid]?.nom}</p>
              <p className="text-xl text-slate-500">{t.texte}</p>
            </div>
            <Avatar joueur={parUid[t.uid]} taille={72} />
          </div>
        ))}
        {grouperElus(elus).some((e) => e.uids.length < joueurs.length) && (
          <div className="party-verre rounded-[28px] px-6 py-5 party-entre" style={{ animationDelay: `${1.6}s` }}>
            <p className="text-xl uppercase tracking-widest text-slate-400 mb-3">Les votes de la manche</p>
            {grouperElus(elus).filter((e) => e.uids.length < joueurs.length).slice(0, 2).map((e, k) => (
              <p key={k} className="text-2xl leading-snug mb-2 line-clamp-2"><b>{listeNoms(e.uids.map((u) => parUid[u]?.nom).filter(Boolean))}</b> <span className="text-slate-500">— {e.texte.replace(/^Qui de nous /i, '').replace(/\s?\?$/, '')}</span></p>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

const listeNoms = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}` : l[0] || '')

function grouperElus(elus) {
  const parTexte = new Map()
  for (const e of elus) {
    if (!parTexte.has(e.texte)) parTexte.set(e.texte, { texte: e.texte, uids: [] })
    parTexte.get(e.texte).uids.push(e.uid)
  }
  return [...parTexte.values()]
}

// ---------- Podium final ----------
function Podium({ p, joueurs }) {
  const cl = classer(joueurs, totaux(p.resultats))
  const [a, b, c] = cl
  const marche = (j, hauteur, delai, place) => j && (
    <div className="flex flex-col items-center party-entre" style={{ animationDelay: `${delai}s` }}>
      <div className="relative">
        <Avatar joueur={j} taille={place === 1 ? 200 : 150} anneau />
        {place === 1 && <span className="absolute -top-16 left-1/2 -translate-x-1/2 text-8xl party-sautille">👑</span>}
      </div>
      <p className="party-titre text-5xl font-black mt-6">{j.nom}</p>
      <p className="text-3xl text-slate-500 party-chiffres">{j.score} points</p>
      <div className="mt-6 w-[340px] rounded-t-[40px] flex items-start justify-center pt-6 party-titre text-[120px] font-black text-white" style={{ height: hauteur, background: `linear-gradient(180deg, ${j.couleur}, ${j.couleur}aa)` }}>{place}</div>
    </div>
  )
  return (
    <div className="absolute inset-0 flex flex-col items-center">
      <Confettis />
      <p className="party-titre text-8xl font-black mt-16 party-entre">Bravo à tous !</p>
      <div className="mt-auto flex items-end gap-10">
        {marche(b, 260, 0.6, 2)}
        {marche(a, 380, 1.2, 1)}
        {marche(c, 180, 0.2, 3)}
      </div>
      {cl.length > 3 && (
        <div className="absolute right-12 top-1/2 -translate-y-1/2 flex flex-col gap-2">
          {cl.slice(3, 10).map((j) => (
            <div key={j.uid} className="party-verre rounded-full pl-2 pr-6 py-1 flex items-center gap-3">
              <Avatar joueur={j} taille={44} /><span className="text-2xl">{j.rang}. {j.nom}</span><span className="text-xl text-slate-500 party-chiffres">{j.score}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export { BOUTONS, VRAI_FAUX }
