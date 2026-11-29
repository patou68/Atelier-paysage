import type { ModeleOuvrage, Prix, Couche, Lot, Calque, Forme } from '../modele/types'

export interface Materiau { id: string; nom: string; couleur: string; prix: number }

/** Matériaux en vrac, chiffrés au m³. */
export const MATERIAUX: Materiau[] = [
  { id: 'grave', nom: 'Grave 0/31,5 (fondation)', couleur: '#a39a8c', prix: 45 },
  { id: 'sable', nom: 'Sable de pose 0/4', couleur: '#d8c79a', prix: 55 },
  { id: 'beton', nom: 'Béton dosé à 350 kg', couleur: '#b5b3ad', prix: 165 },
  { id: 'gravier', nom: 'Gravier décoratif 6/10', couleur: '#cfc6b4', prix: 95 },
  { id: 'stabilise', nom: 'Sable stabilisé', couleur: '#d6b98a', prix: 110 },
  { id: 'drainant', nom: 'Gravier drainant 20/40', couleur: '#9c9a94', prix: 50 },
  { id: 'terre', nom: 'Terre végétale amendée', couleur: '#5a4634', prix: 38 },
  { id: 'paillage', nom: 'Paillage (BRF ou écorces)', couleur: '#8a6a48', prix: 60 },
]
export const materiau = (id: string) => MATERIAUX.find((m) => m.id === id)

type Def = [id: string, nom: string, famille: string, calque: Calque, forme: Forme, l: number, p: number, h: number, couleur: string,
  rendu: ModeleOuvrage['rendu'], couches: Couche[], lot: Lot, prix: number, unite: ModeleOuvrage['unite'], temps: number, rayon?: number]

const c = (materiau: string, epaisseur: number): Couche => ({ materiau, epaisseur })

