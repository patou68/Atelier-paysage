import type { Lot, Objet, Prix, Projet, Variante, Vegetal } from '../modele/types'
import { LOTS } from '../modele/types'
import { MATERIAUX, ouvrage } from '../donnees/catalogue'
import { nomLatin } from '../donnees/vegetaux'
import { aire, contour, longueur } from './geometrie'
import { quantite } from './vegetation'
import { cubature, relief } from './relief'

export interface LigneMetre { cle: string; designation: string; unite: string; quantite: number; detail?: string }
export interface LignePlante { vegetal: Vegetal; conditionnement: string; quantite: number; prix: number; repere: number }
export interface Metre {
  surfaces: LigneMetre[]
  ouvrages: (LigneMetre & { lot: Lot; prixId: string; heures: number })[]
  materiaux: (LigneMetre & { lot: Lot; prixId: string })[]
  terrassement: LigneMetre[]
  plantes: LignePlante[]
  heures: Record<Lot, number>
  deblai: number
  remblai: number
}

/** Quantité d'un ouvrage dans son unité de métré. */
export function mesure(o: Objet): { surface: number; lineaire: number } {
  if (o.forme === 'rect' || o.forme === 'poly') { const c = contour(o); return { surface: aire(c), lineaire: longueur(c, true) } }
  if (o.forme === 'ligne' || o.forme === 'cote') return { surface: 0, lineaire: longueur(o.points) }
  return { surface: 0, lineaire: 0 }
}

const MAT_LOT: Record<string, Lot> = { terre: 'plantations', paillage: 'plantations', drainant: 'arrosage' }
const TEMPS_PLANT: Record<Vegetal['categorie'], number> = { arbre: 1.5, arbuste: 0.25, haie: 0.15, grimpante: 0.3, vivace: 0.07, graminee: 0.07, 'couvre-sol': 0.05, potagere: 0.05 }

/** Métré complet d'une variante : seuls les objets projetés sont comptés (l'existant conservé ne l'est pas). */
export function calculerMetre(v: Variante, vegetaux: Vegetal[]): Metre {
  const ouv = new Map<string, Metre['ouvrages'][number]>()
  const mat = new Map<string, number>()
  const plantes = new Map<string, LignePlante>()
  const heures = Object.fromEntries(Object.keys(LOTS).map((k) => [k, 0])) as Record<Lot, number>
  const rel = relief(v)
  let deblai = 0, remblai = 0, sMineral = 0, sVegetal = 0, sPelouse = 0, sEau = 0, demolition = 0
  const ajoutMat = (id: string, vol: number) => mat.set(id, (mat.get(id) ?? 0) + vol)

  for (const o of v.objets) {
    if (o.statut === 'a_supprimer') { if (o.genre === 'ouvrage') demolition += mesure(o).surface; continue }
    if (o.genre === 'ouvrage') {
      const m = ouvrage(o.ref)
      if (!m) continue
      const { surface, lineaire } = mesure(o)
      if (m.forme === 'rect' && m.calque !== 'reseaux' && !['plateforme', 'talus'].includes(m.id)) {
        if (m.id === 'pelouse') sPelouse += surface
        else if (m.id === 'bassin') sEau += surface
        else if (m.id !== 'batiment') sMineral += surface
      }
      if (o.statut !== 'projete') continue
      const q = m.unite === 'm²' ? surface : m.unite === 'ml' ? lineaire : 1
      const e = ouv.get(m.id) ?? { cle: m.id, designation: m.nom, unite: m.unite, quantite: 0, lot: m.lot, prixId: m.prix, heures: 0 }
      e.quantite += q
      e.heures += q * m.temps
      ouv.set(m.id, e)
      heures[m.lot] += q * m.temps
      const emprise = m.forme === 'rect' ? surface : lineaire * Math.max(o.largeur || m.largeur, m.id === 'drain' ? 0.3 : 0.2)
      for (const c of m.couches) {
        const vol = emprise * c.epaisseur
        ajoutMat(c.materiau, vol)
        if (m.rendu !== 'bac') deblai += vol
      }
      if (m.id === 'bassin') deblai += surface * (o.hauteur || m.hauteur)
      if (m.id === 'tuyau-pe' || m.id === 'cable') deblai += lineaire * 0.2 * 0.4
      // Modelage du terrain : volumes calculés par rapport au terrain naturel (altitudes des sommets et points cotés).
      if (m.id === 'plateforme' || m.id === 'talus') { const c = cubature(o, rel); remblai += c.remblai; deblai += c.deblai }
    } else if (o.genre === 'vegetal') {
      const veg = vegetaux.find((x) => x.id === o.ref)
      if (!veg) continue
      const n = quantite(o, veg)
      if (o.forme === 'rect' || o.forme === 'poly') sVegetal += aire(contour(o))
      if (o.statut !== 'projete') continue
      if (o.forme === 'rect' || o.forme === 'poly') { const s = aire(contour(o)); ajoutMat('terre', s * 0.2); ajoutMat('paillage', s * 0.07) }
      else if (o.forme === 'ligne') { const l = longueur(o.points); ajoutMat('terre', l * 0.6 * 0.15); ajoutMat('paillage', l * 0.8 * 0.07) }
      else if (veg.categorie === 'arbre') { ajoutMat('terre', 0.6); deblai += 0.8 }
      else if (veg.hauteur > 0.8) ajoutMat('terre', 0.05)
      const cond = o.conditionnement || veg.conditionnements[0]?.code || ''
      const cle = `${veg.id}|${cond}`
      const l = plantes.get(cle) ?? { vegetal: veg, conditionnement: cond, quantite: 0, prix: veg.conditionnements.find((c) => c.code === cond)?.prix ?? 0, repere: 0 }
      l.quantite += n
      plantes.set(cle, l)
      heures.plantations += n * TEMPS_PLANT[veg.categorie]
    }
  }

  const listePlantes = [...plantes.values()].sort((a, b) => nomLatin(a.vegetal).localeCompare(nomLatin(b.vegetal)))
  const reperes = new Map<string, number>()
  for (const l of listePlantes) { if (!reperes.has(l.vegetal.id)) reperes.set(l.vegetal.id, reperes.size + 1); l.repere = reperes.get(l.vegetal.id)! }

  const sTerrain = aire(v.terrain)
  const terrassement: LigneMetre[] = []
  if (deblai > 0.01) terrassement.push({ cle: 'terr-deblai', designation: 'Déblai et évacuation (décaissements, fosses, tranchées, modelage)', unite: 'm³', quantite: deblai })
  if (remblai > 0.01) terrassement.push({ cle: 'terr-remblai', designation: 'Remblai d’apport compacté (plateformes, talus)', unite: 'm³', quantite: remblai })
  if (demolition > 0.01) terrassement.push({ cle: 'demolition', designation: 'Surfaces d’ouvrages à déposer', unite: 'm²', quantite: demolition })

  return {
    surfaces: [
      { cle: 'terrain', designation: 'Surface du terrain', unite: 'm²', quantite: sTerrain },
      { cle: 'perimetre', designation: 'Périmètre du terrain', unite: 'ml', quantite: longueur(v.terrain, true) },
      { cle: 'mineral', designation: 'Surfaces minérales (terrasses, allées, structures)', unite: 'm²', quantite: sMineral },
      { cle: 'pelouse', designation: 'Gazon', unite: 'm²', quantite: sPelouse },
      { cle: 'massifs', designation: 'Massifs plantés', unite: 'm²', quantite: sVegetal },
      { cle: 'eau', designation: 'Bassins', unite: 'm²', quantite: sEau },
    ],
    ouvrages: [...ouv.values()],
    materiaux: MATERIAUX.filter((m) => (mat.get(m.id) ?? 0) > 0.001).map((m) => ({ cle: m.id, designation: m.nom, unite: 'm³', quantite: mat.get(m.id)!, lot: MAT_LOT[m.id] ?? 'maconnerie', prixId: `mat-${m.id}` })),
    terrassement, plantes: listePlantes, heures, deblai, remblai,
  }
}

