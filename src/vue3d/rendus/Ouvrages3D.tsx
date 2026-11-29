import { useMemo, type ReactNode } from 'react'
import * as THREE from 'three'
import type { ModeleOuvrage, Objet, Vec2 } from '../../modele/types'
import Delaunator from 'delaunator'
import { boite, coins, contour, dansPolygone, dist, distPolyligne, rad } from '../../calculs/geometrie'

/** Propriétés communes à tous les rendus d'ouvrage. Pour passer à des modèles réalistes, remplacer le composant correspondant dans RENDUS. */
export interface PropsRendu {
  o: Objet; m: ModeleOuvrage; sol: number; selectionne: boolean; nuit: boolean; existant: boolean
  /** niveau du sol porteur en tout point du plan (terrain naturel, plateformes, talus) */
  alt: (p: Vec2) => number
}

/** Position dans le plan d'un point exprimé dans le repère d'un objet tourné. */
export function versPlan(o: Pick<Objet, 'x' | 'y' | 'rotation'>, lx: number, lz: number): Vec2 {
  const r = rad(o.rotation), c = Math.cos(r), sn = Math.sin(r)
  return { x: o.x + lx * c - lz * sn, y: o.y + lx * sn + lz * c }
}

/** Surface maillée qui épouse le relief : `f` donne la hauteur de chaque sommet dans le repère local. */
export function nappe(l: number, p: number, f: (lx: number, lz: number) => number, pas = 0.5) {
  const g = new THREE.PlaneGeometry(l, p, Math.max(1, Math.ceil(l / pas)), Math.max(1, Math.ceil(p / pas)))
  g.rotateX(-Math.PI / 2)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setY(i, f(pos.getX(i), pos.getZ(i)))
  g.computeVertexNormals()
  return g
}

/**
 * Surface d'un contour quelconque qui épouse le relief, en coordonnées du plan : points du contour et grille intérieure,
 * triangulés, seuls les triangles intérieurs étant gardés. `f` donne la hauteur en chaque point.
 */
export function nappePolygone(c: Vec2[], f: (p: Vec2) => number, pas = 0.5) {
  const b = boite(c)
  const pts: Vec2[] = [...c]
  for (let x = b.minX + pas / 2; x < b.maxX; x += pas) for (let y = b.minY + pas / 2; y < b.maxY; y += pas) {
    const p = { x, y }
    if (dansPolygone(p, c) && distPolyligne(p, c, true) > pas * 0.3) pts.push(p)
  }
  const d = Delaunator.from(pts, (p) => p.x, (p) => p.y)
  const tab: number[] = []
  for (let t = 0; t < d.triangles.length; t += 3) {
    const [i0, i1, i2] = [d.triangles[t], d.triangles[t + 1], d.triangles[t + 2]]
    if (!dansPolygone({ x: (pts[i0].x + pts[i1].x + pts[i2].x) / 3, y: (pts[i0].y + pts[i1].y + pts[i2].y) / 3 }, c)) continue
    for (const i of [i0, i2, i1]) tab.push(pts[i].x, f(pts[i]), pts[i].y)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(tab, 3))
  g.computeVertexNormals()
  return g
}

/** Volume vertical d'un contour quelconque, de la cote `bas` à la cote `haut`. */
export function prismePolygone(c: Vec2[], bas: number, haut: number) {
  const forme = new THREE.Shape(c.map((p) => new THREE.Vector2(p.x, -p.y)))
  const g = new THREE.ExtrudeGeometry(forme, { depth: Math.max(0.01, haut - bas), bevelEnabled: false })
  g.rotateX(-Math.PI / 2)
  g.translate(0, bas, 0)
  return g
}

/** Découpe une polyligne en tronçons d'au plus `max` mètres, pour suivre le relief en escalier. */
export function troncons(pts: Vec2[], max = 1.2): [Vec2, Vec2][] {
  const res: [Vec2, Vec2][] = []
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(dist(a, b) / max))
    for (let k = 0; k < n; k++) res.push([{ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n }, { x: a.x + ((b.x - a.x) * (k + 1)) / n, y: a.y + ((b.y - a.y) * (k + 1)) / n }])
  }
  return res
}

