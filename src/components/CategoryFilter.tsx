import { toggleHiddenCategory } from '../data/reportFilter'
import type { Category } from '../data/types'
import { labels } from '../labels'
import { pressedChip } from './ui'

/**
 * Lot 27 : puces du filtre du Bilan par catégorie (toutes cochées par défaut, au moins une
 * reste cochée). Affichées dans la feuille de choix de la période.
 */
export function CategoryChips({
  categories,
  hidden,
  onChange,
}: {
  /** Catégories actives. */
  categories: readonly Category[]
  hidden: readonly string[]
  onChange: (hidden: string[]) => void
}) {
  const ids = categories.map((c) => c.id)
  return (
    <div
      role="group"
      aria-label={labels.report.filter.label}
      className="mb-2 flex flex-wrap gap-1.5"
    >
      {categories.map((c) => {
        const on = !hidden.includes(c.id)
        return (
          <button
            key={c.id}
            type="button"
            aria-pressed={on}
            className={pressedChip(on)}
            onClick={() => onChange(toggleHiddenCategory(hidden, c.id, ids))}
          >
            {c.name}
          </button>
        )
      })}
    </div>
  )
}

/** « Filtré : Piano · … » sous la période, seulement quand une catégorie est masquée. */
export function FilterNote({
  categories,
  hidden,
  note,
}: {
  categories: readonly Category[]
  hidden: readonly string[]
  note: (names: string) => string
}) {
  const shown = categories.filter((c) => !hidden.includes(c.id))
  if (categories.length < 2 || shown.length === categories.length) return null
  return (
    <p className="-mt-1 mb-2 text-center text-[13px] font-semibold text-felt">
      {note(shown.map((c) => c.name).join(', '))}
    </p>
  )
}
