import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createStore, get } from 'idb-keyval'
import { stockageIDB, useSauvegarde } from './stockage'

// localStorage minimal pour simuler les données de la version 1.0
const memoire = new Map<string, string>()
Object.assign(globalThis, { localStorage: { getItem: (k: string) => memoire.get(k) ?? null, setItem: (k: string, v: string) => memoire.set(k, v), removeItem: (k: string) => memoire.delete(k) } })

let n = 0
beforeEach(() => { memoire.clear(); n++; vi.useRealTimers() })

describe('stockage IndexedDB', () => {
  it('n’écrit rien avant d’avoir relu les données existantes', async () => {
    const st = stockageIDB<{ a: number }>(`test-${n}`)
    vi.useFakeTimers()
    st.setItem('etat', { state: { a: 1 }, version: 2 })
    await vi.runAllTimersAsync()
    vi.useRealTimers()
    expect(await get('etat', createStore(`test-${n}`, 'donnees'))).toBeUndefined()
  })
  it('enregistre après relecture, en regroupant les écritures', async () => {
    const st = stockageIDB<{ a: number }>(`test-${n}`)
    expect(await st.getItem('etat')).toBeNull()
    st.setItem('etat', { state: { a: 1 }, version: 2 })
    st.setItem('etat', { state: { a: 2 }, version: 2 })
    await new Promise((r) => setTimeout(r, 600))
    expect(await st.getItem('etat')).toEqual({ state: { a: 2 }, version: 2 })
    expect(useSauvegarde.getState().erreur).toBe('')
  })
  it('reprend les données de la version 1.0 puis efface l’ancienne copie', async () => {
    memoire.set('atelier-paysage-v1', JSON.stringify({ state: { a: 7 }, version: 0 }))
    const st = stockageIDB<{ a: number }>(`test-${n}`)
    const lu = await st.getItem('etat')
    expect(lu).toEqual({ state: { a: 7 }, version: 0 })
    expect(memoire.has('atelier-paysage-v1')).toBe(true) // conservée tant que la copie n'est pas faite
    st.setItem('etat', { state: { a: 7 }, version: 2 })
    await new Promise((r) => setTimeout(r, 600))
    expect(memoire.has('atelier-paysage-v1')).toBe(false)
    expect(await get('etat', createStore(`test-${n}`, 'donnees'))).toEqual({ state: { a: 7 }, version: 2 })
  })
})
