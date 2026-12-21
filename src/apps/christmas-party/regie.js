import { useEffect, useRef } from 'react'
import { lireHistorique, lireReponses, majPartie, noterHistorique, supprimer } from './acces.js'
import { calculer, choisirQuestion, construireManche, miniJeu } from './jeu.js'
import { MINI_JEUX, estJouable, figer } from './questions.js'
import { ATTENTES, DECOMPTE_MS, MARGE_MS } from './reglages.js'

// =============================================================
//  CHRISTMAS PARTY : la régie (seul appareil qui fait avancer la partie).
//  Étapes : lobby → [intro → question → revelation] × 10 → bilan → manche suivante … → fin
//  Mode automatique (par défaut) : chaque écran a un chrono d'attente (`chrono.attente`) ;
//  à zéro, la régie passe à la suite. Pause fige tout ; « Suivant » avance et relance l'automatique.
//  Tout est écrit dans le document de la partie : on peut quitter et reprendre au même endroit.
// =============================================================

export function dureeChrono(defi) {
  return (defi.duree || 20) * 1000 + (defi.cat === 'jeu' ? DECOMPTE_MS : 0)
}

export function attenteDe(phase, defi) {
  if (phase === 'intro') return defi?.cat === 'jeu' ? ATTENTES.introJeu : ATTENTES.introQuestion
  if (phase === 'revelation') return (defi?.cat === 'jeu' ? ATTENTES.revelationJeu : ATTENTES.revelation) + (defi?.info ? ATTENTES.info : 0)
  if (phase === 'bilan') return ATTENTES.bilan
  return 0
}

const arret = () => ({ v: Date.now(), enCours: false, resteMs: 0, dureeMs: 1 })

