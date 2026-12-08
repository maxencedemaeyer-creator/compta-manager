import { describe, it, expect } from 'vitest'
import { geoArea, geoContains, geoPath } from 'd3-geo'
import donnees from '../../data/atlas-europe.json'
import {
  ADHESION,
  ADHESION_EURO,
  ADHESION_SCHENGEN,
  CANDIDATS_UE,
  ESPACE_SCHENGEN,
  MEMBRES_UE,
  MONTAGNES,
  PAYS,
  MERS,
  SOMMETS,
  SOMMET_DU_PAYS,
  TOUS_LES_SOMMETS,
  VOISINS,
  ZONE_EURO,
  ANNEES_EURO,
  ANNEES_ZONE_EURO,
  COULEUR_PAR_ANNEE_ZONE_EURO,
  COULEUR_PAR_ANNEE_EURO,
  construireVueEurope,
  zoneGeo,
  couleurDuPays,
  etatEuro,
  etatSchengen,
  fichePays,
  paysDe,
  paysGeo,
  placerEtiquettes,
  remplissage,
  sommetsAffiches,
} from '../atlasEurope.js'

const RAYON_TERRE_KM = 6371
const pays = paysGeo(donnees)
const geo = (id) => pays.find((c) => c.id === id)
const km2 = (g) => geoArea(g) * RAYON_TERRE_KM ** 2
const ids = (liste) => liste.map((p) => p.id).sort()

describe('ATLAS · Europe · statuts (situation au 27 novembre 2026)', () => {
  it('l’UE compte 27 États membres, dont la Belgique, sans le Royaume-Uni', () => {
    expect(MEMBRES_UE).toHaveLength(27)
    expect(paysDe('be').ue).toBe('membre')
    expect(paysDe('gb').ue).toBe('non')
    expect(Object.keys(ADHESION).sort()).toEqual(ids(MEMBRES_UE))
  })

  it('10 pays en attente : 9 candidats et le Kosovo (demande déposée)', () => {
    expect(ids(CANDIDATS_UE)).toEqual(['al', 'ba', 'ge', 'md', 'me', 'mk', 'rs', 'tr', 'ua', 'xk'])
  })

  it('l’Islande, la Norvège, la Suisse et l’Arménie ne sont ni membres ni candidats', () => {
    for (const id of ['is', 'no', 'ch', 'am', 'by', 'ru']) expect(paysDe(id).ue, id).toBe('non')
  })

  it('la zone euro compte 21 pays, tous dans l’UE, Bulgarie comprise (depuis 2026)', () => {
    expect(ZONE_EURO).toHaveLength(21)
    expect(ZONE_EURO.every((p) => p.ue === 'membre')).toBe(true)
    expect(Object.keys(ADHESION_EURO).sort()).toEqual(ids(ZONE_EURO))
    expect(ADHESION_EURO.bg).toBe(2026)
    for (const id of ['dk', 'se', 'pl', 'cz', 'hu', 'ro']) expect(paysDe(id).euro, id).toBe(false)
  })

  it('l’euro hors zone euro : Andorre, Monaco, Saint-Marin, Vatican, Monténégro, Kosovo', () => {
    const usage = PAYS.filter((p) => etatEuro(p) === 'usage').map((p) => p.id).sort()
    expect(usage).toEqual(['ad', 'mc', 'me', 'sm', 'va', 'xk'])
  })

  it('Schengen compte 29 pays : 25 de l’UE et l’Islande, le Liechtenstein, la Norvège, la Suisse', () => {
    expect(ESPACE_SCHENGEN).toHaveLength(29)
    expect(ids(ESPACE_SCHENGEN.filter((p) => p.ue !== 'membre'))).toEqual(['ch', 'is', 'li', 'no'])
    expect(Object.keys(ADHESION_SCHENGEN).sort()).toEqual(ids(ESPACE_SCHENGEN))
    // Les deux membres de l’UE restés dehors : Irlande (choix) et Chypre (en attente)
    expect(etatSchengen(paysDe('ie'))).toBe('derogation')
    expect(etatSchengen(paysDe('cy'))).toBe('attente')
    expect(etatSchengen(paysDe('bg'))).toBe('schengen-ue')
    expect(etatSchengen(paysDe('ro'))).toBe('schengen-ue')
  })

  it('chaque capitale est dans le cadre de l’Europe (longitude et latitude plausibles)', () => {
    for (const p of PAYS.filter((x) => x.cap)) {
      expect(p.cap[1], p.id).toBeGreaterThan(-30)
      expect(p.cap[1], p.id).toBeLessThan(60)
      expect(p.cap[2], p.id).toBeGreaterThan(30)
      expect(p.cap[2], p.id).toBeLessThan(70)
    }
    expect(paysDe('be').cap[0]).toBe('Bruxelles')
  })
})