export function Mat({ couleur, selectionne, opacite = 1, existant = false }: { couleur: string; selectionne?: boolean; opacite?: number; existant?: boolean }) {
  return <meshStandardMaterial color={existant ? '#c9c6bf' : couleur} roughness={0.9} transparent={opacite < 1} opacity={opacite} emissive={selectionne ? '#1f7a5a' : '#000000'} emissiveIntensity={selectionne ? 0.45 : 0} />
}

function Boite({ taille, pos, children, ombre = true }: { taille: [number, number, number]; pos: [number, number, number]; children: ReactNode; ombre?: boolean }) {
  return <mesh position={pos} castShadow={ombre} receiveShadow><boxGeometry args={taille} />{children}</mesh>
}

const Place = ({ o, y = 0, children }: { o: Objet; y?: number; children: ReactNode }) => <group position={[o.x, y, o.y]} rotation={[0, -rad(o.rotation), 0]}>{children}</group>

/** Tronçons d'une polyligne posés sur le sol : milieu, longueur, angle et niveau du sol au milieu. */
function Segments({ pts, alt, max = 1.2, rendu }: { pts: Vec2[]; alt: (p: Vec2) => number; max?: number; rendu: (l: number, i: number) => ReactNode }) {
  return <>{troncons(pts, max).map(([a, b], i) => {
    const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    return <group key={i} position={[m.x, alt(m), m.y]} rotation={[0, -Math.atan2(b.y - a.y, b.x - a.x), 0]}>{rendu(dist(a, b), i)}</group>
  })}</>
}

function Dalle({ o, m, sol, selectionne, existant, alt }: PropsRendu) {
  const h = Math.max(o.hauteur || m.hauteur, 0.02)
  const plein = o.altitude > 0 || m.id === 'plateforme'
  // Revêtement posé sur le terrain : nappe qui épouse la pente (calculée avant tout retour, règle des hooks).
  const geo = useMemo(() => {
    if (o.forme === 'poly') {
      const c = contour(o)
      if (plein) return prismePolygone(c, Math.min(...c.map((q) => alt(q))) - 0.05, o.altitude + h)
      return nappePolygone(c, (p) => alt(p) + h)
    }
    return plein ? null : nappe(o.largeur, o.profondeur, (lx, lz) => alt(versPlan(o, lx, lz)) + h)
  }, [o, alt, h, plein])
  if (o.forme === 'poly' && geo) return <mesh geometry={geo} receiveShadow castShadow={plein || h > 0.04}><Mat couleur={m.couleur} selectionne={selectionne} existant={existant} /></mesh>
  if (plein || !geo) {
    // Ouvrage à niveau constant : bloc qui descend jusqu'au point le plus bas du terrain sous son emprise.
    const haut = sol + (m.id === 'plateforme' ? 0 : h)
    const bas = Math.min(...coins(o).map((q) => alt(q)), sol) - 0.05
    return <Place o={o}><Boite taille={[o.largeur, Math.max(0.02, haut - bas), o.profondeur]} pos={[0, (haut + bas) / 2, 0]}><Mat couleur={m.couleur} selectionne={selectionne} existant={existant} /></Boite></Place>
  }
  return <Place o={o}><mesh geometry={geo} receiveShadow castShadow={h > 0.04}><Mat couleur={m.couleur} selectionne={selectionne} existant={existant} /></mesh></Place>
}

function Mur({ o, m, selectionne, existant, alt }: PropsRendu) {
  const h = o.hauteur || m.hauteur
  const grillage = m.id === 'cloture-grillage'
  const ancrage = 0.3 // partie enterrée : évite les jours sous le mur quand le terrain est en pente
  return <Segments pts={o.points} alt={alt} max={m.rendu === 'cloture' ? 2.4 : 1.2} rendu={(l) => (
    <>
      <Boite taille={[l + 0.01, h + ancrage, Math.max(o.largeur || m.largeur, 0.03)]} pos={[0, (h - ancrage) / 2, 0]}><Mat couleur={m.couleur} selectionne={selectionne} existant={existant} opacite={grillage ? 0.45 : 1} /></Boite>
      {m.rendu === 'cloture' && <Boite taille={[0.09, h + 0.1 + ancrage, 0.09]} pos={[-l / 2, (h + 0.1 - ancrage) / 2, 0]}><Mat couleur={m.couleur} selectionne={selectionne} /></Boite>}
    </>
  )} />
}

