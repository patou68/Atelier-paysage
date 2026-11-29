// Modèle de données unique, partagé par les vues 2D et 3D. Toutes les longueurs sont en mètres.

export interface Vec2 { x: number; y: number }

/** Sommet du terrain : position et altitude (cote en mètres, 0 par défaut). */
export interface Sommet extends Vec2 { z?: number }

/** Point coté relevé à l'intérieur de la parcelle. */
export interface PointCote { id: string; x: number; y: number; z: number }

export type Statut = 'projete' | 'existant' | 'a_supprimer'
export type Calque = 'existant' | 'terrain' | 'constructions' | 'reseaux' | 'vegetaux' | 'cotations'
export type Forme = 'rect' | 'poly' | 'ligne' | 'point' | 'cote'
export type Lot = 'terrassement' | 'maconnerie' | 'plantations' | 'arrosage' | 'eclairage' | 'divers'

export const LOTS: Record<Lot, string> = {
  terrassement: 'Terrassement',
  maconnerie: 'Maçonnerie et aménagements',
  plantations: 'Plantations',
  arrosage: 'Arrosage et drainage',
  eclairage: 'Éclairage',
  divers: 'Divers et location',
}

export const CALQUES: Record<Calque, string> = {
  existant: 'Existant',
  terrain: 'Terrain',
  constructions: 'Constructions',
  reseaux: 'Réseaux',
  vegetaux: 'Végétaux',
  cotations: 'Cotations',
}

export const STATUTS: Record<Statut, string> = {
  projete: 'Projeté',
  existant: 'Existant conservé',
  a_supprimer: 'À supprimer',
}

/** Objet posé sur le plan. `ref` pointe vers le catalogue d'ouvrages ou vers la base végétale. */
export interface Objet {
  id: string
  /** 'ouvrage' : ref = id du catalogue ; 'vegetal' : ref = id de la fiche végétale ; 'cote' : cotation libre */
  genre: 'ouvrage' | 'vegetal' | 'cote'
  ref: string
  forme: Forme
  statut: Statut
  /** rect et point : centre ; forme libre : centre de gravité des sommets ; ligne et cote : inutilisé (voir points) */
  x: number
  y: number
  largeur: number
  profondeur: number
  rotation: number
  /** ligne, cote et forme libre (poly) : sommets */
  points: Vec2[]
  /** forme libre : bords arrondis (courbe lissée passant par les sommets) */
  lisse?: boolean
  /** hauteur de l'ouvrage (m), 0 = valeur du catalogue */
  hauteur: number
  /** cote du dessus (m), dans le même repère que les altitudes du terrain : plateforme, terrasse surélevée */
  altitude: number
  /** talus : niveau à l'extrémité opposée (m) */
  altitudeFin?: number
  /** rayon (asperseur, luminaire) */
  rayon?: number
  /** secteur d'arrosage */
  secteur?: number
  /** végétaux : conditionnement choisi, densité (u/m²) pour un massif, espacement (m) pour une haie */
  conditionnement?: string
  densite?: number
  espacement?: number
  note?: string
}

export interface ImageFond {
  dataUrl: string
  x: number
  y: number
  /** largeur réelle représentée par l'image (m) */
  largeurM: number
  ratio: number
  opacite: number
}

export interface LigneLibre {
  id: string
  lot: Lot
  designation: string
  unite: string
  quantite: number
  prixUnitaire: number
}

export interface Variante {
  id: string
  nom: string
  terrain: Sommet[]
  /** points d'altitude intérieurs ; avec les altitudes des sommets, ils définissent le relief */
  pointsCotes: PointCote[]
  /** équidistance des courbes de niveau en mètres ; 0 ou absent : automatique */
  equidistance?: number
  objets: Objet[]
  fond?: ImageFond
  /** angle du nord par rapport au haut du plan, en degrés, sens horaire */
  nord: number
  lignesLibres: LigneLibre[]
}

