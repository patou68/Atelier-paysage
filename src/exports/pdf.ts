import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import type { Entreprise, Objet, Prix, Projet, Variante, Vec2, Vegetal } from '../modele/types'
import { LOTS, MOIS, ZONES } from '../modele/types'
import { ouvrage } from '../donnees/catalogue'
import { nomLatin } from '../donnees/vegetaux'
import { boite, centreDe, coins, contour, cote, emprise, longueur, rad } from '../calculs/geometrie'
import { courbesDeNiveau, equidistanceAuto, relief } from '../calculs/relief'
import { calculerDevis, calculerMetre } from '../calculs/metre'
import { calendrier } from '../calculs/calendrier'
import { controler } from '../calculs/controles'
import { quantite } from '../calculs/vegetation'
import { calqueDe, ORDRE } from '../vue2d/ObjetPlan'

export interface Contexte { projet: Projet; variante: Variante; vegetaux: Vegetal[]; prix: Prix[]; entreprise: Entreprise; captures: string[] }

const VERT: [number, number, number] = [31, 122, 90]
/** Les polices PDF standard ne connaissent pas les espaces fines ni certains signes typographiques. */
const t = (s: string | number) => String(s).replace(/[   ]/g, ' ').replace(/[’‘]/g, "'").replace(/→/g, '>').replace(/œ/g, 'oe').replace(/Œ/g, 'OE').replace(/…/g, '...').replace(/[“”]/g, '"')
const nb = (n: number, d = 2) => t(n.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }))
const eur = (n: number) => `${nb(n)} €`
const rvb = (hex: string): [number, number, number] => (/^#[0-9a-f]{6}$/i.test(hex) ? [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number] : [150, 150, 150])
const aujourdhui = () => new Date().toLocaleDateString('fr-FR')

function entete(doc: jsPDF, c: Contexte, titre: string) {
  const L = doc.internal.pageSize.getWidth()
  let x = 14
  if (c.entreprise.logo) { try { doc.addImage(c.entreprise.logo, 14, 10, 22, 22, undefined, 'FAST'); x = 40 } catch { /* logo illisible : ignoré */ } }
  doc.setFont('helvetica', 'bold').setFontSize(13).setTextColor(...VERT).text(t(c.entreprise.nom || 'Entreprise de paysage'), x, 16)
  doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(90)
  ;[c.entreprise.adresse, [c.entreprise.telephone, c.entreprise.email].filter(Boolean).join(' · '), c.entreprise.siret && `SIRET ${c.entreprise.siret}`].filter(Boolean).forEach((l, i) => doc.text(t(l as string), x, 21 + i * 4))
  doc.setFont('helvetica', 'bold').setFontSize(15).setTextColor(30).text(t(titre), L - 14, 16, { align: 'right' })
  doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(90)
  ;[c.projet.nom, c.variante.nom, `Édité le ${aujourdhui()}`].forEach((l, i) => doc.text(t(l), L - 14, 21 + i * 4, { align: 'right' }))
  doc.setDrawColor(...VERT).setLineWidth(0.5).line(14, 35, L - 14, 35)
  doc.setFontSize(9).setTextColor(40)
  doc.text(t(`Client : ${c.projet.client.nom || 'non renseigné'}`), 14, 41)
  doc.text(t(`Chantier : ${c.projet.client.adresse || 'non renseigné'}`), 14, 45.5)
  return 52
}

function pieds(doc: jsPDF, c: Contexte) {
  const n = doc.getNumberOfPages()
  for (let i = 1; i <= n; i++) {
    doc.setPage(i)
    const L = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight()
    doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(130).text(t(`${c.entreprise.nom} · ${c.projet.nom} · page ${i}/${n}`), L / 2, H - 6, { align: 'center' })
  }
}

/** Dessin vectoriel du plan à l'échelle. Si l'échelle demandée ne tient pas dans la page, la suivante est retenue. */
function dessinerPlan(doc: jsPDF, c: Contexte, titre: string, echelleVoulue: number, plantation: boolean) {
  const L = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight()
  const marge = 10, hCart = 30
  const zone = { x: marge, y: marge, l: L - 2 * marge, h: H - 2 * marge - hCart }
  const v = c.variante
  const b = boite([...v.terrain, ...v.objets.filter((o) => o.forme !== 'point').flatMap(emprise)])
  const echelle = [echelleVoulue, 50, 100, 200, 250, 500, 1000].filter((e) => e >= echelleVoulue).find((e) => (b.l * 1000) / e <= zone.l - 24 && (b.h * 1000) / e <= zone.h - 16) ?? 1000
  const k = 1000 / echelle
  const ox = zone.x + zone.l / 2 - b.cx * k, oy = zone.y + zone.h / 2 - b.cy * k
  const T = (p: Vec2): [number, number] => [ox + p.x * k, oy + p.y * k]
  const G = (doc as unknown as { GState: new (o: { opacity: number }) => unknown; setGState: (g: unknown) => void })
  const opacite = (o: number) => G.setGState(new G.GState({ opacity: o }))
  const poly = (pts: Vec2[], style: 'S' | 'F' | 'FD', ferme = true) => {
    const q = pts.map(T)
    doc.lines(q.slice(1).map((p, i) => [p[0] - q[i][0], p[1] - q[i][1]]), q[0][0], q[0][1], [1, 1], style, ferme)
  }
  const tirets = (on: boolean) => doc.setLineDashPattern(on ? [1.2, 0.8] : [], 0)
  const metre = calculerMetre(v, c.vegetaux)
  const repere = (id: string) => metre.plantes.find((l) => l.vegetal.id === id)?.repere

  doc.setDrawColor(40).setLineWidth(0.3).rect(zone.x, zone.y, zone.l, zone.h + hCart)
  doc.setFillColor(238, 243, 230).setLineWidth(0.5).setLineDashPattern([4, 1.2, 0.8, 1.2], 0)
  poly(v.terrain, 'FD')
  tirets(false)

  // Courbes de niveau, sous les ouvrages et les plantations
  const rel = relief(v)
  const pasCourbes = v.equidistance || equidistanceAuto(rel)
  const courbes = courbesDeNiveau(rel, pasCourbes, v.terrain)
  for (const c of courbes) {
    doc.setDrawColor(150, 110, 75).setLineWidth(c.maitresse ? 0.22 : 0.12)
    for (const [x1, y1, x2, y2] of c.segments) doc.line(...T({ x: x1, y: y1 }), ...T({ x: x2, y: y2 }))
    const [x1, y1, x2, y2] = c.segments[Math.floor(c.segments.length / 2)]
    const [lx, ly] = T({ x: (x1 + x2) / 2, y: (y1 + y2) / 2 })
    doc.setFont('helvetica', 'normal').setFontSize(5).setTextColor(122, 82, 48).text(nb(c.z, 2), lx, ly - 0.4, { align: 'center' })
  }

  const objets = [...v.objets].sort((a, z) => ORDRE.indexOf(calqueDe(a)) - ORDRE.indexOf(calqueDe(z)) || (a.forme === 'rect' || a.forme === 'poly' ? 0 : 1) - (z.forme === 'rect' || z.forme === 'poly' ? 0 : 1))
  const legende = new Map<string, { nom: string; couleur: string; forme: Objet['forme'] }>()
  for (const o of objets) {
    const m = o.genre === 'ouvrage' ? ouvrage(o.ref) : undefined
    const veg = o.genre === 'vegetal' ? c.vegetaux.find((x) => x.id === o.ref) : undefined
    const supprime = o.statut === 'a_supprimer', existant = o.statut === 'existant'
    const attenue = plantation && !veg
    const couleur = veg ? veg.couleurFeuillage : m?.couleur ?? '#888888'
    const trait: [number, number, number] = supprime ? [192, 57, 43] : existant || attenue ? [130, 130, 130] : [45, 58, 51]
    doc.setDrawColor(...trait).setLineWidth(0.18)
    tirets(supprime)
    if (m && !attenue && o.statut === 'projete') legende.set(m.id, { nom: m.nom, couleur: m.couleur, forme: m.forme })
    if (o.forme === 'rect') {
      doc.setFillColor(...(attenue ? [225, 225, 222] as [number, number, number] : existant && !veg ? [217, 214, 207] as [number, number, number] : rvb(couleur)))
      opacite(veg || m?.rendu === 'pergola' || m?.id === 'plateforme' || m?.id === 'talus' ? 0.4 : supprime ? 0.5 : 0.9)
      poly(coins(o), 'FD')
      opacite(1)
      if (supprime) { const q = coins(o); doc.line(...T(q[0]), ...T(q[2])) }
      const centre = T(o)
      const nom = veg ? (plantation ? `${repere(veg.id)}  ×${quantite(o, veg)}` : `${veg.nomCommun} ×${quantite(o, veg)}`) : m?.nom ?? ''
      if (o.largeur * k > 14 && !(attenue && m?.calque !== 'existant')) doc.setFontSize(plantation && veg ? 7 : 5.5).setFont('helvetica', plantation && veg ? 'bold' : 'normal').setTextColor(30).text(t(nom), centre[0], centre[1] + 0.8, { align: 'center', maxWidth: Math.max(10, o.largeur * k - 2), angle: Math.abs(o.rotation % 180) === 90 ? 90 : 0 })
    } else if (o.forme === 'poly') {
      const c = contour(o)
      doc.setFillColor(...(attenue ? [225, 225, 222] as [number, number, number] : existant && !veg ? [217, 214, 207] as [number, number, number] : rvb(couleur)))
      opacite(veg ? 0.4 : supprime ? 0.5 : 0.9)
      poly(c, 'FD')
      opacite(1)
      const centre = T(centreDe(o.points)), bo = boite(c)
      const nom = veg ? (plantation ? `${repere(veg.id)}  ×${quantite(o, veg)}` : `${veg.nomCommun} ×${quantite(o, veg)}`) : m?.nom ?? ''
      if (bo.l * k > 14 && !(attenue && m?.calque !== 'existant')) doc.setFontSize(plantation && veg ? 7 : 5.5).setFont('helvetica', plantation && veg ? 'bold' : 'normal').setTextColor(30).text(t(nom), centre[0], centre[1] + 0.8, { align: 'center', maxWidth: Math.max(10, bo.l * k - 2) })
    } else if (o.forme === 'ligne' || o.forme === 'cote') {
      if (o.points.length < 2) continue
      if (o.forme === 'cote') {
        doc.setDrawColor(27, 79, 114).setLineWidth(0.15)
        poly(o.points, 'S', false)
        const [a, z] = [T(o.points[0]), T(o.points[1])]
        doc.setFontSize(6).setTextColor(27, 79, 114).text(`${nb(longueur(o.points))} m`, (a[0] + z[0]) / 2 + 1, (a[1] + z[1]) / 2 - 1)
      } else {
        const ep = veg ? veg.largeur * k : Math.max((o.largeur || 0) * k, 0.35)
        doc.setDrawColor(...(supprime ? [192, 57, 43] as [number, number, number] : attenue ? [170, 170, 170] as [number, number, number] : rvb(couleur))).setLineWidth(ep)
        if (m?.calque === 'reseaux') doc.setLineDashPattern([2, 1], 0)
        opacite(veg ? 0.5 : 1)
        poly(o.points, 'S', false)
        opacite(1)
        if (veg) {
          const [a, z] = [T(o.points[0]), T(o.points[o.points.length - 1])]
          const vertical = Math.abs(z[1] - a[1]) > Math.abs(z[0] - a[0])
          doc.setFontSize(plantation ? 7 : 5.5).setFont('helvetica', plantation ? 'bold' : 'normal').setTextColor(30).text(t(plantation ? `${repere(veg.id)}  ×${quantite(o, veg)}` : `${veg.nomCommun} ×${quantite(o, veg)}`), (a[0] + z[0]) / 2 + (vertical ? 0.8 : 0), (a[1] + z[1]) / 2 + (vertical ? 0 : 0.8), { align: 'center', angle: vertical ? 90 : 0 })
        }
      }
    } else {
      const [x, y] = T(o)
      if (veg) {
        const r = Math.max((veg.largeur / 2) * k, 0.8)
        doc.setFillColor(...rvb(couleur)).setDrawColor(...(supprime ? [192, 57, 43] as [number, number, number] : [47, 107, 58] as [number, number, number])).setLineWidth(veg.categorie === 'arbre' ? 0.3 : 0.18)
        opacite(0.4); doc.circle(x, y, r, 'FD'); opacite(1)
        doc.setFillColor(47, 107, 58).circle(x, y, 0.25, 'F')
        if (supprime) { doc.line(x - r * 0.7, y - r * 0.7, x + r * 0.7, y + r * 0.7); doc.line(x - r * 0.7, y + r * 0.7, x + r * 0.7, y - r * 0.7) }
        if (plantation) doc.setFontSize(7).setFont('helvetica', 'bold').setTextColor(20).text(String(repere(veg.id) ?? (existant ? 'E' : '')), x, y + (r > 3 ? -1 : -r - 0.6), { align: 'center' })
        else if (r > 4) doc.setFontSize(5.5).setFont('helvetica', 'normal').setTextColor(30).text(t(veg.nomCommun), x, y + 2.6, { align: 'center', maxWidth: r * 2.4 })
      } else if (m) {
        if (o.rayon && !attenue) { doc.setDrawColor(...rvb(m.couleur)).setLineWidth(0.1).setLineDashPattern([0.8, 0.6], 0); doc.circle(x, y, o.rayon * k, 'S'); tirets(false) }
        doc.setFillColor(...(attenue ? [170, 170, 170] as [number, number, number] : rvb(m.couleur))).circle(x, y, 0.7, 'F')
      }
    }
    tirets(false)
  }
  // Altitudes des sommets et points cotés
  if (!rel.plat || v.pointsCotes.length) {
    doc.setFont('helvetica', 'bold').setFontSize(5.5).setTextColor(122, 82, 48).setDrawColor(122, 82, 48).setLineWidth(0.2)
    for (const p of v.terrain) { const [x, y] = T(p); doc.text(t(cote(p.z ?? 0)), x + 1, y + 2.2) }
    for (const p of v.pointsCotes) { const [x, y] = T(p); doc.line(x - 0.8, y - 0.8, x + 0.8, y + 0.8); doc.line(x - 0.8, y + 0.8, x + 0.8, y - 0.8); doc.text(t(cote(p.z)), x + 1.1, y - 0.8) }
    doc.setFont('helvetica', 'normal')
  }
  // Cotes des côtés du terrain
  doc.setFont('helvetica', 'normal').setFontSize(6).setTextColor(27, 79, 114)
  const ct = boite(v.terrain)
  v.terrain.forEach((a, i) => {
    const z = v.terrain[(i + 1) % v.terrain.length]
    const l = Math.hypot(z.x - a.x, z.y - a.y)
    if (l * k < 12) return
    const mx = (a.x + z.x) / 2, my = (a.y + z.y) / 2
    let nx = -(z.y - a.y) / l, ny = (z.x - a.x) / l
    if ((mx + nx - ct.cx) ** 2 + (my + ny - ct.cy) ** 2 < (mx - ct.cx) ** 2 + (my - ct.cy) ** 2) { nx = -nx; ny = -ny }
    const [x, y] = T({ x: mx, y: my })
    doc.text(`${nb(l)} m`, x + nx * 3.5, y + ny * 3.5 + 0.8, { align: 'center' })
  })
  // Flèche du nord
  const nx = zone.x + zone.l - 10, ny = zone.y + 13, a = rad(v.nord)
  const R = (x: number, y: number): [number, number] => [nx + x * Math.cos(a) - y * Math.sin(a), ny + x * Math.sin(a) + y * Math.cos(a)]
  doc.setFillColor(40, 40, 40).setDrawColor(40, 40, 40).setLineWidth(0.2)
  const [t1, t2, t3] = [R(0, -7), R(2.6, 4), R(-2.6, 4)]
  doc.triangle(t1[0], t1[1], t2[0], t2[1], t3[0], t3[1], 'F')
  const pn = R(0, -8.5)
  doc.setFont('helvetica', 'bold').setFontSize(8).setTextColor(40).text('N', pn[0], pn[1], { align: 'center' })

  // Cartouche : légende à gauche, identification à droite
  const cy = zone.y + zone.h, cl = 92, cx = zone.x + zone.l - cl
  doc.setDrawColor(40).setLineWidth(0.3).line(zone.x, cy, zone.x + zone.l, cy).line(cx, cy, cx, cy + hCart)
  doc.setFont('helvetica', 'bold').setFontSize(10).setTextColor(...VERT).text(t(c.entreprise.nom || 'Entreprise de paysage'), cx + 3, cy + 5.5)
  doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(20).text(t(titre), cx + 3, cy + 11.5)
  doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(60)
  doc.text(t(`${c.projet.nom} · ${v.nom}`), cx + 3, cy + 16, { maxWidth: cl - 6 })
  doc.text(t(`Client : ${c.projet.client.nom}`), cx + 3, cy + 20, { maxWidth: cl - 6 })
  doc.text(t(c.projet.client.adresse), cx + 3, cy + 23.5, { maxWidth: cl - 6 })
  doc.text(t(`Échelle 1/${echelle} · ${doc.internal.pageSize.getWidth() > 300 ? 'A3' : 'A4'} · ${aujourdhui()}`), cx + 3, cy + 27.5)
  const barre = [1, 2, 5, 10, 20, 50].find((m) => m * k >= 18) ?? 50
  const bx = zone.x + zone.l - 4 - barre * k
  doc.setDrawColor(20).setLineWidth(0.3).line(bx, cy + 27, bx + barre * k, cy + 27).line(bx, cy + 26, bx, cy + 28).line(bx + barre * k, cy + 26, bx + barre * k, cy + 28)
  doc.setFontSize(6.5).text(`${barre} m`, bx + (barre * k) / 2, cy + 25.3, { align: 'center' })

  doc.setFont('helvetica', 'bold').setFontSize(7).setTextColor(40).text('LÉGENDE', zone.x + 3, cy + 4.5)
  doc.setFont('helvetica', 'normal').setFontSize(6.3).setTextColor(40)
  const entrees: { nom: string; dessin: (x: number, y: number) => void }[] = [
    { nom: 'Limite de propriété', dessin: (x, y) => { doc.setDrawColor(40).setLineWidth(0.4).setLineDashPattern([2, 0.6, 0.5, 0.6], 0).line(x, y, x + 5, y); tirets(false) } },
    { nom: 'Existant conservé', dessin: (x, y) => { doc.setFillColor(217, 214, 207).setDrawColor(130).setLineWidth(0.15).rect(x, y - 1.3, 5, 2.4, 'FD') } },
    { nom: 'À supprimer', dessin: (x, y) => { doc.setDrawColor(192, 57, 43).setLineWidth(0.2); tirets(true); doc.rect(x, y - 1.3, 5, 2.4, 'S'); tirets(false) } },
    { nom: 'Végétal (emprise à maturité)', dessin: (x, y) => { doc.setFillColor(140, 190, 120).setDrawColor(47, 107, 58).setLineWidth(0.15).circle(x + 2.5, y, 1.4, 'FD') } },
    ...(courbes.length ? [{ nom: t(`Courbe de niveau (tous les ${nb(pasCourbes, 2)} m)`), dessin: (x: number, y: number) => { doc.setDrawColor(150, 110, 75).setLineWidth(0.15).line(x, y, x + 5, y) } }] : []),
    ...(plantation ? [] : [...legende.values()].map((e) => ({ nom: e.nom, dessin: (x: number, y: number) => {
      doc.setFillColor(...rvb(e.couleur)).setDrawColor(...rvb(e.couleur))
      if (e.forme === 'rect') doc.setDrawColor(45, 58, 51).setLineWidth(0.12).rect(x, y - 1.3, 5, 2.4, 'FD')
      else if (e.forme === 'ligne') doc.setLineWidth(0.6).line(x, y, x + 5, y)
      else doc.circle(x + 2.5, y, 0.9, 'F')
    } }))),
  ]
  const parCol = 6, lCol = (cx - zone.x - 6) / Math.max(1, Math.ceil(Math.min(entrees.length, 30) / parCol))
  entrees.slice(0, 30).forEach((e, i) => {
    const x = zone.x + 3 + Math.floor(i / parCol) * Math.max(lCol, 34), y = cy + 8.5 + (i % parCol) * 3.6
    if (x + 30 > cx) return
    e.dessin(x, y)
    doc.setTextColor(40).text(t(e.nom), x + 6.5, y + 0.8, { maxWidth: Math.max(lCol, 34) - 8 })
  })
  if (plantation) doc.setFontSize(6.3).setTextColor(90).text('Les numéros renvoient à la nomenclature en page suivante.', zone.x + 3 + 2 * 40, cy + 9.3)
  return echelle
}

export function pdfPlan(c: Contexte, format: 'a4' | 'a3', echelle: number) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format })
  const e = dessinerPlan(doc, c, 'Plan de masse, état projeté', echelle, false)
  return { doc, echelle: e }
}

