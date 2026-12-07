import { describe, expect, it } from 'vitest'
import { estErreurDeVersion } from '../ErrorBoundary.jsx'

describe('estErreurDeVersion', () => {
  it('reconnaît un fichier de l’ancienne version devenu introuvable', () => {
    expect(estErreurDeVersion(new Error("'text/html' is not a valid JavaScript MIME type."))).toBe(true)
    expect(estErreurDeVersion(new Error('Failed to fetch dynamically imported module: https://x/assets/a.js'))).toBe(true)
    expect(estErreurDeVersion(new Error('Importing a module script failed.'))).toBe(true)
  })
  it('ne masque pas les vraies erreurs', () => {
    expect(estErreurDeVersion(new Error('Cannot read properties of undefined'))).toBe(false)
    expect(estErreurDeVersion(null)).toBe(false)
  })
})
