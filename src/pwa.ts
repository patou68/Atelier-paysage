import { create } from 'zustand'
import { registerSW } from 'virtual:pwa-register'

interface InvitationInstallation extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

interface EtatPwa {
  /** une nouvelle version a été téléchargée et attend d'être activée */
  majDispo: boolean
  /** l'application est entièrement en cache et fonctionne hors connexion */
  horsLignePret: boolean
  /** invitation d'installation proposée par le navigateur (Chrome, Edge, Android) */
  invitation: InvitationInstallation | null
  installee: boolean
  mettreAJour: () => Promise<void>
  installer: () => Promise<void>
}

let activer: ((recharger?: boolean) => Promise<void>) | null = null

export const usePwa = create<EtatPwa>((set, get) => ({
  majDispo: false, horsLignePret: false, invitation: null,
  installee: typeof window !== 'undefined' && window.matchMedia?.('(display-mode: standalone)').matches,
  mettreAJour: async () => {
    const sw = navigator.serviceWorker
    const enAttente = (await sw?.getRegistration())?.waiting
    // Première visite (page pas encore pilotée) ou version déjà activée : un simple rechargement suffit.
    if (!sw?.controller || !enAttente) { window.location.reload(); return }
    // Sinon, recharger dès que la nouvelle version prend la main.
    sw.addEventListener('controllerchange', () => window.location.reload(), { once: true })
    void activer?.(true)
  },
  installer: async () => {
    const inv = get().invitation
    if (!inv) return
    await inv.prompt()
    const { outcome } = await inv.userChoice
    set({ invitation: null, installee: outcome === 'accepted' })
  },
}))

/** Enregistre le service worker : mise en cache pour l'usage hors connexion et détection des nouvelles versions. */
export function demarrerPwa() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return
  activer = registerSW({
    onNeedRefresh: () => usePwa.setState({ majDispo: true }),
    onOfflineReady: () => usePwa.setState({ horsLignePret: true }),
    // Une application laissée ouverte (tablette) vérifie les nouvelles versions toutes les heures et à chaque retour au premier plan.
    onRegisteredSW: (_url, r) => {
      if (!r) return
      const verifier = () => { if (navigator.onLine) void r.update().catch(() => {}) }
      setInterval(verifier, 60 * 60 * 1000)
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') verifier() })
    },
  })
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); usePwa.setState({ invitation: e as InvitationInstallation }) })
  window.addEventListener('appinstalled', () => usePwa.setState({ installee: true, invitation: null }))
}
