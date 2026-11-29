import type { Objet, PointCote, Projet, Sommet, Variante } from '../modele/types'
import { ouvrage } from './catalogue'

let n = 0
const id = () => `ex${(n++).toString(36)}`
const base = (): Objet => ({ id: id(), genre: 'ouvrage', ref: '', forme: 'rect', statut: 'projete', x: 0, y: 0, largeur: 1, profondeur: 1, rotation: 0, points: [], hauteur: 0, altitude: 0 })

function rect(ref: string, x: number, y: number, l: number, p: number, extra: Partial<Objet> = {}): Objet {
  const m = ouvrage(ref)!
  return { ...base(), ref, x, y, largeur: l, profondeur: p, statut: m.calque === 'existant' ? 'existant' : 'projete', ...extra }
}
function ligne(ref: string, pts: [number, number][], extra: Partial<Objet> = {}): Objet {
  const m = ouvrage(ref)!
  return { ...base(), ref, forme: 'ligne', largeur: m.largeur, points: pts.map(([x, y]) => ({ x, y })), ...extra }
}
function point(ref: string, x: number, y: number, extra: Partial<Objet> = {}): Objet {
  const m = ouvrage(ref)!
  return { ...base(), ref, forme: 'point', x, y, largeur: m.largeur, profondeur: m.profondeur, rayon: m.rayon, ...extra }
}
/** Surface ou massif en forme libre, bords arrondis. */
function libre(genre: 'ouvrage' | 'vegetal', ref: string, pts: [number, number][], extra: Partial<Objet> = {}): Objet {
  const points = pts.map(([x, y]) => ({ x, y }))
  return { ...base(), genre, ref, forme: 'poly', points, lisse: true, x: points.reduce((a, p) => a + p.x, 0) / points.length, y: points.reduce((a, p) => a + p.y, 0) / points.length, ...extra }
}
const plante = (ref: string, x: number, y: number, extra: Partial<Objet> = {}): Objet => ({ ...base(), genre: 'vegetal', ref, forme: 'point', x, y, ...extra })
const massif = (ref: string, x: number, y: number, l: number, p: number, densite: number, extra: Partial<Objet> = {}): Objet => ({ ...base(), genre: 'vegetal', ref, forme: 'rect', x, y, largeur: l, profondeur: p, densite, ...extra })
const haie = (ref: string, pts: [number, number][], espacement: number): Objet => ({ ...base(), genre: 'vegetal', ref, forme: 'ligne', points: pts.map(([x, y]) => ({ x, y })), espacement })

// Terrain en pente douce vers le sud (1 m de dénivelé), relevé par ses sommets et deux points cotés.
const terrain: Sommet[] = [{ x: 0, y: 0, z: 0.9 }, { x: 24, y: 0, z: 1 }, { x: 24, y: 16, z: 0.25 }, { x: 20, y: 19, z: 0.1 }, { x: 0, y: 19, z: 0 }]
const pointsCotes: PointCote[] = [{ id: 'pc1', x: 8, y: 12, z: 0.35 }, { id: 'pc2', x: 16, y: 6, z: 0.75 }]

