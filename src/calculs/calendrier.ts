import type { Variante, Vegetal } from '../modele/types'
import { ouvrage } from '../donnees/catalogue'

export interface Tache { type: 'Plantation' | 'Taille' | 'Arrosage' | 'Entretien' | 'Récolte' | 'Équipements'; libelle: string; mois: number[]; vegetaux: string[] }

const plage = (a: number, b: number) => { const r: number[] = []; let m = a; for (;;) { r.push(m); if (m === b) break; m = (m % 12) + 1 } return r }

/** Calendrier de plantation et d'entretien déduit des végétaux et équipements posés (hors éléments à supprimer). */
export function calendrier(v: Variante, vegetaux: Vegetal[]): Tache[] {
  const presents = new Map<string, Vegetal>()
  const projetes = new Set<string>()
  for (const o of v.objets) {
    if (o.genre !== 'vegetal' || o.statut === 'a_supprimer') continue
    const f = vegetaux.find((x) => x.id === o.ref)
    if (!f) continue
    presents.set(f.id, f)
    if (o.statut === 'projete') projetes.add(f.id)
  }
  const tous = [...presents.values()]
  const taches: Tache[] = []
  const add = (type: Tache['type'], libelle: string, mois: number[], vs: Vegetal[]) => { if (vs.length) taches.push({ type, libelle, mois, vegetaux: vs.map((x) => x.nomCommun) }) }
  const neufs = tous.filter((x) => projetes.has(x.id))
  const ligneux = (x: Vegetal) => ['arbre', 'arbuste', 'haie', 'grimpante'].includes(x.categorie) || (x.categorie === 'potagere' && x.hauteur >= 1.2 && x.rusticite < -10)
  const rn = (x: Vegetal) => x.conditionnements.some((c) => /^RN|Motte/i.test(c.code))

  add('Plantation', 'Plantation des sujets en racines nues et en motte (hors gel)', plage(11, 3), neufs.filter((x) => ligneux(x) && rn(x)))
  add('Plantation', 'Plantation des ligneux en conteneur', [10, 11, 3, 4], neufs.filter((x) => ligneux(x) && !rn(x) && x.rusticite <= -12))
  add('Plantation', 'Plantation de printemps des sujets frileux, après les gelées', [4, 5], neufs.filter((x) => ligneux(x) && x.rusticite > -12))
  add('Plantation', 'Plantation des vivaces, graminées et couvre-sols', [3, 4, 9, 10], neufs.filter((x) => ['vivace', 'graminee', 'couvre-sol'].includes(x.categorie)))
  add('Plantation', 'Semis et repiquage au potager après les saints de glace', [5, 6], neufs.filter((x) => x.categorie === 'potagere' && x.rusticite > -6))
  add('Plantation', 'Plantation des aromatiques et petits fruits', [3, 4, 10], neufs.filter((x) => x.categorie === 'potagere' && x.rusticite <= -6 && !ligneux(x)))

  add('Arrosage', 'Arrosage de reprise suivi, les deux premières années', plage(4, 9), neufs.filter(ligneux))
  add('Arrosage', 'Arrosage régulier en période sèche', plage(6, 8), tous.filter((x) => x.eau === 'eleve'))
  add('Arrosage', 'Arrosage ponctuel en cas de sécheresse prolongée', [7, 8], tous.filter((x) => x.eau === 'moyen' && !ligneux(x)))

  add('Taille', 'Taille de formation et suppression du bois mort', [11, 12, 1, 2], tous.filter((x) => x.categorie === 'arbre' && x.feuillage === 'caduc'))
  add('Taille', 'Taille après floraison (arbustes à floraison printanière)', [5, 6], tous.filter((x) => x.categorie === 'arbuste' && x.floraisonDebut >= 2 && x.floraisonDebut <= 5))
  add('Taille', 'Taille de fin d’hiver (arbustes à floraison estivale)', [2, 3], tous.filter((x) => x.categorie === 'arbuste' && x.floraisonDebut >= 6))
  add('Taille', 'Taille des haies, hors période de nidification (15 mars au 31 juillet)', [8, 9, 2], tous.filter((x) => x.categorie === 'haie'))
  add('Taille', 'Taille et palissage des grimpantes', [2, 3, 8], tous.filter((x) => x.categorie === 'grimpante'))
  add('Taille', 'Taille de fructification des fruitiers à pépins, taille douce des fruitiers à noyau après récolte', [2, 3, 9], tous.filter((x) => x.categorie === 'potagere' && x.hauteur >= 3))
  add('Entretien', 'Rabattre les graminées caduques avant la reprise', [2, 3], tous.filter((x) => x.categorie === 'graminee' && x.feuillage !== 'persistant'))
  add('Entretien', 'Nettoyage des touffes sèches, division si nécessaire', [3], tous.filter((x) => x.categorie === 'vivace'))
  add('Entretien', 'Suppression des fleurs fanées pour prolonger la floraison', plage(6, 9), tous.filter((x) => x.categorie === 'vivace' && x.floraisonFin - x.floraisonDebut >= 3))
  add('Entretien', 'Protection hivernale (paillage épais, voile)', [11, 12], tous.filter((x) => x.rusticite > -13 && !(x.categorie === 'potagere' && x.rusticite > -6)))
  add('Entretien', 'Renouvellement du paillage des massifs et haies', [4, 10], tous.filter((x) => x.categorie !== 'potagere' && x.categorie !== 'arbre').slice(0, 1).length ? tous.filter((x) => ['arbuste', 'vivace', 'haie', 'graminee'].includes(x.categorie)) : [])
  add('Entretien', 'Apport de compost au pied', [3, 11], tous.filter((x) => x.categorie === 'potagere' || x.genre === 'Rosa' || x.genre === 'Hydrangea'))
  add('Récolte', 'Récolte des petits fruits', [6, 7, 8], tous.filter((x) => ['Rubus', 'Ribes', 'Vaccinium', 'Fragaria'].includes(x.genre)))
  add('Récolte', 'Récolte des fruitiers', [8, 9, 10], tous.filter((x) => x.categorie === 'potagere' && x.hauteur >= 3))
  add('Récolte', 'Récolte au potager', plage(6, 10), tous.filter((x) => x.categorie === 'potagere' && x.hauteur < 1.6 && x.rusticite > -12))

  const refs = new Set(v.objets.filter((o) => o.genre === 'ouvrage' && o.statut !== 'a_supprimer').map((o) => o.ref))
  const eq = (libelle: string, mois: number[], ids: string[]) => { const noms = ids.filter((i) => refs.has(i)).map((i) => ouvrage(i)!.nom); if (noms.length) taches.push({ type: 'Équipements', libelle, mois, vegetaux: noms }) }
  eq('Mise en route et réglage de l’arrosage', [4], ['asperseur', 'goutte', 'programmateur'])
  eq('Purge et hivernage de l’arrosage', [11], ['asperseur', 'goutte', 'programmateur', 'recuperateur'])
  eq('Tonte du gazon', plage(4, 10), ['pelouse'])
  eq('Scarification et regarnissage du gazon', [4, 9], ['pelouse'])
  eq('Nettoyage du bassin et des filtres', [3, 10], ['bassin'])
  eq('Nettoyage et saturation de la terrasse bois', [4], ['terrasse-bois'])
  eq('Désherbage et recharge des allées', [5, 9], ['allee-gravier', 'allee-stabilise'])
  return taches
}
