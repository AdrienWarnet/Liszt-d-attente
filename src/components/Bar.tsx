import type { DurationSec } from '../data/types'
import { barFill } from '../data/week'

const TONES = {
  default: { track: 'bg-line', fill: 'bg-felt', beyond: 'bg-felt/45' },
  /** Sur le bouton vert de l'accueil (lot 13). */
  onFelt: { track: 'bg-screen/25', fill: 'bg-screen', beyond: 'bg-screen/55' },
}

/**
 * Barre « valeur / référence » du proto : `felt`, ou `ink` au-dessus de la référence
 * (constat neutre). `beyondIsGood` (réel face au budget, lot 11) : la part jusqu'au budget
 * en `felt`, la part au-delà collée à côté en `felt` plus clair (comme le Bilan).
 */
export function Bar({
  value,
  reference,
  beyondIsGood = false,
  tone = 'default',
}: {
  value: DurationSec | null
  reference: DurationSec | null
  beyondIsGood?: boolean
  tone?: keyof typeof TONES
}) {
  const { percent, over, withinPercent } = barFill(value, reference)
  const c = TONES[tone]
  if (over && beyondIsGood) {
    return (
      <div
        className={`relative flex h-2 gap-0.5 overflow-hidden rounded ${c.track}`}
        aria-hidden="true"
      >
        <i className={`rounded ${c.fill}`} style={{ width: `${withinPercent}%` }} data-over />
        <i className={`flex-1 rounded ${c.beyond}`} data-beyond />
      </div>
    )
  }
  return (
    <div className={`relative h-2 overflow-hidden rounded ${c.track}`} aria-hidden="true">
      <i
        className={`absolute inset-y-0 left-0 rounded ${over && !beyondIsGood ? 'bg-ink' : c.fill}`}
        style={{ width: `${percent}%` }}
        data-over={over || undefined}
      />
    </div>
  )
}