export function pdfPlantation(c: Contexte, format: 'a4' | 'a3', echelle: number) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format })
  const e = dessinerPlan(doc, c, 'Plan de plantation', echelle, true)
  const m = calculerMetre(c.variante, c.vegetaux)
  doc.addPage(format, 'portrait')
  const y = entete(doc, c, 'Nomenclature des végétaux')
  autoTable(doc, {
    startY: y, head: [['Rep.', 'Nom latin', 'Nom commun', 'Conditionnement', 'Qté']],
    body: m.plantes.map((l) => [l.repere, t(nomLatin(l.vegetal)), t(l.vegetal.nomCommun), t(l.conditionnement), l.quantite]),
    foot: [['', '', '', 'Total', m.plantes.reduce((s, l) => s + l.quantite, 0)]],
    styles: { fontSize: 8.5, cellPadding: 1.6 }, headStyles: { fillColor: VERT }, footStyles: { fillColor: [235, 240, 233], textColor: 30 },
    columnStyles: { 0: { halign: 'center', fontStyle: 'bold', cellWidth: 12 }, 1: { fontStyle: 'italic' }, 4: { halign: 'right', cellWidth: 16 } }, margin: { left: 14, right: 14 },
  })
  pieds(doc, c)
  return { doc, echelle: e }
}

