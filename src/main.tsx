import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/inter/latin-700.css'
import '@fontsource/space-grotesk/latin-500.css'
import '@fontsource/space-grotesk/latin-700.css'
import './index.css'
import App from './App'
import { demarrerPwa } from './pwa'

// Demande au navigateur de ne pas effacer les données de l'application quand l'espace manque.
navigator.storage?.persist?.().catch(() => {})
demarrerPwa()

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
