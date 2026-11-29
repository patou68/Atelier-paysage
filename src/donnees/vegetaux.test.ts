import { describe, expect, it } from 'vitest'
import { csvVersVegetaux, vegetauxInitiaux, vegetauxVersCsv } from './vegetaux'

describe('base végétale', () => {
  const base = vegetauxInitiaux()
  it('contient des fiches complètes et uniques, marquées à vérifier', () => {
    expect(base.length).toBeGreaterThanOrEqual(150)
    expect(new Set(base.map((v) => v.id)).size).toBe(base.length)
    for (const v of base) {
      expect(v.hauteur).toBeGreaterThan(0)
      expect(v.conditionnements.length).toBeGreaterThan(0)
      expect(v.verifiee).toBe(false)
    }
  })
  it('survit à un aller-retour CSV sans perte', () => {
    const retour = csvVersVegetaux(vegetauxVersCsv(base))
    expect(retour).toEqual(base)
  })
  it('lit un CSV à séparateur virgule et à guillemets', () => {
    const csv = 'genre,espece,nomCommun,hauteur,biodiversite\nRosa,canina,Églantier,"2,5","Mellifère, baies"'
    const [v] = csvVersVegetaux(csv)
    expect(v.nomCommun).toBe('Églantier')
    expect(v.hauteur).toBe(2.5)
    expect(v.biodiversite).toBe('Mellifère, baies')
  })
})
