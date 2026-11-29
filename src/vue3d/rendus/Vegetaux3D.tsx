import { useMemo } from 'react'
import type { Objet, Vec2, Vegetal } from '../../modele/types'
import { boite, contour, dansPolygone, dist, rad } from '../../calculs/geometrie'
import { nappe, nappePolygone, troncons, versPlan } from './Ouvrages3D'
import { aspect, facteurAge, quantite, type Age } from '../../calculs/vegetation'

interface Forme { veg: Vegetal; k: number; mois: number; selectionne?: boolean; simple?: boolean }

/** Volume simple d'un végétal selon son port : boule, cône, colonne, étalé, touffe ou nappe. Composant à remplacer par un modèle réaliste. */
export function VolumeVegetal({ veg, k, mois, selectionne, simple }: Forme) {
  const a = aspect(veg, mois)
  const grimpe = veg.categorie === 'grimpante'
  const H = Math.max(0.05, (grimpe ? Math.min(veg.hauteur, 3) : veg.hauteur) * k * a.reduit)
  const L = Math.max(0.08, (grimpe ? Math.min(veg.largeur, 1) : veg.largeur) * k * (a.reduit < 1 ? 0.6 : 1))
  const tronc = veg.categorie === 'arbre' || (veg.categorie === 'potagere' && veg.hauteur >= 3)
  const seg = simple ? 8 : 16
  const mat = <meshStandardMaterial color={a.couleur} roughness={1} transparent={a.nu} opacity={a.nu ? 0.28 : 1} depthWrite={!a.nu} emissive={selectionne ? '#1f7a5a' : '#000000'} emissiveIntensity={selectionne ? 0.5 : 0} />
  const ombre = !a.nu
  const t = tronc ? H * (veg.port === 'etale' ? 0.55 : veg.port === 'cone' ? 0.12 : veg.port === 'colonne' ? 0.2 : 0.35) : 0
  return (
    <group>
      {tronc && <mesh position={[0, (t + (H - t) * 0.3) / 2, 0]} castShadow><cylinderGeometry args={[Math.max(0.025, L * 0.025), Math.max(0.035, L * 0.04), t + (H - t) * 0.3, 8]} /><meshStandardMaterial color="#6a5240" roughness={1} /></mesh>}
      {veg.port === 'cone' && <mesh position={[0, t + (H - t) / 2, 0]} castShadow={ombre}><coneGeometry args={[L / 2, H - t, seg]} />{mat}</mesh>}
      {veg.port === 'nappe' && <mesh position={[0, H / 2, 0]} castShadow={ombre} receiveShadow><cylinderGeometry args={[L / 2, L / 2, H, seg]} />{mat}</mesh>}
      {veg.port === 'touffe' && <mesh scale={[L / 2, H, L / 2]} castShadow={ombre}><sphereGeometry args={[1, seg, Math.ceil(seg / 2), 0, Math.PI * 2, 0, Math.PI / 2]} />{mat}</mesh>}
      {veg.port === 'etale' && <mesh position={[0, tronc ? H * 0.8 : H / 2, 0]} scale={[L / 2, tronc ? H * 0.2 : H / 2, L / 2]} castShadow={ombre}><sphereGeometry args={[1, seg, Math.ceil(seg * 0.7)]} />{mat}</mesh>}
      {(veg.port === 'boule' || veg.port === 'colonne') && <mesh position={[0, t + (H - t) / 2, 0]} scale={[L / 2, (H - t) / 2, L / 2]} castShadow={ombre}><sphereGeometry args={[1, seg, Math.ceil(seg * 0.7)]} />{mat}</mesh>}
    </group>
  )
}

interface PropsVeg { o: Objet; veg: Vegetal; age: Age; mois: number; selectionne: boolean; sol: (p: Vec2) => number }

const hasard = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }

