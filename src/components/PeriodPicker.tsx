import { isSliding, movePeriod, periodTitle, type Period, type PeriodKind } from '../data/period'
import { labels } from '../labels'
import type { PeriodState } from '../screens/report/periodState'
import { BackIcon, ChevronIcon } from './icons'
import { pressedChip, ui } from './ui'

const arrow = 'grid size-11 shrink-0 place-items-center rounded-full border border-line'

/** ‹ Décembre 2026 › : période précédente ou suivante. */
export function PeriodNav({ period, onMove }: { period: Period; onMove: (next: Period) => void }) {
  const words = labels.report.periods
  if (!isSliding(period.kind)) return <p className="mb-2 font-bold">{periodTitle(period)}</p>
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <button
        type="button"
        className={arrow}
        aria-label={words.previous}
        onClick={() => onMove(movePeriod(period, -1))}
      >
        <BackIcon />
      </button>
      <strong className="text-center">{periodTitle(period)}</strong>
      <button
        type="button"
        className={arrow}
        aria-label={words.next}
        onClick={() => onMove(movePeriod(period, 1))}
      >
        <ChevronIcon />
      </button>
    </div>
  )
}

/**
 * Lot 27 : choix de la période (Semaine, Mois, Trimestre, Année, Dates, et « Tout » pour un
 * projet), puis ‹ › ou les deux dates.
 */
export function PeriodPicker({
  kinds,
  state,
  period,
  onChange,
}: {
  kinds: readonly PeriodKind[]
  state: PeriodState
  period: Period
  onChange: (next: PeriodState) => void
}) {
  const words = labels.report.periods
  return (
    <>
      <div role="group" aria-label={words.label} className="mb-2 flex flex-wrap gap-1.5">
        {kinds.map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={state.kind === k}
            className={pressedChip(state.kind === k)}
            onClick={() => onChange({ ...state, kind: k, perDay: false })}
          >
            {words[k]}
          </button>
        ))}
      </div>
      {state.kind === 'custom' ? (
        <div className="mb-2 grid grid-cols-2 gap-2.5">
          {(['from', 'to'] as const).map((field) => (
            <label key={field} className="text-[13px] font-semibold text-muted">
              {words[field]}
              <input
                type="date"
                className={`${ui.input} mt-1 text-ink`}
                value={state[field]}
                onChange={(e) => e.target.value && onChange({ ...state, [field]: e.target.value })}
              />
            </label>
          ))}
        </div>
      ) : (
        <PeriodNav period={period} onMove={(p) => onChange({ ...state, day: p.start })} />
      )}
    </>
  )
}
