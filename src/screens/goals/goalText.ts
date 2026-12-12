import { formatDuration } from '../../data/durations'
import type { WeekGoal } from '../../data/goals'
import type { DurationSec } from '../../data/types'
import { labels } from '../../labels'

const t = labels.goals

/**
 * Lot 30 : phrase qui explique l'état d'un objectif, en haut de sa feuille (« Ton prévu y
 * arrive : … »). `null` s'il n'y a pas d'objectif ou si la semaine est finie sans l'atteindre.
 */
export function goalExplanation(g: WeekGoal, real: DurationSec | null): string | null {
  if (g.goal === null) return g.override === 0 ? t.noneThisWeek : null
  switch (g.status) {
    case 'reached':
      return t.explain.reached(formatDuration(real), formatDuration(g.goal))
    case 'onTrack':
      return t.explain.onTrack
    case 'short':
      return t.explain.short(formatDuration(g.missingSec))
    case 'nothingPlanned':
      return t.explain.nothingPlanned
    default:
      return null
  }
}
