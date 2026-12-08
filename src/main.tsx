import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Polices embarquées dans l'app (disponibles hors ligne), jeu latin seulement.
import '@fontsource/manrope/latin-400.css'
import '@fontsource/manrope/latin-600.css'
import '@fontsource/manrope/latin-700.css'
import '@fontsource/instrument-serif/latin-400.css'
import './index.css'
import App from './App.tsx'
import { requestPersistentStorage } from './pwa/persistStorage'
import { registerOpening } from './data/dayWordStore'
import { sendPendingFeedbacks } from './data/feedback'
import { applyTheme, getThemeChoice } from './theme'

void requestPersistentStorage()
applyTheme(getThemeChoice())

// Lot 15 : chaque lancement ou retour au premier plan est une ouverture (« Mot du jour »).
registerOpening()
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    registerOpening()
    void sendPendingFeedbacks()
  }
})

// Lot 20 : les retours écrits hors ligne partent au lancement et au retour du réseau.
void sendPendingFeedbacks()
window.addEventListener('online', () => void sendPendingFeedbacks())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