const DEFS: Def[] = [
  ['terrasse-bois', 'Terrasse bois sur lambourdes', 'Sols', 'constructions', 'rect', 5, 4, 0.15, '#a9794c', 'dalle', [c('grave', 0.15)], 'maconnerie', 95, 'm²', 1.2],
  ['terrasse-pierre', 'Terrasse en dalles de pierre', 'Sols', 'constructions', 'rect', 5, 4, 0.05, '#b9b3a6', 'dalle', [c('grave', 0.2), c('sable', 0.04)], 'maconnerie', 110, 'm²', 1.0],
  ['terrasse-beton', 'Dalle béton désactivé', 'Sols', 'constructions', 'rect', 5, 4, 0.05, '#c2bfb8', 'dalle', [c('grave', 0.15), c('beton', 0.12)], 'maconnerie', 32, 'm²', 0.6],
  ['allee-gravier', 'Allée en gravier', 'Sols', 'constructions', 'rect', 6, 1.2, 0.03, '#cfc6b4', 'dalle', [c('grave', 0.15), c('gravier', 0.05)], 'maconnerie', 9, 'm²', 0.25],
  ['allee-stabilise', 'Allée en stabilisé', 'Sols', 'constructions', 'rect', 6, 1.2, 0.03, '#d6b98a', 'dalle', [c('grave', 0.15), c('stabilise', 0.08)], 'maconnerie', 8, 'm²', 0.3],
  ['allee-paves', 'Allée en pavés', 'Sols', 'constructions', 'rect', 6, 1.2, 0.05, '#9a8f86', 'dalle', [c('grave', 0.2), c('sable', 0.04)], 'maconnerie', 85, 'm²', 1.1],
  ['pelouse', 'Gazon (semis)', 'Sols', 'terrain', 'rect', 8, 6, 0.02, '#6fae4e', 'dalle', [c('terre', 0.1)], 'plantations', 4.5, 'm²', 0.05],
  ['bordure-acier', 'Bordure acier Corten', 'Limites', 'constructions', 'ligne', 0.02, 0, 0.1, '#8a4a2a', 'mur', [], 'maconnerie', 28, 'ml', 0.15],
  ['bordure-pierre', 'Bordure en pierre', 'Limites', 'constructions', 'ligne', 0.1, 0, 0.12, '#a8a296', 'mur', [c('beton', 0.1)], 'maconnerie', 35, 'ml', 0.25],
  ['muret-pierre', 'Muret en pierre sèche', 'Limites', 'constructions', 'ligne', 0.4, 0, 0.6, '#b0a48e', 'mur', [c('grave', 0.2)], 'maconnerie', 180, 'ml', 2.5],
  ['soutenement', 'Mur de soutènement', 'Limites', 'constructions', 'ligne', 0.5, 0, 1.0, '#9a968e', 'mur', [c('beton', 0.3), c('drainant', 0.3)], 'maconnerie', 320, 'ml', 3],
  ['cloture-grillage', 'Clôture en panneaux rigides', 'Limites', 'constructions', 'ligne', 0.05, 0, 1.5, '#4a5a52', 'cloture', [], 'maconnerie', 55, 'ml', 0.4],
  ['cloture-bois', 'Clôture bois', 'Limites', 'constructions', 'ligne', 0.06, 0, 1.8, '#9a7248', 'cloture', [], 'maconnerie', 120, 'ml', 0.7],
  ['portail', 'Portail', 'Limites', 'constructions', 'ligne', 0.08, 0, 1.6, '#3a4640', 'mur', [], 'maconnerie', 1800, 'u', 6],
  ['pergola', 'Pergola', 'Structures', 'constructions', 'rect', 4, 3, 2.5, '#8a6844', 'pergola', [c('beton', 0.02)], 'maconnerie', 3200, 'u', 16],
  ['abri', 'Abri de jardin', 'Structures', 'constructions', 'rect', 3, 2.5, 2.3, '#a8845c', 'abri', [c('grave', 0.15), c('beton', 0.1)], 'maconnerie', 2600, 'u', 12],
  ['bassin', 'Bassin', 'Structures', 'constructions', 'rect', 3, 2, 0.6, '#5a8fb0', 'bassin', [c('sable', 0.05)], 'maconnerie', 220, 'm²', 2],
  ['potager-carre', 'Carré potager', 'Structures', 'constructions', 'rect', 1.2, 1.2, 0.3, '#9a7248', 'bac', [c('terre', 0.3)], 'maconnerie', 140, 'u', 1],
  ['composteur', 'Composteur', 'Structures', 'constructions', 'rect', 1, 1, 0.9, '#6a5238', 'bac', [], 'maconnerie', 120, 'u', 0.5],
  ['recuperateur', 'Récupérateur d’eau 1000 L', 'Structures', 'constructions', 'rect', 1.1, 1.1, 1.4, '#5a6a62', 'cylindre', [c('grave', 0.1)], 'arrosage', 450, 'u', 2],
  ['plateforme', 'Plateforme à niveau (remblai)', 'Relief', 'terrain', 'rect', 6, 4, 0.02, '#9cc47a', 'dalle', [], 'terrassement', 0, 'm²', 0.1],
  ['talus', 'Talus, pente', 'Relief', 'terrain', 'rect', 4, 3, 0, '#8ab868', 'talus', [], 'terrassement', 0, 'm²', 0.15],
  ['goutte', 'Ligne goutte-à-goutte', 'Arrosage', 'reseaux', 'ligne', 0.02, 0, 0.02, '#2a7ab0', 'tuyau', [], 'arrosage', 4.5, 'ml', 0.05],
  ['tuyau-pe', 'Tuyau PE enterré Ø25', 'Arrosage', 'reseaux', 'ligne', 0.03, 0, 0.02, '#1a4a80', 'tuyau', [], 'arrosage', 9, 'ml', 0.15],
  ['asperseur', 'Asperseur escamotable', 'Arrosage', 'reseaux', 'point', 0.2, 0.2, 0.1, '#2a7ab0', 'asperseur', [], 'arrosage', 38, 'u', 0.5, 4],
  ['programmateur', 'Programmateur et électrovannes', 'Arrosage', 'reseaux', 'point', 0.4, 0.4, 0.4, '#1a4a80', 'cylindre', [], 'arrosage', 280, 'u', 2],
  ['drain', 'Drain agricole Ø100', 'Drainage', 'reseaux', 'ligne', 0.3, 0, 0.02, '#7a5a9a', 'tuyau', [c('drainant', 0.3)], 'arrosage', 22, 'ml', 0.3],
  ['cable', 'Câble d’éclairage enterré', 'Éclairage', 'reseaux', 'ligne', 0.02, 0, 0.02, '#c8862a', 'tuyau', [], 'eclairage', 8, 'ml', 0.1],
  ['borne', 'Borne lumineuse', 'Éclairage', 'reseaux', 'point', 0.2, 0.2, 0.6, '#c8862a', 'luminaire', [], 'eclairage', 140, 'u', 1, 2.5],
  ['spot', 'Projecteur encastré', 'Éclairage', 'reseaux', 'point', 0.15, 0.15, 0.08, '#c8862a', 'luminaire', [], 'eclairage', 95, 'u', 0.8, 3],
  ['batiment', 'Bâtiment existant', 'Existant', 'existant', 'rect', 10, 8, 5.5, '#d8d2c6', 'abri', [], 'divers', 0, 'u', 0],
  ['dallage-existant', 'Dallage existant', 'Existant', 'existant', 'rect', 4, 3, 0.03, '#b0aca4', 'dalle', [], 'divers', 0, 'm²', 0],
  ['mur-existant', 'Mur existant', 'Existant', 'existant', 'ligne', 0.2, 0, 1.8, '#a8a49c', 'mur', [], 'divers', 0, 'ml', 0],
]

