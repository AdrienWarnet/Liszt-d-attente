import { useState } from 'react'

// Lot 27 : catégories décochées dans le filtre du Bilan, mémorisées sur le téléphone
// (préférence d'affichage, comme le thème : pas dans la base ni dans la sauvegarde).
// On garde les catégories masquées : une catégorie ajoutée plus tard est donc affichée.

export const REPORT_FILTER_STORAGE_KEY = 'piano.reportHiddenCategories'

export function loadHiddenCategories(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(REPORT_FILTER_STORAGE_KEY) ?? '[]')
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []
  } catch {
    return []
  }
}

function saveHiddenCategories(ids: readonly string[]) {
  try {
    if (ids.length === 0) localStorage.removeItem(REPORT_FILTER_STORAGE_KEY)
    else localStorage.setItem(REPORT_FILTER_STORAGE_KEY, JSON.stringify(ids))
  } catch {
    // Stockage indisponible : le filtre vaut pour cette visite seulement.
  }
}

/**
 * Coche ou décoche une catégorie. Il en reste toujours au moins une affichée parmi
 * `shownIds` (catégories proposées dans le filtre).
 */
export function toggleHiddenCategory(
  hidden: readonly string[],
  id: string,
  shownIds: readonly string[],
): string[] {
  if (hidden.includes(id)) return hidden.filter((h) => h !== id)
  const stillShown = shownIds.filter((s) => s !== id && !hidden.includes(s))
  return stillShown.length === 0 ? [...hidden] : [...hidden, id]
}

/** Filtre du Bilan, partagé par le Bilan et le bilan d'un projet. */
export function useHiddenCategories() {
  const [hidden, setHidden] = useState(loadHiddenCategories)
  const update = (next: string[]) => {
    saveHiddenCategories(next)
    setHidden(next)
  }
  return [hidden, update] as const
}
