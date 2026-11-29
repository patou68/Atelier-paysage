import { describe, expect, it } from 'vitest'
import { calendrier } from './calendrier'
import { projetExemple } from '../donnees/exemple'
import { vegetauxInitiaux } from '../donnees/vegetaux'
import type { Variante } from '../modele/types'

const vegetaux = vegetauxInitiaux()

describe('calendrier', () => {
  it('prévoit le paillage seulement s’il y a des massifs ou des haies', () => {
    const v = projetExemple().variantes[0]
    const paillage = calendrier(v, vegetaux).find((t) => t.libelle.startsWith('Renouvellement du paillage'))
    expect(paillage?.vegetaux).toContain('Charmille (haie)')
    const seulArbre: Variante = { ...v, objets: v.objets.filter((o) => o.ref === 'amelanchier-lamarckii') }
    expect(calendrier(seulArbre, vegetaux).some((t) => t.libelle.startsWith('Renouvellement du paillage'))).toBe(false)
  })
  it('respecte la période de nidification pour la taille des haies', () => {
    const haie = calendrier(projetExemple().variantes[0], vegetaux).find((t) => t.libelle.startsWith('Taille des haies'))!
    for (const m of [4, 5, 6, 7]) expect(haie.mois).not.toContain(m)
  })
  it('ne retient pas les sujets à supprimer', () => {
    const noms = calendrier(projetExemple().variantes[0], vegetaux).flatMap((t) => t.vegetaux)
    expect(noms).not.toContain('Bouleau verruqueux')
  })
})
