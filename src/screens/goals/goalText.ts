import { formatDuration } from '../../data/durations'
import type { WeekGoal } from '../../data/goals'
import type { DurationSec } from '../../data/types'
import { labels } from '../../labels'

const t = labels.goals

/**
 * Ligne d'état d'un objectif dans l'onglet Semaine : « ✓ Objectif atteint · 1:20 sur 1:00 »,
 * « Objectif 5:00 · réel 2:15 · ton prévu y arrive »… `null` s'il n'y a pas d'objectif.
 */
export function goalStatusText(
  g: WeekGoal,
  real: DurationSec | null,
  withPrefix: boolean,
): string | null {
  if (g.goal === null) return g.override === 0 ? t.noneThisWeek : null
  const goal = formatDuration(g.goal)
  const r = formatDuration(real)
  if (g.status === 'reached') return t.reached(r, goal)
  const rest =
    g.status === 'onTrack'
      ? t.onTrack(r)
      : g.status === 'short'
        ? t.short(r, formatDuration(g.missingSec))
        : g.status === 'nothingPlanned'
          ? t.nothingPlanned(r)
          : t.missed(r)
  return `${withPrefix ? t.goal(goal) : goal} · ${rest}`
}
