import { toggleHiddenCategory } from '../data/reportFilter'
import type { Category } from '../data/types'
import { labels } from '../labels'
import { pressedChip } from './ui'

/**
 * Lot 27 : filtre du Bilan par catégorie (toutes cochées par défaut, au moins une reste
 * cochée). Rien n'est affiché s'il n'y a qu'une catégorie.
 */
export function CategoryFilter({
  categories,
  hidden,
  onChange,
}: {
  /** Catégories actives. */
  categories: readonly Category[]
  hidden: readonly string[]
  onChange: (hidden: string[]) => void
}) {
  if (categories.length < 2) return null
  const ids = categories.map((c) => c.id)
  const shown = categories.filter((c) => !hidden.includes(c.id))
  return (
    <>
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
      {shown.length < categories.length && (
        <p className="-mt-1 mb-2 text-[13px] font-semibold text-felt">
          {labels.report.filter.note(shown.map((c) => c.name).join(', '))}
        </p>
      )}
    </>
  )
}
