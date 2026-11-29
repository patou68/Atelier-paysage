import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Circle, Group, Image as KImage, Layer, Line, Shape, Stage, Text, Transformer } from 'react-konva'
import type Konva from 'konva'
import type { Objet, Variante, Vec2 } from '../modele/types'
import { useMagasin, useVariante, type Outil } from '../modele/magasin'
import { aire, arrondi, boite, centreDe, cote, dansPolygone, dist, emprise, fmt, longueur, uid } from '../calculs/geometrie'
import { ouvrage } from '../donnees/catalogue'
import { courbesDeNiveau, equidistanceAuto, relief } from '../calculs/relief'
import { calqueDe, ObjetPlan, ORDRE } from './ObjetPlan'

const PX_PAR_M = 96 / 0.0254 // pixels écran par mètre réel, à 96 ppp

const OUTILS: { id: Outil; nom: string; touche: string; aide: string }[] = [
  { id: 'selection', nom: 'Sélection', touche: 'V', aide: 'Cliquez un objet pour le sélectionner, glissez pour le déplacer. Glissez le fond pour déplacer la vue.' },
  { id: 'terrain', nom: 'Terrain', touche: 'T', aide: 'Glissez les sommets ; « + » ajoute un sommet. Cliquez dans le terrain pour poser un point coté. Double-cliquez un sommet ou un point coté pour le retirer. Altitudes dans le panneau de droite.' },
  { id: 'mesure', nom: 'Mesure', touche: 'M', aide: 'Cliquez des points : distance cumulée, puis surface à partir de trois points. Échap pour effacer.' },
  { id: 'cote', nom: 'Cote', touche: 'C', aide: 'Cliquez deux points pour poser une cotation.' },
]

function useImage(src?: string) {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    if (!src) { setImg(null); return }
    const i = new window.Image()
    i.onload = () => setImg(i)
    i.src = src
  }, [src])
  return img
}

