import { describe, expect, it } from 'vitest'
import { facesVersLeHaut, nappePolygone, trianglesPolygone } from './maillage'
import { aire, lisser } from '../calculs/geometrie'

// Forme en L (creuse) et haricot lissé : les cas où une triangulation approximative déborde du contour.
const L = [{ x: 0, y: 0 }, { x: 6, y: 0 }, { x: 6, y: 2 }, { x: 2, y: 2 }, { x: 2, y: 6 }, { x: 0, y: 6 }]
const haricot = lisser([{ x: 0, y: 0 }, { x: 3, y: -0.5 }, { x: 5, y: 1 }, { x: 4, y: 3 }, { x: 2.5, y: 1.8 }, { x: 0.5, y: 3 }])

function surfacePlan(tab: ArrayLike<number>) {
  let s = 0
  for (let t = 0; t < tab.length; t += 9) s += Math.abs((tab[t + 3] - tab[t]) * (tab[t + 8] - tab[t + 2]) - (tab[t + 6] - tab[t]) * (tab[t + 5] - tab[t + 2])) / 2
  return s
}

describe('maillage 3D des surfaces', () => {
  it('suit exactement le contour, même creux', () => {
    for (const c of [L, haricot]) {
      const g = nappePolygone(c, () => 0)
      expect(surfacePlan(g.attributes.position.array)).toBeCloseTo(aire(c), 6)
    }
  })
  it('oriente toutes les faces vers le ciel, quel que soit le sens du tracé', () => {
    for (const c of [L, [...L].reverse(), haricot]) {
      const g = nappePolygone(c, (p) => p.x * 0.1)
      g.computeVertexNormals()
      const n = g.attributes.normal.array
      for (let i = 1; i < n.length; i += 3) expect(n[i]).toBeGreaterThan(0)
    }
  })
  it('redresse un triangle tourné vers le bas', () => {
    // (0,0,0) → (1,0,0) → (0,0,1) : face tournée vers le bas, ses deux derniers sommets sont échangés
    expect(facesVersLeHaut([0, 0, 0, 1, 0, 0, 0, 0, 1])).toEqual([0, 0, 0, 0, 0, 1, 1, 0, 0])
    // déjà tournée vers le haut : inchangée
    expect(facesVersLeHaut([0, 0, 0, 0, 0, 1, 1, 0, 0])).toEqual([0, 0, 0, 0, 0, 1, 1, 0, 0])
  })
  it('découpe les grands triangles pour épouser le relief', () => {
    const tri = trianglesPolygone(L, 0.6)
    for (const [a, b, c] of tri) for (const [u, v] of [[a, b], [b, c], [c, a]]) expect(Math.hypot(u.x - v.x, u.y - v.y)).toBeLessThanOrEqual(0.6 + 1e-9)
  })
})