export function pdfDevis(c: Contexte) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const d = calculerDevis(c.projet, c.variante, c.vegetaux, c.prix)
  const y = entete(doc, c, 'Devis estimatif')
  const corps: (string | number | { content: string; colSpan: number; styles: object })[][] = []
  for (const lot of d.parLot) {
    corps.push([{ content: t(LOTS[lot.lot]), colSpan: 4, styles: { fontStyle: 'bold', fillColor: [235, 240, 233] } }, { content: eur(lot.total), colSpan: 1, styles: { fontStyle: 'bold', halign: 'right', fillColor: [235, 240, 233] } }])
    for (const l of lot.lignes) corps.push([t(l.designation), l.unite, nb(l.quantite), eur(l.pu), eur(l.total)])
  }
  autoTable(doc, {
    startY: y, head: [['Désignation', 'Unité', 'Quantité', 'Prix unitaire HT', 'Total HT']], body: corps as never,
    styles: { fontSize: 8.5, cellPadding: 1.5 }, headStyles: { fillColor: VERT }, columnStyles: { 1: { cellWidth: 14 }, 2: { halign: 'right', cellWidth: 20 }, 3: { halign: 'right', cellWidth: 30 }, 4: { halign: 'right', cellWidth: 28 } }, margin: { left: 14, right: 14 },
  })
  let fy = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6
  if (fy > 250) { doc.addPage(); fy = 20 }
  autoTable(doc, {
    startY: fy, body: [['Total HT', eur(d.ht)], [`TVA ${nb(c.projet.tva, 1)} %`, eur(d.tva)], ['Total TTC', eur(d.ttc)]], theme: 'plain',
    styles: { fontSize: 10, cellPadding: 1.5 }, columnStyles: { 0: { fontStyle: 'bold', halign: 'right' }, 1: { halign: 'right', fontStyle: 'bold', cellWidth: 38 } }, margin: { left: 110, right: 14 },
  })
  fy = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8
  doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(100).text(t('Devis établi à partir du métré du plan. Quantités à confirmer après relevé sur site. Validité : 3 mois.'), 14, fy, { maxWidth: 180 })
  pieds(doc, c)
  return doc
}

