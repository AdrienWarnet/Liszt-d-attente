import { useState, type ReactNode } from 'react'
import { WholeWeeks } from './report/WholeWeeks'
import { useNavigate, useSearchParams } from 'react-router'
import { Bar } from '../components/Bar'
import { FilterNote } from '../components/CategoryFilter'
import { CategorySplit } from '../components/CategorySplit'
import { ColumnChart } from '../components/ColumnChart'
import { ChevronIcon } from '../components/icons'
import { PeriodPicker } from '../components/PeriodPicker'
import { Screen } from '../components/Screen'
import { Tiles } from '../components/Tiles'
import { pressedChip, ui } from '../components/ui'
import { useNow } from '../components/useNow'
import { isCategoryActive } from '../data/categories'
import { today } from '../data/dates'
import { formatDuration } from '../data/durations'
import { useCategories, useGoalsReport, usePeriodReport } from '../data/hooks'
import { granularityChoices, reportRange, type Granularity } from '../data/period'
import type { ProjectColor } from '../data/projects'
import type { PeriodReport } from '../data/report'
import { useHiddenCategories } from '../data/reportFilter'
import { labels } from '../labels'
import {
  granularityOf,
  readPeriodState,
  resolvePeriod,
  writePeriodState,
  type PeriodState,
} from './report/periodState'
import { GoalsPanel } from './report/GoalsPanel'

const colorVar = (color: ProjectColor) => ({ background: `var(--color-${color})` })
const swatch = 'mr-1.5 inline-block size-2.5 shrink-0 rounded-[3px] align-[-1px]'
const KINDS = ['week', 'month', 'quarter', 'year', 'custom'] as const

function Dashboard({
  report,
  state,
  granularity,
  choices,
  onChange,
  onOpenProject,
  goals,
}: {
  report: PeriodReport
  goals: ReactNode
  state: PeriodState
  granularity: Granularity
  /** Lot 31 : barres au choix (vide = pas de choix). */
  choices: Granularity[]
  onChange: (s: PeriodState) => void
  onOpenProject: (projectId: string) => void
}) {
  const words = labels.report
  const [selected, setSelected] = useState<number | null>(null)
  const withReal = report.projects.filter((p) => p.real)

  return (
    <>
      <Tiles
        tiles={[
          {
            label: (
              <>
                {report.live && (
                  <i
                    className="mr-1.5 inline-block size-[7px] rounded-full bg-felt align-middle"
                    aria-label={words.live}
                  />
                )}
                {words.real}
              </>
            ),
            value: formatDuration(report.real),
          },
          { label: words.budget, value: formatDuration(report.budget) },
        ]}
      />
      <Bar value={report.real} reference={report.budget} beyondIsGood />
      <CategorySplit shares={report.categories} className={`${ui.fact} mt-1.5 block`} />
      {/* Lot 11 : budget et réalisé seulement, sans phrase d'écart. */}
      {(report.budget === null || report.live) && (
        <p className={`${ui.fact} mt-1.5`}>
          {report.budget === null && words.noBudget}
          {report.live && words.liveNote}
        </p>
      )}
      <div className="mb-3.5" />

      <section className={ui.panel} aria-label={words.byColumn[granularity]}>
        {/* Mois, trimestre, dates libres (lot 31) : les puces Par jour / semaine / mois font office de titre. */}
        {choices.length === 0 && (
          <h3 className="text-[15px] font-bold">{words.byColumn[granularity]}</h3>
        )}
        {choices.length > 0 && (
          <div role="group" aria-label={words.granularity.label} className="flex flex-wrap gap-1.5">
            {choices.map((g) => (
              <button
                key={g}
                type="button"
                aria-pressed={granularity === g}
                className={pressedChip(granularity === g)}
                onClick={() => onChange({ ...state, granularity: g })}
              >
                {words.granularity[g]}
              </button>
            ))}
          </div>
        )}
        <ColumnChart
          kind="budget"
          selected={selected ?? report.defaultSelected}
          onSelect={setSelected}
          columns={report.columns.map((c) => ({
            label: c.label,
            full: c.full,
            real: c.real,
            reference: c.budget,
          }))}
        />
        <p className={`${ui.fact} mt-1.5`}>{words.tapColumn}</p>
      </section>

      <section className={ui.panel} aria-label={words.byProject}>
        <h3 className="text-[15px] font-bold">{words.byProject}</h3>
        {report.real ? (
          <>
            <p className={ui.fact}>{words.split}</p>
            <div className="my-1 mb-1.5 flex h-3.5 gap-0.5 overflow-hidden rounded-[5px]">
              {withReal.map((p) => (
                <span
                  key={p.project.id}
                  className="h-full"
                  style={{ ...colorVar(p.color), width: `${p.sharePct}%` }}
                  title={p.project.name}
                />
              ))}
            </div>
          </>
        ) : null}
        {/* Lot 27 (version B) : une ligne par projet ; la toucher ouvre son bilan sur la même période. */}
        <ul>
          {report.projects.map((p) => (
            <li key={p.project.id} className="border-t border-line first:border-t-0">
              <button
                type="button"
                aria-label={words.openProject(p.project.name)}
                className="flex min-h-[52px] w-full items-center gap-2 text-left"
                onClick={() => onOpenProject(p.project.id)}
                data-testid="report-project"
              >
                <i className={swatch} style={colorVar(p.color)} aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate font-semibold">
                  {p.project.name}
                  {p.deleted && (
                    <span className="font-normal text-muted"> {labels.day.deleted}</span>
                  )}
                </span>
                <span className="font-bold whitespace-nowrap tabular-nums">
                  {formatDuration(p.real)}
                  {p.sharePct !== null && (
                    <span className="ml-1.5 font-medium text-muted">
                      {words.percent(p.sharePct)}
                    </span>
                  )}
                </span>
                <span className="text-muted" aria-hidden="true">
                  <ChevronIcon />
                </span>
              </button>
            </li>
          ))}
        </ul>
        {report.projects.length > 0 && <p className={ui.fact}>{words.tapProject}</p>}
      </section>

      {/* Lot 28 : objectifs sous « Par projet », repliés. */}
      {goals}
    </>
  )
}

