import { describe, expect, it } from 'vitest'
import { enveloppeProjet, enveloppeSauvegarde, lireFichierProjet, lireSauvegarde, migrerEtat, VERSION_DONNEES } from './migrations'
import { projetExemple } from '../donnees/exemple'

/** Projet tel qu'exporté par la version 1.0 : sans captures, objets sans certains champs. */
function projetV10() {
  const p = JSON.parse(JSON.stringify(projetExemple())) as Record<string, unknown> & { variantes: { objets: Record<string, unknown>[]; lignesLibres?: unknown }[] }
  delete p.captures
  delete p.variantes[0].lignesLibres
  delete p.variantes[0].objets[0].altitude
  return p
}

describe('migrations', () => {
  it('ouvre un projet exporté par la version 1.0', () => {
    const p = lireFichierProjet(projetV10())
    expect(p.captures).toEqual([])
    expect(p.variantes[0].lignesLibres).toEqual([])
    expect(p.variantes[0].objets[0].altitude).toBe(0)
    expect(p.variantes).toHaveLength(2)
  })
  it('fait l’aller-retour d’un projet exporté par la version 1.1', () => {
    const p = projetExemple()
    expect(lireFichierProjet(JSON.parse(JSON.stringify(enveloppeProjet(p))))).toEqual(p)
  })
  it('refuse un fichier qui n’est pas un projet, ou venant d’une version plus récente', () => {
    expect(() => lireFichierProjet({ nom: 'x' })).toThrow()
    expect(() => lireFichierProjet({ format: 'atelier-paysage/projet', version: VERSION_DONNEES + 1, projet: projetExemple() })).toThrow(/plus récente/)
  })
  it('migre l’état enregistré par la version 1.0', () => {
    const etat = migrerEtat({ projets: [projetV10()], projetActif: 'exemple', vegetaux: [], prix: [] }, 0)
    expect(etat.projets[0].captures).toEqual([])
    expect(etat.projetActif).toBe('exemple')
    // Une base vide n'écrase pas la base par défaut
    expect(etat.vegetaux).toBeUndefined()
  })
  it('restaure une sauvegarde complète', () => {
    const p = projetExemple()
    const d = lireSauvegarde(JSON.parse(JSON.stringify(enveloppeSauvegarde({ projets: [p], projetActif: p.id, vegetaux: [], prix: [], entreprise: { nom: 'X', adresse: '', telephone: '', email: '', siret: '', logo: '' }, palettes: [] }))))
    expect(d.projets[0]).toEqual(p)
    expect(d.entreprise.nom).toBe('X')
    expect(() => lireSauvegarde(enveloppeProjet(p))).toThrow()
  })
})
