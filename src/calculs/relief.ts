import Delaunator from 'delaunator'
import type { Objet, PointCote, Sommet, Variante, Vec2 } from '../modele/types'
import { coins, dansPolygone, local } from './geometrie'

export interface Point3 { x: number; y: number; z: number }

/**
 * Modèle de terrain : triangulation de Delaunay des sommets du terrain et des points cotés,
 * puis interpolation linéaire dans chaque triangle (modèle « TIN », celui des relevés de géomètre).
 */
export interface Relief {
  /** vrai si tous les points sont à la même altitude */
  plat: boolean
  zMin: number
  zMax: number
  points: Point3[]
  triangles: [Point3, Point3, Point3][]
  altitude: (p: Vec2) => number
}

function construire(terrain: Sommet[], cotes: PointCote[]): Relief {
  const points: Point3[] = [...terrain.map((p) => ({ x: p.x, y: p.y, z: p.z ?? 0 })), ...cotes.map((p) => ({ x: p.x, y: p.y, z: p.z }))]
  const zs = points.map((p) => p.z)
  const zMin = zs.length ? Math.min(...zs) : 0, zMax = zs.length ? Math.max(...zs) : 0
  if (zMax - zMin < 1e-9) return { plat: true, zMin, zMax, points, triangles: [], altitude: () => zMin }

  // Points confondus : on ne garde que le premier, sinon la triangulation est instable.
  const uniques = points.filter((p, i) => points.findIndex((q) => Math.abs(q.x - p.x) < 1e-6 && Math.abs(q.y - p.y) < 1e-6) === i)
  const d = Delaunator.from(uniques, (p) => p.x, (p) => p.y)
  const triangles: [Point3, Point3, Point3][] = []
  for (let i = 0; i < d.triangles.length; i += 3) triangles.push([uniques[d.triangles[i]], uniques[d.triangles[i + 1]], uniques[d.triangles[i + 2]]])

  const altitude = (p: Vec2) => {
    for (const [a, b, c] of triangles) {
      const det = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y)
      if (Math.abs(det) < 1e-12) continue
      const l1 = ((b.y - c.y) * (p.x - c.x) + (c.x - b.x) * (p.y - c.y)) / det
      const l2 = ((c.y - a.y) * (p.x - c.x) + (a.x - c.x) * (p.y - c.y)) / det
      const l3 = 1 - l1 - l2
      if (l1 >= -1e-9 && l2 >= -1e-9 && l3 >= -1e-9) return l1 * a.z + l2 * b.z + l3 * c.z
    }
    // Hors de l'enveloppe des points (ou points alignés) : pondération par l'inverse du carré de la distance.
    let num = 0, den = 0
    for (const q of uniques) { const d2 = (q.x - p.x) ** 2 + (q.y - p.y) ** 2; if (d2 < 1e-12) return q.z; num += q.z / d2; den += 1 / d2 }
    return num / den
  }
  return { plat: false, zMin, zMax, points: uniques, triangles, altitude }
}

const cache = new WeakMap<object, { cotes: PointCote[]; r: Relief }>()
/** Relief d'une variante, mis en cache tant que le terrain et les points cotés ne changent pas. */
export function relief(v: Pick<Variante, 'terrain' | 'pointsCotes'>): Relief {
  const cotes = v.pointsCotes ?? []
  const c = cache.get(v.terrain)
  if (c && c.cotes === cotes) return c.r
  const r = construire(v.terrain, cotes)
  cache.set(v.terrain, { cotes, r })
  return r
}

/** Équidistance lisible selon le dénivelé : une dizaine de courbes au plus. */
export function equidistanceAuto(r: Relief) {
  const h = r.zMax - r.zMin
  return [0.1, 0.2, 0.25, 0.5, 1, 2, 5].find((e) => h / e <= 12) ?? 10
}

export interface Courbe { z: number; maitresse: boolean; segments: [number, number, number, number][] }

/** Courbes de niveau par interpolation dans chaque triangle, limitées à l'intérieur du terrain. */
export function courbesDeNiveau(r: Relief, pas: number, terrain: Vec2[]): Courbe[] {
  if (r.plat || pas <= 0) return []
  const res: Courbe[] = []
  const debut = Math.ceil((r.zMin + 1e-9) / pas) * pas
  for (let z = debut; z < r.zMax - 1e-9; z = Math.round((z + pas) * 1e6) / 1e6) {
    const segments: Courbe['segments'] = []
    for (const t of r.triangles) {
      const pts: Vec2[] = []
      for (let i = 0; i < 3; i++) {
        const a = t[i], b = t[(i + 1) % 3]
        if ((a.z - z) * (b.z - z) < 0 || (a.z === z && b.z !== z)) { const k = (z - a.z) / (b.z - a.z); pts.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }) }
      }
      if (pts.length >= 2 && dansPolygone({ x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 }, terrain)) segments.push([pts[0].x, pts[0].y, pts[1].x, pts[1].y])
    }
    const n = Math.round(z / pas)
    if (segments.length) res.push({ z, maitresse: n % 5 === 0, segments })
  }
  return res
}

/** Pente maximale (%) dans le terrain, pour information. */
export function penteMax(r: Relief) {
  let max = 0
  for (const [a, b, c] of r.triangles) {
    const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
    if (Math.abs(nz) > 1e-12) max = Math.max(max, Math.hypot(nx, ny) / Math.abs(nz))
  }
  return max * 100
}

/** Cote voulue en un point d'une plateforme (niveau constant) ou d'un talus (pente entre ses deux bords). */
export function coteProjet(o: Objet, p: Vec2) {
  if (o.ref === 'talus') { const t = local(o, p).x / o.largeur + 0.5; return o.altitude + ((o.altitudeFin ?? 0) - o.altitude) * t }
  return o.altitude
}

/**
 * Cubature d'un modelage (plateforme ou talus) par rapport au terrain naturel, par maillage de 10 cm à 50 cm :
 * remblai là où la cote voulue est au-dessus du terrain, déblai là où elle est en dessous.
 */
export function cubature(o: Objet, r: Relief) {
  const q = coins(o)
  const pas = Math.max(0.1, Math.min(0.5, Math.sqrt(o.largeur * o.profondeur) / 20))
  const nx = Math.max(1, Math.ceil(o.largeur / pas)), ny = Math.max(1, Math.ceil(o.profondeur / pas))
  const cellule = (o.largeur / nx) * (o.profondeur / ny)
  let remblai = 0, deblai = 0
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    // centre de cellule, exprimé dans le repère du plan à partir des coins
    const u = (i + 0.5) / nx, w = (j + 0.5) / ny
    const p = { x: q[0].x + (q[1].x - q[0].x) * u + (q[3].x - q[0].x) * w, y: q[0].y + (q[1].y - q[0].y) * u + (q[3].y - q[0].y) * w }
    const dz = coteProjet(o, p) - r.altitude(p)
    if (dz > 0) remblai += dz * cellule; else deblai -= dz * cellule
  }
  return { remblai, deblai }
}