export function pdfCarnet(c: Contexte) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  const taches = calendrier(c.variante, c.vegetaux)
  const y = entete(doc, c, "Carnet d'entretien")
  autoTable(doc, {
    startY: y, head: [['Intervention', ...MOIS.map((m) => m.replace('.', ''))]],
    body: taches.map((x) => [t(`${x.type} : ${x.libelle}\n${x.vegetaux.slice(0, 8).join(', ')}${x.vegetaux.length > 8 ? '...' : ''}`), ...MOIS.map((_, i) => (x.mois.includes(i + 1) ? '●' : ''))]),
    styles: { fontSize: 7.5, cellPadding: 1.3, valign: 'middle' }, headStyles: { fillColor: VERT, halign: 'center' },
    columnStyles: Object.fromEntries([[0, { cellWidth: 118 }], ...MOIS.map((_, i) => [i + 1, { halign: 'center', cellWidth: 12.5 }])]), margin: { left: 14, right: 14 },
    didParseCell: (h) => { if (h.section === 'body' && h.column.index > 0) { h.cell.text = ['']; if (taches[h.row.index].mois.includes(h.column.index)) h.cell.styles.fillColor = [143, 196, 170] } },
  })
  const presents = [...new Map(c.variante.objets.filter((o) => o.genre === 'vegetal' && o.statut !== 'a_supprimer').map((o) => [o.ref, c.vegetaux.find((x) => x.id === o.ref)])).values()].filter(Boolean) as Vegetal[]
  doc.addPage('a4', 'landscape')
  doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(30).text('Fiches des végétaux du jardin', 14, 16)
  autoTable(doc, {
    startY: 21, head: [['Végétal', 'Taille adulte', 'Exposition', 'Eau', 'Rusticité', 'Floraison', 'Points de vigilance']],
    body: presents.sort((a, z) => a.nomCommun.localeCompare(z.nomCommun)).map((x) => [t(`${x.nomCommun}\n${nomLatin(x)}`), `${nb(x.hauteur, 1)} × ${nb(x.largeur, 1)} m`, x.exposition.map((e) => ({ S: 'soleil', M: 'mi-ombre', O: 'ombre' })[e]).join(', '),
      x.eau === 'eleve' ? 'élevé' : x.eau, `${x.rusticite} °C`, x.floraisonDebut ? `${MOIS[x.floraisonDebut - 1]} à ${MOIS[x.floraisonFin - 1]}` : '', t(x.toxicite)]),
    styles: { fontSize: 7.5, cellPadding: 1.3 }, headStyles: { fillColor: VERT }, columnStyles: { 0: { cellWidth: 62 }, 6: { cellWidth: 82 } }, margin: { left: 14, right: 14 },
  })
  pieds(doc, c)
  return doc
}

