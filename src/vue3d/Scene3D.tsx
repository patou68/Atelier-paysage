import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { useMagasin, useProjet, useVariante } from '../modele/magasin'
import { MOIS, ZONES, type Objet, type Vec2 } from '../modele/types'
import { ouvrage } from '../donnees/catalogue'
import Delaunator from 'delaunator'
import { boite, dansPolygone, distPolyligne, melange, niveauSol } from '../calculs/geometrie'
import { relief, type Relief } from '../calculs/relief'
import { directionSoleil, dureeJour, positionSoleil } from '../calculs/soleil'
import { AGES, type Age } from '../calculs/vegetation'
import { facesVersLeHaut, RENDUS } from './rendus/Ouvrages3D'
import { Vegetal3D } from './rendus/Vegetaux3D'
import { telecharger } from '../panneaux/Champs'

type Commandes = { avant: number; cote: number }

/** Visite à hauteur d'homme : glisser pour regarder, ZQSD ou flèches (ou boutons à l'écran) pour avancer. */
function Marche({ depart, sol, commandes }: { depart: Vec2; sol: (p: Vec2) => number; commandes: React.RefObject<Commandes> }) {
  const { camera, gl } = useThree()
  const e = useRef({ yaw: 0, pitch: -0.05, touches: new Set<string>(), glisse: null as null | { x: number; y: number } })
  useEffect(() => {
    camera.position.set(depart.x, sol(depart) + 1.65, depart.y)
    const el = gl.domElement
    const bas = (ev: PointerEvent) => { e.current.glisse = { x: ev.clientX, y: ev.clientY } }
    const bouge = (ev: PointerEvent) => {
      const g = e.current.glisse
      if (!g) return
      e.current.yaw -= (ev.clientX - g.x) * 0.005
      e.current.pitch = Math.max(-1.2, Math.min(1.2, e.current.pitch - (ev.clientY - g.y) * 0.004))
      e.current.glisse = { x: ev.clientX, y: ev.clientY }
    }
    const haut = () => { e.current.glisse = null }
    const kd = (ev: KeyboardEvent) => { if (!['INPUT', 'SELECT', 'TEXTAREA'].includes((ev.target as HTMLElement).tagName)) e.current.touches.add(ev.key.toLowerCase()) }
    const ku = (ev: KeyboardEvent) => e.current.touches.delete(ev.key.toLowerCase())
    el.addEventListener('pointerdown', bas); window.addEventListener('pointermove', bouge); window.addEventListener('pointerup', haut)
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
    return () => { el.removeEventListener('pointerdown', bas); window.removeEventListener('pointermove', bouge); window.removeEventListener('pointerup', haut); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useFrame((_, dt) => {
    const t = e.current.touches, c = commandes.current ?? { avant: 0, cote: 0 }
    const av = (t.has('z') || t.has('w') || t.has('arrowup') ? 1 : 0) - (t.has('s') || t.has('arrowdown') ? 1 : 0) + c.avant
    const lat = (t.has('d') ? 1 : 0) - (t.has('q') || t.has('a') ? 1 : 0)
    const tourne = (t.has('arrowleft') ? 1 : 0) - (t.has('arrowright') ? 1 : 0) - c.cote
    e.current.yaw += tourne * dt * 1.4
    const v = 2.4 * Math.min(dt, 0.1)
    const fx = -Math.sin(e.current.yaw), fz = -Math.cos(e.current.yaw)
    camera.position.x += (fx * av - fz * lat) * v
    camera.position.z += (fz * av + fx * lat) * v
    camera.position.y = sol({ x: camera.position.x, y: camera.position.z }) + 1.65
    camera.rotation.set(e.current.pitch, e.current.yaw, 0, 'YXZ')
  })
  return null
}

/**
 * Sol en relief : triangulation d'une grille, des sommets du terrain et de points pris le long de ses limites,
 * prolongée de 8 m autour de la parcelle pour que le bord ne forme pas de marche.
 */
function maillageSol(terrain: Vec2[], rel: Relief) {
  const b = boite(terrain), marge = 8
  const pas = Math.min(2, Math.max(0.4, Math.max(b.l, b.h) / 50))
  const pts: Vec2[] = [...terrain, ...rel.points]
  for (let i = 0; i < terrain.length; i++) {
    const a = terrain[i], c = terrain[(i + 1) % terrain.length], n = Math.max(1, Math.ceil(Math.hypot(c.x - a.x, c.y - a.y) / (pas / 2)))
    for (let k = 1; k < n; k++) pts.push({ x: a.x + ((c.x - a.x) * k) / n, y: a.y + ((c.y - a.y) * k) / n })
  }
  for (let x = b.minX - marge; x <= b.maxX + marge + 1e-9; x += pas)
    for (let y = b.minY - marge; y <= b.maxY + marge + 1e-9; y += pas)
      if (distPolyligne({ x, y }, terrain, true) > pas * 0.35) pts.push({ x, y })
  const d = Delaunator.from(pts, (p) => p.x, (p) => p.y)
  const z = pts.map((p) => rel.altitude(p))
  const dedans: number[] = [], dehors: number[] = []
  for (let t = 0; t < d.triangles.length; t += 3) {
    const [i0, i1, i2] = [d.triangles[t], d.triangles[t + 1], d.triangles[t + 2]]
    const cible = dansPolygone({ x: (pts[i0].x + pts[i1].x + pts[i2].x) / 3, y: (pts[i0].y + pts[i1].y + pts[i2].y) / 3 }, terrain) ? dedans : dehors
    // ordre inversé : face visible vers le haut une fois le plan (x, y) posé en (x, z)
    for (const i of [i0, i1, i2]) cible.push(pts[i].x, z[i], pts[i].y)
  }
  const geo = (tab: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(facesVersLeHaut(tab), 3)); g.computeVertexNormals(); return g }
  const limite: THREE.Vector3[] = []
  for (let i = 0; i <= terrain.length; i++) {
    const a = terrain[i % terrain.length], c = terrain[(i + 1) % terrain.length], n = i === terrain.length ? 1 : Math.max(1, Math.ceil(Math.hypot(c.x - a.x, c.y - a.y) / 0.5))
    for (let k = 0; k < n; k++) { const p = { x: a.x + ((c.x - a.x) * k) / n, y: a.y + ((c.y - a.y) * k) / n }; limite.push(new THREE.Vector3(p.x, rel.altitude(p) + 0.03, p.y)); if (i === terrain.length) break }
  }
  return { dedans: geo(dedans), dehors: geo(dehors), limite: new THREE.BufferGeometry().setFromPoints(limite), bas: Math.min(...z) - 0.05 }
}

function Sol({ terrain, rel }: { terrain: Vec2[]; rel: Relief }) {
  const m = useMemo(() => maillageSol(terrain, rel), [terrain, rel])
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, m.bas, 0]} receiveShadow><planeGeometry args={[600, 600]} /><meshStandardMaterial color="#b4c2a2" roughness={1} /></mesh>
      <mesh geometry={m.dehors} receiveShadow><meshStandardMaterial color="#b4c2a2" roughness={1} /></mesh>
      <mesh geometry={m.dedans} receiveShadow><meshStandardMaterial color="#c2c49a" roughness={1} /></mesh>
      {/* @ts-expect-error : « line » désigne ici la primitive three.js, pas l'élément SVG */}
      <line geometry={m.limite}><lineBasicMaterial color="#3a4a40" /></line>
    </>
  )
}