export function useRegie({ code, p, joueurs, banque, reponses, reste }) {
  const enCoursRef = useRef(false)
  const construction = useRef(false) // une seule manche construite à la fois (lecture de l'historique asynchrone)
  const defis = p?.defis || []
  const i = p?.i ?? -1
  const defi = defis[i]
  const auto = p?.auto !== false

  async function ecrire(patch) {
    if (enCoursRef.current) return
    enCoursRef.current = true
    try {
      await majPartie(code, patch)
    } finally {
      enCoursRef.current = false
    }
  }

  // Chrono d'attente d'un écran (avance automatique)
  const attente = (phase, d, pause = false) => {
    const ms = attenteDe(phase, d)
    return { v: Date.now(), enCours: auto && !pause, resteMs: ms, dureeMs: ms, attente: true }
  }
  // Aller à un écran ; `pause` reste celle demandée (false par défaut : « Suivant » relance l'automatique)
  const aller = (phase, k, extra = {}, pause = false) => ecrire({
    statut: 'jeu', phase, i: k, pause, manche: defis[k]?.manche ?? p.manche, chrono: attente(phase, defis[k], pause), ...extra,
  })

  function lancer() {
    if (!defi) return
    const t = (p.tentatives?.[i] || 0) + 1
    const d = dureeChrono(defi)
    return ecrire({
      phase: 'question', t, [`tentatives.${i}`]: t, pause: false,
      chrono: { v: Date.now(), enCours: true, resteMs: d, dureeMs: d },
    })
  }

  async function reveler() {
    if (!defi || p.phase !== 'question') return
    const toutes = await lireReponses(code, i, p.t)
    const actifs = new Set(joueurs.map((j) => j.uid))
    const liste = toutes.filter((r) => actifs.has(r.uid) && (!r.q || r.q === defi.id))
    const { gains, detail } = calculer(defi, liste)
    const rep = Object.fromEntries(liste.map((r) => [r.uid, { ms: r.ms ?? null, choix: r.choix ?? null, nombre: r.nombre ?? null, valeur: r.valeur ?? null }]))
    return ecrire({ phase: 'revelation', pause: false, chrono: attente('revelation', defi), [`resultats.${i}`]: { gains, detail, rep } })
  }

  async function nouvelleManche() {
    if (construction.current) return
    construction.current = true
    try {
      return await preparerManche()
    } finally {
      construction.current = false
    }
  }

  async function preparerManche() {
    const manche = (p.manche || 0) + 1
    const historique = await lireHistorique()
    const { defis: nouveaux, utilises } = construireManche(banque, p.utilises || [], manche, Math.random, historique)
    noterHistorique(nouveaux.filter((d) => d.cat !== 'jeu').map((d) => d.id))
    return ecrire({
      statut: 'jeu', phase: 'intro', manche, i: defis.length, defis: [...defis, ...nouveaux], utilises, pause: false,
      chrono: attente('intro', nouveaux[0]),
    })
  }

  function suivant() {
    if (!p) return
    const ph = p.phase
    if (p.statut === 'lobby' || ph === 'lobby') return defis.length ? aller('intro', 0) : nouvelleManche()
    if (ph === 'intro') return lancer()
    if (ph === 'question') return reveler()
    if (ph === 'revelation') return defi?.numero === 10 ? aller('bilan', i) : aller('intro', i + 1)
    if (ph === 'bilan') return i + 1 < defis.length ? aller('intro', i + 1) : nouvelleManche()
  }

  // Retour en arrière : on se met en pause (Play pour repartir)
  function precedent() {
    if (!p) return
    const ph = p.phase
    if (ph === 'fin') return aller(defi?.numero === 10 ? 'bilan' : 'revelation', i, {}, true)
    if (ph === 'bilan') return aller('revelation', i, {}, true)
    // Revenir sur la question : on efface son résultat, elle sera rejouée à neuf
    if (ph === 'revelation' || ph === 'question') return aller('intro', i, ph === 'revelation' ? { [`resultats.${i}`]: supprimer() } : {}, true)
    if (ph === 'intro') {
      if (i <= 0) return ecrire({ statut: 'lobby', phase: 'lobby', pause: false, chrono: arret() })
      return aller(defis[i - 1].numero === 10 ? 'bilan' : 'revelation', i - 1, {}, true)
    }
  }

  function basculerPause() {
    if (!p) return
    const pause = !p.pause
    const patch = { pause }
    if (p.chrono && p.phase !== 'lobby' && p.phase !== 'fin') {
      const court = p.chrono.attente
      patch.chrono = { ...p.chrono, v: Date.now(), enCours: !pause && (!court || auto), resteMs: Math.max(court && !pause ? 1500 : 0, reste) }
    }
    return ecrire(patch)
  }

  function basculerAuto() {
    if (!p) return
    const nouveau = !auto
    const patch = { auto: nouveau }
    if (p.chrono?.attente) patch.chrono = { ...p.chrono, v: Date.now(), enCours: nouveau && !p.pause, resteMs: Math.max(2500, reste) }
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
      const jouables = banque.filter((x) => x.actif !== false && estJouable(x) && !deja.has(x.id))
      const autres = defis.filter((d, k) => k !== i && d.manche === defi.manche)
      const x = choisirQuestion(jouables, defi.cat, { themes: new Set(autres.map((d) => d.theme).filter(Boolean)) })
      if (!x) return
      nouveau = figer(x)
      noterHistorique([x.id])
    }
    if (!nouveau) return
    const liste = [...defis]
    liste[i] = { ...nouveau, manche: defi.manche, numero: defi.numero }
    return ecrire({ defis: liste, utilises: [...(p.utilises || []), nouveau.id], chrono: { ...attente('intro', nouveau, p.pause) } })
  }

  const terminer = () => ecrire({ statut: 'fin', phase: 'fin', pause: false, chrono: arret() })
  const rouvrir = () => aller('bilan', i, {}, true)

  // ---- Automatismes ----
  // Écrans d'attente (annonce, réponse, bilan) : à zéro, on passe à la suite
  const attenteFinie = auto && !p?.pause && p?.chrono?.attente && p.chrono.enCours && reste <= 0 && ['intro', 'revelation', 'bilan'].includes(p?.phase)
  useEffect(() => {
    if (!attenteFinie) return
    const id = setTimeout(suivant, 150)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attenteFinie, p?.chrono?.v])

  // Question : fin du chrono, ou tout le monde a répondu (sauf « Qui de nous » : on attend les 10 s) → réponse
  const fini = p?.phase === 'question' && !p.pause && reste <= 0
  const nbRep = new Set(reponses.filter((r) => (!r.q || r.q === defi?.id) && (defi?.type === 'course' ? Number.isFinite(r.finiMs) : defi?.type === 'attrape' || defi?.type === 'tape' ? r.termine : true)).map((r) => r.uid)).size
  const tousOnt = p?.phase === 'question' && !p.pause && defi?.type !== 'qui' && joueurs.length > 0 && nbRep >= joueurs.length
  useEffect(() => {
    if (!fini && !tousOnt) return
    const id = setTimeout(reveler, fini ? MARGE_MS : 500)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fini, tousOnt, p?.t, p?.i])

  return { suivant, precedent, basculerPause, basculerAuto, remplacer, terminer, rouvrir, lancer, reveler, nbRep, auto }
}