describe('ATLAS · Europe · fiches et couleurs', () => {
  it('la fiche UE d’un membre donne l’année d’adhésion', () => {
    const f = fichePays('ue', 'be')
    expect(f.badge.texte).toBe('Membre')
    expect(f.lignes.join(' ')).toContain('1957')
  })

  it('la fiche UE de l’Islande rappelle le référendum de 2026', () => {
    expect(fichePays('ue', 'is').lignes.join(' ')).toContain('2026')
  })

  it('la fiche des capitales ne donne que la capitale ; la carte vierge, que le nom', () => {
    expect(fichePays('capitales', 'fr').lignes).toEqual(['Capitale : Paris'])
    expect(fichePays('vierge', 'fr').lignes).toEqual([])
  })

  it('deux pays voisins n’ont jamais la même couleur sur la carte « Pays »', () => {
    for (const [a, voisins] of Object.entries(VOISINS)) {
      for (const b of voisins) expect(couleurDuPays(a), `${a}/${b}`).not.toBe(couleurDuPays(b))
    }
  })

  it('la carte vierge a une seule couleur ; la Belgique est bleue dans l’UE et dans l’euro', () => {
    expect(new Set(pays.map((c) => remplissage('vierge', c.id))).size).toBe(1)
    expect(remplissage('ue', 'be')).toBe(remplissage('ue', 'fr'))
    expect(remplissage('ue', 'be')).not.toBe(remplissage('ue', 'pl'))
    expect(remplissage('ue', 'pl')).toBe(COULEUR_PAR_ANNEE_EURO[2004])
    expect(remplissage('euro', 'be')).not.toBe(remplissage('euro', 'dk'))
  })

  it('zone euro : un vert par année d’entrée dans l’euro, du plus foncé (1999) au plus clair (2026)', () => {
    expect(ANNEES_ZONE_EURO).toEqual([1999, 2001, 2007, 2008, 2009, 2011, 2014, 2015, 2023, 2026])
    expect(new Set(Object.values(COULEUR_PAR_ANNEE_ZONE_EURO)).size).toBe(ANNEES_ZONE_EURO.length)
    expect(remplissage('euro', 'be')).toBe(remplissage('euro', 'fr'))
    expect(remplissage('euro', 'be')).not.toBe(remplissage('euro', 'gr'))
    expect(remplissage('euro', 'bg')).toBe(COULEUR_PAR_ANNEE_ZONE_EURO[2026])
    const clair = (h) => parseInt(h.slice(1, 3), 16) + parseInt(h.slice(3, 5), 16) + parseInt(h.slice(5, 7), 16)
    const verts = ANNEES_ZONE_EURO.map((a) => clair(COULEUR_PAR_ANNEE_ZONE_EURO[a]))
    expect(verts).toEqual([...verts].sort((a, b) => a - b))
    // le vert domine : le canal vert est le plus fort
    for (const c of Object.values(COULEUR_PAR_ANNEE_ZONE_EURO)) expect(parseInt(c.slice(3, 5), 16)).toBeGreaterThanOrEqual(parseInt(c.slice(1, 3), 16))
  })

  it('zone euro : hachuré en voie d’adoption, bleu pour ceux qui gardent leur monnaie, gris hors UE', () => {
    expect(remplissage('euro', 'ro')).toContain('url(#hachure-euro)')
    for (const id of ['dk', 'se', 'pl', 'cz', 'hu']) expect(remplissage('euro', id), id).toBe('#2563eb')
    for (const id of ['gb', 'no', 'ch', 'ua', 'me', 'xk', 'mc']) expect(remplissage('euro', id), id).toBe('#cbd5e1')
    // mise en évidence d'une année : les autres s'estompent
    expect(remplissage('euro', 'be', { annees: [2001] })).not.toBe(remplissage('euro', 'be'))
    expect(remplissage('euro', 'gr', { annees: [2001] })).toBe(remplissage('euro', 'gr'))
  })

  it('vue géographique : seule la partie européenne de la Russie est en Europe', () => {
    const f = remplissage('limites', 'ru', { limites: 'geo' })
    expect(f.europe).not.toBe(f.asie)
    expect(remplissage('limites', 'cy', { limites: 'geo' })).toBe(remplissage('limites', 'ma', { limites: 'geo' }))
    expect(remplissage('limites', 'cy', { limites: 'pol' })).not.toBe(remplissage('limites', 'ma', { limites: 'pol' }))
  })
})

