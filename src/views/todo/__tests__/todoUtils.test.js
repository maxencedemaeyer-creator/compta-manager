import { describe, it, expect } from 'vitest'
import { joursRestants, etiquetteEcheance, texteFenetre, etatFenetre, trierAFaire, correspond, aujourdhui } from '../todoUtils.js'

const REF = '2026-11-29'

describe('todoUtils', () => {
  it('aujourdhui au format ISO', () => {
    expect(aujourdhui(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
  it('joursRestants', () => {
    expect(joursRestants('2026-11-30', REF)).toBe(1)
    expect(joursRestants('2026-11-28', REF)).toBe(-1)
    expect(joursRestants('', REF)).toBeNull()
  })
  it('étiquette d’échéance', () => {
    expect(etiquetteEcheance('2026-11-29', REF).ton).toBe('aujourdhui')
    expect(etiquetteEcheance('2026-11-20', REF).ton).toBe('retard')
    expect(etiquetteEcheance('2026-12-02', REF).texte).toBe('Dans 3 jours')
    expect(etiquetteEcheance('', REF)).toBeNull()
  })
  it('fenêtre de rendez-vous', () => {
    expect(texteFenetre('2026-12-01', '2026-12-10', REF)).toMatch(/^entre le .* et le /)
    expect(texteFenetre('2026-12-01', '2026-12-01', REF)).toMatch(/^le /)
    expect(etatFenetre('2026-12-05', '2026-12-10', REF)).toBe('avant')
    expect(etatFenetre('2026-11-25', '2026-12-10', REF)).toBe('ouverte')
    expect(etatFenetre('2026-11-25', '2026-12-01', REF)).toBe('derniers-jours')
    expect(etatFenetre('2026-11-01', '2026-11-10', REF)).toBe('passee')
  })
  it('tri et filtre', () => {
    const l = trierAFaire([{ id: 'a' }, { id: 'b', echeance: '2026-12-02' }, { id: 'c', echeance: '2026-12-01' }])
    expect(l.map((t) => t.id)).toEqual(['c', 'b', 'a'])
    expect(correspond({ qui: 'julie' }, 'maxence')).toBe(false)
    expect(correspond({ qui: 'les-deux' }, 'maxence')).toBe(true)
    expect(correspond({ qui: 'maxence' }, 'les-deux')).toBe(false)
  })
})
