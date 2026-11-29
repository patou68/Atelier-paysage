import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { stockageIDB, useSauvegarde } from './stockage'
import { migrerEtat, VERSION_DONNEES, type DonneesPersistees } from './migrations'
import type { Calque, Entreprise, Objet, Palette, Prix, Projet, Variante, Vec2, Vegetal } from './types'
import { ouvrage, prixInitiaux } from '../donnees/catalogue'
import { vegetauxInitiaux } from '../donnees/vegetaux'
import { projetExemple } from '../donnees/exemple'
import { centreDe, coins, uid } from '../calculs/geometrie'
import { densiteConseillee, espacementConseille, type Age } from '../calculs/vegetation'

export type Outil = 'selection' | 'terrain' | 'mesure' | 'cote' | 'calibrer'
export type Onglet = 'plan' | 'vegetaux' | 'chiffrage' | 'calendrier' | 'documents' | 'projets' | 'reglages'
export type Vue = '2d' | '3d' | 'split' | 'comparer'
export interface Placement { genre: 'ouvrage' | 'vegetal'; ref: string; forme: 'rect' | 'poly' | 'ligne' | 'point' }

/** Surfaces que l'on peut tracer en forme libre : revêtements de sol, bassins et massifs plantés. */
export const ACCEPTE_FORME_LIBRE = (genre: 'ouvrage' | 'vegetal', ref: string) =>
  genre === 'vegetal' || ref === 'bassin' || (ouvrage(ref)?.rendu === 'dalle' && !['plateforme', 'talus'].includes(ref))

interface Etat {
  projets: Projet[]
  projetActif: string
  vegetaux: Vegetal[]
  prix: Prix[]
  entreprise: Entreprise
  palettes: Palette[]
  // Interface (non persistée)
  onglet: Onglet
  vue: Vue
  outil: Outil
  placement: Placement | null
  selection: string[]
  calquesMasques: Calque[]
  calquesVerrouilles: Calque[]
  pasGrille: number
  aimant: boolean
  echelle: number
  mois: number
  heure: number
  age: Age
  etatActuel: boolean
  passe: Variante[]
  futur: Variante[]
  message: string
  set: (p: Partial<Etat>) => void
  dire: (m: string) => void
  /** Modifie la variante active ; `historique` enregistre l'état précédent pour annuler. */
  majVariante: (f: (v: Variante) => Variante, historique?: boolean) => void
  jalon: () => void
  majProjet: (f: (p: Projet) => Projet) => void
  poser: (pl: Placement, pos: Vec2, points?: Vec2[]) => string
  majObjets: (ids: string[], patch: Partial<Objet> | ((o: Objet) => Partial<Objet>), historique?: boolean) => void
  supprimer: (ids: string[]) => void
  enFormeLibre: (id: string) => void
  dupliquer: (ids: string[]) => void
  annuler: () => void
  retablir: () => void
  ouvrirProjet: (id: string) => void
  nouveauProjet: () => void
  dupliquerProjet: (id: string) => void
  supprimerProjet: (id: string) => void
  importerProjet: (p: Projet) => void
  nouvelleVariante: (copie: boolean) => void
  ajouterCapture: (dataUrl: string) => void
  retirerCapture: (i: number) => void
  restaurer: (d: DonneesPersistees) => void
  supprimerVariante: (id: string) => void
  reinitialiser: () => void
}

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x))
const maintenant = () => new Date().toISOString()

export function projetVide(): Projet {
  const v: Variante = { id: uid(), nom: 'Option A', terrain: [{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 15 }, { x: 0, y: 15 }], pointsCotes: [], objets: [], nord: 0, lignesLibres: [] }
  return { id: uid(), nom: 'Nouveau projet', client: { nom: '', adresse: '', telephone: '', email: '', zone: 'semi-oceanique', sol: 'limoneux', ph: 7, exposition: 'soleil', budget: 0 },
    variantes: [v], varianteActive: v.id, captures: [], marge: 25, tva: 20, creeLe: maintenant(), modifieLe: maintenant() }
}

const entrepriseVide: Entreprise = { nom: 'Votre entreprise de paysage', adresse: '', telephone: '', email: '', siret: '', logo: '' }