describe('ATLAS · Europe · contours', () => {
  it('chaque pays de la liste a un contour, sans doublon', () => {
    const presents = new Set(pays.map((c) => c.id))
    for (const p of PAYS) expect(presents.has(p.id), p.id).toBe(true)
    expect(new Set(PAYS.map((p) => p.id)).size).toBe(PAYS.length)
  })

  it('aucun contour ne « remplit » la sphère (mauvais sens de rotation des anneaux)', () => {
    for (const c of pays) expect(geoArea(c.geo), c.id).toBeLessThan(1)
  })

  it('les surfaces sont proches de la réalité (km²)', () => {
    const attendu = { be: 30689, is: 103000, cy: 9251, nl: 41500, ch: 41285, de: 357600, tr: 783562 }
    for (const [id, ref] of Object.entries(attendu)) {
      expect(km2(geo(id).geo), id).toBeGreaterThan(ref * 0.85)
      expect(km2(geo(id).geo), id).toBeLessThan(ref * 1.15)
    }
  })

  it('les pays à cheval sont coupés en deux parties qui se recollent', () => {
    for (const id of ['ru', 'kz', 'tr', 'az']) {
      const c = geo(id)
      expect(c.europe, id).toBeTruthy()
      expect(c.asie, id).toBeTruthy()
      expect(km2(c.europe) + km2(c.asie), id).toBeCloseTo(km2(c.geo), -2)
    }
    // Russie : environ 3,9 M km² en Europe (réalité : 3,95) ; Turquie : Thrace, ~24 000 km²
    expect(km2(geo('ru').europe)).toBeGreaterThan(3.6e6)
    expect(km2(geo('ru').europe)).toBeLessThan(4.3e6)
    expect(km2(geo('tr').europe)).toBeGreaterThan(18000)
    expect(km2(geo('tr').europe)).toBeLessThan(32000)
    expect(km2(geo('kz').europe)).toBeGreaterThan(0.1e6)
    expect(km2(geo('kz').europe)).toBeLessThan(0.3e6)
  })

  it('les micro-États ont un contour (Vatican, Monaco, Saint-Marin, Liechtenstein, Malte, Andorre)', () => {
    for (const id of ['va', 'mc', 'sm', 'li', 'mt', 'ad']) expect(geo(id), id).toBeTruthy()
  })
})

describe('ATLAS · Europe · pas de trou autour de l’Europe', () => {
  it('le Sahara, l’Arabie, le Golfe et l’Asie centrale sont dans les données (écrans hauts et larges)', () => {
    for (const id of ['ma', 'dz', 'ly', 'eg', 'mr', 'ml', 'ne', 'td', 'sd', 'sa', 'om', 'ae', 'qa', 'ye', 'ir', 'tm', 'uz', 'af', 'pk', 'cn', 'mn']) {
      expect(geo(id), id).toBeTruthy()
    }
  })
  it('l’Algérie et l’Arabie saoudite descendent bien sous 20° de latitude', () => {
    const basse = (g) => Math.min(...g.geo.coordinates.flat(2).map((c) => c[1]))
    expect(basse(geo('dz'))).toBeLessThan(20)
    expect(basse(geo('sa'))).toBeLessThan(17)
    expect(basse(geo('ml'))).toBeLessThan(11)
  })
})

