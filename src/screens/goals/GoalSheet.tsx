import { useState } from 'react'
import { DurationInput } from '../../components/DurationInput'
import { Sheet } from '../../components/Sheet'
import type { DurationSec } from '../../data/types'
import { labels } from '../../labels'

const t = labels.goals
const row = 'flex min-h-16 items-center justify-between gap-3 border-t border-line py-2'

/**
 * Lot 28 : objectif d'une semaine (onglet Semaine). « Toutes les semaines » vaut à partir de
 * cette semaine ; « Cette semaine seulement » la change seule (— = comme d'habitude).
 */
export function GoalSheet({
  name,
  weekTitle,
  recurring,
  override,
  explanation,
  onClose,
  onSave,
}: {
  name: string
  weekTitle: string
  recurring: DurationSec | null
  override: DurationSec | null
  /** Lot 30 : état de l'objectif cette semaine, en une phrase (`null` = rien à dire). */
  explanation?: string | null
  onClose: () => void
  onSave: (recurring: DurationSec | null, override: DurationSec | null) => void
}) {
  const [all, setAll] = useState(recurring)
  const [week, setWeek] = useState(override)
  return (
    <Sheet
      open
      title={t.sheetTitle(name)}
      onClose={onClose}
      confirmLabel={labels.common.save}
      onConfirm={() => onSave(all, week)}
    >
      <p className="mb-2 text-sm text-muted">{weekTitle}</p>
      {explanation && <p className="mb-2 text-sm">{explanation}</p>}
      <div className={row}>
        <span>
          <b className="block font-semibold">{t.allWeeks}</b>
          <small className="text-xs text-muted">{t.allWeeksHint}</small>
        </span>
        <DurationInput value={all} label={t.allWeeks} onCommit={setAll} />
      </div>
      <div className={row}>
        <span>
          <b className="block font-semibold">{t.onlyThisWeek}</b>
          <small className="text-xs text-muted">{t.onlyHint}</small>
        </span>
        <DurationInput value={week} label={t.onlyThisWeek} onCommit={setWeek} />
      </div>
    </Sheet>
  )
}