export default function Scene3D() {
  const s = useMagasin()
  const p = useProjet()
  const v = useVariante()!
  const [visite, setVisite] = useState(false)
  const commandes = useRef<Commandes>({ avant: 0, cote: 0 })
  const toile = useRef<HTMLCanvasElement | null>(null)
  const zone = ZONES.find((z) => z.id === p.client.zone) ?? ZONES[1]
  const b = useMemo(() => boite(v.terrain), [v.terrain])
  const taille = Math.max(b.l, b.h, 8)

  const visibles = useMemo(() => v.objets.filter((o) => o.genre !== 'cote' && (s.etatActuel ? o.statut !== 'projete' : o.statut !== 'a_supprimer')), [v.objets, s.etatActuel])
  const rel = relief(v)
  const sol = useMemo(() => (pt: Vec2) => niveauSol(pt, visibles, rel.altitude), [visibles, rel])
  const zMoyen = (rel.zMin + rel.zMax) / 2
  const soleil = positionSoleil(s.mois, s.heure, zone.latitude)
  const dir = directionSoleil(s.mois, s.heure, zone.latitude, v.nord)
  const jour = Math.max(0, Math.min(1, soleil.elevation / 12))
  const nuit = soleil.elevation < 2
  const ciel = soleil.elevation < 0 ? melange('#1a2330', '#e8b890', Math.max(0, 1 + soleil.elevation / 8)) : melange('#f0c9a0', '#cfe3ee', jour)
  const duree = dureeJour(s.mois, zone.latitude)

  const capturer = () => {
    const c = toile.current
    if (!c) return
    const url = c.toDataURL('image/jpeg', 0.9)
    s.ajouterCapture(url)
    fetch(url).then((r) => r.blob()).then((blob) => telecharger(`${p.nom} - vue 3D.jpg`, blob))
    s.dire('Vue capturée et ajoutée aux documents du projet.')
  }
  const tenir = (c: Partial<Commandes>) => ({
    onPointerDown: () => Object.assign(commandes.current, c), onPointerUp: () => { commandes.current = { avant: 0, cote: 0 } }, onPointerLeave: () => { commandes.current = { avant: 0, cote: 0 } },
  })
  const choisir = (o: Objet) => (e: { stopPropagation: () => void }) => { e.stopPropagation(); if (!visite) s.set({ selection: [o.id] }) }

  return (
    <div className="scene">
      <Canvas shadows frameloop={visite ? 'always' : 'demand'} dpr={[1, 2]} gl={{ preserveDrawingBuffer: true, antialias: true }}
        camera={{ position: [b.cx + taille * 0.7, taille * 0.75, b.cy + taille * 1.25], fov: 45, near: 0.25, far: 600 }}
        onCreated={({ gl }) => { toile.current = gl.domElement }} onPointerMissed={() => !visite && s.selection.length && s.set({ selection: [] })}>
        <color attach="background" args={[ciel]} />
        <fog attach="fog" args={[ciel, taille * 3, taille * 12]} />
        <ambientLight intensity={0.25 + jour * 0.45} />
        <hemisphereLight args={['#dfeaf2', '#8a9a78', 0.2 + jour * 0.45]} />
        {soleil.elevation > 0 && (
          <directionalLight position={[b.cx + dir[0] * taille * 3, dir[1] * taille * 3, b.cy + dir[2] * taille * 3]} intensity={0.6 + jour * 1.9} color={melange('#ffb070', '#fff6e8', jour)} castShadow
            shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.03} target-position={[b.cx, 0, b.cy]}>
            <orthographicCamera attach="shadow-camera" args={[-taille * 1.1, taille * 1.1, taille * 1.1, -taille * 1.1, 0.5, taille * 8]} />
          </directionalLight>
        )}
        <Sol terrain={v.terrain} rel={rel} />
        {visibles.map((o) => {
          const sel = s.selection.includes(o.id)
          if (o.genre === 'vegetal') {
            const veg = s.vegetaux.find((x) => x.id === o.ref)
            return veg ? <group key={o.id} onClick={choisir(o)}><Vegetal3D o={o} veg={veg} age={s.age} mois={s.mois} selectionne={sel} sol={sol} /></group> : null
          }
          const m = ouvrage(o.ref)
          if (!m) return null
          const Rendu = RENDUS[m.rendu]
          const centre = o.forme === 'rect' || o.forme === 'point' ? sol(o) : 0
          return <group key={o.id} onClick={choisir(o)}><Rendu o={o} m={m} sol={centre} alt={sol} selectionne={sel} nuit={nuit} existant={o.statut === 'existant' && m.calque === 'existant'} /></group>
        })}
        {visite ? <Marche depart={{ x: b.cx, y: b.maxY - 2.5 }} sol={sol} commandes={commandes} /> : <OrbitControls makeDefault target={[b.cx, zMoyen + 0.5, b.cy]} maxPolarAngle={Math.PI / 2 - 0.03} minDistance={2} maxDistance={taille * 6} />}
      </Canvas>

      <div className="scene-haut">
        <div className="segments">
          <button className={!visite ? 'actif' : ''} onClick={() => setVisite(false)}>Orbite</button>
          <button className={visite ? 'actif' : ''} onClick={() => setVisite(true)}>Visite à pied</button>
        </div>
        <button onClick={capturer}>Capturer la vue</button>
        <span className="scene-info">{soleil.elevation > 0 ? `Soleil à ${Math.round(soleil.elevation)}° · azimut ${Math.round(soleil.azimut)}°` : 'Nuit'} · jour de {Math.floor(duree)} h {String(Math.round((duree % 1) * 60)).padStart(2, '0')}{visite ? ' · glissez pour regarder, ZQSD ou flèches pour marcher' : ''}</span>
      </div>
      {visite && (
        <div className="scene-marche">
          <span /><button {...tenir({ avant: 1 })} aria-label="Avancer">↑</button><span />
          <button {...tenir({ cote: -1 })} aria-label="Tourner à gauche">←</button><button {...tenir({ avant: -1 })} aria-label="Reculer">↓</button><button {...tenir({ cote: 1 })} aria-label="Tourner à droite">→</button>
        </div>
      )}
      <div className="scene-hud">
        <label htmlFor="s-mois">Mois <strong>{MOIS[s.mois - 1]}</strong><input id="s-mois" type="range" min={1} max={12} value={s.mois} onChange={(e) => s.set({ mois: +e.target.value })} /></label>
        <label htmlFor="s-heure">Heure solaire <strong>{Math.floor(s.heure)} h {String(Math.round((s.heure % 1) * 60)).padStart(2, '0')}</strong><input id="s-heure" type="range" min={4} max={22} step={0.25} value={s.heure} onChange={(e) => s.set({ heure: +e.target.value })} /></label>
        <div className="segments" role="group" aria-label="Âge du jardin">
          {(Object.keys(AGES) as Age[]).map((a) => <button key={a} className={s.age === a ? 'actif' : ''} onClick={() => s.set({ age: a })}>{AGES[a]}</button>)}
        </div>
        <label className="coche" htmlFor="s-etat"><input id="s-etat" type="checkbox" checked={s.etatActuel} onChange={(e) => s.set({ etatActuel: e.target.checked })} />État actuel (avant travaux)</label>
      </div>
    </div>
  )
}
