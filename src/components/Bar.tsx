import type { DurationSec } from '../data/types'
import { barFill } from '../data/week'

/**
 * Barre « valeur / référence » du proto : `felt`, ou `ink` au-dessus de la référence
 * (constat neutre). `beyondIsGood` (réel face au budget, lot 11) : reste `felt` au-delà.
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
  const { percent, over } = barFill(value, reference)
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
