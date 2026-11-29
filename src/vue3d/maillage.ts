import * as THREE from 'three'
import type { Vec2 } from '../modele/types'
import { dist } from '../calculs/geometrie'

/** Range les sommets de chaque triangle pour que sa face visible regarde vers le ciel (sinon elle disparaît vue de dessus). */
export function facesVersLeHaut(tab: number[]) {
  for (let t = 0; t < tab.length; t += 9) {
    const ux = tab[t + 3] - tab[t], uz = tab[t + 5] - tab[t + 2], vx = tab[t + 6] - tab[t], vz = tab[t + 8] - tab[t + 2]
    // composante verticale du produit vectoriel (u × v).y = uz·vx − ux·vz
    if (uz * vx - ux * vz < 0) for (let k = 0; k < 3; k++) { const x = tab[t + 3 + k]; tab[t + 3 + k] = tab[t + 6 + k]; tab[t + 6 + k] = x }
  }
  return tab
}

/** Triangulation qui respecte exactement le contour (oreilles), puis découpe des grands triangles pour épouser le relief. */
export function trianglesPolygone(c: Vec2[], pas = 0.6): [Vec2, Vec2, Vec2][] {
  const tri = THREE.ShapeUtils.triangulateShape(c.map((p) => new THREE.Vector2(p.x, p.y)), [])
  const res: [Vec2, Vec2, Vec2][] = []
  const couper = (a: Vec2, b: Vec2, d: Vec2, n: number) => {
    const l = [dist(a, b), dist(b, d), dist(d, a)], m = Math.max(...l)
    if (m <= pas || n > 9) { res.push([a, b, d]); return }
    const mil = (u: Vec2, v: Vec2) => ({ x: (u.x + v.x) / 2, y: (u.y + v.y) / 2 })
    if (m === l[0]) { const q = mil(a, b); couper(a, q, d, n + 1); couper(q, b, d, n + 1) }
    else if (m === l[1]) { const q = mil(b, d); couper(a, b, q, n + 1); couper(a, q, d, n + 1) }
    else { const q = mil(d, a); couper(a, b, q, n + 1); couper(q, b, d, n + 1) }
  }
  for (const [i, j, k] of tri) couper(c[i], c[j], c[k], 0)
  return res
}

/** Surface d'un contour quelconque qui épouse le relief, en coordonnées du plan ; `f` donne la hauteur en chaque point. */
export function nappePolygone(c: Vec2[], f: (p: Vec2) => number, pas = 0.6) {
  const tab: number[] = []
  for (const t of trianglesPolygone(c, pas)) for (const p of t) tab.push(p.x, f(p), p.y)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(facesVersLeHaut(tab), 3))
  g.computeVertexNormals()
  return g
}
