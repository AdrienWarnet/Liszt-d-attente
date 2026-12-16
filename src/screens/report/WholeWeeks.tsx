import { formatDayMonth } from '../../data/dates'
import type { Period } from '../../data/period'
import { labels } from '../../labels'

/** Lot 36 : rappelle les jours couverts quand le Bilan prend des semaines entières. */
export function WholeWeeks({ period, range }: { period: Period; range: Period }) {
  if (period.start === range.start && period.end === range.end) return null
  return (
    <p className="-mt-1 mb-3 text-center text-[13px] text-muted">
      {labels.report.wholeWeeks(formatDayMonth(range.start), formatDayMonth(range.end))}
    </p>
  )
}