function Pergola({ o, m, sol, selectionne, alt }: PropsRendu) {
  const h = o.hauteur || m.hauteur, l = o.largeur, p = o.profondeur
  const n = Math.max(3, Math.round(l / 0.5))
  const haut = sol + h
  return (
    <Place o={o}>
      {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz], i) => {
        const lx = sx * (l / 2 - 0.06), lz = sz * (p / 2 - 0.06), pied = alt(versPlan(o, lx, lz))
        return <Boite key={i} taille={[0.12, haut - pied, 0.12]} pos={[lx, (haut + pied) / 2, lz]}><Mat couleur={m.couleur} selectionne={selectionne} /></Boite>
      })}
      {[-1, 1].map((sz) => <Boite key={sz} taille={[l + 0.3, 0.16, 0.08]} pos={[0, haut, sz * (p / 2 - 0.06)]}><Mat couleur={m.couleur} selectionne={selectionne} /></Boite>)}
      {Array.from({ length: n }, (_, i) => <Boite key={i} taille={[0.06, 0.12, p + 0.4]} pos={[-l / 2 + (l * (i + 0.5)) / n, haut + 0.14, 0]}><Mat couleur={m.couleur} selectionne={selectionne} /></Boite>)}
    </Place>
  )
}

function Abri({ o, m, sol, selectionne, existant, alt }: PropsRendu) {
  const h = o.hauteur || m.hauteur
  const murs = h * 0.72
  // Sur un terrain en pente, le bâtiment repose sur son point bas : son soubassement apparaît côté aval.
  const bas = Math.min(sol, ...coins(o).map((q) => alt(q)))
  const base = Math.max(sol, ...coins(o).map((q) => alt(q)))
  return (
    <Place o={o} y={0}>
      <Boite taille={[o.largeur, base - bas + murs, o.profondeur]} pos={[0, (bas + base + murs) / 2, 0]}><Mat couleur={m.couleur} selectionne={selectionne} existant={existant} /></Boite>
      <mesh position={[0, base + murs + (h - murs) / 2, 0]} rotation={[0, Math.PI / 4, 0]} scale={[o.largeur * 1.06, 1, o.profondeur * 1.06]} castShadow>
        <coneGeometry args={[Math.SQRT1_2, h - murs, 4]} />
        <Mat couleur={existant ? '#8a6a5a' : '#6a5444'} selectionne={selectionne} />
      </mesh>
    </Place>
  )
}

function Bassin({ o, m, sol, selectionne }: PropsRendu) {
  return (
    <Place o={o} y={sol}>
      <Boite taille={[o.largeur, 0.1, o.profondeur]} pos={[0, 0.05, 0]} ombre={false}><Mat couleur="#a8a296" selectionne={selectionne} /></Boite>
      <mesh position={[0, 0.085, 0]}><boxGeometry args={[Math.max(0.1, o.largeur - 0.3), 0.06, Math.max(0.1, o.profondeur - 0.3)]} /><meshStandardMaterial color={m.couleur} roughness={0.15} metalness={0.2} /></mesh>
    </Place>
  )
}

function Bac({ o, m, sol, selectionne }: PropsRendu) {
  const h = o.hauteur || m.hauteur
  return (
    <Place o={o} y={sol}>
      <Boite taille={[o.largeur, h, o.profondeur]} pos={[0, h / 2, 0]}><Mat couleur={m.couleur} selectionne={selectionne} /></Boite>
      <Boite taille={[o.largeur - 0.1, 0.02, o.profondeur - 0.1]} pos={[0, h, 0]} ombre={false}><Mat couleur="#4a3a2c" /></Boite>
    </Place>
  )
}

