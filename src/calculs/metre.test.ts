import { describe, expect, it } from 'vitest'
import { calculerDevis, calculerMetre } from './metre'
import { quantite } from './vegetation'
import { projetExemple } from '../donnees/exemple'
import { vegetauxInitiaux } from '../donnees/vegetaux'
import { prixInitiaux } from '../donnees/catalogue'
import type { Objet, Projet } from '../modele/types'

const vegetaux = vegetauxInitiaux()
const prix = prixInitiaux()
const varianteA = (p: Projet) => p.variantes[0]

describe('métré', () => {
  it('compte les plants des haies, massifs et sujets isolés', () => {
    const v = varianteA(projetExemple())
    const haie = v.objets.find((o) => o.ref === 'carpinus-betulus-haie')!
    // 16,8 m à 0,50 m d'espacement : 33 intervalles, 34 plants
    expect(quantite(haie, vegetaux.find((x) => x.id === haie.ref))).toBe(34)
    const lavande = v.objets.find((o) => o.ref === 'lavandula-angustifolia-hidcote')!
    expect(quantite(lavande)).toBe(26) // 8 × 0,8 m à 4 u/m², arrondi
  })
  it('ne chiffre ni l’existant conservé ni les éléments à supprimer', () => {
    const m = calculerMetre(varianteA(projetExemple()), vegetaux)
    const ids = m.plantes.map((l) => l.vegetal.id)
    expect(ids).not.toContain('prunus-avium') // merisier existant
    expect(ids).not.toContain('betula-pendula') // bouleau à supprimer
    expect(m.ouvrages.map((o) => o.cle)).not.toContain('batiment')
  })
  it('calcule le volume des couches d’une terrasse', () => {
    const m = calculerMetre(varianteA(projetExemple()), vegetaux)
    const terrasse = m.ouvrages.find((o) => o.cle === 'terrasse-pierre')!
    expect(terrasse.quantite).toBeCloseTo(32) // 8 × 4 m
    expect(m.materiaux.find((x) => x.cle === 'sable')!.quantite).toBeGreaterThanOrEqual(32 * 0.04)
  })
})

describe('devis', () => {
  it('est cohérent : totaux par lot, TVA et marge', () => {
    const p = projetExemple()
    const d = calculerDevis(p, varianteA(p), vegetaux, prix)
    const somme = d.lignes.reduce((s, l) => s + l.total, 0)
    expect(d.ht).toBeCloseTo(somme, 2)
    expect(d.parLot.reduce((s, l) => s + l.total, 0)).toBeCloseTo(d.ht, 2)
    expect(d.tva).toBeCloseTo(d.ht * 0.2, 1)
    expect(d.ttc).toBeCloseTo(d.ht + d.tva, 2)
    expect(d.marge / d.debourse).toBeCloseTo(0.25, 2)
  })
  it('reste égal à la valeur de référence du projet d’exemple', () => {
    // Valeur de la version 1.2 (terrain en pente). Si elle change, vérifier que c'est voulu (nouveaux prix, nouvelle règle de métré).
    const p = projetExemple()
    expect(calculerDevis(p, varianteA(p), vegetaux, prix).ht).toBeCloseTo(35135.02, 2)
  })
  it('retrouve sur terrain plat la valeur des versions 1.0 et 1.1', () => {
    // Même projet, terrain remis à plat et modelages à leurs cotes d'origine : le calcul des cubatures n'a pas changé.
    const p = projetExemple()
    const v = varianteA(p)
    v.terrain = v.terrain.map(({ x, y }) => ({ x, y }))
    v.pointsCotes = []
    v.objets = v.objets.map((o): Objet => (o.ref === 'plateforme' ? { ...o, altitude: 0.4 } : o.ref === 'talus' ? { ...o, altitude: 0.4, altitudeFin: 0 } : o))
    expect(calculerDevis(p, v, vegetaux, prix).ht).toBeCloseTo(35326.91, 2)
  })
  it('suit les modifications du plan', () => {
    const p = projetExemple()
    const avant = calculerDevis(p, varianteA(p), vegetaux, prix).ht
    const v = varianteA(p)
    v.objets = v.objets.map((o): Objet => (o.ref === 'terrasse-pierre' ? { ...o, largeur: 10 } : o))
    expect(calculerDevis(p, v, vegetaux, prix).ht).toBeGreaterThan(avant)
    v.objets = v.objets.map((o): Objet => (o.ref === 'terrasse-pierre' ? { ...o, statut: 'existant' } : o))
    expect(calculerDevis(p, v, vegetaux, prix).ht).toBeLessThan(avant)
  })
  it('applique la marge et le taux de TVA du projet', () => {
    const p = { ...projetExemple(), marge: 0, tva: 10 }
    const d = calculerDevis(p, varianteA(p), vegetaux, prix)
    expect(d.marge).toBeCloseTo(0, 0)
    expect(d.tva).toBeCloseTo(d.ht * 0.1, 1)
  })
})