export const OUVRAGES: ModeleOuvrage[] = DEFS.map(([id, nom, famille, calque, forme, largeur, profondeur, hauteur, couleur, rendu, couches, lot, , unite, temps, rayon]) =>
  ({ id, nom, famille, calque, forme, largeur, profondeur, hauteur, couleur, rendu, couches, lot, prix: `ouv-${id}`, unite, temps, rayon }))

export const ouvrage = (id: string) => OUVRAGES.find((o) => o.id === id)
export const FAMILLES = [...new Set(OUVRAGES.map((o) => o.famille))]

export const prixInitiaux = (): Prix[] => [
  ...DEFS.filter((d) => d[12] > 0).map((d): Prix => ({ id: `ouv-${d[0]}`, designation: d[1], categorie: 'fourniture', unite: d[13], prix: d[12] })),
  ...MATERIAUX.map((m): Prix => ({ id: `mat-${m.id}`, designation: m.nom, categorie: 'materiau', unite: 'm³', prix: m.prix })),
  { id: 'terr-deblai', designation: 'Déblai et évacuation', categorie: 'materiau', unite: 'm³', prix: 35 },
  { id: 'terr-remblai', designation: 'Remblai d’apport compacté', categorie: 'materiau', unite: 'm³', prix: 28 },
  { id: 'mo-paysagiste', designation: 'Ouvrier paysagiste', categorie: 'main-oeuvre', unite: 'h', prix: 45 },
  { id: 'mo-macon', designation: 'Maçon paysagiste', categorie: 'main-oeuvre', unite: 'h', prix: 52 },
  { id: 'loc-minipelle', designation: 'Mini-pelle 2,5 t', categorie: 'location', unite: 'jour', prix: 220 },
  { id: 'loc-plaque', designation: 'Plaque vibrante', categorie: 'location', unite: 'jour', prix: 60 },
  { id: 'loc-benne', designation: 'Benne à gravats 8 m³', categorie: 'location', unite: 'u', prix: 380 },
]