export function Plan2D({ variante, lectureSeule = false }: { variante?: Variante; lectureSeule?: boolean }) {
  const active = useVariante()
  const v = variante ?? active!
  const s = useMagasin()
  const boiteRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<Konva.Stage>(null)
  const trRef = useRef<Konva.Transformer>(null)
  const [taille, setTaille] = useState({ w: 800, h: 600 })
  const [cam, setCam] = useState({ zoom: 30, x: 60, y: 60 })
  const [brouillon, setBrouillon] = useState<Vec2[]>([])
  const [curseur, setCurseur] = useState<Vec2 | null>(null)
  const [calib, setCalib] = useState('')
  const geste = useRef<{ x: number; y: number; cx: number; cy: number; bouge: boolean; fond: boolean; pinch?: number } | null>(null)
  const fond = useImage(v.fond?.dataUrl)
  const u = 1 / cam.zoom
  const tracerLigne = !lectureSeule && (s.placement?.forme === 'ligne' || s.placement?.forme === 'poly')
  const tracerForme = !lectureSeule && s.placement?.forme === 'poly'
  const modeSelection = !lectureSeule && s.outil === 'selection' && !s.placement
  const aimant = useCallback((n: number) => (s.aimant ? arrondi(n, s.pasGrille) : n), [s.aimant, s.pasGrille])

  useEffect(() => {
    const el = boiteRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setTaille({ w: Math.max(100, el.clientWidth), h: Math.max(100, el.clientHeight) }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const cadrer = useCallback(() => {
    const pts = [...v.terrain, ...v.objets.flatMap(emprise)]
    if (!pts.length) return
    const b = boite(pts)
    const zoom = Math.min((taille.w - 90) / Math.max(b.l, 1), (taille.h - 110) / Math.max(b.h, 1))
    setCam({ zoom, x: taille.w / 2 - b.cx * zoom, y: taille.h / 2 - b.cy * zoom + 8 })
  }, [v, taille])

  const cadre = useRef('')
  useEffect(() => {
    const cle = `${v.id}|${Math.round(taille.w / 60)}|${Math.round(taille.h / 60)}`
    if (cadre.current !== cle && taille.w > 100) { cadre.current = cle; cadrer() }
  }, [v.id, taille, cadrer])

  // Poignées de transformation des objets rectangulaires sélectionnés.
  useEffect(() => {
    const tr = trRef.current, st = stageRef.current
    if (!tr || !st) return
    const noeuds = modeSelection ? s.selection.map((id) => v.objets.find((o) => o.id === id)).filter((o) => o?.forme === 'rect' && !s.calquesVerrouilles.includes(calqueDe(o!))).map((o) => st.findOne(`#${o!.id}`)).filter(Boolean) as Konva.Node[] : []
    tr.nodes(noeuds)
    tr.getLayer()?.batchDraw()
  })

  const monde = (): Vec2 => {
    const p = stageRef.current?.getPointerPosition() ?? { x: 0, y: 0 }
    return { x: (p.x - cam.x) / cam.zoom, y: (p.y - cam.y) / cam.zoom }
  }
  const mondeAimante = (): Vec2 => { const p = monde(); return { x: aimant(p.x), y: aimant(p.y) } }

  const zoomer = (facteur: number, centre?: { x: number; y: number }) => {
    const c = centre ?? { x: taille.w / 2, y: taille.h / 2 }
    setCam((k) => { const zoom = Math.max(3, Math.min(400, k.zoom * facteur)); const f = zoom / k.zoom; return { zoom, x: c.x - (c.x - k.x) * f, y: c.y - (c.y - k.y) * f } })
  }

  const terminerLigne = useCallback((pts: Vec2[]) => {
    const pl = useMagasin.getState().placement
    // Le double-clic final pose un point en double : on retire les sommets confondus.
    pts = pts.filter((p, i) => i === 0 || dist(p, pts[i - 1]) > 0.05)
    if (pl?.forme === 'poly' && pts.length > 3 && dist(pts[0], pts[pts.length - 1]) < 0.05) pts = pts.slice(0, -1)
    if (pl?.forme === 'poly' && pts.length < 3) { useMagasin.getState().dire('Une forme libre demande au moins trois points.'); return }
    if (pl && pts.length >= 2) useMagasin.getState().poser(pl, pts[0], pts)
    setBrouillon([])
    useMagasin.getState().set({ placement: null })
  }, [])

  useEffect(() => {
    if (lectureSeule) return
    const touche = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setBrouillon([]); setCalib('') }
      const f = useMagasin.getState().placement?.forme
      if (e.key === 'Enter' && (f === 'ligne' || f === 'poly')) setBrouillon((b) => { terminerLigne(b); return useMagasin.getState().placement ? b : [] })
    }
    window.addEventListener('keydown', touche)
    return () => window.removeEventListener('keydown', touche)
  }, [lectureSeule, terminerLigne])
  useEffect(() => { setBrouillon([]) }, [s.outil, s.placement?.ref])

  const clic = (double: boolean) => {
    const p = mondeAimante()
    if (s.placement) {
      if (s.placement.forme === 'ligne' || s.placement.forme === 'poly') {
        if (double) return terminerLigne(brouillon)
        return setBrouillon([...brouillon, p])
      }
      s.poser(s.placement, p)
      if (s.placement.forme === 'rect' || s.placement.genre === 'ouvrage') s.set({ placement: null })
      return
    }
    if (s.outil === 'mesure') return setBrouillon(double ? brouillon : [...brouillon, p])
    if (s.outil === 'cote') {
      if (brouillon.length === 1) {
        const o: Objet = { id: uid(), genre: 'cote', ref: '', forme: 'cote', statut: 'projete', x: 0, y: 0, largeur: 0, profondeur: 0, rotation: 0, points: [brouillon[0], p], hauteur: 0, altitude: 0 }
        s.majVariante((x) => ({ ...x, objets: [...x.objets, o] }))
        return setBrouillon([])
      }
      return setBrouillon([p])
    }
    if (s.outil === 'calibrer') { if (brouillon.length < 2) setBrouillon([...brouillon, monde()]); return }
    if (s.outil === 'terrain') {
      // Point coté : altitude proposée par interpolation, à corriger ensuite dans le panneau.
      if (!dansPolygone(p, v.terrain)) return
      const z = Math.round(relief(v).altitude(p) * 100) / 100
      s.majVariante((x) => ({ ...x, pointsCotes: [...x.pointsCotes, { id: uid(), x: p.x, y: p.y, z }] }))
      s.dire(`Point coté ajouté à ${cote(z)} m : saisissez son altitude dans le panneau Terrain.`)
      return
    }
    if (s.outil === 'selection') s.set({ selection: [] })
  }

  const dernierClic = useRef(0)
  const bas = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    const st = stageRef.current!
    const p = st.getPointerPosition()!
    const cible = e.target
    const surFond = cible === st || cible.name() === 'fond'
    const t = (e.evt as TouchEvent).touches
    geste.current = { x: p.x, y: p.y, cx: cam.x, cy: cam.y, bouge: false, fond: surFond || !modeSelection, pinch: t && t.length === 2 ? Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY) : undefined }
  }
  const bouge = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    const st = stageRef.current!
    const p = st.getPointerPosition()
    if (!p) return
    if (!lectureSeule) setCurseur(mondeAimante())
    const g = geste.current
    if (!g || !g.fond) return
    const t = (e.evt as TouchEvent).touches
    if (t && t.length === 2) {
      const d = Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)
      if (g.pinch) zoomer(d / g.pinch, p)
      g.pinch = d
      g.bouge = true
      return
    }
    if (!g.bouge && Math.hypot(p.x - g.x, p.y - g.y) < 5) return
    g.bouge = true
    setCam((k) => ({ ...k, x: g.cx + p.x - g.x, y: g.cy + p.y - g.y }))
  }
  const haut = () => {
    const g = geste.current
    geste.current = null
    if (!g || g.bouge || !g.fond || lectureSeule) return
    const t = Date.now()
    const double = t - dernierClic.current < 320
    dernierClic.current = t
    clic(double)
  }

  // Ordre d'affichage par calque, surfaces d'abord ; l'objet sélectionné passe au premier plan pour que ses poignées restent accessibles.
  const objets = useMemo(() => [...v.objets].filter((o) => !s.calquesMasques.includes(calqueDe(o))).sort((a, b) => {
    const sa = modeSelection && s.selection.includes(a.id) ? 1 : 0, sb = modeSelection && s.selection.includes(b.id) ? 1 : 0
    return sa - sb || ORDRE.indexOf(calqueDe(a)) - ORDRE.indexOf(calqueDe(b)) || (a.forme === 'rect' || a.forme === 'poly' ? 0 : 1) - (b.forme === 'rect' || b.forme === 'poly' ? 0 : 1)
  }), [v.objets, s.calquesMasques, s.selection, modeSelection])

  const surSelection = (id: string, ajout: boolean) => {
    const sel = useMagasin.getState().selection
    if (ajout) s.set({ selection: sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id] })
    else if (!sel.includes(id)) s.set({ selection: [id] })
  }
  const surDeplace = (id: string, dx: number, dy: number) => {
    const sel = useMagasin.getState().selection
    const ids = sel.includes(id) ? sel : [id]
    s.majObjets(ids, (o) => ({ x: o.x + dx, y: o.y + dy, points: o.points.map((p) => ({ x: p.x + dx, y: p.y + dy })) }), false)
  }

  const deposer = (e: React.DragEvent) => {
    e.preventDefault()
    const brut = e.dataTransfer.getData('text/plain')
    try {
      const pl = JSON.parse(brut)
      if (!pl?.ref) return
      stageRef.current?.setPointersPositions(e)
      s.poser(pl, mondeAimante())
      s.set({ placement: null, outil: 'selection' })
    } catch { /* glisser-déposer étranger à l'application */ }
  }

  const validerCalibrage = () => {
    const reel = parseFloat(calib.replace(',', '.'))
    if (!v.fond || brouillon.length < 2 || !(reel > 0)) return
    const f = reel / dist(brouillon[0], brouillon[1])
    s.majVariante((x) => ({ ...x, fond: x.fond && { ...x.fond, largeurM: x.fond.largeurM * f } }))
    setBrouillon([]); setCalib(''); s.set({ outil: 'selection' })
    s.dire('Fond de plan mis à l’échelle')
  }

  // Grille adaptative : pas mineur lisible à l'écran, pas majeur tous les 5 ou 10.
  const pasMineur = [0.1, 0.5, 1, 5, 10, 50].find((p) => p * cam.zoom >= 9) ?? 50
  const pasMajeur = pasMineur * (pasMineur === 0.5 ? 2 : pasMineur === 0.1 ? 10 : 5)
  const barre = [0.5, 1, 2, 5, 10, 20, 50].find((m) => m * cam.zoom >= 70) ?? 50
  const mesureL = longueur(brouillon.concat(curseur && brouillon.length ? [curseur] : []))
  const editTerrain = !lectureSeule && s.outil === 'terrain' && !s.placement
  const rel = relief(v)
  const pasCourbes = v.equidistance || equidistanceAuto(rel)
  const courbes = useMemo(() => courbesDeNiveau(rel, pasCourbes, v.terrain), [rel, pasCourbes, v.terrain])
  const terrainVisible = !s.calquesMasques.includes('terrain')
  const montrerCotes = editTerrain || (!rel.plat && !s.calquesMasques.includes('cotations'))
  const zCurseur = curseur && !rel.plat ? rel.altitude(curseur) : null
  const denivele = s.outil === 'mesure' && brouillon.length && !rel.plat ? rel.altitude(curseur && brouillon.length ? curseur : brouillon[brouillon.length - 1]) - rel.altitude(brouillon[0]) : null
  const cotesVisibles = !s.calquesMasques.includes('cotations')
  const centreTerrain = boite(v.terrain)
  const aide = s.placement ? (tracerForme ? 'Cliquez le contour point par point, double-cliquez ou appuyez sur Entrée pour fermer la forme. Les bords arrondis se règlent ensuite dans le panneau.' : tracerLigne ? 'Cliquez pour poser les sommets, double-cliquez ou appuyez sur Entrée pour terminer.' : 'Cliquez sur le plan pour poser l’élément. Échap pour annuler.') : s.outil === 'calibrer' ? 'Cliquez deux points de l’image dont vous connaissez la distance réelle.' : OUTILS.find((o) => o.id === s.outil)?.aide

  return (
    <div className="plan" ref={boiteRef} onDragOver={(e) => e.preventDefault()} onDrop={deposer} style={{ cursor: s.placement || s.outil !== 'selection' ? 'crosshair' : 'default' }}>
      <Stage ref={stageRef} width={taille.w} height={taille.h}
        onMouseDown={bas} onTouchStart={bas} onMouseMove={bouge} onTouchMove={bouge} onMouseUp={haut} onTouchEnd={haut} onMouseLeave={() => { geste.current = null; setCurseur(null) }}
        onWheel={(e) => { e.evt.preventDefault(); zoomer(e.evt.deltaY < 0 ? 1.12 : 1 / 1.12, stageRef.current!.getPointerPosition()!) }}>
        <Layer>
          <Group x={cam.x} y={cam.y} scaleX={cam.zoom} scaleY={cam.zoom}>
            <Shape name="fond" listening={false}
              sceneFunc={(ctx) => {
                const x0 = -cam.x / cam.zoom, y0 = -cam.y / cam.zoom, x1 = x0 + taille.w / cam.zoom, y1 = y0 + taille.h / cam.zoom
                for (const [pas, couleur] of [[pasMineur, '#e9ece6'], [pasMajeur, '#d3d9cf']] as const) {
                  ctx.beginPath()
                  for (let x = Math.floor(x0 / pas) * pas; x <= x1; x += pas) { ctx.moveTo(x, y0); ctx.lineTo(x, y1) }
                  for (let y = Math.floor(y0 / pas) * pas; y <= y1; y += pas) { ctx.moveTo(x0, y); ctx.lineTo(x1, y) }
                  ctx.setAttr('strokeStyle', couleur)
                  ctx.setAttr('lineWidth', u)
                  ctx.stroke()
                }
              }} />
            {fond && v.fond && <KImage name="fond" image={fond} x={v.fond.x} y={v.fond.y} width={v.fond.largeurM} height={v.fond.largeurM * v.fond.ratio} opacity={v.fond.opacite} />}
            {!s.calquesMasques.includes('terrain') && <Line name="fond" points={v.terrain.flatMap((p) => [p.x, p.y])} closed fill={v.fond ? 'rgba(232,240,222,0.25)' : '#eef3e6'} stroke="#2f3a33" strokeWidth={2 * u} dash={[14 * u, 4 * u, 3 * u, 4 * u]} />}
            {terrainVisible && courbes.length > 0 && (
              <Shape listening={false} sceneFunc={(ctx) => {
                // Courbes de niveau : maîtresses (tous les 5 intervalles) plus épaisses.
                for (const c of courbes) {
                  ctx.beginPath()
                  for (const [x1, y1, x2, y2] of c.segments) { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2) }
                  ctx.setAttr('strokeStyle', c.maitresse ? 'rgba(122,82,48,0.75)' : 'rgba(122,82,48,0.45)')
                  ctx.setAttr('lineWidth', (c.maitresse ? 1.6 : 0.9) * u)
                  ctx.stroke()
                }
              }} />
            )}
            {terrainVisible && courbes.map((c) => {
              const [x1, y1, x2, y2] = c.segments[Math.floor(c.segments.length / 2)]
              let ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI
              if (ang > 90 || ang <= -90) ang += 180
              return <Text key={c.z} text={c.z.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} x={(x1 + x2) / 2} y={(y1 + y2) / 2} rotation={ang} offsetX={14 * u} offsetY={5 * u} width={28 * u} align="center" fontSize={9.5 * u} fill="#7a5230" listening={false} fontFamily="Inter, system-ui, sans-serif" />
            })}
            {objets.map((o) => (
              <ObjetPlan key={o.id} o={o} u={u} veg={o.genre === 'vegetal' ? s.vegetaux.find((x) => x.id === o.ref) : undefined} selectionne={!lectureSeule && s.selection.includes(o.id)}
                actif={modeSelection && !s.calquesVerrouilles.includes(calqueDe(o))} aimant={aimant} surSelection={surSelection} surDebut={s.jalon} surDeplace={surDeplace}
                surPoints={(id, points) => s.majObjets([id], (x) => (x.forme === 'poly' ? { points, ...centreDe(points) } : { points }), false)} surTransforme={(id, patch) => s.majObjets([id], patch)} />
            ))}
            {cotesVisibles && !s.calquesMasques.includes('terrain') && v.terrain.map((a, i) => {
              // Cotation automatique des côtés du terrain, à l'extérieur du polygone.
              const b = v.terrain[(i + 1) % v.terrain.length]
              const l = dist(a, b)
              if (l * cam.zoom < 44) return null
              const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2
              let nx = -(b.y - a.y) / l, ny = (b.x - a.x) / l
              if ((mx + nx - centreTerrain.cx) ** 2 + (my + ny - centreTerrain.cy) ** 2 < (mx - centreTerrain.cx) ** 2 + (my - centreTerrain.cy) ** 2) { nx = -nx; ny = -ny }
              let ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
              if (ang > 90 || ang <= -90) ang += 180
              return <Text key={i} text={`${fmt(l)} m`} x={mx + nx * 13 * u} y={my + ny * 13 * u} rotation={ang} offsetX={40 * u} offsetY={5.5 * u} width={80 * u} align="center" fontSize={11 * u} fill="#1b4f72" listening={false} fontFamily="Inter, system-ui, sans-serif" />
            })}
            {editTerrain && v.terrain.map((a, i) => {
              const b = v.terrain[(i + 1) % v.terrain.length]
              return <Group key={`m${i}`} x={(a.x + b.x) / 2} y={(a.y + b.y) / 2}
                onMouseDown={(e) => { e.cancelBubble = true }} onTouchStart={(e) => { e.cancelBubble = true }}
                onClick={() => s.majVariante((x) => ({ ...x, terrain: [...x.terrain.slice(0, i + 1), { x: aimant((a.x + b.x) / 2), y: aimant((a.y + b.y) / 2), z: Math.round((((a.z ?? 0) + (b.z ?? 0)) / 2) * 100) / 100 }, ...x.terrain.slice(i + 1)] }))}
                onTap={() => s.majVariante((x) => ({ ...x, terrain: [...x.terrain.slice(0, i + 1), { x: aimant((a.x + b.x) / 2), y: aimant((a.y + b.y) / 2), z: Math.round((((a.z ?? 0) + (b.z ?? 0)) / 2) * 100) / 100 }, ...x.terrain.slice(i + 1)] }))}>
                <Circle radius={7 * u} fill="#ffffff" stroke="#1f7a5a" strokeWidth={1 * u} opacity={0.9} />
                <Text text="+" fontSize={12 * u} x={-3.6 * u} y={-6.4 * u} fill="#1f7a5a" listening={false} />
              </Group>
            })}
            {editTerrain && v.terrain.map((p, i) => (
              <Circle key={`s${i}`} x={p.x} y={p.y} radius={7 * u} fill="#1f7a5a" stroke="#ffffff" strokeWidth={2 * u} draggable
                onMouseDown={(e) => { e.cancelBubble = true }} onTouchStart={(e) => { e.cancelBubble = true }}
                onDragStart={() => s.jalon()}
                onDragMove={(e) => { const x = aimant(e.target.x()), y = aimant(e.target.y()); e.target.position({ x, y }); s.majVariante((k) => ({ ...k, terrain: k.terrain.map((q, j) => (j === i ? { ...q, x, y } : q)) }), false) }}
                onDblClick={() => v.terrain.length > 3 && s.majVariante((k) => ({ ...k, terrain: k.terrain.filter((_, j) => j !== i) }))}
                onDblTap={() => v.terrain.length > 3 && s.majVariante((k) => ({ ...k, terrain: k.terrain.filter((_, j) => j !== i) }))} />
            ))}
            {terrainVisible && v.pointsCotes.map((pc) => (
              <Group key={pc.id} x={pc.x} y={pc.y} draggable={editTerrain} listening={editTerrain}
                onMouseDown={(e) => { e.cancelBubble = true }} onTouchStart={(e) => { e.cancelBubble = true }}
                onDragStart={() => s.jalon()}
                onDragMove={(e) => { const x = aimant(e.target.x()), y = aimant(e.target.y()); e.target.position({ x, y }); s.majVariante((k) => ({ ...k, pointsCotes: k.pointsCotes.map((q) => (q.id === pc.id ? { ...q, x, y } : q)) }), false) }}
                onDblClick={() => s.majVariante((k) => ({ ...k, pointsCotes: k.pointsCotes.filter((q) => q.id !== pc.id) }))}
                onDblTap={() => s.majVariante((k) => ({ ...k, pointsCotes: k.pointsCotes.filter((q) => q.id !== pc.id) }))}>
                <Circle radius={(editTerrain ? 8 : 5) * u} fill={editTerrain ? 'rgba(255,255,255,0.9)' : 'rgba(0,0,0,0)'} stroke={editTerrain ? '#7a5230' : undefined} strokeWidth={1 * u} />
                <Line points={[-4 * u, -4 * u, 4 * u, 4 * u]} stroke="#7a5230" strokeWidth={1.4 * u} listening={false} />
                <Line points={[-4 * u, 4 * u, 4 * u, -4 * u]} stroke="#7a5230" strokeWidth={1.4 * u} listening={false} />
                <Text text={cote(pc.z)} x={6 * u} y={-13 * u} fontSize={10.5 * u} fontStyle="bold" fill="#7a5230" stroke="#fbfcf9" strokeWidth={2.5 * u} fillAfterStrokeEnabled listening={false} fontFamily="Inter, system-ui, sans-serif" />
              </Group>
            ))}
            {terrainVisible && montrerCotes && v.terrain.map((p, i) => (
              <Text key={`z${i}`} text={cote(p.z ?? 0)} x={p.x + 8 * u} y={p.y + 6 * u} fontSize={10.5 * u} fontStyle="bold" fill="#7a5230" stroke="#fbfcf9" strokeWidth={2.5 * u} fillAfterStrokeEnabled listening={false} fontFamily="Inter, system-ui, sans-serif" />
            ))}
            {brouillon.length > 0 && (
              <Group listening={false}>
                <Line points={[...brouillon, ...(curseur && s.outil !== 'calibrer' ? [curseur] : [])].flatMap((p) => [p.x, p.y])} stroke="#d35400" strokeWidth={2 * u} dash={[6 * u, 4 * u]}
                  closed={(s.outil === 'mesure' || tracerForme) && brouillon.length >= 2} fill={(s.outil === 'mesure' || tracerForme) && brouillon.length >= 2 ? 'rgba(211,84,0,0.1)' : undefined} />
                {brouillon.map((p, i) => <Circle key={i} x={p.x} y={p.y} radius={4 * u} fill="#d35400" />)}
              </Group>
            )}
          </Group>
          <Transformer ref={trRef} rotationSnaps={[0, 45, 90, 135, 180, 225, 270, 315]} rotationSnapTolerance={6} ignoreStroke keepRatio={false} anchorSize={9} anchorStroke="#1f7a5a" borderStroke="#1f7a5a" anchorCornerRadius={2}
            boundBoxFunc={(a, b) => (Math.abs(b.width) < 6 || Math.abs(b.height) < 6 ? a : b)} />
        </Layer>
      </Stage>

      {!lectureSeule && (
        <div className="plan-outils">
          {OUTILS.map((o) => (
            <button key={o.id} className={s.outil === o.id && !s.placement ? 'actif' : ''} title={`${o.nom} (${o.touche})`} onClick={() => s.set({ outil: o.id, placement: null })}>{o.nom}</button>
          ))}
          <span className="sep" />
          <label title="Pas de la grille magnétique">Grille
            <select id="pas-grille" value={s.pasGrille} onChange={(e) => s.set({ pasGrille: +e.target.value })}>
              {[0.05, 0.1, 0.25, 0.5, 1].map((p) => <option key={p} value={p}>{p * 100} cm</option>)}
            </select>
          </label>
          <label className="coche"><input id="aimant" type="checkbox" checked={s.aimant} onChange={(e) => s.set({ aimant: e.target.checked })} />Aimant</label>
        </div>
      )}
      {!lectureSeule && aide && <div className="plan-aide">{s.placement && <strong>{s.placement.genre === 'ouvrage' ? ouvrage(s.placement.ref)?.nom : s.vegetaux.find((x) => x.id === s.placement!.ref)?.nomCommun} : </strong>}{aide}
        {tracerLigne && brouillon.length >= 2 && <button onClick={() => terminerLigne(brouillon)}>Terminer</button>}
        {s.placement && <button onClick={() => { s.set({ placement: null }); setBrouillon([]) }}>Annuler</button>}
      </div>}
      {s.outil === 'mesure' && brouillon.length > 0 && !lectureSeule && (
        <div className="plan-mesure">Distance : <strong>{fmt(mesureL)} m</strong>{brouillon.length >= 3 && <> · Surface : <strong>{fmt(aire(brouillon))} m²</strong></>}
          {denivele !== null && Math.abs(denivele) >= 0.005 && <> · Dénivelé : <strong>{cote(denivele)} m</strong>{mesureL > 0 && brouillon.length <= 2 && <> (pente {fmt((Math.abs(denivele) / mesureL) * 100, 1)} %)</>}</>}</div>
      )}
      {s.outil === 'calibrer' && brouillon.length === 2 && (
        <form className="plan-mesure" onSubmit={(e) => { e.preventDefault(); validerCalibrage() }}>
          <label htmlFor="calib">Distance réelle entre les deux points (m)</label>
          <input id="calib" autoFocus inputMode="decimal" value={calib} onChange={(e) => setCalib(e.target.value)} />
          <button type="submit">Mettre à l’échelle</button>
        </form>
      )}
      <div className="plan-nord" title={`Nord à ${v.nord}°`}>
        <svg viewBox="-20 -24 40 46" width="40" height="46" style={{ transform: `rotate(${v.nord}deg)` }}>
          <path d="M0,-18 L7,14 L0,8 L-7,14 Z" fill="#2f3a33" /><text x="0" y="-19" fontSize="0" />
        </svg>
        <span>N</span>
      </div>
      <div className="plan-pied">
        <div className="plan-barre"><span style={{ width: barre * cam.zoom }} />{barre >= 1 ? `${barre} m` : `${barre * 100} cm`}</div>
        {curseur && !lectureSeule && <span className="plan-coord">x {fmt(curseur.x)} · y {fmt(curseur.y)}{zCurseur !== null && <> · z {cote(zCurseur)}</>}</span>}
        <span className="plan-echelle">1/{Math.round(PX_PAR_M / cam.zoom)}</span>
        {!lectureSeule && [50, 100, 200].map((e) => (
          <button key={e} className={Math.round(PX_PAR_M / cam.zoom) === e ? 'actif' : ''} title={`Afficher et exporter au 1/${e}`} onClick={() => { s.set({ echelle: e }); const z = PX_PAR_M / e; setCam((k) => ({ zoom: z, x: taille.w / 2 - ((taille.w / 2 - k.x) / k.zoom) * z, y: taille.h / 2 - ((taille.h / 2 - k.y) / k.zoom) * z })) }}>1/{e}</button>
        ))}
        <button title="Zoom arrière" onClick={() => zoomer(1 / 1.3)}>−</button>
        <button title="Zoom avant" onClick={() => zoomer(1.3)}>+</button>
        <button title="Cadrer tout le plan" onClick={cadrer}>Cadrer</button>
      </div>
    </div>
  )
}