export const useMagasin = create<Etat>()(
  persist(
    (set, get) => ({
      projets: [projetExemple()], projetActif: 'exemple', vegetaux: vegetauxInitiaux(), prix: prixInitiaux(), entreprise: entrepriseVide,
      palettes: [{ id: 'pal-sec', nom: 'Jardin sec, plein soleil', vegetaux: ['lavandula-angustifolia-hidcote', 'perovskia-atriplicifolia-blue-spire', 'stipa-tenuissima', 'gaura-lindheimeri', 'cistus-x-purpureus', 'salvia-nemorosa-caradonna', 'olea-europaea'] }],
      onglet: 'plan', vue: '2d', outil: 'selection', placement: null, selection: [], calquesMasques: [], calquesVerrouilles: [], pasGrille: 0.1, aimant: true, echelle: 100,
      mois: 6, heure: 15, age: '5ans', etatActuel: false, passe: [], futur: [], message: '',
      set: (p) => set(p),
      dire: (m) => { set({ message: m }); setTimeout(() => get().message === m && set({ message: '' }), 3500) },
      jalon: () => { const v = varianteActive(get()); if (v) set((s) => ({ passe: [...s.passe.slice(-60), clone(v)], futur: [] })) },
      majVariante: (f, historique = true) => {
        if (historique) get().jalon()
        set((s) => ({ projets: s.projets.map((p) => p.id !== s.projetActif ? p : { ...p, modifieLe: maintenant(), variantes: p.variantes.map((v) => (v.id === p.varianteActive ? f(v) : v)) }) }))
      },
      majProjet: (f) => set((s) => ({ projets: s.projets.map((p) => (p.id === s.projetActif ? { ...f(p), modifieLe: maintenant() } : p)) })),
      poser: (pl, pos, points) => {
        const s = get()
        const id = uid()
        const o: Objet = { id, genre: pl.genre, ref: pl.ref, forme: pl.forme, statut: 'projete', x: pos.x, y: pos.y, largeur: 1, profondeur: 1, rotation: 0, points: points ?? [], hauteur: 0, altitude: 0 }
        if (pl.genre === 'ouvrage') {
          const m = ouvrage(pl.ref)
          if (!m) return ''
          Object.assign(o, { largeur: m.largeur, profondeur: m.profondeur, rayon: m.rayon, statut: m.calque === 'existant' ? 'existant' : 'projete' })
          if (m.id === 'plateforme') o.altitude = 0.5
          if (m.id === 'talus') { o.altitude = 0.5; o.altitudeFin = 0 }
          if (m.forme === 'ligne' && !points) o.points = [{ x: pos.x - 2, y: pos.y }, { x: pos.x + 2, y: pos.y }]
          if (pl.forme === 'poly') o.lisse = m.id === 'pelouse'
        } else {
          const v = s.vegetaux.find((x) => x.id === pl.ref)
          if (!v) return ''
          o.conditionnement = v.conditionnements[0]?.code
          if (pl.forme === 'rect' || pl.forme === 'poly') Object.assign(o, { largeur: 3, profondeur: 2, densite: densiteConseillee(v) })
          if (pl.forme === 'poly') o.lisse = true
          if (pl.forme === 'ligne') { o.espacement = espacementConseille(v); if (!points) o.points = [{ x: pos.x - 2, y: pos.y }, { x: pos.x + 2, y: pos.y }] }
        }
        if (pl.forme === 'poly') {
          // Glisser-déposer sans tracé : forme de départ à six sommets, à retoucher ensuite.
          if (!points || points.length < 3) o.points = Array.from({ length: 6 }, (_, i) => ({ x: pos.x + Math.cos((i / 6) * 2 * Math.PI) * 2, y: pos.y + Math.sin((i / 6) * 2 * Math.PI) * 1.4 }))
          Object.assign(o, centreDe(o.points))
        }
        s.majVariante((v) => ({ ...v, objets: [...v.objets, o] }))
        set({ selection: [id] })
        return id
      },
      enFormeLibre: (id) => get().majObjets([id], (o) => (o.forme === 'rect' ? { forme: 'poly', points: coins(o), lisse: false, rotation: 0 } : {})),
      majObjets: (ids, patch, historique = true) => get().majVariante((v) => ({ ...v, objets: v.objets.map((o) => (ids.includes(o.id) ? { ...o, ...(typeof patch === 'function' ? patch(o) : patch) } : o)) }), historique),
      supprimer: (ids) => { if (!ids.length) return; get().majVariante((v) => ({ ...v, objets: v.objets.filter((o) => !ids.includes(o.id)) })); set({ selection: [] }) },
      dupliquer: (ids) => {
        const v = varianteActive(get())
        if (!v || !ids.length) return
        const copies = v.objets.filter((o) => ids.includes(o.id)).map((o) => ({ ...clone(o), id: uid(), x: o.x + 1, y: o.y + 1, points: o.points.map((p) => ({ x: p.x + 1, y: p.y + 1 })) }))
        get().majVariante((x) => ({ ...x, objets: [...x.objets, ...copies] }))
        set({ selection: copies.map((c) => c.id) })
      },
      annuler: () => {
        const s = get(), v = varianteActive(s), prec = s.passe[s.passe.length - 1]
        if (!v || !prec) return
        set({ passe: s.passe.slice(0, -1), futur: [...s.futur, clone(v)], selection: [] })
        s.majVariante(() => prec, false)
      },
      retablir: () => {
        const s = get(), v = varianteActive(s), suiv = s.futur[s.futur.length - 1]
        if (!v || !suiv) return
        set({ futur: s.futur.slice(0, -1), passe: [...s.passe, clone(v)], selection: [] })
        s.majVariante(() => suiv, false)
      },
      ouvrirProjet: (id) => set({ projetActif: id, selection: [], passe: [], futur: [], onglet: 'plan' }),
      nouveauProjet: () => { const p = projetVide(); set((s) => ({ projets: [...s.projets, p], projetActif: p.id, selection: [], passe: [], futur: [], onglet: 'projets' })) },
      dupliquerProjet: (id) => {
        const src = get().projets.find((p) => p.id === id)
        if (!src) return
        const p = { ...clone(src), id: uid(), nom: `${src.nom} (copie)`, creeLe: maintenant(), modifieLe: maintenant() }
        set((s) => ({ projets: [...s.projets, p] }))
      },
      supprimerProjet: (id) => set((s) => {
        const reste = s.projets.filter((p) => p.id !== id)
        const projets = reste.length ? reste : [projetVide()]
        return { projets, projetActif: s.projetActif === id ? projets[0].id : s.projetActif, selection: [], passe: [], futur: [] }
      }),
      importerProjet: (p) => { const q = { ...clone(p), id: uid() }; set((s) => ({ projets: [...s.projets, q], projetActif: q.id, selection: [], passe: [], futur: [] })) },
      nouvelleVariante: (copie) => {
        const s = get(), p = projetActif(s), v = varianteActive(s)
        if (!p || !v) return
        const lettre = String.fromCharCode(65 + p.variantes.length)
        const nv: Variante = copie ? { ...clone(v), id: uid(), nom: `Option ${lettre}` } : { id: uid(), nom: `Option ${lettre}`, terrain: clone(v.terrain), pointsCotes: clone(v.pointsCotes), equidistance: v.equidistance, fond: v.fond, objets: [], nord: v.nord, lignesLibres: [] }
        s.majProjet((x) => ({ ...x, variantes: [...x.variantes, nv], varianteActive: nv.id }))
        set({ selection: [], passe: [], futur: [] })
      },
      supprimerVariante: (id) => {
        const p = projetActif(get())
        if (!p || p.variantes.length < 2) return
        const reste = p.variantes.filter((v) => v.id !== id)
        get().majProjet((x) => ({ ...x, variantes: reste, varianteActive: x.varianteActive === id ? reste[0].id : x.varianteActive }))
        set({ selection: [], passe: [], futur: [] })
      },
      ajouterCapture: (dataUrl) => get().majProjet((p) => ({ ...p, captures: [...p.captures.slice(-7), dataUrl] })),
      retirerCapture: (i) => get().majProjet((p) => ({ ...p, captures: p.captures.filter((_, j) => j !== i) })),
      restaurer: (d) => set({ ...d, selection: [], passe: [], futur: [], onglet: 'plan' }),
      reinitialiser: () => set({ projets: [projetExemple()], projetActif: 'exemple', vegetaux: vegetauxInitiaux(), prix: prixInitiaux(), palettes: [], selection: [], passe: [], futur: [] }),
    }),
    {
      name: 'etat',
      version: VERSION_DONNEES,
      migrate: (etat, version) => migrerEtat(etat, version) as unknown as Etat,
      partialize: (s): DonneesPersistees => ({ projets: s.projets, projetActif: s.projetActif, vegetaux: s.vegetaux, prix: s.prix, entreprise: s.entreprise, palettes: s.palettes }),
      storage: stockageIDB<DonneesPersistees>(),
      onRehydrateStorage: () => (_etat, erreur) => {
        useSauvegarde.setState({ pret: true, erreur: erreur ? 'Impossible de relire les données enregistrées : le navigateur bloque le stockage. Les modifications ne seront pas conservées.' : '' })
      },
    },
  ),
)

export const projetActif = (s: Pick<Etat, 'projets' | 'projetActif'>) => s.projets.find((p) => p.id === s.projetActif) ?? s.projets[0]
export const varianteActive = (s: Pick<Etat, 'projets' | 'projetActif'>) => { const p = projetActif(s); return p?.variantes.find((v) => v.id === p.varianteActive) ?? p?.variantes[0] }
export const useProjet = () => useMagasin(projetActif)
export const useVariante = () => useMagasin(varianteActive)
