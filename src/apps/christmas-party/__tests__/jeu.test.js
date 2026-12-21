import { describe, expect, it } from 'vitest'
import { calculer, classer, construireManche, nombreDepuis, nouveauCode, pointsVitesse, totaux, trophees } from '../jeu.js'
import { CATEGORIES, QUESTIONS_DEPART, TRAME, TYPES, estJouable, figer, lireBanque } from '../questions.js'
import { objets } from '../minijeux.js'

describe('Christmas Party : points', () => {
  it('vitesse : 1000 tout de suite, 500 au bout du temps', () => {
    expect(pointsVitesse(0, 20)).toBe(1000)
    expect(pointsVitesse(20000, 20)).toBe(500)
  })

  it('qcm : seuls les bons marquent, une réponse par joueur', () => {
    const q = { type: 'qcm', choix: ['a', 'b', 'c', 'd'], bonne: 2, duree: 10 }
    const { gains, detail } = calculer(q, [{ uid: 'x', choix: 2, ms: 0 }, { uid: 'y', choix: 1, ms: 100 }, { uid: 'x', choix: 1, ms: 200 }])
    expect(gains).toEqual({ x: 1000, y: 0 })
    expect(detail.compte).toEqual([0, 1, 1, 0])
  })

  it('qui : la majorité marque, égalité = plusieurs élus', () => {
    const { gains, detail } = calculer({ type: 'qui' }, [{ uid: 'a', choix: 'b' }, { uid: 'b', choix: 'c' }, { uid: 'c', choix: 'b' }, { uid: 'd', choix: 'c' }])
    expect(detail.elus.sort()).toEqual(['b', 'c'])
    expect(Object.values(gains).every((g) => g === 500)).toBe(true)
  })

  it('estimation : le plus proche gagne, pile = bonus', () => {
    const { gains } = calculer({ type: 'estimation', reponse: 100 }, [{ uid: 'a', nombre: 90 }, { uid: 'b', nombre: 100 }, { uid: 'c', nombre: 150 }])
    expect(gains).toEqual({ b: 1500, a: 700, c: 500 })
  })

  it('course : arrivés au temps, puis distance', () => {
    const { gains } = calculer({ type: 'course' }, [{ uid: 'a', valeur: 30 }, { uid: 'b', valeur: 60, finiMs: 9000 }, { uid: 'c', valeur: 60, finiMs: 8000 }])
    expect(gains).toEqual({ c: 1000, b: 700, a: 500 })
  })

  it('réflexe : trop tôt = 0', () => {
    const { gains } = calculer({ type: 'reflexe' }, [{ uid: 'a', valeur: 300 }, { uid: 'b', rate: true }, { uid: 'c', valeur: 250 }])
    expect(gains).toEqual({ c: 1000, a: 700, b: 0 })
  })

  it('totaux et classement', () => {
    const t = totaux({ 0: { gains: { a: 10, b: 30 } }, 1: { gains: { a: 25 } } })
    expect(t).toEqual({ a: 35, b: 30 })
    expect(classer([{ uid: 'a' }, { uid: 'b' }], t).map((j) => j.uid)).toEqual(['a', 'b'])
  })
})