/** Onglet Bilan : tableau de bord d'une période (lot 27), la semaine par défaut. */
export function ReportScreen() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const day = today()
  const state = readPeriodState(params, 'week', day)
  const period = resolvePeriod(state, day)
  const granularity = granularityOf(state, period)
  // Rafraîchi toutes les 5 s (comme le proto) : la session en cours est comptée en direct.
  const now = useNow(5000)
  const categories = (useCategories() ?? []).filter(isCategoryActive)
  const [hiddenAll, setHidden] = useHiddenCategories()
  const hidden = hiddenAll.filter((id) => categories.some((c) => c.id === id))
  // Lot 36 : mois ou trimestre par semaine = semaines entières.
  const range = reportRange(period, granularity)
  const report = usePeriodReport(range, granularity, hidden, now)
  const goals = useGoalsReport(range, now)
  const change = (s: PeriodState) => setParams(writePeriodState(s), { replace: true })

  return (
    <Screen title={labels.tabs.review}>
      <PeriodPicker
        kinds={KINDS}
        state={state}
        period={period}
        onChange={change}
        filter={{ categories, hidden, onChange: setHidden }}
      />
      <WholeWeeks period={period} range={range} />
      <FilterNote categories={categories} hidden={hidden} note={labels.report.filter.note} />
      {report?.isEmpty && (
        <p className="px-2.5 py-10 text-center leading-normal text-muted">{labels.report.empty}</p>
      )}
      {/* `key` : la sélection du graphique repart de la colonne par défaut quand la période change. */}
      {report && !report.isEmpty && (
        <Dashboard
          key={`${range.start}-${range.end}-${granularity}`}
          report={report}
          state={state}
          granularity={granularity}
          choices={granularityChoices(period)}
          onChange={change}
          goals={goals && <GoalsPanel rows={goals} single={state.kind === 'week'} />}
          onOpenProject={(id) =>
            navigate(
              `/projets/${id}/bilan?${new URLSearchParams({ ...writePeriodState(state), src: 'bilan' })}`,
            )
          }
        />
      )}
    </Screen>
  )
}
