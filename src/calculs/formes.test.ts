import { describe, expect, it } from 'vitest'
import { aire, contour, dansPolygone, lisser, longueur } from './geometrie'
import { quantite } from './vegetation'
import { calculerMetre } from './metre'
import { controler } from './controles'
import { vegetauxInitiaux } from '../donnees/vegetaux'
import { projetExemple } from '../donnees/exemple'
import { lireFichierProjet, enveloppeProjet } from '../modele/migrations'
import type { Objet } from '../modele/types'

const vegetaux = vegetauxInitiaux()
const carre = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 4 }]
const forme = (p: Partial<Objet>): Objet => ({ id: 'f', genre: 'ouvrage', ref: 'pelouse', forme: 'poly', statut: 'projete', x: 2, y: 2, largeur: 1, profondeur: 1, rotation: 0, points: carre, hauteur: 0, altitude: 0, ...p })

describe('formes libres', () => {
  it('mesure une forme à angles vifs comme un polygone', () => {
    const c = contour(forme({}))
    expect(aire(c)).toBe(16)
    expect(longueur(c, true)).toBe(16)
  })
  it('lisse le contour en passant par chaque point', () => {
    const c = lisser(carre)
    for (const p of carre) expect(c.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 1e-9)).toBe(true)
    // La courbe passe par les points et s'arrondit vers l'extérieur entre eux : un carré arrondi gagne de la surface,
    // sans dépasser le cercle qui passe par ses quatre coins (π × 8 m²).
    expect(aire(c)).toBeGreaterThan(16)
    expect(aire(c)).toBeLessThan(Math.PI * 8)
  })
  it('compte les plants d’un massif libre selon sa surface et sa densité', () => {
    expect(quantite(forme({ genre: 'vegetal', ref: 'salvia-nemorosa-caradonna', densite: 5 }))).toBe(80)
  })
  it('chiffre la surface réelle du gazon en forme libre', () => {
    const p = projetExemple()
    const b = p.variantes[1]
    const gazon = b.objets.find((o) => o.ref === 'pelouse')!
    expect(gazon.forme).toBe('poly')
    const m = calculerMetre(b, vegetaux)
    expect(m.ouvrages.find((o) => o.cle === 'pelouse')!.quantite).toBeCloseTo(aire(contour(gazon)), 6)
    expect(m.surfaces.find((s) => s.cle === 'pelouse')!.quantite).toBeCloseTo(aire(contour(gazon)), 6)
  })
  it('contrôle la distance à la limite de chaque point du contour', () => {
    const v = { ...projetExemple().variantes[0], objets: [forme({ genre: 'vegetal', ref: 'quercus-robur', points: [{ x: 0.5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 8 }] })] }
    expect(controler(v, projetExemple().client, vegetaux).some((a) => a.titre.includes('limite'))).toBe(true)
  })
  it('survit à l’export et à la réouverture du projet', () => {
    const p = projetExemple()
    const relu = lireFichierProjet(JSON.parse(JSON.stringify(enveloppeProjet(p))))
    const gazon = relu.variantes[1].objets.find((o) => o.ref === 'pelouse')!
    expect(gazon.forme).toBe('poly')
    expect(gazon.lisse).toBe(true)
    expect(dansPolygone({ x: 10, y: 16 }, contour(gazon))).toBe(true)
  })
})

describe('bassin en forme libre', () => {
  it('se décale vers l’intérieur pour la margelle, quel que soit le sens du tracé', async () => {
    const { decalerInterieur } = await import('./geometrie')
    for (const c of [carre, [...carre].reverse()]) {
      const int = decalerInterieur(c, 0.3)
      expect(aire(int)).toBeCloseTo(3.4 * 3.4, 6)
      for (const p of int) expect(dansPolygone(p, c)).toBe(true)
    }
  })
  it('compte surface d’eau et déblai selon son contour', () => {
    const v = { ...projetExemple().variantes[1], objets: [forme({ ref: 'bassin', hauteur: 0.6 })] }
    const m = calculerMetre(v, vegetaux)
    expect(m.surfaces.find((s) => s.cle === 'eau')!.quantite).toBe(16)
    expect(m.deblai).toBeGreaterThanOrEqual(16 * 0.6)
  })
})
