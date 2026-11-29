import type { Objet, Vegetal } from '../modele/types'
import { aire, contour, longueur, melange } from './geometrie'

export type Age = 'plantation' | '5ans' | 'maturite'
export const AGES: Record<Age, string> = { plantation: 'À la plantation', '5ans': 'À 5 ans', maturite: 'À maturité' }

const LIGNEUX = ['arbre', 'arbuste', 'haie', 'grimpante']

/** Part de la taille adulte atteinte selon l'âge du jardin. */
export function facteurAge(v: Vegetal, age: Age): number {
  if (age === 'maturite') return 1
  const ligneux = LIGNEUX.includes(v.categorie) || v.hauteur > 2.5
  if (age === 'plantation') return ligneux ? (v.categorie === 'arbre' ? 0.22 : 0.3) : 0.5
  if (!ligneux) return 1
  return { lente: 0.42, moyenne: 0.62, rapide: 0.85 }[v.croissance]
}

export function enFleur(v: Vegetal, mois: number) {
  const { floraisonDebut: d, floraisonFin: f } = v
  if (!d || !f || !v.couleurFleur) return false
  return d <= f ? mois >= d && mois <= f : mois >= d || mois <= f
}

/** Aspect saisonnier : couleur de la masse végétale et état du feuillage. */
export function aspect(v: Vegetal, mois: number): { couleur: string; nu: boolean; reduit: number } {
  const hiver = mois === 12 || mois <= 2 || (mois === 3 && v.categorie !== 'vivace')
  const herbacee = ['vivace', 'potagere'].includes(v.categorie) && v.hauteur <= 2.5
  if (v.feuillage === 'caduc' && hiver) {
    if (enFleur(v, mois)) return { couleur: v.couleurFleur, nu: false, reduit: 1 }
    return { couleur: herbacee ? '#8a7558' : '#7a6a5a', nu: true, reduit: herbacee ? 0.25 : 1 }
  }
  if (v.categorie === 'graminee' && v.feuillage !== 'persistant' && (mois >= 11 || mois <= 2)) return { couleur: '#c8a868', nu: false, reduit: 1 }
  if (enFleur(v, mois)) return { couleur: melange(v.couleurFeuillage, v.couleurFleur, 0.65), nu: false, reduit: 1 }
  if (v.feuillage === 'caduc' && (mois === 10 || mois === 11) && LIGNEUX.includes(v.categorie)) return { couleur: melange(v.couleurFeuillage, '#c8742a', mois === 11 ? 0.75 : 0.5), nu: false, reduit: 1 }
  return { couleur: v.couleurFeuillage, nu: false, reduit: 1 }
}

/** Densité de plantation conseillée (u/m²) et espacement en haie (m), d'après la largeur adulte. */
export const densiteConseillee = (v: Vegetal) => Math.max(0.1, Math.round((1 / (v.largeur * v.largeur * 0.8)) * 10) / 10)
export const espacementConseille = (v: Vegetal) => Math.max(0.3, Math.round(v.largeur * 0.7 * 10) / 10)

/** Nombre de plants représentés par un objet végétal. */
export function quantite(o: Objet, v?: Vegetal): number {
  if (o.genre !== 'vegetal') return 0
  if (o.forme === 'point') return 1
  if (o.forme === 'rect' || o.forme === 'poly') return Math.max(1, Math.round(aire(contour(o)) * (o.densite ?? (v ? densiteConseillee(v) : 1))))
  return Math.max(2, Math.floor(longueur(o.points) / (o.espacement ?? (v ? espacementConseille(v) : 0.8))) + 1)
}