describe('ATLAS · Europe · projection', () => {
  const vue = construireVueEurope()

  it('toutes les zones demandées sont dans le cadre : Islande, Maghreb, Chypre, Turquie, Caucase, Oural', () => {
    const points = {
      islandeOuest: [-24.3, 65.5],
      reykjavik: [-21.9, 64.15],
      capNord: [25.8, 71.1],
      tunis: [10.18, 36.81],
      rabat: [-6.84, 34.02],
      alger: [3.06, 36.75],
      nicosie: [33.38, 35.17],
      ankara: [32.86, 39.93],
      bakou: [49.87, 40.41],
      elbrouz: [42.445, 43.35],
      oural: [59.3, 65.0],
    }
    for (const [nom, [lon, lat]] of Object.entries(points)) expect(vue.place(lon, lat), nom).not.toBeNull()
  })

  it('projection équivalente : l’Islande garde sa vraie taille par rapport à l’Allemagne', () => {
    const aire = (id) => geoPath(vue.proj).area(geo(id).geo)
    const reel = km2(geo('is').geo) / km2(geo('de').geo)
    expect(aire('is') / aire('de')).toBeCloseTo(reel, 1)
  })

  it('la carte a une hauteur raisonnable pour un écran', () => {
    expect(vue.largeur).toBe(1000)
    expect(vue.hauteur).toBeGreaterThan(700)
    expect(vue.hauteur).toBeLessThan(1000)
  })
})

describe('ATLAS · Europe · montagnes', () => {
  it('le Mont Blanc (4 807 m) et l’Elbrouz (5 642 m) ont leur altitude', () => {
    expect(SOMMETS.find((s) => s.id === 'mont-blanc').alt).toBe(4807)
    expect(SOMMETS.find((s) => s.id === 'elbrouz').alt).toBe(5642)
    expect(SOMMETS.find((s) => s.id === 'aneto').alt).toBe(3404)
  })

  it('les 3 chaînes demandées et l’Oural sont tracés', () => {
    expect(MONTAGNES.map((m) => m.id)).toEqual(['pyrenees', 'alpes', 'caucase', 'oural'])
    expect(MONTAGNES.find((m) => m.id === 'oural').secondaire).toBe(true)
  })

  it('chaque massif est une tache (un contour fermé) qui couvre sa crête et ses sommets', () => {
    for (const m of MONTAGNES) {
      expect(m.zone.length, m.id).toBeGreaterThan(8)
      const g = zoneGeo(m.zone)
      // Bien orienté : la tache ne dépasse pas quelques millions de km²
      expect(km2(g), m.id).toBeLessThan(1.5e6)
      expect(km2(g), m.id).toBeGreaterThan(2e4)
      // La tache est centrée sur la chaîne : son centre est à moins de 4° de la crête (l'Oural, long et étroit, est dans la tache)
      const [lon, lat] = m.lab
      expect(Math.min(...m.trace.map(([x, y]) => Math.hypot(x - lon, y - lat))), `${m.id} : le nom est près de la crête`).toBeLessThan(4)
    }
    expect(geoContains(zoneGeo(MONTAGNES[1].zone), SOMMETS[0].lieu)).toBe(true)
    expect(geoContains(zoneGeo(MONTAGNES[2].zone), SOMMETS[1].lieu)).toBe(true)
    expect(geoContains(zoneGeo(MONTAGNES[0].zone), SOMMETS.find((s) => s.id === 'aneto').lieu)).toBe(true)
  })

  it('le Mont Blanc est sur la crête des Alpes, l’Elbrouz sur celle du Caucase', () => {
    const proche = (trace, [lon, lat]) => Math.min(...trace.map(([x, y]) => Math.hypot(x - lon, y - lat)))
    expect(proche(MONTAGNES.find((m) => m.id === 'alpes').trace, SOMMETS[0].lieu)).toBeLessThan(0.1)
    expect(proche(MONTAGNES.find((m) => m.id === 'caucase').trace, SOMMETS[1].lieu)).toBeLessThan(0.1)
  })
})

