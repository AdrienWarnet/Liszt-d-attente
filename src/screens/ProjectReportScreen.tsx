import { useParams, useSearchParams } from 'react-router'
import { WholeWeeks } from './report/WholeWeeks'
import { reportRange } from '../data/period'
import { FilterNote } from '../components/CategoryFilter'
import { PeriodNav, PeriodPicker } from '../components/PeriodPicker'
import { Screen } from '../components/Screen'
import { ui } from '../components/ui'
import { useNow } from '../components/useNow'
import { isCategoryActive } from '../data/categories'
import { formatDayMonth, today } from '../data/dates'
import { formatDuration } from '../data/durations'
import { useCategories, useProjectPeriodReport } from '../data/hooks'
import type { ProjectPeriodReport } from '../data/report'
import { useHiddenCategories } from '../data/reportFilter'
import type { DurationSec } from '../data/types'
import { formatGap } from '../data/week'
import { labels } from '../labels'
import {
  granularityOf,
  readPeriodState,
  resolvePeriod,
  writePeriodState,
  type PeriodState,
} from './report/periodState'

const KINDS = ['week', 'month', 'quarter', 'year', 'custom', 'all'] as const

/** Couleur du projet et sa version claire (fond des barres). */
const tones = (color: string) => ({
  fill: `var(--color-${color})`,
  track: `color-mix(in srgb, var(--color-${color}) 18%, transparent)`,
})
const percent = (v: DurationSec | null, scale: number) => `${((v ?? 0) / scale) * 100}%`

/** Barre « travaillé » avec un trait pointillé au niveau du prévu. */
function Track({
  real,
  planned,
  scale,
  color,
  thick,
}: {
  real: DurationSec | null
  planned: DurationSec | null
  scale: number
  color: string
  thick?: boolean
}) {
  const t = tones(color)
  return (
    <span
      className={`relative block ${thick ? 'h-3 rounded-md' : 'h-2.5 rounded-[5px]'}`}
      style={{ background: t.track }}
      aria-hidden="true"
    >
      {real !== null && real > 0 && (
        <b
          className="absolute inset-y-0 left-0 rounded-[inherit]"
          style={{ background: t.fill, width: percent(real, scale) }}
        />
      )}
      {planned !== null && planned > 0 && (
        <u
          className="absolute -inset-y-[5px] border-l-2 border-dashed border-ink"
          style={{ left: `min(${percent(planned, scale)}, calc(100% - 2px))` }}
          data-testid="planned-mark"
        />
      )}
    </span>
  )
}

