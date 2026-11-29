import type { Client, Entreprise, Objet, Palette, PointCote, Prix, Projet, Sommet, Variante, Vegetal } from './types'

/**
 * Version du format des données enregistrées.
 * 0 : version 1.0 (localStorage, sans numéro) ; 2 : version 1.1 (IndexedDB, captures rangées dans chaque projet) ;
 * 3 : version 1.2 (altitudes des sommets du terrain, points cotés, équidistance des courbes) ;
 * 4 : version 1.3 (surfaces et massifs en forme libre, bords arrondis) ;
 * 5 : version 1.4 (bassins en forme libre). Les versions antérieures refusent ces fichiers au lieu de les déformer.
 * Toute évolution du modèle incrémente ce numéro et ajoute une étape dans `migrerEtat` et `migrerProjet`.
 */
export const VERSION_DONNEES = 5

const FORMAT_PROJET = 'atelier-paysage/projet'
const FORMAT_SAUVEGARDE = 'atelier-paysage/sauvegarde'

export interface DonneesPersistees {
  projets: Projet[]
  projetActif: string
  vegetaux: Vegetal[]
  prix: Prix[]
  entreprise: Entreprise
  palettes: Palette[]
}

const estObjet = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
const nombre = (x: unknown, d: number) => (typeof x === 'number' && Number.isFinite(x) ? x : d)
const texte = (x: unknown, d = '') => (typeof x === 'string' ? x : d)
const id = () => Math.random().toString(36).slice(2, 10)

function migrerClient(c: unknown): Client {
  const x = estObjet(c) ? c : {}
  const expo = x.exposition === 'mi-ombre' || x.exposition === 'ombre' ? x.exposition : 'soleil'
  return {
    nom: texte(x.nom), adresse: texte(x.adresse), telephone: texte(x.telephone), email: texte(x.email),
    zone: texte(x.zone, 'semi-oceanique'), sol: texte(x.sol, 'limoneux'), ph: nombre(x.ph, 7), exposition: expo, budget: nombre(x.budget, 0),
  }
}

function migrerObjet(o: unknown): Objet | null {
  if (!estObjet(o) || typeof o.ref !== 'string' && o.genre !== 'cote') return null
  const pts = Array.isArray(o.points) ? o.points.filter((p): p is { x: number; y: number } => estObjet(p) && typeof p.x === 'number' && typeof p.y === 'number') : []
  return {
    ...(o as unknown as Objet),
    id: texte(o.id) || id(),
    genre: o.genre === 'vegetal' || o.genre === 'cote' ? o.genre : 'ouvrage',
    ref: texte(o.ref),
    forme: o.forme === 'ligne' || o.forme === 'point' || o.forme === 'cote' || (o.forme === 'poly' && pts.length >= 3) ? o.forme : 'rect',
    statut: o.statut === 'existant' || o.statut === 'a_supprimer' ? o.statut : 'projete',
    x: nombre(o.x, 0), y: nombre(o.y, 0), largeur: nombre(o.largeur, 1), profondeur: nombre(o.profondeur, 1), rotation: nombre(o.rotation, 0),
    points: pts, hauteur: nombre(o.hauteur, 0), altitude: nombre(o.altitude, 0),
  }
}

function migrerVariante(v: unknown, i: number): Variante {
  const x = estObjet(v) ? v : {}
  const sommets = Array.isArray(x.terrain) ? x.terrain.filter((p): p is Sommet => estObjet(p) && typeof p.x === 'number' && typeof p.y === 'number') : []
  const terrain: Sommet[] = sommets.length >= 3 ? sommets.map((p) => (typeof p.z === 'number' && Number.isFinite(p.z) ? { x: p.x, y: p.y, z: p.z } : { x: p.x, y: p.y })) : [{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 15 }, { x: 0, y: 15 }]
  const pointsCotes: PointCote[] = (Array.isArray(x.pointsCotes) ? x.pointsCotes : []).filter((p): p is PointCote => estObjet(p) && [p.x, p.y, p.z].every((n) => typeof n === 'number' && Number.isFinite(n))).map((p) => ({ id: texte(p.id) || id(), x: p.x, y: p.y, z: p.z }))
  return {
    id: texte(x.id) || id(),
    nom: texte(x.nom, `Option ${String.fromCharCode(65 + i)}`),
    terrain,
    pointsCotes,
    ...(typeof x.equidistance === 'number' && x.equidistance > 0 ? { equidistance: x.equidistance } : {}),
    objets: (Array.isArray(x.objets) ? x.objets : []).map(migrerObjet).filter((o): o is Objet => o !== null),
    fond: estObjet(x.fond) && typeof x.fond.dataUrl === 'string' ? (x.fond as unknown as Variante['fond']) : undefined,
    nord: nombre(x.nord, 0),
    lignesLibres: Array.isArray(x.lignesLibres) ? (x.lignesLibres as Variante['lignesLibres']) : [],
  }
}

