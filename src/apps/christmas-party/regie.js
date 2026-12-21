import { useEffect, useRef } from 'react'
import { lireReponses, majPartie, supprimer } from './acces.js'
import { calculer, construireManche, miniJeu } from './jeu.js'
import { MINI_JEUX, figer } from './questions.js'
import { DECOMPTE_MS, INTRO_MS, MARGE_MS } from './reglages.js'

// =============================================================
//  CHRISTMAS PARTY : la régie (seul appareil qui fait avancer la partie).
//  Étapes : lobby → [intro → question → revelation] × 10 → bilan → manche suivante … → fin
//  Tout est écrit dans le document de la partie : on peut quitter et reprendre au même endroit.
// =============================================================

export function dureeChrono(defi) {
  return (defi.duree || 20) * 1000 + (defi.cat === 'jeu' ? DECOMPTE_MS : 0)
}

const arret = (resteMs = 0) => ({ v: Date.now(), enCours: false, resteMs, dureeMs: resteMs || 1 })

export function useRegie({ code, p, joueurs, banque, reponses, reste }) {
  const enCoursRef = useRef(false)
  const defis = p?.defis || []
  const i = p?.i ?? -1
  const defi = defis[i]

  async function ecrire(patch) {
    if (enCoursRef.current) return
    enCoursRef.current = true
    try {
      await majPartie(code, patch)
    } finally {
      enCoursRef.current = false
    }
  }

  const intro = (k, extra = {}) => ecrire({ statut: 'jeu', phase: 'intro', i: k, chrono: arret(), ...extra })

  function lancer() {
    if (!defi) return
    const t = (p.tentatives?.[i] || 0) + 1
    const d = dureeChrono(defi)
    return ecrire({
      phase: 'question', t, [`tentatives.${i}`]: t,
      chrono: { v: Date.now(), enCours: !p.pause, resteMs: d, dureeMs: d },
    })
  }

  async function reveler() {
    if (!defi || p.phase !== 'question') return
    const toutes = await lireReponses(code, i, p.t)
    const actifs = new Set(joueurs.map((j) => j.uid))
    const liste = toutes.filter((r) => actifs.has(r.uid))
    const { gains, detail } = calculer(defi, liste)
    const rep = Object.fromEntries(liste.map((r) => [r.uid, { ms: r.ms ?? null, choix: r.choix ?? null, nombre: r.nombre ?? null, valeur: r.valeur ?? null }]))
    return ecrire({ phase: 'revelation', chrono: arret(), [`resultats.${i}`]: { gains, detail, rep } })
  }

  async function nouvelleManche() {
    const manche = (p.manche || 0) + 1
    const { defis: nouveaux, utilises } = construireManche(banque, p.utilises || [], manche)
    return ecrire({ statut: 'jeu', phase: 'intro', manche, i: defis.length, defis: [...defis, ...nouveaux], utilises, chrono: arret() })
  }

  function suivant() {
    if (!p) return
    const ph = p.phase
    if (p.statut === 'lobby' || ph === 'lobby') return defis.length ? intro(0) : nouvelleManche()
    if (ph === 'intro') return lancer()
    if (ph === 'question') return reveler()
    if (ph === 'revelation') return defi?.numero === 10 ? ecrire({ phase: 'bilan', chrono: arret() }) : intro(i + 1)
    if (ph === 'bilan') return i + 1 < defis.length ? intro(i + 1, { manche: defis[i + 1].manche }) : nouvelleManche()
  }

  function precedent() {
    if (!p) return
    const ph = p.phase
    if (ph === 'fin') return ecrire({ statut: 'jeu', phase: defi?.numero === 10 ? 'bilan' : 'revelation' })
    if (ph === 'bilan') return ecrire({ phase: 'revelation' })
    // Revenir sur la question : on efface son résultat, elle sera rejouée à neuf
    if (ph === 'revelation') return intro(i, { [`resultats.${i}`]: supprimer() })
    if (ph === 'question') return intro(i)
    if (ph === 'intro') {
      if (i <= 0) return ecrire({ statut: 'lobby', phase: 'lobby', chrono: arret() })
      const avant = defis[i - 1]
      return ecrire({ phase: avant.numero === 10 ? 'bilan' : 'revelation', i: i - 1, manche: avant.manche, chrono: arret() })
    }
  }

  function basculerPause() {
    if (!p) return
    const pause = !p.pause
    const patch = { pause }
    if (p.phase === 'question' && p.chrono) {
      patch.chrono = { ...p.chrono, v: Date.now(), enCours: !pause, resteMs: Math.max(0, reste) }
    }
    return ecrire(patch)
  }

  // Remplacer le défi annoncé par une autre question de la même catégorie (ou un autre mini-jeu)
  function remplacer() {
    if (!defi || p.phase !== 'intro') return
    const deja = new Set([...(p.utilises || []), ...defis.map((d) => d.id)])
    let nouveau
    if (defi.cat === 'jeu') {
      const k = MINI_JEUX.findIndex((m) => m.type === defi.type)
      nouveau = miniJeu(k + 1, defi.manche)
    } else {
      const pool = banque.filter((x) => x.cat === defi.cat && x.actif !== false && !deja.has(x.id))
      if (!pool.length) return
      nouveau = figer(pool[Math.floor(Math.random() * pool.length)])
    }
    if (!nouveau) return
    const liste = [...defis]
    liste[i] = { ...nouveau, manche: defi.manche, numero: defi.numero }
    return ecrire({ defis: liste, utilises: [...(p.utilises || []), nouveau.id] })
  }

  const terminer = () => ecrire({ statut: 'fin', phase: 'fin', pause: false, chrono: arret() })
  const rouvrir = () => ecrire({ statut: 'jeu', phase: 'bilan' })

  // ---- Automatismes ----
  // Annonce d'une question : lancement tout seul après quelques secondes (pas pour les mini-jeux)
  useEffect(() => {
    if (!p || p.phase !== 'intro' || p.pause || !defi || defi.cat === 'jeu') return
    const id = setTimeout(lancer, INTRO_MS)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p?.phase, p?.i, p?.pause, defi?.id])

  // Fin du chrono, ou tout le monde a répondu → réponse
  const fini = p?.phase === 'question' && !p.pause && reste <= 0
  const nbRep = new Set(reponses.filter((r) => (defi?.type === 'course' ? Number.isFinite(r.finiMs) : defi?.type === 'attrape' || defi?.type === 'tape' ? r.termine : true)).map((r) => r.uid)).size
  const tousOnt = p?.phase === 'question' && !p.pause && joueurs.length > 0 && nbRep >= joueurs.length
  useEffect(() => {
    if (!fini && !tousOnt) return
    const id = setTimeout(reveler, fini ? MARGE_MS : 900)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fini, tousOnt, p?.t, p?.i])

  return { suivant, precedent, basculerPause, remplacer, terminer, rouvrir, lancer, reveler, nbRep }
}