function Cylindre({ o, m, sol, selectionne }: PropsRendu) {
  const h = o.hauteur || m.hauteur
  return <mesh position={[o.x, sol + h / 2, o.y]} castShadow><cylinderGeometry args={[Math.min(o.largeur, o.profondeur) / 2, Math.min(o.largeur, o.profondeur) / 2, h, 20]} /><Mat couleur={m.couleur} selectionne={selectionne} /></mesh>
}

function Talus({ o, m, selectionne, alt }: PropsRendu) {
  const geo = useMemo(() => {
    const l = o.largeur / 2, p = o.profondeur / 2, a = o.altitude, b = o.altitudeFin ?? 0
    const sol = (lx: number, lz: number) => alt(versPlan(o, lx, lz)) - 0.05
    const v = [[-l, sol(-l, -p), -p], [l, sol(l, -p), -p], [l, sol(l, p), p], [-l, sol(-l, p), p], [-l, a, -p], [l, b, -p], [l, b, p], [-l, a, p]]
    const faces = [[4, 7, 6], [4, 6, 5], [0, 4, 5], [0, 5, 1], [3, 2, 6], [3, 6, 7], [0, 3, 7], [0, 7, 4], [1, 5, 6], [1, 6, 2]]
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(faces.flat().flatMap((i) => v[i]), 3))
    g.computeVertexNormals()
    return g
  }, [o, alt])
  return <Place o={o}><mesh geometry={geo} castShadow receiveShadow><meshStandardMaterial color={m.couleur} roughness={1} side={THREE.DoubleSide} emissive={selectionne ? '#1f7a5a' : '#000'} emissiveIntensity={selectionne ? 0.45 : 0} /></mesh></Place>
}

function Tuyau({ o, m, selectionne, alt }: PropsRendu) {
  return <Segments pts={o.points} alt={alt} rendu={(l) => <Boite taille={[l + 0.02, 0.03, 0.07]} pos={[0, 0.03, 0]} ombre={false}><Mat couleur={m.couleur} selectionne={selectionne} opacite={0.85} /></Boite>} />
}

function Asperseur({ o, m, sol, selectionne }: PropsRendu) {
  return (
    <group position={[o.x, sol, o.y]}>
      <mesh position={[0, 0.06, 0]}><cylinderGeometry args={[0.05, 0.06, 0.12, 10]} /><Mat couleur={m.couleur} selectionne={selectionne} /></mesh>
      {!!o.rayon && <mesh position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[o.rayon, 40]} /><meshBasicMaterial color="#3a8fc8" transparent opacity={0.13} depthWrite={false} /></mesh>}
    </group>
  )
}

function Luminaire({ o, m, sol, selectionne, nuit }: PropsRendu) {
  const h = Math.max(m.hauteur, 0.08)
  return (
    <group position={[o.x, sol, o.y]}>
      <mesh position={[0, h / 2, 0]} castShadow><cylinderGeometry args={[0.04, 0.05, h, 10]} /><Mat couleur="#3a3f3c" selectionne={selectionne} /></mesh>
      <mesh position={[0, h + 0.04, 0]}><sphereGeometry args={[0.07, 12, 8]} /><meshStandardMaterial color="#ffe9a8" emissive="#ffcf66" emissiveIntensity={nuit ? 2.5 : 0.3} /></mesh>
      {nuit && <pointLight position={[0, h + 0.25, 0]} color="#ffd98a" intensity={(o.rayon ?? 2.5) * 2.2} distance={(o.rayon ?? 2.5) * 2.4} decay={1.6} />}
    </group>
  )
}

/** Registre des rendus : un composant par type d'ouvrage du catalogue. */
export const RENDUS: Record<ModeleOuvrage['rendu'], (p: PropsRendu) => ReactNode> = {
  dalle: Dalle, massif: Dalle, mur: Mur, cloture: Mur, pergola: Pergola, abri: Abri, bassin: Bassin, bac: Bac, cylindre: Cylindre, talus: Talus, tuyau: Tuyau, asperseur: Asperseur, luminaire: Luminaire,
}
