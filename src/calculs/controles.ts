import type { Client, Objet, Variante, Vegetal, Vec2 } from '../modele/types'
import { ZONES } from '../modele/types'
import { ouvrage } from '../donnees/catalogue'
import { contour, dist, distPolyligne, distRect, fmt } from './geometrie'

export interface Alerte { objet: string; niveau: 'alerte' | 'conseil'; titre: string; message: string }

const EXPO: Record<Client['exposition'], string> = { soleil: 'S', 'mi-ombre': 'M', ombre: 'O' }
const NOM_EXPO: Record<string, string> = { S: 'soleil', M: 'mi-ombre', O: 'ombre' }

function positions(o: Objet): Vec2[] {
  if (o.forme === 'point') return [{ x: o.x, y: o.y }]
  if (o.forme === 'rect' || o.forme === 'poly') return contour(o)
  return o.points
}

/** Contrôles de cohérence botanique et réglementaire d'une variante. */
export function controler(v: Variante, client: Client, vegetaux: Vegetal[]): Alerte[] {
  const alertes: Alerte[] = []
  const zone = ZONES.find((z) => z.id === client.zone) ?? ZONES[1]
  const actifs = v.objets.filter((o) => o.statut !== 'a_supprimer')
  const plantes = actifs.filter((o) => o.genre === 'vegetal')
  const fiche = (o: Objet) => vegetaux.find((x) => x.id === o.ref)
  const constructions = actifs.filter((o) => o.genre === 'ouvrage' && o.forme === 'rect' && ['batiment', 'abri', 'bassin', 'terrasse-pierre', 'terrasse-beton', 'terrasse-bois', 'pergola'].includes(o.ref))
  const murs = actifs.filter((o) => o.genre === 'ouvrage' && o.forme === 'ligne' && ['muret-pierre', 'soutenement', 'mur-existant'].includes(o.ref))
  const reseaux = actifs.filter((o) => o.genre === 'ouvrage' && o.forme === 'ligne' && ouvrage(o.ref)?.calque === 'reseaux')
  const dejaVu = new Set<string>()

  for (const o of plantes) {
    const f = fiche(o)
    if (!f) continue
    const nom = f.nomCommun
    const cle = `${f.id}`
    if (o.statut === 'projete' && !dejaVu.has(cle)) {
      // Contrôles liés à la fiche : signalés une fois par espèce, sur le premier objet rencontré.
      dejaVu.add(cle)
      if (!f.exposition.includes(EXPO[client.exposition]))
        alertes.push({ objet: o.id, niveau: 'alerte', titre: `${nom} : exposition inadaptée`, message: `Le jardin est en situation de ${client.exposition}, la plante demande : ${f.exposition.map((e) => NOM_EXPO[e]).join(', ')}.` })
      if (!f.sols.includes('tous') && !f.sols.includes(client.sol))
        alertes.push({ objet: o.id, niveau: 'alerte', titre: `${nom} : sol inadapté`, message: `Sol ${client.sol} ; la plante préfère un sol ${f.sols.join(', ')}.` })
      if (client.ph < f.phMin - 0.05 || client.ph > f.phMax + 0.05)
        alertes.push({ objet: o.id, niveau: 'alerte', titre: `${nom} : pH inadapté`, message: `pH du sol ${fmt(client.ph, 1)} ; plage tolérée ${fmt(f.phMin, 1)} à ${fmt(f.phMax, 1)}.` })
      const annuelle = f.categorie === 'potagere' && f.rusticite > -6
      if (!annuelle && f.rusticite > zone.tempMin)
        alertes.push({ objet: o.id, niveau: 'alerte', titre: `${nom} : rusticité insuffisante`, message: `Résiste jusqu’à ${f.rusticite} °C, la zone peut descendre à ${zone.tempMin} °C.` })
      if (f.toxicite)
        alertes.push({ objet: o.id, niveau: 'conseil', titre: `${nom} : à signaler au client`, message: f.toxicite })
      if (!f.verifiee)
        alertes.push({ objet: o.id, niveau: 'conseil', titre: `${nom} : fiche à vérifier`, message: 'Données générées automatiquement, non encore validées par vos soins.' })
    }
    if (o.statut !== 'projete') continue

    // Distance aux limites de propriété (article 671 du Code civil) : 0,50 m si la plante reste sous 2 m, 2 m au-delà.
    if (v.terrain.length >= 3) {
      const d = Math.min(...positions(o).map((p) => distPolyligne(p, v.terrain, true)))
      const mini = f.hauteur > 2 ? 2 : 0.5
      if (d < mini - 0.01)
        alertes.push({ objet: o.id, niveau: 'alerte', titre: `${nom} : trop près de la limite`, message: `À ${fmt(d)} m de la limite de propriété. Hauteur adulte ${fmt(f.hauteur, 1)} m : distance minimale ${fmt(mini, 1)} m (Code civil, art. 671, sauf usage local ou taille maintenue sous 2 m).` })
    }
    if (o.forme !== 'point') continue
    const p = { x: o.x, y: o.y }
    if (f.categorie === 'arbre' || f.hauteur >= 6) {
      const mini = Math.max(2, Math.min(6, f.largeur / 2))
      for (const c of constructions) {
        if (c.ref === 'pergola') continue
        const d = distRect(p, c)
        if (d < mini) { alertes.push({ objet: o.id, niveau: 'alerte', titre: `${nom} : trop près d’une construction`, message: `À ${fmt(d)} m de « ${ouvrage(c.ref)?.nom} ». Prévoir au moins ${fmt(mini, 1)} m (demi-envergure adulte, racines et ombre).` }); break }
      }
      for (const m of murs) {
        const d = distPolyligne(p, m.points)
        if (d < 1.5) { alertes.push({ objet: o.id, niveau: 'alerte', titre: `${nom} : trop près d’un mur`, message: `À ${fmt(d)} m de « ${ouvrage(m.ref)?.nom} ». Prévoir au moins 1,50 m.` }); break }
      }
      for (const r of reseaux) {
        const d = distPolyligne(p, r.points)
        if (d < 1.5) { alertes.push({ objet: o.id, niveau: 'alerte', titre: `${nom} : trop près d’un réseau`, message: `À ${fmt(d)} m de « ${ouvrage(r.ref)?.nom} ». Prévoir au moins 1,50 m ou une protection anti-racines.` }); break }
      }
    }
    for (const a of plantes) {
      if (a.id <= o.id || a.forme !== 'point' || a.statut === 'a_supprimer') continue
      const fa = fiche(a)
      if (!fa) continue
      const d = dist(p, { x: a.x, y: a.y })
      const mini = ((f.largeur + fa.largeur) / 2) * 0.6
      if (d < mini) alertes.push({ objet: o.id, niveau: 'alerte', titre: `${nom} et ${fa.nomCommun} : plantation trop serrée`, message: `Distance ${fmt(d)} m ; à maturité les deux sujets demandent environ ${fmt(mini, 1)} m.` })
    }
  }
  return alertes.sort((a, b) => (a.niveau === b.niveau ? 0 : a.niveau === 'alerte' ? -1 : 1))
}