export interface Client {
  nom: string
  adresse: string
  telephone: string
  email: string
  zone: string
  sol: string
  ph: number
  exposition: 'soleil' | 'mi-ombre' | 'ombre'
  budget: number
}

export interface Projet {
  id: string
  nom: string
  client: Client
  variantes: Variante[]
  varianteActive: string
  /** vues 3D capturées (images JPEG en data URL), reprises dans la note de synthèse */
  captures: string[]
  marge: number
  tva: number
  creeLe: string
  modifieLe: string
}

export interface Conditionnement { code: string; prix: number }

export interface Vegetal {
  id: string
  genre: string
  espece: string
  cultivar: string
  nomCommun: string
  categorie: 'arbre' | 'arbuste' | 'vivace' | 'graminee' | 'grimpante' | 'haie' | 'couvre-sol' | 'potagere'
  port: 'boule' | 'cone' | 'colonne' | 'etale' | 'touffe' | 'nappe'
  hauteur: number
  largeur: number
  croissance: 'lente' | 'moyenne' | 'rapide'
  /** S soleil, M mi-ombre, O ombre */
  exposition: string[]
  /** argileux, limoneux, sableux, calcaire, humifere ou tous */
  sols: string[]
  phMin: number
  phMax: number
  eau: 'faible' | 'moyen' | 'eleve'
  /** température minimale supportée (°C) */
  rusticite: number
  /** mois 1-12, 0 = sans floraison notable */
  floraisonDebut: number
  floraisonFin: number
  couleurFleur: string
  couleurFeuillage: string
  feuillage: 'caduc' | 'persistant' | 'semi-persistant'
  biodiversite: string
  toxicite: string
  conditionnements: Conditionnement[]
  verifiee: boolean
}

export interface Couche { materiau: string; epaisseur: number }

export interface ModeleOuvrage {
  id: string
  nom: string
  famille: string
  calque: Calque
  forme: Forme
  largeur: number
  profondeur: number
  hauteur: number
  couleur: string
  /** type de rendu 3D, résolu par le registre de vue3d/rendus */
  rendu: 'dalle' | 'mur' | 'cloture' | 'pergola' | 'abri' | 'bassin' | 'bac' | 'cylindre' | 'talus' | 'tuyau' | 'asperseur' | 'luminaire' | 'massif'
  couches: Couche[]
  lot: Lot
  /** id du prix de fourniture et pose */
  prix: string
  unite: 'm²' | 'ml' | 'u'
  /** heures de main-d'œuvre par unité */
  temps: number
  rayon?: number
}

export interface Prix {
  id: string
  designation: string
  categorie: 'fourniture' | 'materiau' | 'main-oeuvre' | 'location'
  unite: string
  prix: number
}

export interface Entreprise {
  nom: string
  adresse: string
  telephone: string
  email: string
  siret: string
  logo: string
}

export interface Palette { id: string; nom: string; vegetaux: string[] }

export interface Zone { id: string; nom: string; tempMin: number; latitude: number }

export const ZONES: Zone[] = [
  { id: 'mediterraneen', nom: 'Méditerranéen (jusqu’à −5 °C)', tempMin: -5, latitude: 43.5 },
  { id: 'oceanique', nom: 'Océanique (jusqu’à −10 °C)', tempMin: -10, latitude: 47.5 },
  { id: 'semi-oceanique', nom: 'Bassin parisien, semi-océanique (jusqu’à −13 °C)', tempMin: -13, latitude: 48.8 },
  { id: 'continental', nom: 'Continental, Est (jusqu’à −18 °C)', tempMin: -18, latitude: 48.3 },
  { id: 'montagnard', nom: 'Montagnard (jusqu’à −25 °C)', tempMin: -25, latitude: 45.5 },
]

export const SOLS = ['argileux', 'limoneux', 'sableux', 'calcaire', 'humifere']
export const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
