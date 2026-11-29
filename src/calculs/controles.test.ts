import { describe, expect, it } from 'vitest'
import { controler } from './controles'
import { vegetauxInitiaux } from '../donnees/vegetaux'
import type { Client, Objet, Variante } from '../modele/types'

const vegetaux = vegetauxInitiaux()
const client: Client = { nom: '', adresse: '', telephone: '', email: '', zone: 'oceanique', sol: 'limoneux', ph: 6.8, exposition: 'soleil', budget: 0 }
const plante = (ref: string, x: number, y: number, p: Partial<Objet> = {}): Objet => ({ id: `${ref}-${x}-${y}`, genre: 'vegetal', ref, forme: 'point', statut: 'projete', x, y, largeur: 1, profondeur: 1, rotation: 0, points: [], hauteur: 0, altitude: 0, ...p })
const variante = (objets: Objet[]): Variante => ({ id: 'v', nom: 'A', terrain: [{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 20 }, { x: 0, y: 20 }], pointsCotes: [], objets, nord: 0, lignesLibres: [] })
const titres = (o: Objet[], c = client) => controler(variante(o), c, vegetaux).map((a) => a.titre)

describe('contrôles de cohérence', () => {
  it('applique les distances de l’article 671 du Code civil', () => {
    // Lavande (0,5 m de haut) : 0,50 m suffisent
    expect(titres([plante('lavandula-angustifolia-hidcote', 0.6, 10)]).some((t) => t.includes('limite'))).toBe(false)
    expect(titres([plante('lavandula-angustifolia-hidcote', 0.3, 10)]).some((t) => t.includes('limite'))).toBe(true)
    // Chêne (25 m) : 2 m minimum
    expect(titres([plante('quercus-robur', 1.5, 10)]).some((t) => t.includes('limite'))).toBe(true)
    expect(titres([plante('quercus-robur', 2.5, 10)]).some((t) => t.includes('limite'))).toBe(false)
  })
  it('signale une rusticité insuffisante pour la zone', () => {
    const olivier = [plante('olea-europaea', 10, 10)]
    expect(titres(olivier, { ...client, zone: 'mediterraneen' }).some((t) => t.includes('rusticité'))).toBe(false)
    expect(titres(olivier, { ...client, zone: 'continental' }).some((t) => t.includes('rusticité'))).toBe(true)
  })
  it('signale l’exposition et le pH inadaptés', () => {
    const hortensia = [plante('hydrangea-macrophylla', 10, 10)]
    expect(titres(hortensia).some((t) => t.includes('exposition'))).toBe(true)
    const camelia = [plante('camellia-japonica', 10, 10)]
    expect(titres(camelia, { ...client, exposition: 'mi-ombre' }).some((t) => t.includes('pH'))).toBe(true)
  })
  it('ignore les sujets à supprimer', () => {
    expect(titres([plante('quercus-robur', 0.5, 10, { statut: 'a_supprimer' })])).toHaveLength(0)
  })
  it('signale deux sujets plantés trop serrés', () => {
    expect(titres([plante('acer-campestre', 8, 10), plante('tilia-cordata', 9, 10)]).some((t) => t.includes('trop serrée'))).toBe(true)
  })
})
