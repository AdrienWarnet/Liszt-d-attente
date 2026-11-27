import type { DurationSec } from '../data/types'
import { barFill } from '../data/week'

/**
 * Barre « valeur / référence » du proto : `felt`, ou `ink` au-dessus de la référence
 * (constat neutre). `beyondIsGood` (réel face au budget, lot 11) : la part jusqu'au budget
 * en `felt`, la part au-delà collée à côté en `felt` plus clair (comme le Bilan).
 */
export function Bar({
  value,
  reference,
  beyondIsGood = false,
}: {
  value: DurationSec | null
  reference: DurationSec | null
  beyondIsGood?: boolean
}) {
  const { percent, over, withinPercent } = barFill(value, reference)
  if (over && beyondIsGood) {
    return (
      <div className="relative flex h-2 gap-0.5 overflow-hidden rounded bg-line" aria-hidden="true">
        <i className="rounded bg-felt" style={{ width: `${withinPercent}%` }} data-over />
        <i className="flex-1 rounded bg-felt/45" data-beyond />
      </div>
    )
  }
  return (
    <div className="relative h-2 overflow-hidden rounded bg-line" aria-hidden="true">
      <i
        className={`absolute inset-y-0 left-0 rounded ${over && !beyondIsGood ? 'bg-ink' : 'bg-felt'}`}
        style={{ width: `${percent}%` }}
        data-over={over || undefined}
      />
    </div>
  )
}