describe('ATLAS · Europe · points culminants', () => {
  const vue = construireVueEurope()
  const attendus = PAYS.filter((p) => p.zone !== 'hors' && !p.territoire && p.id !== 'kz')

  it('chaque pays d’Europe a son point culminant', () => {
    for (const p of attendus) expect(SOMMET_DU_PAYS[p.id], p.nom).toBeTruthy()
    expect(attendus).toHaveLength(50)
  })

  it('les sommets partagés n’existent qu’une fois : Mont Blanc (France, Italie), Elbrouz (Russie), Golem Korab (Albanie, Macédoine)', () => {
    expect(SOMMET_DU_PAYS.fr).toBe(SOMMET_DU_PAYS.it)
    expect(SOMMET_DU_PAYS.fr.id).toBe('mont-blanc')
    expect(SOMMET_DU_PAYS.ru.id).toBe('elbrouz')
    expect(SOMMET_DU_PAYS.al).toBe(SOMMET_DU_PAYS.mk)
    const ids = TOUS_LES_SOMMETS.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toHaveLength(50) // 4 sommets propres + 46 sommets de pays
  })

  it('« tous » + les cases individuelles : jamais deux fois le même sommet, et les quatre sommets propres y sont', () => {
    const tous = sommetsAffiches(['aneto', 'mont-blanc', 'elbrouz', 'narodnaia'], true)
    expect(tous).toHaveLength(TOUS_LES_SOMMETS.length)
    const ids = tous.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ['aneto', 'mont-blanc', 'elbrouz', 'narodnaia']) expect(ids).toContain(id)
    // « tous » seul affiche aussi les quatre ; les cases seules n'affichent que les cochés
    expect(sommetsAffiches([], true).map((s) => s.id)).toContain('aneto')
    expect(sommetsAffiches(['aneto'], false).map((s) => s.id)).toEqual(['aneto'])
    expect(sommetsAffiches([], false)).toEqual([])
  })

  it('altitudes connues et positions dans le cadre de la carte', () => {
    const alt = (id) => TOUS_LES_SOMMETS.find((s) => s.id === id).alt
    expect(alt('narodnaia')).toBe(1895)
    expect(alt('zugspitze')).toBe(2962)
    expect(alt('galdhopiggen')).toBe(2469)
    expect(alt('ben-nevis')).toBe(1345)
    for (const s of TOUS_LES_SOMMETS) expect(vue.place(...s.lieu), s.nom).toBeTruthy()
  })
})

describe('ATLAS · Europe · mers', () => {
  it('chaque mer a un identifiant unique', () => {
    const ids = MERS.map((m) => m.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.length).toBeGreaterThanOrEqual(11)
  })
})

describe('ATLAS · Europe · placement des noms', () => {
  const case1 = (x, y, w = 10, h = 4) => [{ x, y, w, h }]
  const chevauche = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2

  it('ne garde jamais deux noms qui se recouvrent, et le plus prioritaire passe d’abord', () => {
    const res = placerEtiquettes([
      { cle: 'b', ordre: 2, candidats: case1(5, 0) },
      { cle: 'a', ordre: 1, candidats: case1(0, 0) },
      { cle: 'c', ordre: 3, candidats: case1(40, 0) },
    ])
    expect(res.map((r) => r.cle).sort()).toEqual(['a', 'c'])
    for (const a of res) for (const b of res) if (a !== b) expect(chevauche(a, b)).toBe(false)
  })

  it('prend l’emplacement suivant quand le premier est occupé, et respecte les obstacles', () => {
    const res = placerEtiquettes(
      [{ cle: 'x', ordre: 0, candidats: [...case1(0, 0), ...case1(30, 0)] }],
      [{ x0: -3, y0: -3, x1: 3, y1: 3 }]
    )
    expect(res).toHaveLength(1)
    expect(res[0].x).toBe(30)
  })
})
