import { useState } from 'react'
import { isSliding, movePeriod, periodTitle, type Period, type PeriodKind } from '../data/period'
import type { Category } from '../data/types'
import { labels } from '../labels'
import type { PeriodState } from '../screens/report/periodState'
import { CategoryChips } from './CategoryFilter'
import { BackIcon, ChevronIcon } from './icons'
import { Sheet } from './Sheet'
import { pressedChip, ui } from './ui'

const arrow = 'grid size-11 shrink-0 place-items-center rounded-full border border-line'

/** ‹ Décembre 2026 › : période précédente ou suivante. Le titre peut ouvrir le choix de période. */
export function PeriodNav({
  period,
  onMove,
  onOpen,
}: {
  period: Period
  onMove: (next: Period) => void
  /** Si présent, le titre est un bouton (▾) qui ouvre le choix de la période. */
  onOpen?: () => void
}) {
  const words = labels.report.periods
  const sliding = isSliding(period.kind)
  const title = onOpen ? (
    <button
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      aria-label={words.change(periodTitle(period))}
      className="flex min-h-11 min-w-0 items-center justify-center gap-1 rounded-full px-3 font-bold"
    >
      <span className="truncate">{periodTitle(period)}</span>
      <span className="shrink-0 rotate-90 text-muted" aria-hidden="true">
        <ChevronIcon />
      </span>
    </button>
  ) : (
    <strong className="text-center">{periodTitle(period)}</strong>
  )
  if (!sliding) return <div className="mb-2 flex min-h-11 items-center justify-center">{title}</div>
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
      {title}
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
 * Lot 27 : une seule ligne « ‹ Semaine du 7 déc. ▾ › » (retour d'Adele : les boutons de
 * période prenaient trop de place). Toucher le titre ouvre une feuille : Semaine, Mois,
 * Trimestre, Année, Dates (et « Tout » pour un projet), puis les catégories affichées.
 */
export function PeriodPicker({
  kinds,
  state,
  period,
  onChange,
  filter,
}: {
  kinds: readonly PeriodKind[]
  state: PeriodState
  period: Period
  onChange: (next: PeriodState) => void
  /** Filtre par catégorie, réglé dans la même feuille (Bilan seulement). */
  filter?: {
    categories: readonly Category[]
    hidden: readonly string[]
    onChange: (hidden: string[]) => void
  }
}) {
  const words = labels.report.periods
  const [draft, setDraft] = useState<{ state: PeriodState; hidden: string[] } | null>(null)
  const open = () => setDraft({ state, hidden: [...(filter?.hidden ?? [])] })
  const confirm = () => {
    if (!draft) return
    onChange(draft.state)
    filter?.onChange(draft.hidden)
    setDraft(null)
  }

  return (
    <>
      <PeriodNav
        period={period}
        onMove={(p) => onChange({ ...state, day: p.start })}
        onOpen={open}
      />
      <Sheet
        open={draft !== null}
        title={words.label}
        onClose={() => setDraft(null)}
        confirmLabel={words.show}
        onConfirm={confirm}
      >
        {draft && (
          <>
            <div role="group" aria-label={words.label} className="mb-3 flex flex-wrap gap-1.5">
              {kinds.map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={draft.state.kind === k}
                  className={pressedChip(draft.state.kind === k)}
                  onClick={() =>
                    setDraft({ ...draft, state: { ...draft.state, kind: k, granularity: null } })
                  }
                >
                  {words[k]}
                </button>
              ))}
            </div>
            {draft.state.kind === 'custom' && (
              <div className="mb-3 grid grid-cols-2 gap-2.5">
                {(['from', 'to'] as const).map((field) => (
                  <label key={field} className="text-[13px] font-semibold text-muted">
                    {words[field]}
                    <input
                      type="date"
                      className={`${ui.input} mt-1 text-ink`}
                      value={draft.state[field]}
                      onChange={(e) =>
                        e.target.value &&
                        setDraft({ ...draft, state: { ...draft.state, [field]: e.target.value } })
                      }
                    />
                  </label>
                ))}
              </div>
            )}
            {filter && filter.categories.length > 1 && (
              <>
                <h3 className="mb-1.5 text-[13px] font-semibold text-muted">
                  {labels.report.filter.label}
                </h3>
                <CategoryChips
                  categories={filter.categories}
                  hidden={draft.hidden}
                  onChange={(hidden) => setDraft({ ...draft, hidden })}
                />
              </>
            )}
          </>
        )}
      </Sheet>
    </>
  )
}