describe('Christmas Party : manches', () => {
  it('10 défis dans l’ordre de la trame, sans doublon', () => {
    const banque = lireBanque(null)
    const m1 = construireManche(banque, [], 1)
    expect(m1.defis.map((d) => d.cat)).toEqual(TRAME)
    const m2 = construireManche(banque, m1.utilises, 2)
    const ids = [...m1.defis, ...m2.defis].filter((d) => d.cat !== 'jeu').map((d) => d.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(m2.defis[4].type).not.toBe(m1.defis[4].type)
  })

  it('perso épuisé : repli sur une autre catégorie', () => {
    const banque = lireBanque({ liste: [], supprimees: QUESTIONS_DEPART.filter((x) => x.cat === 'perso').map((x) => x.id) })
    const { defis } = construireManche(banque, [], 1)
    expect(defis[2].cat).not.toBe('perso')
    expect(defis).toHaveLength(10)
  })

  it('mini-jeux toujours dans le même ordre (course en premier)', () => {
    const banque = lireBanque(null)
    const types = [1, 2, 3].flatMap((m) => construireManche(banque, [], m).defis.filter((d) => d.cat === 'jeu').map((d) => d.type))
    expect(types.slice(0, 4)).toEqual(['course', 'attrape', 'tape', 'reflexe'])
    expect(types[4]).toBe('course')
  })

  it('tirage au hasard, jamais deux fois le même thème d’actu dans une manche', () => {
    const banque = lireBanque(null)
    const premieres = new Set()
    for (let k = 0; k < 40; k++) {
      const { defis } = construireManche(banque, [], 1)
      premieres.add(defis[2].id)
      const themes = defis.map((d) => d.theme).filter(Boolean)
      expect(new Set(themes).size).toBe(themes.length)
    }
    expect(premieres.size).toBeGreaterThan(10) // les questions perso ne sortent plus dans l'ordre
  })

  it('historique : on préfère les questions jamais jouées', () => {
    const banque = lireBanque(null)
    const historique = banque.filter((x) => x.cat === 'culture').slice(5).map((x) => x.id)
    const { defis } = construireManche(banque, [], 1, Math.random, historique)
    expect(historique.includes(defis[0].id) || historique.includes(defis[1].id)).toBe(false)
  })

  it('la banque est grande', () => {
    const banque = lireBanque(null)
    expect(banque.filter((x) => x.cat === 'culture').length).toBeGreaterThan(180)
    expect(banque.filter((x) => x.cat === 'perso').length).toBeGreaterThan(70)
  })

  it('trophées', () => {
    const joueurs = [{ uid: 'a', nom: 'A' }, { uid: 'b', nom: 'B' }, { uid: 'c', nom: 'C' }]
    const defis = [{ type: 'qcm', manche: 1 }, { type: 'qui', manche: 1, texte: 'Qui ?' }]
    const res = { 0: { gains: { a: 900 }, detail: { justes: ['a'] }, rep: {} }, 1: { gains: { a: 500, b: 500 }, detail: { votes: { c: 2 }, elus: ['c'] } } }
    const t = trophees(defis, res, 1, joueurs)
    expect(t.trophees.find((x) => x.emoji === '⚡').uid).toBe('a')
    expect(t.trophees.find((x) => x.emoji === '👑').uid).toBe('c')
    expect(t.elus[0].uid).toBe('c')
  })
})

describe('Christmas Party : banque', () => {
  it('la banque de départ est jouable, ids uniques, actu sourcée', () => {
    const ids = new Set(QUESTIONS_DEPART.map((x) => x.id))
    expect(ids.size).toBe(QUESTIONS_DEPART.length)
    for (const x of QUESTIONS_DEPART) {
      expect(TYPES[x.type] && CATEGORIES[x.cat]).toBeTruthy()
      expect(estJouable(x)).toBe(true)
      if (x.cat === 'actu') expect(x.source?.url).toMatch(/^https:\/\//)
    }
  })

  it('figer retire les choix vides', () => {
    const x = figer({ type: 'qcm', texte: 'T', choix: ['a', '', 'c', ''], bonne: 2 }, { melangerChoix: false })
    const y = figer({ type: 'qcm', texte: 'T', choix: ['a', 'b', 'c', 'd'], bonne: 2 })
    expect(y.choix[y.bonne]).toBe('c')
    expect(x.choix).toEqual(['a', 'c'])
    expect(x.bonne).toBe(1)
  })

  it('divers', () => {
    expect(nouveauCode()).toMatch(/^[A-Z]{4}$/)
    expect(nombreDepuis('384 400')).toBe(384400)
    expect(nombreDepuis('3,5')).toBe(3.5)
    const o = objets(42, 30000)
    expect(o.length).toBeGreaterThan(30)
    expect(objets(42, 30000)).toEqual(o)
  })
})
