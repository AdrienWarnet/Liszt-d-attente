import { projectBg, ui } from '../../components/ui'
import { formatDuration } from '../../data/durations'
import type { GoalReportRow } from '../../data/goals'
import { labels } from '../../labels'

const t = labels.goals
/** Au-delà (une année), plus de cases : seulement le compte. */
const MAX_DOTS = 14

/**
 * Bilan, lot 28 : objectifs de la période. Une case par semaine (pleine = atteint, pointillés
 * = semaine en cours), puis « Atteint 8 semaines sur 10 ». Sur une semaine, une phrase.
 */
export function GoalsPanel({ rows, single }: { rows: GoalReportRow[]; single: boolean }) {
  if (rows.length === 0) return null
  const dots = !single && Math.max(...rows.map((r) => r.weeks.length)) <= MAX_DOTS
  return (
    <section className={ui.panel} aria-label={t.panel}>
      <h3 className="text-[15px] font-bold">{t.panel}</h3>
      <p className={ui.fact}>{single || !dots ? t.panelWeek : t.panelWeeks}</p>
      <ul className="mt-1">
        {rows.map((r) => {
          const fill = r.color ? projectBg[r.color] : 'bg-felt'
          const last = r.weeks[r.weeks.length - 1]
          const ongoing = last.current && !last.reached
          return (
            <li
              key={r.key}
              className="border-t border-line py-2.5 first:border-t-0"
              data-testid="goal-row"
            >
              <div className="flex items-center gap-2">
                <i className={`size-2.5 shrink-0 rounded-[3px] ${fill}`} aria-hidden="true" />
                <b className="min-w-0 flex-1 truncate font-semibold">
                  {r.project ? r.project.name : t.general}
                  {r.deleted && (
                    <span className="font-normal text-muted"> {labels.day.deleted}</span>
                  )}
                </b>
                <span className="text-[13px] text-muted tabular-nums">
                  {t.perWeekShort(formatDuration(r.goal))}
                </span>
              </div>
              {single ? (
                <p
                  className={`mt-0.5 ml-[18px] text-[13px] tabular-nums ${last.reached ? 'font-bold text-felt' : ''}`}
                >
                  {(last.reached ? t.weekReached : last.current ? t.weekCurrent : t.weekMissed)(
                    formatDuration(last.real),
                    formatDuration(last.goal),
                  )}
                </p>
              ) : (
                <>
                  {dots && (
                    <div className="mt-1.5 ml-[18px] flex flex-wrap gap-[5px]" aria-hidden="true">
                      {r.weeks.map((w) => (
                        <i
                          key={w.weekStart}
                          className={`size-4 rounded-[4px] border-2 ${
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
                  <p className="mt-0.5 ml-[18px] text-[13px] tabular-nums">
                    {t.count(r.reachedCount, r.countedWeeks, ongoing)}
                  </p>
                </>
              )}
            </li>
          )
        })}
      </ul>
      {dots && (
        <div className="mt-2 flex flex-wrap gap-3.5 text-xs text-muted" aria-hidden="true">
          <span>
            <i className="mr-1.5 inline-block size-3 rounded-[3px] bg-felt align-[-2px]" />
            {t.legendReached}
          </span>
          <span>
            <i className="mr-1.5 inline-block size-3 rounded-[3px] border-2 border-line align-[-2px]" />
            {t.legendMissed}
          </span>
          <span>
            <i className="mr-1.5 inline-block size-3 rounded-[3px] border-2 border-dashed border-muted align-[-2px]" />
            {t.legendCurrent}
          </span>
        </div>
      )}
    </section>
  )
}
