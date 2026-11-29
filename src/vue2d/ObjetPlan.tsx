import { Circle, Group, Line, Rect, Shape, Text } from 'react-konva'
import type Konva from 'konva'
import type { Calque, Objet, Vegetal } from '../modele/types'
import { ouvrage } from '../donnees/catalogue'
import { boite, centreDe, contour, dist, fmt, longueur } from '../calculs/geometrie'
import { quantite } from '../calculs/vegetation'

export function calqueDe(o: Objet): Calque {
  if (o.genre === 'cote') return 'cotations'
  if (o.statut !== 'projete') return 'existant'
  if (o.genre === 'vegetal') return 'vegetaux'
  return ouvrage(o.ref)?.calque ?? 'constructions'
}

export const ORDRE: Calque[] = ['terrain', 'existant', 'constructions', 'reseaux', 'vegetaux', 'cotations']
const ROUGE = '#c0392b'

interface Props {
  o: Objet
  veg?: Vegetal
  /** taille d'un pixel écran en mètres */
  u: number
  selectionne: boolean
  actif: boolean
  aimant: (n: number) => number
  surSelection: (id: string, ajout: boolean) => void
  surDebut: () => void
  surDeplace: (id: string, dx: number, dy: number) => void
  surPoints: (id: string, pts: Objet['points']) => void
  surTransforme: (id: string, patch: Partial<Objet>) => void
}

