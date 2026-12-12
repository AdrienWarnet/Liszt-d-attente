import { ChevronIcon } from '../../components/icons'
import type { WeekGoal } from '../../data/goals'
import type { DurationSec } from '../../data/types'
import { labels } from '../../labels'
import { GoalProgress } from './GoalProgress'
import { GoalTag } from './GoalTag'

/**
 * Lot 28 : ligne « Objectif de la semaine » (Semaine › Avancement, fiche du projet). Lot 30
 * (retour d'Adele) : tient sur une ligne, « Objectif Piano  3:20 / 6:00 📅 ». La toucher ouvre
 * le réglage de l'objectif, avec l'explication de son état.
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
  return (
    <button
      type="button"
      onClick={onEdit}
      aria-label={labels.goals.edit(name)}
      className={`flex min-h-11 w-full items-center gap-2 text-left text-sm ${className}`}
    >
      <span className="min-w-0 flex-1 truncate font-semibold">
        {title}
        {goal.override !== null && <GoalTag />}
      </span>
      <GoalProgress goal={goal} real={real} />
      <span className="text-muted" aria-hidden="true">
        <ChevronIcon />
      </span>
    </button>
  )
}
