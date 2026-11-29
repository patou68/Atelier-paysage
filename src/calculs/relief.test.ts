import { describe, expect, it } from 'vitest'
import { courbesDeNiveau, cubature, equidistanceAuto, penteMax, relief } from './relief'
import { niveauSol } from './geometrie'
import type { Objet, Sommet } from '../modele/types'

const carre = (z: (x: number, y: number) => number): Sommet[] => [[0, 0], [10, 0], [10, 10], [0, 10]].map(([x, y]) => ({ x, y, z: z(x, y) }))
const plateforme = (p: Partial<Objet>): Objet => ({ id: 'p', genre: 'ouvrage', ref: 'plateforme', forme: 'rect', statut: 'projete', x: 5, y: 5, largeur: 4, profondeur: 4, rotation: 0, points: [], hauteur: 0, altitude: 0, ...p })

describe('relief', () => {
  it('reconnaît un terrain plat, y compris sans altitudes saisies', () => {
    const r = relief({ terrain: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }], pointsCotes: [] })
    expect(r.plat).toBe(true)
    expect(r.altitude({ x: 3, y: 3 })).toBe(0)
  })
  it('interpole exactement un plan incliné', () => {
    // pente de 5 % vers le sud (y croissant)
    const r = relief({ terrain: carre((_, y) => 1 - y * 0.05), pointsCotes: [] })
    expect(r.altitude({ x: 3, y: 4 })).toBeCloseTo(0.8, 9)
    expect(r.altitude({ x: 7.5, y: 10 })).toBeCloseTo(0.5, 9)
    expect(penteMax(r)).toBeCloseTo(5, 6)
  })
  it('tient compte d’un point coté intérieur', () => {
    const r = relief({ terrain: carre(() => 0), pointsCotes: [{ id: 'a', x: 5, y: 5, z: 2 }] })
    expect(r.altitude({ x: 5, y: 5 })).toBeCloseTo(2)
    expect(r.altitude({ x: 7.5, y: 5 })).toBeCloseTo(1)
    expect(r.altitude({ x: 0, y: 0 })).toBeCloseTo(0)
  })
  it('trace les courbes de niveau à l’équidistance demandée', () => {
    const r = relief({ terrain: carre((_, y) => y * 0.1), pointsCotes: [] })
    expect(equidistanceAuto(r)).toBe(0.1)
    const c = courbesDeNiveau(r, 0.25, carre(() => 0))
    expect(c.map((x) => x.z)).toEqual([0.25, 0.5, 0.75])
    // chaque courbe est une ligne horizontale de 10 m à y = z / 0,1
    for (const k of c) {
      const longueur = k.segments.reduce((s, [x1, y1, x2, y2]) => s + Math.hypot(x2 - x1, y2 - y1), 0)
      expect(longueur).toBeCloseTo(10, 6)
      for (const [, y1, , y2] of k.segments) { expect(y1).toBeCloseTo(k.z / 0.1, 6); expect(y2).toBeCloseTo(k.z / 0.1, 6) }
    }
  })
  it('calcule la cubature d’une plateforme sur terrain plat', () => {
    const r = relief({ terrain: carre(() => 0), pointsCotes: [] })
    const c = cubature(plateforme({ altitude: 0.5 }), r)
    expect(c.remblai).toBeCloseTo(8, 6) // 16 m² × 0,50 m
    expect(c.deblai).toBe(0)
  })
  it('sépare déblai et remblai d’une plateforme sur terrain en pente', () => {
    // terrain de 0 à 1 m d'est en ouest ; plateforme de 4 × 4 m centrée (terrain de 0,3 à 0,7 m) calée à 0,5 m
    const r = relief({ terrain: carre((x) => x * 0.1), pointsCotes: [] })
    const c = cubature(plateforme({ altitude: 0.5 }), r)
    expect(c.remblai).toBeCloseTo(0.8, 2) // moitié ouest : 8 m² × 0,10 m en moyenne
    expect(c.deblai).toBeCloseTo(0.8, 2)
  })
  it('place le sol sur le terrain naturel hors des plateformes', () => {
    const r = relief({ terrain: carre((x) => x * 0.1), pointsCotes: [] })
    const objets = [plateforme({ altitude: 0.5 })]
    expect(niveauSol({ x: 5, y: 5 }, objets, r.altitude)).toBe(0.5)
    expect(niveauSol({ x: 9, y: 5 }, objets, r.altitude)).toBeCloseTo(0.9)
  })
})
