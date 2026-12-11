import { useState } from 'react'
import { ChevronIcon } from '../../components/icons'
import { projectBg, ui } from '../../components/ui'
import { formatDuration } from '../../data/durations'
import type { GoalReportRow } from '../../data/goals'
import { labels } from '../../labels'

const t = labels.goals
/** Au-delà (une année), plus de cases : seulement le compte. */
const MAX_DOTS = 14

/**
 * Bilan, lot 28 : objectifs de la période, sous « Par projet », repliés (retour d'Adele : le
 * panneau prenait trop de place). Replié : le compte des objectifs atteints. Déplié : une ligne
 * par objectif ; sur une période, une case par semaine (pleine = atteint, pointillés = en cours).
 */
export function GoalsPanel({ rows, single }: { rows: GoalReportRow[]; single: boolean }) {
  const [open, setOpen] = useState(false)
  if (rows.length === 0) return null
  const dots = !single && Math.max(...rows.map((r) => r.weeks.length)) <= MAX_DOTS
  const summary = single
    ? t.summaryWeek(rows.filter((r) => r.weeks[r.weeks.length - 1].reached).length, rows.length)
    : t.summaryWeeks(
        rows.reduce((n, r) => n + r.reachedCount, 0),
        rows.reduce((n, r) => n + r.countedWeeks, 0),
      )

  return (
    <section className={ui.panel} aria-label={t.panel}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="-my-2 flex min-h-11 w-full items-center gap-2 text-left"
      >
        <h3 className="flex-1 text-[15px] font-bold">{t.panel}</h3>
        <span className="text-[13px] text-muted tabular-nums">{summary}</span>
        <span
          className={`text-muted transition-transform ${open ? '-rotate-90' : 'rotate-90'}`}
          aria-hidden="true"
        >
          <ChevronIcon />
        </span>
      </button>
      {open && (
        <>
          <ul className="mt-2">
            {rows.map((r) => {
              const fill = r.color ? projectBg[r.color] : r.category ? 'bg-muted' : 'bg-felt'
              const last = r.weeks[r.weeks.length - 1]
              const reached = single && last.reached
              return (
                <li
                  key={r.key}
                  className="border-t border-line py-1.5 first:border-t-0"
                  data-testid="goal-row"
                >
                  <div className="flex min-h-7 items-center gap-2 text-sm">
                    <i className={`size-2.5 shrink-0 rounded-[3px] ${fill}`} aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate font-semibold">
                      {r.project?.name ?? r.category?.name ?? t.general}
                      {r.deleted && (
                        <span className="font-normal text-muted"> {labels.day.deleted}</span>
                      )}
                    </span>
                    <span
                      className={`whitespace-nowrap tabular-nums ${reached ? 'font-bold text-felt' : 'text-muted'}`}
                    >
                      {single
                        ? t.weekShort(formatDuration(last.real), formatDuration(last.goal), reached)
                        : t.weeksShort(r.reachedCount, r.countedWeeks)}
                    </span>
                  </div>
                  {dots && (
                    <div className="mb-0.5 ml-[18px] flex flex-wrap gap-1" aria-hidden="true">
                      {r.weeks.map((w) => (
                        <i
                          key={w.weekStart}
                          className={`size-3 rounded-[3px] border-[1.5px] ${
                            w.reached
                              ? `border-transparent ${fill}`
                              : w.current
                                ? 'border-dashed border-muted'
                                : 'border-line'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          {dots && (
            <div className="mt-1.5 flex flex-wrap gap-3.5 text-xs text-muted" aria-hidden="true">
              <span>
                <i className="mr-1.5 inline-block size-3 rounded-[3px] bg-felt align-[-2px]" />
                {t.legendReached}
              </span>
              <span>
                <i className="mr-1.5 inline-block size-3 rounded-[3px] border-[1.5px] border-line align-[-2px]" />
                {t.legendMissed}
              </span>
              <span>
                <i className="mr-1.5 inline-block size-3 rounded-[3px] border-[1.5px] border-dashed border-muted align-[-2px]" />
                {t.legendCurrent}
              </span>
            </div>
          )}
        </>
      )}
    </section>
  )
}
