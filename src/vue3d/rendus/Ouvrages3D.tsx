import { useMemo, type ReactNode } from 'react'
import * as THREE from 'three'
import type { ModeleOuvrage, Objet, Vec2 } from '../../modele/types'
import { dist, rad } from '../../calculs/geometrie'

/** Propriétés communes à tous les rendus d'ouvrage. Pour passer à des modèles réalistes, remplacer le composant correspondant dans RENDUS. */
export interface PropsRendu { o: Objet; m: ModeleOuvrage; sol: number; selectionne: boolean; nuit: boolean; existant: boolean }

export function Mat({ couleur, selectionne, opacite = 1, existant = false }: { couleur: string; selectionne?: boolean; opacite?: number; existant?: boolean }) {
  return <meshStandardMaterial color={existant ? '#c9c6bf' : couleur} roughness={0.9} transparent={opacite < 1} opacity={opacite} emissive={selectionne ? '#1f7a5a' : '#000000'} emissiveIntensity={selectionne ? 0.45 : 0} />
}

function Boite({ taille, pos, children, ombre = true }: { taille: [number, number, number]; pos: [number, number, number]; children: ReactNode; ombre?: boolean }) {
  return <mesh position={pos} castShadow={ombre} receiveShadow><boxGeometry args={taille} />{children}</mesh>
}

const Place = ({ o, y = 0, children }: { o: Objet; y?: number; children: ReactNode }) => <group position={[o.x, y, o.y]} rotation={[0, -rad(o.rotation), 0]}>{children}</group>

/** Segments d'une polyligne : milieu, longueur et angle, pour extruder murs, clôtures et réseaux. */
function Segments({ pts, rendu }: { pts: Vec2[]; rendu: (l: number, i: number) => ReactNode }) {
  return <>{pts.slice(0, -1).map((a, i) => {
    const b = pts[i + 1]
    return <group key={i} position={[(a.x + b.x) / 2, 0, (a.y + b.y) / 2]} rotation={[0, -Math.atan2(b.y - a.y, b.x - a.x), 0]}>{rendu(dist(a, b), i)}</group>
  })}</>
}

function Dalle({ o, m, sol, selectionne, existant }: PropsRendu) {
  const h = Math.max(o.hauteur || m.hauteur, 0.02)
  const haut = sol + h
  const plein = o.altitude > 0
  return <Place o={o}><Boite taille={[o.largeur, plein ? haut : h, o.profondeur]} pos={[0, plein ? haut / 2 : sol + h / 2, 0]} ombre={plein}><Mat couleur={m.couleur} selectionne={selectionne} existant={existant} /></Boite></Place>
}

function Mur({ o, m, selectionne, existant }: PropsRendu) {
  const h = o.hauteur || m.hauteur
  const grillage = m.id === 'cloture-grillage'
  return <Segments pts={o.points} rendu={(l) => (
    <>
      <Boite taille={[l + (o.largeur || m.largeur), h, Math.max(o.largeur || m.largeur, 0.03)]} pos={[0, o.altitude + h / 2, 0]}><Mat couleur={m.couleur} selectionne={selectionne} existant={existant} opacite={grillage ? 0.45 : 1} /></Boite>
      {m.rendu === 'cloture' && Array.from({ length: Math.max(2, Math.round(l / 2.4) + 1) }, (_, i) => {
        const n = Math.max(2, Math.round(l / 2.4) + 1)
        return <Boite key={i} taille={[0.09, h + 0.1, 0.09]} pos={[-l / 2 + (l * i) / (n - 1), o.altitude + (h + 0.1) / 2, 0]}><Mat couleur={m.couleur} selectionne={selectionne} /></Boite>
      })}
    </>
  )} />
}

function Pergola({ o, m, sol, selectionne }: PropsRendu) {
  const h = o.hauteur || m.hauteur, l = o.largeur, p = o.profondeur
  const n = Math.max(3, Math.round(l / 0.5))
  return (
    <Place o={o} y={sol}>
      {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz], i) => <Boite key={i} taille={[0.12, h, 0.12]} pos={[sx * (l / 2 - 0.06), h / 2, sz * (p / 2 - 0.06)]}><Mat couleur={m.couleur} selectionne={selectionne} /></Boite>)}
      {[-1, 1].map((sz) => <Boite key={sz} taille={[l + 0.3, 0.16, 0.08]} pos={[0, h, sz * (p / 2 - 0.06)]}><Mat couleur={m.couleur} selectionne={selectionne} /></Boite>)}
      {Array.from({ length: n }, (_, i) => <Boite key={i} taille={[0.06, 0.12, p + 0.4]} pos={[-l / 2 + (l * (i + 0.5)) / n, h + 0.14, 0]}><Mat couleur={m.couleur} selectionne={selectionne} /></Boite>)}
    </Place>
  )
}

function Abri({ o, m, sol, selectionne, existant }: PropsRendu) {
  const h = o.hauteur || m.hauteur
  const murs = h * 0.72
  return (
    <Place o={o} y={sol}>
      <Boite taille={[o.largeur, murs, o.profondeur]} pos={[0, murs / 2, 0]}><Mat couleur={m.couleur} selectionne={selectionne} existant={existant} /></Boite>
      <mesh position={[0, murs + (h - murs) / 2, 0]} rotation={[0, Math.PI / 4, 0]} scale={[o.largeur * 1.06, 1, o.profondeur * 1.06]} castShadow>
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

function Talus({ o, m, selectionne }: PropsRendu) {
  const geo = useMemo(() => {
    const l = o.largeur / 2, p = o.profondeur / 2, a = Math.max(o.altitude, 0.001), b = Math.max(o.altitudeFin ?? 0, 0.001)
    const v = [[-l, 0, -p], [l, 0, -p], [l, 0, p], [-l, 0, p], [-l, a, -p], [l, b, -p], [l, b, p], [-l, a, p]]
    const faces = [[4, 7, 6], [4, 6, 5], [0, 4, 5], [0, 5, 1], [3, 2, 6], [3, 6, 7], [0, 3, 7], [0, 7, 4], [1, 5, 6], [1, 6, 2]]
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(faces.flat().flatMap((i) => v[i]), 3))
    g.computeVertexNormals()
    return g
  }, [o.largeur, o.profondeur, o.altitude, o.altitudeFin])
  return <Place o={o}><mesh geometry={geo} castShadow receiveShadow><meshStandardMaterial color={m.couleur} roughness={1} side={THREE.DoubleSide} emissive={selectionne ? '#1f7a5a' : '#000'} emissiveIntensity={selectionne ? 0.45 : 0} /></mesh></Place>
}

function Tuyau({ o, m, selectionne }: PropsRendu) {
  return <Segments pts={o.points} rendu={(l) => <Boite taille={[l, 0.03, 0.07]} pos={[0, 0.03, 0]} ombre={false}><Mat couleur={m.couleur} selectionne={selectionne} opacite={0.85} /></Boite>} />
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