/** Dossier client complet : synthèse, plan, plan de plantation, vues 3D, devis et carnet d'entretien dans des fichiers distincts ; ici la note de synthèse illustrée. */
export function pdfSynthese(c: Contexte) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const d = calculerDevis(c.projet, c.variante, c.vegetaux, c.prix)
  const m = calculerMetre(c.variante, c.vegetaux)
  const zone = ZONES.find((z) => z.id === c.projet.client.zone)
  let y = entete(doc, c, 'Note de synthèse')
  autoTable(doc, {
    startY: y, theme: 'plain', styles: { fontSize: 9, cellPadding: 1.2 }, columnStyles: { 0: { fontStyle: 'bold', cellWidth: 55 } }, margin: { left: 14, right: 14 },
    body: [['Climat', t(zone?.nom ?? '')], ['Sol', t(`${c.projet.client.sol}, pH ${nb(c.projet.client.ph, 1)}`)], ['Exposition dominante', c.projet.client.exposition],
      ...m.surfaces.filter((s) => s.quantite > 0).map((s) => [t(s.designation), `${nb(s.quantite)} ${s.unite}`]),
      ['Végétaux à planter', `${m.plantes.reduce((s, l) => s + l.quantite, 0)} sujets, ${new Set(m.plantes.map((l) => l.vegetal.id)).size} taxons`],
      ['Montant estimé', `${eur(d.ht)} HT, soit ${eur(d.ttc)} TTC`]],
  })
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6
  const alertes = controler(c.variante, c.projet.client, c.vegetaux).filter((a) => a.niveau === 'alerte')
  if (alertes.length) {
    autoTable(doc, { startY: y, head: [['Points à arbitrer avec le client']], body: alertes.slice(0, 12).map((a) => [t(`${a.titre}. ${a.message}`)]), styles: { fontSize: 8, cellPadding: 1.3 }, headStyles: { fillColor: [179, 64, 31] }, margin: { left: 14, right: 14 } })
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6
  }
  for (const cap of c.captures) {
    const p = doc.getImageProperties(cap)
    const l = 182, h = (l * p.height) / p.width
    if (y + h > 285) { doc.addPage(); y = 16 }
    doc.addImage(cap, 'JPEG', 14, y, l, h, undefined, 'FAST')
    y += h + 5
  }
  pieds(doc, c)
  return doc
}
