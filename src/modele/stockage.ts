import { create } from 'zustand'
import { createStore, del, get, set, type UseStore } from 'idb-keyval'
import type { PersistStorage, StorageValue } from 'zustand/middleware'

/** État de la sauvegarde, affiché dans l'interface. Magasin séparé pour ne pas déclencher d'écriture en le modifiant. */
interface EtatSauvegarde {
  pret: boolean
  erreur: string
  derniere: number
}
export const useSauvegarde = create<EtatSauvegarde>(() => ({ pret: false, erreur: '', derniere: 0 }))

const ANCIENNE_CLE = 'atelier-paysage-v1'
const DELAI = 400

function message(e: unknown) {
  const nom = (e as { name?: string })?.name
  if (nom === 'QuotaExceededError') return 'L’espace de stockage du navigateur est plein. Exportez une sauvegarde complète, puis supprimez des fonds de plan ou des projets anciens.'
  return 'Le navigateur a refusé l’enregistrement (navigation privée ou stockage désactivé). Vos modifications ne seront pas conservées : exportez une sauvegarde complète.'
}

/**
 * Persistance dans IndexedDB, bien plus spacieuse que localStorage.
 * - Aucune écriture n'est acceptée avant la relecture des données existantes, pour ne jamais les écraser au démarrage.
 * - Les écritures sont regroupées (400 ms) et forcées quand la page est masquée ou fermée.
 * - Au premier lancement de la 1.1, les données de la 1.0 (localStorage) sont reprises, puis effacées une fois recopiées.
 */
export function stockageIDB<S>(base = 'atelier-paysage', table = 'donnees'): PersistStorage<S> {
  let magasin: UseStore | null = null
  const ouvrir = () => (magasin ??= createStore(base, table))
  let relu = false
  let depuisAncienne = false
  let attente: { nom: string; valeur: StorageValue<S> } | null = null
  let minuteur: ReturnType<typeof setTimeout> | undefined

  const ecrire = async () => {
    clearTimeout(minuteur)
    const a = attente
    attente = null
    if (!a) return
    try {
      await set(a.nom, a.valeur, ouvrir())
      useSauvegarde.setState({ erreur: '', derniere: Date.now() })
      if (depuisAncienne) { depuisAncienne = false; try { localStorage.removeItem(ANCIENNE_CLE) } catch { /* rien à effacer */ } }
    } catch (e) {
      useSauvegarde.setState({ erreur: message(e) })
    }
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', () => void ecrire())
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') void ecrire() })
  }

  return {
    async getItem(nom) {
      try {
        const v = await get<StorageValue<S>>(nom, ouvrir())
        if (v) return v
        let ancienne: string | null = null
        try { ancienne = localStorage.getItem(ANCIENNE_CLE) } catch { /* localStorage indisponible */ }
        if (ancienne) {
          depuisAncienne = true
          const lu = JSON.parse(ancienne) as StorageValue<S>
          return { state: lu.state, version: typeof lu.version === 'number' ? lu.version : 0 }
        }
        return null
      } finally {
        relu = true
      }
    },
    setItem(nom, valeur) {
      if (!relu) return
      attente = { nom, valeur }
      clearTimeout(minuteur)
      minuteur = setTimeout(() => void ecrire(), DELAI)
    },
    async removeItem(nom) { await del(nom, ouvrir()) },
  }
}

/** Écrit immédiatement les modifications en attente (utile avant un rechargement). */
export async function viderAttente() {
  window.dispatchEvent(new Event('pagehide'))
}
