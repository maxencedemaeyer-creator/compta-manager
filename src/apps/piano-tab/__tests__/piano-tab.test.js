import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'

// Le moteur est écrit dans le fichier HTML unique : on l'en sort pour le tester
const html = readFileSync(new URL('../../../../public/piano-tab/piano-tab.html', import.meta.url), 'utf8')
const PT = new Function(`${/<script id="moteur">([\s\S]*?)<\/script>/.exec(html)[1]}; return PT`)()
const notes = (n) => PT.notesAccord(PT.lireAccord(n)).join(' ')
const types = (t) => PT.analyser(t).map((l) => l.type)
const noms = (s) => PT.feuille(s).accords.map((a) => a.nom)

describe('notes des accords', () => {
  it.each([
    ['Do', 'Do Mi Sol'], ['Lam', 'La Do Mi'], ['Sol7', 'Sol Si Ré Fa'], ['C', 'Do Mi Sol'], ['Am', 'La Do Mi'], ['G7', 'Sol Si Ré Fa'],
    ['Domaj7', 'Do Mi Sol Si'], ['CM7', 'Do Mi Sol Si'], ['Rém7', 'Ré Fa La Do'], ['Rem', 'Ré Fa La'], ['Dsus2', 'Ré Mi La'], ['Résus4', 'Ré Sol La'],
    ['Bdim', 'Si Ré Fa'], ['Caug', 'Do Mi Sol♯'], ['F#m', 'Fa♯ La Do♯'], ['Fa#m', 'Fa♯ La Do♯'], ['Sib', 'Si♭ Ré Fa'], ['Bb', 'Si♭ Ré Fa'], ['Mi♭', 'Mi♭ Sol Si♭'],
    ['Fadd9', 'Fa Sol La Do'], ['Faug', 'Fa La Do♯'], ['Do7', 'Do Mi Sol Si♭'], ['C/E', 'Do Mi Sol'], ['LAm', 'La Do Mi'], ['Cm', 'Do Mi♭ Sol'],
  ])('%s = %s', (a, b) => expect(notes(a)).toBe(b))
  it('refuse les mots', () => { for (const m of ['Dormir', 'Mimer', 'Ami', 'Bad', 'Face', 'Sim9x', 'Dodo', 'Elle', 'toString']) expect(PT.lireAccord(m)).toBeNull() })
})

describe('lecture du texte', () => {
  it('ne prend pas les paroles pour des accords', () => {
    for (const t of ['la la la la', 'La la la', 'La La La', 'La, la, la, la', 'si', 'mi la', 'Si la vie est belle', 'A la claire fontaine', 'Am I wrong', 'Do you love me', 'Sol y sombra', 'Pont du Nord', 'Fin du monde']) expect([t, types(t)[0]]).toEqual([t, 'paroles'])
  })
  it('reconnaît les lignes d’accords', () => {
    for (const t of ['Do Sol Lam Fa', 'C  G/B  Am7  F', '| C | G | Am | F | x2', 'DO   SOL   LAm', 'Do-Sol-Lam-Fa', 'La   Mi   Si', 'Am', '(Do) (Sol)', 'C / / G', 'lam fa do sol', 'La    La    La', 'C   Xb#9q   G   Am']) expect([t, types(t)[0]]).toEqual([t, 'accords'])
  })
  it('sections, tablatures et capo', () => {
    expect(types('Couplet 1\n[Refrain]\n[Verse 2]\nIntro : C G Am F\nRefrain x2\nPont :\n(Chorus)')).toEqual(Array(7).fill('section'))
    expect(PT.analyser('[Verse 2]')[0].titre).toBe('Couplet 2')
    expect(PT.analyser('Refrain x2')[0].titre).toBe('Refrain x2')
    expect(types('e|--0--2--|\nCapo 2\nTuning: E A D G B E')).toEqual(['ignore', 'ignore', 'ignore'])
    expect(PT.capoDuTexte('Capo : 3e case')).toBe(3)
  })
  it('accords entre crochets dans les paroles', () => {
    const f = PT.feuille({ texte: '[Do]Le soir [Sol]descend' })
    expect(f.blocs[0]).toMatchObject({ texte: 'Le soir descend', accords: [{ col: 0, nom: 'Do' }, { col: 8, nom: 'Sol' }] })
  })
  it('un type de ligne choisi à la main l’emporte', () => {
    expect(PT.analyser('La La La', { 'La La La': 'accords' })[0].type).toBe('accords')
    expect(PT.analyser('Do Sol', { 'Do Sol': 'paroles' })[0].type).toBe('paroles')
  })
})

