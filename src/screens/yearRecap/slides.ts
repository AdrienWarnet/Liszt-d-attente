import type { YearRecap } from '../../data/yearRecap'
import { FIRST_RECAP_YEAR } from '../../data/yearRecapAccess'

// Lot 35 : écrans de la story, du plus gros au plus précis. Un écran dont la stat est vide
// est masqué.

/** 1re année de l'app : intro « tes premières semaines », écran Jours « Bourreau de travail », pas d'écran Objectifs (décision PO du 15/12/2026). */
export const FIRST_YEAR = FIRST_RECAP_YEAR

export type SlideKind =
  | 'intro'
  | 'total'
  | 'days'
  | 'topProjects'
  | 'topProject'
  | 'categories'
  | 'moments'
  | 'records'
  | 'goals'
  | 'budget'
  | 'personality'
  | 'feedbacks'
  /** Fiche récap enregistrable en image (dès qu'il y a du temps). */
  | 'card'

export function storySlides(recap: YearRecap): SlideKind[] {
  const show: Record<SlideKind, boolean> = {
    intro: true,
    total: recap.total !== null,
    days: recap.days !== null,
    topProjects: recap.topProjects !== null,
    topProject: recap.topProject !== null,
    categories: recap.categories !== null,
    moments: recap.moments !== null,
    records: recap.records !== null,
    goals: recap.goalsReached !== null && recap.year !== FIRST_YEAR,
    budget: recap.budget !== null,
    personality: recap.personality !== null,
    feedbacks: recap.feedbacks !== null,
    card: recap.total !== null,
  }
  return (Object.keys(show) as SlideKind[]).filter((k) => show[k])
}
