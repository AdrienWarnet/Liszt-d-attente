import { formatDuration } from '../data/durations'
import type { DurationSec } from '../data/types'
import { labels } from '../labels'

/** Lot 16 : « piano 1:00 · table 0:20 », seulement s'il y a du temps sur table. */
export function KindSplit({
  real,
  table,
  className = 'block text-xs text-muted',
}: {
  real: DurationSec | null
  table: DurationSec | null
  className?: string
}) {
  if (table === null) return null
  return (
    <small className={`${className} tabular-nums`} data-testid="kind-split">
      {labels.kind.split(formatDuration((real ?? 0) - table), formatDuration(table))}
    </small>
  )
}