describe('page Ultimate Guitar copiée en entier', () => {
  const page = (capo, titre) => `Tabs\nSearch\n${titre}\n11 views\nTranspose\nCapo: ${capo}\n\n[Verse 1]\n   F#m\nUne phrase\nN.C.   E\nUne autre\nX\n\nLast update: Nov 4, 2026\nRating\nPiano\nF#m\nC#m\nStrumming pattern\nA\nB`
  it('garde la chanson et trouve le titre', () => {
    const attendu = '[Verse 1]\n   F#m\nUne phrase\nN.C.   E\nUne autre'
    expect(PT.trierPage(page('No capo', 'Ma Chanson Chords \nby [Groupe](https://x.y)'))).toEqual({ titre: 'Ma Chanson - Groupe', texte: attendu })
    expect(PT.trierPage(page('2nd fret', 'Ma Chanson Chords by Groupe'))).toEqual({ titre: 'Ma Chanson - Groupe', texte: 'Capo: 2nd fret\n\n' + attendu })
  })
  it('ne touche pas à un texte normal', () => expect(PT.trierPage('Couplet\nDo Sol\nUne phrase')).toBeNull())
})

describe('capo et transposition', () => {
  it('capo 2 : Do devient Ré', () => expect(noms({ texte: 'Do Sol Lam Fa', capo: 2 })).toEqual(['Ré', 'La', 'Sim', 'Sol']))
  it('écrit bémols ou dièses selon la tonalité', () => {
    expect(noms({ texte: 'Do Sol Lam Fa', transposition: 3 })).toEqual(['Mi♭', 'Si♭', 'Dom', 'La♭'])
    expect(noms({ texte: 'Do Sol Lam Fa', transposition: 4 })).toEqual(['Mi', 'Si', 'Do♯m', 'La'])
  })
  it('capo et transposition s’annulent', () => expect(noms({ texte: 'Do/Mi F#m', capo: 3, transposition: -3 })).toEqual(['Do/Mi', 'Fa♯m']))
})

describe('version facile', () => {
  it('trois notes, sans basse, avec le moins de touches noires', () => {
    const f = PT.feuille({ texte: 'F#m C#m D Bm E C# Dmaj7 D/F#', facile: true })
    expect(f.decalage).toBe(3)
    expect(f.accords.map((a) => a.nom)).toEqual(['Lam', 'Mim', 'Fa', 'Rém', 'Sol', 'Mi'])
  })
  it('laisse une chanson déjà facile à sa hauteur', () => expect(PT.feuille({ texte: 'Do Sol7 Lam7 Fa', facile: true })).toMatchObject({ decalage: 0, accords: [{ nom: 'Do' }, { nom: 'Sol' }, { nom: 'Lam' }, { nom: 'Fa' }] }))
  it('se cumule avec le capo et la transposition', () => {
    expect(noms({ texte: 'Do Sol Lam Fa', capo: 2, facile: true })).toEqual(['Do', 'Sol', 'Lam', 'Fa'])
    expect(noms({ texte: 'Do Sol', facile: true, transposition: 2 })).toEqual(['Ré', 'La'])
  })
})

describe('mains', () => {
  it('retrouve la feuille d’exemple validée', () => {
    const a = PT.feuille({ texte: 'Do Sol Lam Fa' }).accords
    expect(a.map((x) => x.d)).toEqual([[60, 64, 67], [59, 62, 67], [60, 64, 69], [60, 65, 69]])
    expect(a.map((x) => x.g)).toEqual([[48, 52, 55], [47, 50, 55], [48, 52, 57], [48, 53, 57]])
    expect(a.map((x) => x.dd.join(''))).toEqual(['135', '125', '125', '135'])
    expect(a.map((x) => x.dg.join(''))).toEqual(['531', '531', '531', '521'])
  })
  it('tous les accords : complets, sans croisement, pas trop graves, basse en bas', () => {
    const R = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'], T = ['', 'm', '7', 'maj7', 'm7', 'sus2', 'sus4', 'dim', 'aug', '9', 'm7b5']
    for (const r of R) for (const t of T) for (const b of ['', ...R.map((x) => '/' + x)]) {
      const a = PT.feuille({ texte: r + t + b }).accords[0], pc = (l) => new Set(l.map((n) => n % 12))
      const nom = r + t + b, voulu = PT.lireAccord(nom), n = PT.notesAccord(voulu).length
      expect(pc(a.d).size, nom).toBe(n)
      expect(a.g.at(-1), nom).toBeLessThan(a.d[0])
      expect(a.g[0], nom).toBeGreaterThanOrEqual(40)
      if (!b) expect(a.g, nom).toEqual(a.d.map((x) => x - 12))
      if (voulu.basse) expect(PT.lireAccord(R[a.g[0] % 12]).r && a.g[0] % 12, nom).toBe(R.indexOf(b.slice(1)))
      for (const [l, d] of [[a.g, a.dg], [a.d, a.dd]]) { expect(d.length, nom).toBe(l.length); expect(new Set(d).size, nom).toBe(d.length) }
    }
  })
  it('position changée à la main', () => {
    const c = PT.feuille({ texte: 'Do' }).accords[0]
    expect(PT.bouger(c, 'g', 1)).toBeNull()                 // la main droite est juste à côté
    const d = PT.bouger(c, 'd', 1)
    const n = PT.feuille({ texte: 'Do', positions: { [c.cle]: { g: c.g[0], d } } }).accords[0]
    expect(n.d).toEqual([64, 67, 72]); expect(n.modifie).toBe(true)
  })
})