function commun(): Objet[] {
  return [
    rect('batiment', 12, 4.5, 10, 7),
    rect('pelouse', 11, 16, 14, 5),
    rect('allee-gravier', 3, 9.2, 16, 1.2, { rotation: 90 }),
    rect('plateforme', 21.5, 8, 4.4, 4, { altitude: 0.75 }),
    rect('talus', 21.5, 10.5, 1, 4.4, { rotation: 90, altitude: 0.75, altitudeFin: 0.4 }),
    rect('abri', 21.5, 8, 3, 2.5),
    ligne('muret-pierre', [[19.3, 6], [19.3, 10]], { hauteur: 0.5 }),
    rect('potager-carre', 20.4, 2.6, 1.2, 1.2), rect('potager-carre', 22.2, 2.6, 1.2, 1.2), rect('potager-carre', 20.4, 4.4, 1.2, 1.2),
    rect('composteur', 22.4, 4.6, 1, 1),
    rect('recuperateur', 17.8, 2, 1.1, 1.1),
    ligne('cloture-bois', [[0.25, 18.75], [19.9, 18.75]]),
    haie('carpinus-betulus-haie', [[1, 1.2], [1, 18]], 0.5),
    ligne('goutte', [[1.3, 1.2], [1.3, 18]], { secteur: 2 }),
    plante('amelanchier-lamarckii', 6.5, 15.5, { conditionnement: 'Motte 150/200' }),
    plante('malus-evereste', 21.4, 16.2, { conditionnement: 'Motte 10/12' }),
    plante('prunus-avium', 22, 12.6, { statut: 'existant' }),
    plante('betula-pendula', 9, 13.6, { statut: 'a_supprimer' }),
    plante('hydrangea-macrophylla', 5.6, 2.2), plante('hydrangea-macrophylla', 5.6, 3.9), plante('hydrangea-macrophylla', 5.6, 5.6),
    massif('lavandula-angustifolia-hidcote', 12, 12.6, 8, 0.8, 4),
    massif('stipa-tenuissima', 17.2, 13.2, 1.2, 1.6, 6),
    plante('solanum-lycopersicum', 20.4, 2.6), plante('ocimum-basilicum', 22.2, 2.6), plante('fragaria-x-ananassa', 20.4, 4.4),
    plante('trachelospermum-jasminoides', 15.9, 11.4),
    point('programmateur', 18.2, 7.4),
    ligne('tuyau-pe', [[18.4, 7.6], [18.4, 14.5], [5, 14.5], [5, 17.6], [17, 17.6]], { secteur: 1 }),
    point('asperseur', 5, 14.5, { secteur: 1 }), point('asperseur', 17, 14.5, { secteur: 1 }), point('asperseur', 5, 17.6, { secteur: 1 }), point('asperseur', 17, 17.6, { secteur: 1 }), point('asperseur', 11, 16, { secteur: 1, rayon: 3 }),
    ligne('cable', [[4.1, 2], [4.1, 15.2], [6.2, 15.2]]),
    point('borne', 4.1, 3.5), point('borne', 4.1, 8.5), point('borne', 4.1, 13.5),
    point('spot', 6.9, 15.9),
    { ...base(), genre: 'cote', forme: 'cote', points: [{ x: 16.6, y: 8 }, { x: 16.6, y: 12 }] },
  ]
}

export function projetExemple(): Projet {
  n = 0
  const a: Variante = {
    id: 'var-a', nom: 'Option A, terrasse pierre et bassin', terrain, pointsCotes, nord: 0, lignesLibres: [
      { id: 'll1', lot: 'divers', designation: 'Location mini-pelle 2,5 t', unite: 'jour', quantite: 2, prixUnitaire: 220 },
      { id: 'll2', lot: 'divers', designation: 'Benne à gravats 8 m³', unite: 'u', quantite: 1, prixUnitaire: 380 },
    ],
    objets: [
      ...commun(),
      rect('terrasse-pierre', 12, 10, 8, 4),
      rect('pergola', 14.4, 10, 3, 3),
      rect('bassin', 20, 14, 3, 1.8),
      massif('salvia-nemorosa-caradonna', 19.6, 15.7, 2.6, 0.9, 7),
      plante('acer-palmatum-atropurpureum', 17.8, 16.4, { conditionnement: 'C35L' }),
    ],
  }
  n = 500
  const b: Variante = {
    id: 'var-b', nom: 'Option B, terrasse bois sans bassin', terrain, pointsCotes, nord: 0, lignesLibres: [
      { id: 'll1', lot: 'divers', designation: 'Location mini-pelle 2,5 t', unite: 'jour', quantite: 1, prixUnitaire: 220 },
    ],
    objets: [
      // Option B : gazon aux bords arrondis à la place du rectangle, massif de rudbeckias en forme libre
      ...commun().filter((o) => o.ref !== 'pelouse'),
      libre('ouvrage', 'pelouse', [[4.6, 13.7], [9, 13.1], [14.5, 13.5], [17.6, 14.6], [17.2, 17.5], [12, 18.2], [6.6, 18.1], [4.3, 16.3]]),
      rect('terrasse-bois', 12, 10, 8, 4, { altitude: 0.65 }),
      libre('vegetal', 'rudbeckia-fulgida-goldsturm', [[18.6, 13.2], [21.3, 12.9], [21.8, 14.6], [20.5, 15.4], [18.9, 15.0]], { densite: 6 }),
      massif('pennisetum-alopecuroides-hameln', 19.6, 15.9, 2.6, 0.9, 3),
      plante('cercis-siliquastrum', 17.8, 16.2, { conditionnement: 'C10L' }),
    ],
  }
  const jour = new Date().toISOString()
  return {
    id: 'exemple', nom: 'Jardin Lefèvre (exemple)',
    client: { nom: 'M. et Mme Lefèvre (client fictif)', adresse: '12 chemin des Tilleuls, 49000 Angers', telephone: '', email: '', zone: 'oceanique', sol: 'limoneux', ph: 6.8, exposition: 'soleil', budget: 38000 },
    variantes: [a, b], varianteActive: 'var-a', captures: [], marge: 25, tva: 20, creeLe: jour, modifieLe: jour,
  }
}
