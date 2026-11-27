// Lot 19 : vidéo des nouveautés. Préférence d'affichage gardée dans le navigateur (comme le
// thème) : une fois la proposition vue (oui ou non), elle ne revient plus pour cette version.

export const WHATS_NEW_STORAGE_KEY = 'piano.whatsNew'
/** À changer à chaque nouvelle vidéo pour la reproposer une fois. */
export const WHATS_NEW_ID = 'lots-10-18'
export const WHATS_NEW_VIDEO = `${import.meta.env.BASE_URL}nouveautes.mp4`

export function hasSeenWhatsNew(): boolean {
  try {
    return localStorage.getItem(WHATS_NEW_STORAGE_KEY) === WHATS_NEW_ID
  } catch {
    return true // stockage indisponible : on ne harcèle pas à chaque ouverture
  }
}

export function markWhatsNewSeen() {
  try {
    localStorage.setItem(WHATS_NEW_STORAGE_KEY, WHATS_NEW_ID)
  } catch {
    // Stockage indisponible : rien à retenir.
  }
}
