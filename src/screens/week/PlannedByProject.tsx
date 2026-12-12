import { ChevronIcon } from '../../components/icons'
import { projectBg, ui } from '../../components/ui'
import { formatDuration } from '../../data/durations'
import { formatGap, type WeekOverview } from '../../data/week'
import { labels } from '../../labels'
import { GoalTag } from '../goals/GoalTag'
import { GoalProgress } from '../goals/GoalProgress'

const t = labels.week

/**
 * Lot 24 (idée d'Adele) : synthèse du temps prévu de la semaine. Le prévu d'un projet est la
 * somme des temps prévus de ses tâches, jour par jour ; rien ne se saisit ici. Une barre
 * découpée par projet, le reste du budget en « Libre ». Rouge seulement si le prévu dépasse
 * le budget de la semaine (R12).
 */
export function PlannedByProject({
  overview,
  onEditGoal,
}: {
  overview: WeekOverview
  /** Lot 28 : toucher un projet ouvre le réglage de son objectif. */
  onEditGoal: (projectId: string) => void
}) {
  const { projects, plannedTotal, plannedOverBudget, week } = overview
  const budget = week.budget
  const rows = projects.filter((p) => (p.planned ?? 0) > 0)
  // Lot 28 : un projet avec un objectif apparaît même sans temps prévu.
  const listed = projects.filter(
    (p) => (p.planned ?? 0) > 0 || p.goal.goal !== null || p.goal.override !== null,
  )
  const free = budget !== null && !plannedOverBudget ? budget - (plannedTotal ?? 0) : null
  const scale = Math.max(budget ?? 0, plannedTotal ?? 0)
  const width = (sec: number) => `${(sec / scale) * 100}%`
  const gap = plannedOverBudget ? formatGap(plannedTotal, budget) : null

  return (
    <>
      <p className={ui.label}>{t.plannedByProject}</p>
      <section className={ui.card} aria-label={t.plannedByProject} data-testid="planned-synthesis">
        <div className="flex justify-between gap-2 text-[13px] text-muted tabular-nums">
          <span>
            {t.plannedTotal}{' '}
            <b
              data-testid="planned-total"
              data-over={plannedOverBudget || undefined}
              className={plannedOverBudget ? 'text-over' : 'text-ink'}
            >
              {formatDuration(plannedTotal)}
            </b>
          </span>
          <span>{t.weekBudgetSmall(formatDuration(budget))}</span>
        </div>

        {scale > 0 && (
          <div
            className="relative mt-2 flex h-3.5 gap-0.5 overflow-hidden rounded-[5px] bg-line"
            aria-hidden="true"
          >
            {rows.map(({ project, color, planned }) => (
              <i key={project.id} className={projectBg[color]} style={{ width: width(planned!) }} />
            ))}
            {plannedOverBudget && budget !== null && (
              <i
                className="absolute inset-y-0 w-0.5 bg-over"
                style={{ left: width(budget) }}
                data-testid="budget-mark"
              />
            )}
          </div>
        )}

        {rows.length === 0 && <p className={`${ui.fact} mt-2`}>{t.noPlannedTime}</p>}
        {listed.length > 0 && (
          <ul className="mt-2.5">
            {listed.map(({ project, color, planned, real, goal }) => {
              const hasGoal = goal.goal !== null || goal.override !== null
              return (
                <li key={project.id}>
                  <button
                    type="button"
                    onClick={() => onEditGoal(project.id)}
                    aria-label={labels.goals.edit(project.name)}
                    className="flex min-h-11 w-full items-start gap-2 py-1.5 text-left text-sm"
                  >
                    <i
                      className={`mt-[5px] size-2.5 shrink-0 rounded-[3px] ${projectBg[color]}`}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex justify-between gap-2">
                        <span className="truncate">{project.name}</span>
                        <span className="font-semibold tabular-nums">
                          {formatDuration(planned)}
                        </span>
                      </span>
                      {hasGoal && (
                        <span className="block text-[13px]">
                          <GoalProgress
                            goal={goal}
                            real={real}
                            format={labels.goals.projectProgress}
                          />
                          {goal.override !== null && <GoalTag />}
                        </span>
                      )}
                    </span>
                    <span className="text-muted" aria-hidden="true">
                      <ChevronIcon />
                    </span>
                  </button>
                </li>
              )
            })}
            {free !== null && rows.length > 0 && (
              <li className="flex items-center gap-2 py-1 text-sm text-muted">
                <i className="size-2.5 shrink-0 rounded-[3px] bg-line" aria-hidden="true" />
                <span className="flex-1">{t.free}</span>
                <span className="font-semibold tabular-nums">{formatDuration(free)}</span>
              </li>
            )}
          </ul>
        )}

        {gap && <p className="mt-1.5 text-[13px] font-bold text-over">▲ {t.ofTheWeek(gap)}</p>}
      </section>
    </>
  )
}
