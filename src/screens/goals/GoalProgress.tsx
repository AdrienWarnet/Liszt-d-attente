import { PlannedOkIcon, PlannedShortIcon } from '../../components/icons'
import { formatDuration } from '../../data/durations'
import type { WeekGoal } from '../../data/goals'
import type { DurationSec } from '../../data/types'
import { labels } from '../../labels'

const t = labels.goals

/**
 * Lot 30 (retour d'Adele) : « 3:20 / 6:00 » et une petite icône grise : calendrier = ton prévu
 * y arrive, triangle = il manque du prévu ou rien de prévu ; ✓ vert = atteint. L'explication
 * est dans la feuille de l'objectif.
 */
export function GoalProgress({
  goal,
  real,
  format = t.progress,
}: {
  goal: WeekGoal
  real: DurationSec | null
  format?: (real: string, goal: string) => string
}) {
  if (goal.goal === null)
    return <span className="text-muted">{goal.override === 0 ? t.noneThisWeek : t.none}</span>
  const reached = goal.status === 'reached'
  const icon =
    goal.status === 'onTrack' ? (
      <PlannedOkIcon />
    ) : goal.status === 'short' || goal.status === 'nothingPlanned' ? (
      <PlannedShortIcon />
    ) : null
  const hint =
    goal.status === 'onTrack' || goal.status === 'short' || goal.status === 'nothingPlanned'
      ? t.icon[goal.status]
      : null
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap tabular-nums ${reached ? 'font-bold text-felt' : ''}`}
    >
      {reached && '✓ '}
      {format(formatDuration(real), formatDuration(goal.goal))}
      {icon && (
        <span className="text-muted" title={hint ?? undefined}>
          {icon}
          <span className="sr-only">{hint}</span>
        </span>
      )}
    </span>
  )
}