/** Complète un projet issu d'une version antérieure ou d'un fichier importé. Lève une erreur si ce n'est pas un projet. */
export function migrerProjet(brut: unknown): Projet {
  if (!estObjet(brut) || !Array.isArray(brut.variantes) || !brut.variantes.length) throw new Error('Ce fichier ne contient pas de projet Atelier Paysage.')
  const variantes = brut.variantes.map(migrerVariante)
  const active = variantes.some((v) => v.id === brut.varianteActive) ? (brut.varianteActive as string) : variantes[0].id
  const maintenant = new Date().toISOString()
  return {
    id: texte(brut.id) || id(),
    nom: texte(brut.nom, 'Projet sans nom'),
    client: migrerClient(brut.client),
    variantes, varianteActive: active,
    captures: Array.isArray(brut.captures) ? brut.captures.filter((c): c is string => typeof c === 'string') : [],
    marge: nombre(brut.marge, 25), tva: nombre(brut.tva, 20),
    creeLe: texte(brut.creeLe, maintenant), modifieLe: texte(brut.modifieLe, maintenant),
  }
}

/** Migration de l'état enregistré, appelée par la persistance quand la version stockée diffère. */
export function migrerEtat(etat: unknown, _version: number): DonneesPersistees {
  const x = estObjet(etat) ? etat : {}
  const projets: Projet[] = []
  for (const p of Array.isArray(x.projets) ? x.projets : []) { try { projets.push(migrerProjet(p)) } catch { /* projet illisible ignoré */ } }
  // Les champs absents seront complétés par les valeurs par défaut du magasin à la fusion.
  const res: Partial<DonneesPersistees> = { projets }
  if (projets.length) res.projetActif = projets.some((p) => p.id === x.projetActif) ? (x.projetActif as string) : projets[0].id
  if (Array.isArray(x.vegetaux) && x.vegetaux.length) res.vegetaux = x.vegetaux as Vegetal[]
  if (Array.isArray(x.prix) && x.prix.length) res.prix = x.prix as Prix[]
  if (estObjet(x.entreprise)) res.entreprise = x.entreprise as unknown as Entreprise
  if (Array.isArray(x.palettes)) res.palettes = x.palettes as Palette[]
  if (!projets.length) delete res.projets
  return res as DonneesPersistees
}

export const enveloppeProjet = (p: Projet) => ({ format: FORMAT_PROJET, version: VERSION_DONNEES, projet: p })

/** Lit un fichier de projet : enveloppe de la version 1.1, ou projet brut exporté par la version 1.0. */
export function lireFichierProjet(json: unknown): Projet {
  if (estObjet(json) && json.format === FORMAT_PROJET) {
    if (nombre(json.version, 0) > VERSION_DONNEES) throw new Error('Ce projet vient d’une version plus récente de l’application. Mettez-la à jour pour l’ouvrir.')
    return migrerProjet(json.projet)
  }
  return migrerProjet(json)
}

export const enveloppeSauvegarde = (d: DonneesPersistees) => ({ format: FORMAT_SAUVEGARDE, version: VERSION_DONNEES, enregistreLe: new Date().toISOString(), donnees: d })

/** Lit une sauvegarde complète (projets, base végétale, prix, réglages). */
export function lireSauvegarde(json: unknown): DonneesPersistees {
  if (!estObjet(json) || json.format !== FORMAT_SAUVEGARDE) throw new Error('Ce fichier n’est pas une sauvegarde complète d’Atelier Paysage.')
  if (nombre(json.version, 0) > VERSION_DONNEES) throw new Error('Cette sauvegarde vient d’une version plus récente de l’application. Mettez-la à jour pour la restaurer.')
  const d = migrerEtat(json.donnees, nombre(json.version, 0))
  if (!d.projets?.length) throw new Error('Cette sauvegarde ne contient aucun projet lisible.')
  return d
}