export function Vegetal3D({ o, veg, age, mois, selectionne, sol }: PropsVeg) {
  // Un sujet existant est représenté à sa taille adulte, quel que soit l'âge du projet.
  const k = o.statut === 'projete' ? facteurAge(veg, age) : 1
  const a = aspect(veg, mois)

  const semis = useMemo(() => {
    if (o.forme !== 'rect') return []
    const n = Math.min(quantite(o, veg), 400)
    const cols = Math.max(1, Math.ceil(Math.sqrt((n * o.largeur) / Math.max(o.profondeur, 0.01))))
    const rangs = Math.max(1, Math.ceil(n / cols))
    return Array.from({ length: n }, (_, i) => {
      const c = i % cols, r = Math.floor(i / cols)
      return [((c + 0.5 + (hasard(i) - 0.5) * 0.5) / cols - 0.5) * o.largeur, ((r + 0.5 + (hasard(i + 99) - 0.5) * 0.5) / rangs - 0.5) * o.profondeur] as const
    })
  }, [o, veg])

  // Massif en forme libre : plants répartis dans le contour, à l'altitude du sol en chaque point (coordonnées du plan).
  const semisLibre = useMemo(() => {
    if (o.forme !== 'poly') return []
    const c = contour(o), b = boite(c), n = Math.min(quantite(o, veg), 400), res: Vec2[] = []
    const pas = Math.sqrt((b.l * b.h) / Math.max(1, n * 1.15))
    for (let y = b.minY + pas / 2, r = 0; y < b.maxY; y += pas, r++) for (let x = b.minX + pas / 2 + (r % 2) * pas * 0.25; x < b.maxX; x += pas) {
      const i = res.length, p = { x: x + (hasard(i) - 0.5) * pas * 0.5, y: y + (hasard(i + 99) - 0.5) * pas * 0.5 }
      if (res.length < n && dansPolygone(p, c)) res.push(p)
    }
    return res
  }, [o, veg])
  const libre = useMemo(() => {
    if (o.forme !== 'poly') return null
    const c = contour(o), H = veg.hauteur * k * a.reduit
    return { terre: nappePolygone(c, (p) => sol(p) + 0.03), couvert: quantite(o, veg) > 180 ? nappePolygone(c, (p) => sol(p) + H) : null }
  }, [o, veg, k, a.reduit, sol])
  const couvert = useMemo(() => {
    if (o.forme !== 'rect' || quantite(o, veg) <= 180) return null
    const H = veg.hauteur * k * a.reduit, y0 = sol(o)
    return nappe(o.largeur * 0.96, o.profondeur * 0.96, (lx, lz) => sol(versPlan(o, lx, lz)) - y0 + H)
  }, [o, veg, k, a.reduit, sol])
  const terre = useMemo(() => (o.forme === 'rect' ? nappe(o.largeur, o.profondeur, (lx, lz) => sol(versPlan(o, lx, lz)) - sol(o) + 0.03) : null), [o, sol])

  if (o.forme === 'poly' && libre) return (
    <group>
      <mesh geometry={libre.terre} receiveShadow><meshStandardMaterial color="#7a5c40" roughness={1} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} emissive={selectionne ? '#1f7a5a' : '#000'} emissiveIntensity={selectionne ? 0.4 : 0} /></mesh>
      {libre.couvert
        ? <mesh geometry={libre.couvert} castShadow><meshStandardMaterial color={a.couleur} roughness={1} /></mesh>
        : semisLibre.map((p, i) => <group key={i} position={[p.x, sol(p) + 0.03, p.y]} scale={0.85 + hasard(i + 7) * 0.3}><VolumeVegetal veg={veg} k={k} mois={mois} simple /></group>)}
    </group>
  )

  if (o.forme === 'point') return <group position={[o.x, sol(o), o.y]}><VolumeVegetal veg={veg} k={k} mois={mois} selectionne={selectionne} /></group>

  if (o.forme === 'rect') {
    const y = sol(o)
    const dense = quantite(o, veg) > 180
    // Hauteur du sol sous chaque point du massif, relative au centre (terrain en pente).
    const h = (lx: number, lz: number) => sol(versPlan(o, lx, lz)) - y
    return (
      <group position={[o.x, y, o.y]} rotation={[0, -rad(o.rotation), 0]}>
        <mesh geometry={terre!} receiveShadow><meshStandardMaterial color="#7a5c40" roughness={1} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} emissive={selectionne ? '#1f7a5a' : '#000'} emissiveIntensity={selectionne ? 0.4 : 0} /></mesh>
        {dense
          ? <mesh geometry={couvert!} castShadow><meshStandardMaterial color={a.couleur} roughness={1} /></mesh>
          : semis.map(([x, z], i) => <group key={i} position={[x, h(x, z) + 0.03, z]} scale={0.85 + hasard(i + 7) * 0.3}><VolumeVegetal veg={veg} k={k} mois={mois} simple /></group>)}
      </group>
    )
  }

  // Haie : volume continu extrudé le long du tracé.
  const H = veg.hauteur * k, W = Math.max(0.3, veg.largeur * Math.min(1, k + 0.2))
  return <>{troncons(o.points, 1).map(([p, q], i) => {
    const m = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }
    return (
      <mesh key={i} position={[m.x, sol(m) + H / 2, m.y]} rotation={[0, -Math.atan2(q.y - p.y, q.x - p.x), 0]} castShadow={!a.nu} receiveShadow>
        <boxGeometry args={[dist(p, q) + 0.02, H, W]} />
        <meshStandardMaterial color={a.couleur} roughness={1} transparent={a.nu} opacity={a.nu ? 0.35 : 1} emissive={selectionne ? '#1f7a5a' : '#000'} emissiveIntensity={selectionne ? 0.45 : 0} />
      </mesh>
    )
  })}</>
}
