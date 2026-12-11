import type { CategoryShare } from '../data/categories'
import { formatDuration } from '../data/durations'
import { labels } from '../labels'

/** Lot 26 : « Piano 2:50 · Écrit 0:15 », seulement si au moins 2 catégories ont du temps. */
export function CategorySplit({
  shares,
  className = 'block text-xs text-muted',
}: {
  shares: readonly CategoryShare[]
  className?: string
}) {
  if (shares.length < 2) return null
  return (
    <small className={`${className} tabular-nums`} data-testid="category-split">
      {labels.categories.split(
        shares.map((s) => ({ name: s.name, duration: formatDuration(s.realSec) })),
      )}
    </small>
  )
}
