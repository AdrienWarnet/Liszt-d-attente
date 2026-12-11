import { ChevronIcon } from '../../components/icons'
import type { WeekGoal } from '../../data/goals'
import type { DurationSec } from '../../data/types'
import { labels } from '../../labels'
import { GoalTag } from './GoalTag'
import { goalStatusText } from './goalText'

/**
 * Lot 28 : ligne « Objectif de la semaine » (Semaine › Avancement, fiche du projet). La toucher
 * ouvre le réglage de l'objectif.
 */
export function GoalRow({
  goal,
  real,
  name,
  title = labels.goals.weekRow,
  onEdit,
  className = '',
}: {
  goal: WeekGoal
  real: DurationSec | null
  /** Ce que l'objectif concerne (« Toute ta musique », nom du projet), pour l'accessibilité. */
  name: string
  /** Titre de la ligne (par défaut « Objectif de la semaine »). */
  title?: string
  onEdit: () => void
  className?: string
}) {
  const status = goalStatusText(goal, real, false)
  return (
    <button
      type="button"
      onClick={onEdit}
      aria-label={labels.goals.edit(name)}
      className={`flex min-h-12 w-full items-center gap-2 text-left ${className}`}
    >
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">
          {title}
          {goal.override !== null && <GoalTag />}
        </span>
        <span
          className={`block text-[13px] tabular-nums ${goal.status === 'reached' ? 'font-bold text-felt' : 'text-muted'}`}
        >
          {status ?? labels.goals.setOne}
        </span>
      </span>
      <span className="text-muted" aria-hidden="true">
        <ChevronIcon />
      </span>
    </button>
  )
}