/** Dessin d'un objet sur le plan, selon sa forme, son statut et les conventions de plan paysager. */
export function ObjetPlan({ o, veg, u, selectionne, actif, aimant, surSelection, surDebut, surDeplace, surPoints, surTransforme }: Props) {
  const m = o.genre === 'ouvrage' ? ouvrage(o.ref) : undefined
  const supprime = o.statut === 'a_supprimer'
  const existant = o.statut === 'existant'
  const trait = supprime ? ROUGE : existant ? '#6b6f6a' : '#2f3a33'
  const tirets = supprime ? [6 * u, 4 * u] : undefined
  const opacite = supprime ? 0.55 : 1
  const police = 11 * u
  const commun = {
    id: o.id, name: 'objet', listening: actif, draggable: actif, opacity: opacite,
    onMouseDown: (e: Konva.KonvaEventObject<MouseEvent>) => surSelection(o.id, e.evt.shiftKey),
    onTap: () => surSelection(o.id, false),
    onDragStart: (e: Konva.KonvaEventObject<DragEvent>) => { if (e.target === e.currentTarget) surDebut() },
    onDragMove: (e: Konva.KonvaEventObject<DragEvent>) => { if (e.target === e.currentTarget && o.forme !== 'ligne' && o.forme !== 'cote' && o.forme !== 'poly') e.target.position({ x: aimant(e.target.x()), y: aimant(e.target.y()) }) },
  }
  const halo = selectionne ? { shadowColor: '#1f7a5a', shadowBlur: 10, shadowOpacity: 0.9 } : {}
  const etiquette = (texte: string, largeurM: number, y = 0, couleur = '#1f2a24') =>
    largeurM / u > 46 ? <Text text={texte} fontSize={police} fill={couleur} width={largeurM} x={-largeurM / 2} y={y - police / 2} align="center" wrap="none" ellipsis listening={false} fontFamily="Inter, system-ui, sans-serif" /> : null

  if (o.forme === 'rect') {
    const couleur = veg ? veg.couleurFeuillage : m?.couleur ?? '#cccccc'
    const nom = veg ? `${veg.nomCommun} ×${quantite(o, veg)}` : m?.nom ?? ''
    const leger = !!veg || m?.rendu === 'pergola' || m?.id === 'plateforme' || m?.id === 'talus'
    return (
      <Group {...commun} x={o.x} y={o.y} rotation={o.rotation}
        onDragEnd={(e) => { if (e.target === e.currentTarget) surDeplace(o.id, e.target.x() - o.x, e.target.y() - o.y) }}
        onTransformEnd={(e) => {
          const n = e.target
          const patch = { x: n.x(), y: n.y(), rotation: Math.round(n.rotation()), largeur: Math.max(0.1, aimant(o.largeur * n.scaleX())), profondeur: Math.max(0.1, aimant(o.profondeur * n.scaleY())) }
          n.scaleX(1); n.scaleY(1)
          surTransforme(o.id, patch)
        }}>
        <Rect x={-o.largeur / 2} y={-o.profondeur / 2} width={o.largeur} height={o.profondeur} fill={existant && !veg ? '#d9d6cf' : couleur} opacity={leger ? 0.38 : 0.92}
          stroke={veg ? '#2f6b3a' : trait} strokeWidth={(selectionne ? 2.2 : 1.2) * u} dash={veg ? [5 * u, 3 * u] : tirets} cornerRadius={veg ? Math.min(o.largeur, o.profondeur) * 0.25 : 0} {...halo} />
        {m?.rendu === 'pergola' && Array.from({ length: Math.max(2, Math.round(o.largeur / 0.5)) }, (_, i) => {
          const x = -o.largeur / 2 + (o.largeur * (i + 0.5)) / Math.max(2, Math.round(o.largeur / 0.5))
          return <Line key={i} points={[x, -o.profondeur / 2, x, o.profondeur / 2]} stroke={m.couleur} strokeWidth={2 * u} listening={false} />
        })}
        {m?.id === 'talus' && <Line points={[-o.largeur / 2 + 0.1, 0, o.largeur / 2 - 0.1, 0]} stroke="#4a6b3a" strokeWidth={1.5 * u} listening={false} />}
        {m?.rendu === 'abri' && <Line points={[-o.largeur / 2, -o.profondeur / 2, o.largeur / 2, o.profondeur / 2, o.largeur / 2, -o.profondeur / 2, -o.largeur / 2, o.profondeur / 2]} stroke={trait} strokeWidth={0.7 * u} listening={false} opacity={0.5} />}
        {supprime && <Line points={[-o.largeur / 2, -o.profondeur / 2, o.largeur / 2, o.profondeur / 2]} stroke={ROUGE} strokeWidth={1.5 * u} listening={false} />}
        {etiquette(nom, o.largeur)}
        {(o.altitude > 0 || (o.altitudeFin ?? 0) > 0) && etiquette(m?.id === 'talus' ? `${fmt(o.altitude)} → ${fmt(o.altitudeFin ?? 0)} m` : `+${fmt(o.altitude)} m`, o.largeur, police * 1.3, '#4a5a52')}
      </Group>
    )
  }

  if (o.forme === 'poly') {
    // Forme libre : contour (lissé ou non) rempli comme un rectangle, sommets éditables une fois sélectionnée.
    const c = contour(o)
    const couleur = veg ? veg.couleurFeuillage : existant ? '#d9d6cf' : m?.couleur ?? '#cccccc'
    const centre = centreDe(o.points)
    const b = boite(c)
    const nom = veg ? `${veg.nomCommun} ×${quantite(o, veg)}` : m?.nom ?? ''
    return (
      <Group {...commun}
        onDragEnd={(e) => { if (e.target !== e.currentTarget) return; const dx = aimant(e.target.x()), dy = aimant(e.target.y()); e.target.position({ x: 0, y: 0 }); surDeplace(o.id, dx, dy) }}
        onDblClick={(e) => {
          // Double-clic sur la forme : nouveau sommet sur le côté le plus proche.
          const st = e.target.getStage()!, tr = (e.currentTarget as Konva.Group).getAbsoluteTransform().copy().invert()
          const p = tr.point(st.getPointerPosition()!)
          const n = o.points.length
          let meilleur = 0, dmin = Infinity
          for (let i = 0; i < n; i++) { const a = o.points[i], q = o.points[(i + 1) % n]; const d = dist(p, a) + dist(p, q) - dist(a, q); if (d < dmin) { dmin = d; meilleur = i } }
          surDebut()
          surPoints(o.id, [...o.points.slice(0, meilleur + 1), { x: aimant(p.x), y: aimant(p.y) }, ...o.points.slice(meilleur + 1)])
        }}>
        <Line points={c.flatMap((p) => [p.x, p.y])} closed fill={couleur} opacity={veg ? 0.38 : 0.92} stroke={veg ? '#2f6b3a' : trait} strokeWidth={(selectionne ? 2.2 : 1.2) * u}
          dash={veg ? [5 * u, 3 * u] : tirets} {...halo} />
        {supprime && <Line points={[b.minX, b.minY, b.maxX, b.maxY]} stroke={ROUGE} strokeWidth={1.5 * u} listening={false} />}
        {b.l / u > 46 && <Text text={nom} fontSize={police} fill="#1f2a24" width={b.l} x={centre.x - b.l / 2} y={centre.y - police / 2} align="center" wrap="none" ellipsis listening={false} fontFamily="Inter, system-ui, sans-serif" />}
        {selectionne && actif && o.lisse && <Line points={o.points.flatMap((p) => [p.x, p.y])} closed stroke="#1f7a5a" strokeWidth={0.8 * u} dash={[4 * u, 3 * u]} listening={false} />}
        {selectionne && actif && o.points.map((p, i) => (
          <Circle key={i} x={p.x} y={p.y} radius={5.5 * u} fill="#ffffff" stroke="#1f7a5a" strokeWidth={1.5 * u} draggable
            onDragStart={(e) => { e.cancelBubble = true; surDebut() }}
            onDragMove={(e) => { e.cancelBubble = true; const x = aimant(e.target.x()), y = aimant(e.target.y()); e.target.position({ x, y }); surPoints(o.id, o.points.map((q, j) => (j === i ? { x, y } : q))) }}
            onDragEnd={(e) => { e.cancelBubble = true }}
            onDblClick={(e) => { e.cancelBubble = true; if (o.points.length > 3) { surDebut(); surPoints(o.id, o.points.filter((_, j) => j !== i)) } }} />
        ))}
      </Group>
    )
  }

  if (o.forme === 'ligne' || o.forme === 'cote') {
    const pts = o.points.flatMap((p) => [p.x, p.y])
    const estCote = o.forme === 'cote'
    const reseau = m?.calque === 'reseaux'
    const epaisseur = estCote ? 1 * u : veg ? veg.largeur : Math.max(o.largeur || 0, 2.5 * u)
    const couleur = estCote ? '#1b4f72' : veg ? veg.couleurFeuillage : supprime ? ROUGE : existant ? '#8a8d88' : m?.couleur ?? '#555'
    const l = longueur(o.points)
    const a = o.points[0], b = o.points[o.points.length - 1]
    const milieu = o.points.length ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : { x: 0, y: 0 }
    let angle = o.points.length > 1 ? (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI : 0
    if (angle > 90 || angle < -90) angle += 180
    const texte = estCote ? `${fmt(l)} m` : veg ? `${veg.nomCommun} ×${quantite(o, veg)}` : ''
    return (
      <Group {...commun}
        onDragEnd={(e) => { if (e.target !== e.currentTarget) return; const dx = aimant(e.target.x()), dy = aimant(e.target.y()); e.target.position({ x: 0, y: 0 }); surDeplace(o.id, dx, dy) }}
        onDblClick={(e) => {
          // Double-clic sur la ligne : insère un sommet sur le segment le plus proche.
          if (estCote) return
          const st = e.target.getStage()!, tr = (e.currentTarget as Konva.Group).getAbsoluteTransform().copy().invert()
          const p = tr.point(st.getPointerPosition()!)
          let meilleur = 0, dmin = Infinity
          for (let i = 0; i < o.points.length - 1; i++) { const d = dist(p, o.points[i]) + dist(p, o.points[i + 1]) - dist(o.points[i], o.points[i + 1]); if (d < dmin) { dmin = d; meilleur = i } }
          surDebut()
          surPoints(o.id, [...o.points.slice(0, meilleur + 1), { x: aimant(p.x), y: aimant(p.y) }, ...o.points.slice(meilleur + 1)])
        }}>
        <Line points={pts} stroke={couleur} strokeWidth={epaisseur} opacity={veg ? 0.5 : 1} lineCap={veg ? 'round' : 'butt'} lineJoin="round" dash={reseau && !veg ? [8 * u, 4 * u] : tirets}
          hitStrokeWidth={Math.max(epaisseur, 14 * u)} {...halo} />
        {veg && <Line points={pts} stroke="#2f6b3a" strokeWidth={1 * u} dash={[4 * u, 3 * u]} listening={false} />}
        {selectionne && !veg && <Line points={pts} stroke="#1f7a5a" strokeWidth={1 * u} listening={false} />}
        {estCote && o.points.map((p, i) => <Line key={i} points={[p.x - 5 * u, p.y + 5 * u, p.x + 5 * u, p.y - 5 * u]} stroke={couleur} strokeWidth={1.5 * u} listening={false} />)}
        {texte && l / u > 40 && <Text text={texte} x={milieu.x} y={milieu.y} rotation={angle} offsetX={60 * u} offsetY={estCote ? police * 1.4 : police / 2} width={120 * u} align="center" fontSize={police} fill={estCote ? couleur : '#1f2a24'} fontStyle={estCote ? 'bold' : 'normal'} listening={false} fontFamily="Inter, system-ui, sans-serif" />}
        {selectionne && actif && o.points.map((p, i) => (
          <Circle key={i} x={p.x} y={p.y} radius={5.5 * u} fill="#ffffff" stroke="#1f7a5a" strokeWidth={1.5 * u} draggable
            onDragStart={(e) => { e.cancelBubble = true; surDebut() }}
            onDragMove={(e) => { e.cancelBubble = true; const x = aimant(e.target.x()), y = aimant(e.target.y()); e.target.position({ x, y }); surPoints(o.id, o.points.map((q, j) => (j === i ? { x, y } : q))) }}
            onDragEnd={(e) => { e.cancelBubble = true }}
            onDblClick={(e) => { e.cancelBubble = true; if (o.points.length > 2) { surDebut(); surPoints(o.id, o.points.filter((_, j) => j !== i)) } }} />
        ))}
      </Group>
    )
  }

  // Forme ponctuelle : végétal isolé (emprise à maturité), asperseur, luminaire, équipement.
  const fin = (e: Konva.KonvaEventObject<DragEvent>) => { if (e.target === e.currentTarget) surDeplace(o.id, e.target.x() - o.x, e.target.y() - o.y) }
  if (veg) {
    const r = Math.max(veg.largeur / 2, 5 * u)
    const contour = supprime ? ROUGE : existant ? '#6b6f6a' : '#2f6b3a'
    const ligneux = veg.categorie === 'arbuste' || veg.categorie === 'haie'
    return (
      <Group {...commun} x={o.x} y={o.y} onDragEnd={fin}>
        {ligneux ? (
          <Shape fill={veg.couleurFeuillage} opacity={0.4} stroke={contour} strokeWidth={1.2 * u} dash={tirets} {...halo}
            sceneFunc={(ctx, shape) => {
              // Contour festonné, symbole conventionnel de l'arbuste.
              const n = 9
              ctx.beginPath()
              for (let i = 0; i <= n; i++) {
                const a0 = (i / n) * Math.PI * 2, a1 = ((i + 0.5) / n) * Math.PI * 2, a2 = ((i + 1) / n) * Math.PI * 2
                if (i === 0) ctx.moveTo(Math.cos(a0) * r * 0.88, Math.sin(a0) * r * 0.88)
                ctx.quadraticCurveTo(Math.cos(a1) * r * 1.12, Math.sin(a1) * r * 1.12, Math.cos(a2) * r * 0.88, Math.sin(a2) * r * 0.88)
              }
              ctx.closePath()
              ctx.fillStrokeShape(shape)
            }} />
        ) : (
          <Circle radius={r} fill={veg.couleurFeuillage} opacity={0.4} stroke={contour} strokeWidth={(veg.categorie === 'arbre' ? 1.6 : 1) * u} dash={tirets} {...halo} />
        )}
        {veg.categorie === 'arbre' && <Line points={[-r * 0.25, 0, r * 0.25, 0]} stroke={contour} strokeWidth={1 * u} listening={false} />}
        {veg.categorie === 'arbre' && <Line points={[0, -r * 0.25, 0, r * 0.25]} stroke={contour} strokeWidth={1 * u} listening={false} />}
        <Circle radius={Math.max(1.6 * u, veg.categorie === 'arbre' ? 0.12 : 0.03)} fill={contour} listening={false} />
        {supprime && <Line points={[-r * 0.7, -r * 0.7, r * 0.7, r * 0.7, 0, 0, -r * 0.7, r * 0.7, r * 0.7, -r * 0.7]} stroke={ROUGE} strokeWidth={1.5 * u} listening={false} />}
        {etiquette(veg.nomCommun, Math.max(r * 2, 70 * u), r > 30 * u ? police * 1.2 : r + police)}
      </Group>
    )
  }
  const couleur = m?.couleur ?? '#555'
  const lumiere = m?.rendu === 'luminaire'
  return (
    <Group {...commun} x={o.x} y={o.y} onDragEnd={fin}>
      {!!o.rayon && <Circle radius={o.rayon} fill={lumiere ? '#f2c94c' : '#2a7ab0'} opacity={lumiere ? 0.16 : 0.1} stroke={couleur} strokeWidth={0.8 * u} dash={[4 * u, 3 * u]} listening={false} />}
      <Circle radius={Math.max((o.largeur || 0.2) / 2, 5 * u)} fill={supprime ? ROUGE : couleur} stroke="#ffffff" strokeWidth={1.2 * u} hitStrokeWidth={12 * u} {...halo} />
      {m?.rendu === 'asperseur' && o.secteur ? <Text text={`S${o.secteur}`} fontSize={police * 0.9} x={7 * u} y={-police * 1.4} fill={couleur} listening={false} /> : null}
    </Group>
  )
}
