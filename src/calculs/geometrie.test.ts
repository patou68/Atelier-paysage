import { describe, expect, it } from 'vitest'
import { aire, arrondi, coins, dansPolygone, distPolyligne, longueur, niveauSol } from './geometrie'
import type { Objet } from '../modele/types'

const rect = (p: Partial<Objet>): Objet => ({ id: 'r', genre: 'ouvrage', ref: 'plateforme', forme: 'rect', statut: 'projete', x: 0, y: 0, largeur: 4, profondeur: 2, rotation: 0, points: [], hauteur: 0, altitude: 0, ...p })

describe('géométrie', () => {
  it('calcule l’aire et le périmètre d’un polygone', () => {
    const t = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 5 }, { x: 0, y: 5 }]
    expect(aire(t)).toBe(50)
    expect(longueur(t, true)).toBe(30)
    expect(longueur(t)).toBe(25)
  })
  it('conserve l’aire d’un rectangle tourné', () => {
    expect(aire(coins(rect({ rotation: 37 })))).toBeCloseTo(8, 6)
  })
  it('teste l’appartenance à un polygone', () => {
    const t = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 0, y: 4 }]
    expect(dansPolygone({ x: 1, y: 1 }, t)).toBe(true)
    expect(dansPolygone({ x: 3, y: 3 }, t)).toBe(false)
  })
  it('mesure la distance à une limite', () => {
    const t = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }]
    expect(distPolyligne({ x: 3, y: 0.5 }, t, true)).toBeCloseTo(0.5)
  })
  it('arrondit au pas de grille sans erreur de flottant', () => {
    expect(arrondi(1.23, 0.1)).toBe(1.2)
    expect(arrondi(0.3 + 0.6, 0.1)).toBe(0.9)
  })
  it('donne le niveau d’une plateforme et d’un talus', () => {
    const objets = [rect({ altitude: 0.5 }), rect({ id: 't', ref: 'talus', x: 4, altitude: 0.5, altitudeFin: 0 })]
    expect(niveauSol({ x: 0, y: 0 }, objets)).toBe(0.5)
    // Talus de 4 m centré en x = 4 : de 0,50 m (x = 2) à 0 m (x = 6)
    expect(niveauSol({ x: 2.1, y: 0 }, objets)).toBeCloseTo(0.4875, 3)
    expect(niveauSol({ x: 4, y: 0 }, objets)).toBeCloseTo(0.25, 3)
    expect(niveauSol({ x: 5.9, y: 0 }, objets)).toBeCloseTo(0.0125, 3)
    expect(niveauSol({ x: 20, y: 0 }, objets)).toBe(0)
  })
})