export interface LigneDevis { lot: Lot; designation: string; unite: string; quantite: number; cout: number; pu: number; total: number }
export interface Devis { lignes: LigneDevis[]; parLot: { lot: Lot; total: number; lignes: LigneDevis[] }[]; debourse: number; ht: number; tva: number; ttc: number; marge: number }

/** Devis dérivé du métré : prix de vente = coût × (1 + marge). Recalculé à chaque modification du plan. */
export function calculerDevis(p: Projet, v: Variante, vegetaux: Vegetal[], prix: Prix[]): Devis {
  const m = calculerMetre(v, vegetaux)
  const pr = (id: string) => prix.find((x) => x.id === id)?.prix ?? 0
  const k = 1 + p.marge / 100
  const lignes: LigneDevis[] = []
  const add = (lot: Lot, designation: string, unite: string, quantite: number, cout: number) => {
    if (quantite <= 0.0001) return
    const q = Math.round(quantite * 100) / 100
    const pu = Math.round(cout * k * 100) / 100
    lignes.push({ lot, designation, unite, quantite: q, cout, pu, total: Math.round(q * pu * 100) / 100 })
  }
  for (const t of m.terrassement) if (t.cle !== 'demolition') add('terrassement', t.designation, t.unite, t.quantite, pr(t.cle))
  for (const o of m.ouvrages) if (pr(o.prixId) > 0) add(o.lot, `${o.designation}, fourniture`, o.unite, o.quantite, pr(o.prixId))
  for (const x of m.materiaux) add(x.lot, x.designation, x.unite, x.quantite, pr(x.prixId))
  for (const l of m.plantes) add('plantations', `${nomLatin(l.vegetal)} (${l.vegetal.nomCommun}), ${l.conditionnement}`, 'u', l.quantite, l.prix)
  for (const lot of Object.keys(LOTS) as Lot[]) {
    const taux = lot === 'maconnerie' || lot === 'terrassement' ? pr('mo-macon') : pr('mo-paysagiste')
    add(lot, 'Main-d’œuvre de mise en œuvre', 'h', m.heures[lot], taux)
  }
  for (const l of v.lignesLibres) add(l.lot, l.designation, l.unite, l.quantite, l.prixUnitaire)
  const parLot = (Object.keys(LOTS) as Lot[]).map((lot) => { const ls = lignes.filter((l) => l.lot === lot); return { lot, lignes: ls, total: ls.reduce((s, l) => s + l.total, 0) } }).filter((x) => x.lignes.length)
  const ht = parLot.reduce((s, l) => s + l.total, 0)
  const debourse = lignes.reduce((s, l) => s + l.quantite * l.cout, 0)
  const tva = Math.round(ht * p.tva) / 100
  return { lignes, parLot, debourse, ht, tva, ttc: ht + tva, marge: ht - debourse }
}