function Content({ report }: { report: ProjectPeriodReport }) {
  const words = labels.report
  const granularity = report.granularity
  const { real, planned } = report
  const heroScale = Math.max(real ?? 0, planned ?? 0) || 1
  const rowScale = Math.max(1, ...report.rows.map((r) => Math.max(r.real ?? 0, r.planned ?? 0)))
  const fill = tones(report.color).fill
  const track = tones(report.color).track

  return (
    <>
      {/* Le chiffre de la période, dit en une phrase. */}
      <div className="mt-3 mb-1">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <strong className="text-5xl leading-none font-extrabold tabular-nums">
            {formatDuration(real)}
          </strong>
          <span className="font-serif text-[22px] leading-tight text-muted">
            {planned !== null ? words.workedFor(formatDuration(planned)) : words.worked}
          </span>
        </p>
        {(real !== null || planned !== null) && (
          <div className="mt-3.5 mb-2">
            <Track real={real} planned={planned} scale={heroScale} color={report.color} thick />
          </div>
        )}
        <p className="text-sm">
          {planned !== null ? formatGap(real ?? 0, planned, 'planned') : words.noPlanned}
          {report.sharePct !== null && (
            <span className="text-[13px] text-muted">
              {' · '}
              {words.shareOfPeriod(report.sharePct)}
            </span>
          )}
        </p>
      </div>

      <section aria-label={words.rows[granularity]}>
        <h3 className="mt-7 mb-1 text-[15px] font-extrabold">{words.rows[granularity]}</h3>
        <ul>
          {report.rows.map((r) => {
            const notes = [
              r.planned !== null ? words.rowPlanned(formatDuration(r.planned)) : null,
              r.isCurrent ? (r.start === r.end ? words.today : words.current) : null,
            ].filter(Boolean)
            return (
              <li
                key={r.start}
                className="grid grid-cols-[7rem_1fr_3rem] items-center gap-x-2.5 gap-y-0.5 py-1.5 tabular-nums"
              >
                <span className="text-sm font-semibold whitespace-nowrap">{r.rowLabel}</span>
                <Track real={r.real} planned={r.planned} scale={rowScale} color={report.color} />
                <span className="text-right font-bold">{formatDuration(r.real)}</span>
                {notes.length > 0 && (
                  <span className="col-start-2 col-end-4 text-xs text-muted">
                    {notes.join(' · ')}
                  </span>
                )}
              </li>
            )
          })}
        </ul>
        {report.upcoming && (
          <p className="mt-1.5 border-t border-line pt-2.5 text-[13px] text-muted">
            {words.upcoming(
              report.upcoming.start === report.upcoming.end
                ? formatDayMonth(report.upcoming.start)
                : words.range(
                    formatDayMonth(report.upcoming.start),
                    formatDayMonth(report.upcoming.end),
                  ),
            )}
          </p>
        )}
        <div className="mt-2.5 flex gap-4 text-xs text-muted" aria-hidden="true">
          <span>
            <i
              className="mr-1.5 inline-block h-2 w-3.5 rounded align-[1px]"
              style={{ background: fill }}
            />
            {words.legendWorked}
          </span>
          <span>
            <i className="mr-1.5 ml-1 inline-block h-3 border-l-2 border-dashed border-ink align-[-2px]" />
            {words.plannedLegend}
          </span>
        </div>
      </section>

      <section aria-label={words.bySection}>
        <h3 className="mt-7 mb-0.5 text-[15px] font-extrabold">{words.bySection}</h3>
        <p className={`${ui.fact} mb-1.5`}>
          {report.sections.length > 0 ? words.sectionsIntro : words.nothing}
        </p>
        {report.sections.map((s) => (
          <div key={s.section.id} className="border-t border-line pt-3.5 pb-2.5">
            <div className="flex items-baseline justify-between gap-2.5">
              <b className="min-w-0 text-base">
                {s.section.name}
                {s.categoryName && (
                  <span className="ml-1.5 rounded-full bg-felt-soft px-2 py-0.5 align-[2px] text-[11px] font-bold text-felt">
                    {s.categoryName}
                  </span>
                )}
              </b>
              <span className="font-extrabold whitespace-nowrap tabular-nums">
                {formatDuration(s.real)}
                {s.sharePct !== null && (
                  <small className="ml-1 text-[13px] font-medium text-muted">
                    {words.percent(s.sharePct)}
                  </small>
                )}
              </span>
            </div>
            {s.progress ? (
              <p className="mt-1 mb-1.5 font-serif text-lg leading-snug italic">« {s.progress} »</p>
            ) : (
              <p className={`${ui.fact} mb-1.5`}>{words.noProgress}</p>
            )}
            {s.tasks.map((t) => (
              <div
                key={t.task.id}
                className="flex justify-between gap-2.5 border-l-2 py-0.5 pl-3 text-sm text-muted"
                style={{ borderColor: track }}
              >
                <span>
                  {t.task.label}
                  {t.archived && <span> {labels.day.archived}</span>}
                </span>
                <span className="text-ink tabular-nums">{formatDuration(t.real)}</span>
              </div>
            ))}
          </div>
        ))}
      </section>
    </>
  )
}

/**
 * Bilan d'un projet sur une période (lot 27). Ouvert depuis le Bilan : même période, ‹ › pour
 * la faire défiler. Ouvert depuis la fiche du projet : toute sa vie par défaut, et le choix
 * de la période.
 */
export function ProjectReportScreen() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const fromReport = params.get('src') === 'bilan'
  const day = today()
  const state = readPeriodState(params, fromReport ? 'week' : 'all', day)
  const requested = resolvePeriod(state, day)
  const granularity = state.kind === 'all' ? null : granularityOf(state, requested)
  const now = useNow(5000)
  const categories = (useCategories() ?? []).filter(isCategoryActive)
  const [hiddenAll] = useHiddenCategories()
  const hidden = hiddenAll.filter((h) => categories.some((c) => c.id === h))
  // Lot 36 : mois ou trimestre par semaine = semaines entières.
  const range = granularity ? reportRange(requested, granularity) : requested
  const report = useProjectPeriodReport(id, range, granularity, hidden, now)
  const words = labels.report
  const write = (s: PeriodState, push = false) =>
    setParams(
      { ...writePeriodState(s), ...(fromReport ? { src: 'bilan' } : {}) },
      { replace: !push },
    )

  // La navigation ‹ › suit le mois choisi, pas les semaines entières.
  const period = state.kind === 'all' ? (report?.period ?? requested) : requested

  return (
    <Screen
      title={report?.project.name ?? words.projectTitle}
      subtitle={words.projectTitle}
      back={
        fromReport ? `/bilan?${new URLSearchParams(writePeriodState(state))}` : `/projets/${id}`
      }
    >
      {fromReport && state.kind !== 'all' ? (
        <PeriodNav period={period} onMove={(p) => write({ ...state, day: p.start })} />
      ) : (
        <PeriodPicker kinds={KINDS} state={state} period={period} onChange={(s) => write(s)} />
      )}
      <WholeWeeks period={requested} range={range} />
      <FilterNote categories={categories} hidden={hidden} note={words.filter.projectNote} />
      {report && (
        <>
          <Content report={report} />
          {state.kind !== 'all' && (
            <button
              type="button"
              className={`${ui.ghost} mt-6 w-full`}
              onClick={() => write({ ...state, kind: 'all' }, true)}
            >
              {words.seeAll}
            </button>
          )}
        </>
      )}
    </Screen>
  )
}
