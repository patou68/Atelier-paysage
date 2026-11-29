import type { Objet, Vec2 } from '../modele/types'

export const dist = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y)
export const rad = (d: number) => (d * Math.PI) / 180
export const arrondi = (n: number, pas: number) => (pas > 0 ? Math.round(Math.round(n / pas) * pas * 10000) / 10000 : n)
export const fmt = (n: number, d = 2) => n.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d })
/** Cote au format des plans : +0,35 ou −0,20 */
export const cote = (z: number) => `${z < -0.004 ? '−' : '+'}${Math.abs(z).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
export const euro = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'
export const uid = () => Math.random().toString(36).slice(2, 10)

export function aire(p: Vec2[]) {
  let s = 0
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a.x * b.y - b.x * a.y }
  return Math.abs(s) / 2
}
export function longueur(p: Vec2[], ferme = false) {
  let s = 0
  for (let i = 0; i < p.length - 1; i++) s += dist(p[i], p[i + 1])
  if (ferme && p.length > 2) s += dist(p[p.length - 1], p[0])
  return s
}
export function dansPolygone(pt: Vec2, poly: Vec2[]) {
  let dedans = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j]
    if (a.y > pt.y !== b.y > pt.y && pt.x < ((b.x - a.x) * (pt.y - a.y)) / (b.y - a.y) + a.x) dedans = !dedans
  }
  return dedans
}
export function distSegment(p: Vec2, a: Vec2, b: Vec2) {
  const dx = b.x - a.x, dy = b.y - a.y
  const l2 = dx * dx + dy * dy
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2))
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}
export function distPolyligne(p: Vec2, pts: Vec2[], ferme = false) {
  let d = Infinity
  const n = ferme ? pts.length : pts.length - 1
  for (let i = 0; i < n; i++) d = Math.min(d, distSegment(p, pts[i], pts[(i + 1) % pts.length]))
  return d
}
/** Coins d'un objet rectangulaire, dans le repère du plan. */
export function coins(o: Pick<Objet, 'x' | 'y' | 'largeur' | 'profondeur' | 'rotation'>): Vec2[] {
  const c = Math.cos(rad(o.rotation)), s = Math.sin(rad(o.rotation))
  const hw = o.largeur / 2, hd = o.profondeur / 2
  return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([x, y]) => ({ x: o.x + x * c - y * s, y: o.y + x * s + y * c }))
}
/** Coordonnées locales d'un point dans le repère d'un rectangle. */
export function local(o: Pick<Objet, 'x' | 'y' | 'rotation'>, p: Vec2): Vec2 {
  const c = Math.cos(rad(-o.rotation)), s = Math.sin(rad(-o.rotation))
  const dx = p.x - o.x, dy = p.y - o.y
  return { x: dx * c - dy * s, y: dx * s + dy * c }
}
export function distRect(p: Vec2, o: Objet) {
  const q = contour(o)
  return dansPolygone(p, q) ? 0 : distPolyligne(p, q, true)
}
export function boite(pts: Vec2[]) {
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y)
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys)
  return { minX, maxX, minY, maxY, l: maxX - minX, h: maxY - minY, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2 }
}
const cacheContours = new WeakMap<Vec2[], { lisse: boolean; c: Vec2[] }>()

/**
 * Courbe fermée lissée passant par les sommets (spline de Catmull-Rom centripète), échantillonnée en polyligne.
 * La variante centripète évite boucles et dépassements quand deux sommets sont proches.
 */
export function lisser(pts: Vec2[], pas = 10): Vec2[] {
  const n = pts.length
  if (n < 3) return pts
  const res: Vec2[] = []
  const t = (a: Vec2, b: Vec2) => Math.max(1e-6, Math.sqrt(Math.hypot(b.x - a.x, b.y - a.y)))
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n]
    const t1 = t(p0, p1), t2 = t1 + t(p1, p2), t3 = t2 + t(p2, p3)
    for (let k = 0; k < pas; k++) {
      const u = t1 + ((t2 - t1) * k) / pas
      const m = (a: Vec2, b: Vec2, ta: number, tb: number) => ({ x: ((tb - u) * a.x + (u - ta) * b.x) / (tb - ta), y: ((tb - u) * a.y + (u - ta) * b.y) / (tb - ta) })
      const a1 = m(p0, p1, 0, t1), a2 = m(p1, p2, t1, t2), a3 = m(p2, p3, t2, t3)
      const b1 = m(a1, a2, 0, t2), b2 = m(a2, a3, t1, t3)
      res.push(m(b1, b2, t1, t2))
    }
  }
  return res
}

/** Contour d'une surface : coins d'un rectangle, ou sommets d'une forme libre (lissés si bords arrondis). */
export function contour(o: Objet): Vec2[] {
  if (o.forme === 'rect') return coins(o)
  if (o.forme !== 'poly') return o.points
  const c = cacheContours.get(o.points)
  if (c && c.lisse === !!o.lisse) return c.c
  const r = o.lisse ? lisser(o.points) : o.points
  cacheContours.set(o.points, { lisse: !!o.lisse, c: r })
  return r
}

/** Aire signée : positive si les sommets tournent dans le sens trigonométrique du repère (x, y). */
export function aireSignee(p: Vec2[]) {
  let s = 0
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a.x * b.y - b.x * a.y }
  return s / 2
}

/** Contour décalé vers l'intérieur de `d` mètres (margelle d'un bassin, bordure). Décalage limité dans les angles aigus. */
export function decalerInterieur(c: Vec2[], d: number): Vec2[] {
  const sens = aireSignee(c) > 0 ? 1 : -1
  const n = c.length
  return c.map((p, i) => {
    const a = c[(i - 1 + n) % n], b = c[(i + 1) % n]
    const n1 = normale(a, p, sens), n2 = normale(p, b, sens)
    let bx = n1.x + n2.x, by = n1.y + n2.y
    const lb = Math.hypot(bx, by)
    if (lb < 1e-9) return { x: p.x + n1.x * d, y: p.y + n1.y * d }
    bx /= lb; by /= lb
    const cos = Math.max(0.5, bx * n1.x + by * n1.y)
    return { x: p.x + (bx * d) / cos, y: p.y + (by * d) / cos }
  })
}
function normale(a: Vec2, b: Vec2, sens: number): Vec2 {
  const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1
  // normale tournée vers l'intérieur du contour
  return { x: (-dy / l) * sens, y: (dx / l) * sens }
}

export const estSurface = (o: Objet) => o.forme === 'rect' || o.forme === 'poly'
export const centreDe = (pts: Vec2[]): Vec2 => ({ x: pts.reduce((s, p) => s + p.x, 0) / pts.length, y: pts.reduce((s, p) => s + p.y, 0) / pts.length })

/** Emprise approximative d'un objet (pour l'alignement et le cadrage). */
export function emprise(o: Objet): Vec2[] {
  if (o.forme === 'rect' || o.forme === 'poly') return contour(o)
  if (o.forme === 'point') return [{ x: o.x, y: o.y }]
  return o.points
}
/** Niveau du sol porteur en un point : cote des plateformes et talus qui le recouvrent, sinon terrain naturel (`terrain`). */
export function niveauSol(p: Vec2, objets: Objet[], terrain: (p: Vec2) => number = () => 0): number {
  let z = -Infinity
  for (const o of objets) {
    if (o.genre !== 'ouvrage' || !estSurface(o) || o.statut === 'a_supprimer') continue
    if (o.ref !== 'plateforme' && o.ref !== 'talus' && !(o.altitude > 0)) continue
    if (!dansPolygone(p, contour(o))) continue
    if (o.ref === 'talus') {
      const t = local(o, p).x / o.largeur + 0.5
      z = Math.max(z, o.altitude + ((o.altitudeFin ?? 0) - o.altitude) * t)
    } else z = Math.max(z, o.altitude)
  }
  return z === -Infinity ? terrain(p) : z
}
export function melange(a: string, b: string, t: number) {
  const h = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16))
  if (!/^#[0-9a-f]{6}$/i.test(a) || !/^#[0-9a-f]{6}$/i.test(b)) return a
  const [x, y] = [h(a), h(b)]
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')
}
