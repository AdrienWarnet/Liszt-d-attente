import { labels } from '../../labels'

/** « cette semaine » : l'objectif a été changé pour cette semaine seulement (lot 28). */
export function GoalTag() {
  return (
    <span className="ml-1.5 rounded-full bg-felt-soft px-2 py-0.5 align-[1px] text-[11px] font-bold whitespace-nowrap text-felt">
      {labels.goals.thisWeek}
    </span>
  )
}
