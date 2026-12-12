import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Bar } from '../components/Bar'
import { DurationInput } from '../components/DurationInput'
import { CategorySplit } from '../components/CategorySplit'
import { Remaining } from '../components/Remaining'
import { Screen } from '../components/Screen'
import { ui } from '../components/ui'
import { useNow } from '../components/useNow'
import { WeekNav } from '../components/WeekNav'
import { addWeeks, formatDayLabel, formatDayShort, today, weekStart } from '../data/dates'
import { formatDuration } from '../data/durations'
import { GENERAL_GOAL, saveGoalSheet } from '../data/goals'
import { periodTitle, slidingPeriod } from '../data/period'
import { useWeekOverview } from '../data/hooks'
import { formatRemaining, setDailyBudget, type WeekOverview } from '../data/week'
import type { WeekStart } from '../data/types'
import { labels } from '../labels'
import { GoalSheet } from './goals/GoalSheet'
import { GoalRow } from './goals/GoalRow'
import { goalExplanation } from './goals/goalText'
import { PlannedByProject } from './week/PlannedByProject'

function ProgressPanel({
  week,
  onEditGoal,
}: {
  week: WeekOverview['week']
  /** Clé de l'objectif touché : toute la musique ou une catégorie (lot 30). */
  onEditGoal: (key: string) => void
}) {
  const rest = formatRemaining(week.real, week.budget)
  return (
    <div className={ui.panel}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-[15px] font-bold">{labels.week.progress}</h3>
        <span className="font-semibold tabular-nums">
          {formatDuration(week.real)} / {formatDuration(week.budget)}
        </span>
      </div>
      <div className="mt-1.5">
        <Bar value={week.real} reference={week.budget} beyondIsGood />
      </div>
      <p className={`${ui.fact} mt-1.5`}>
        {rest ? <Remaining status={rest} /> : labels.week.enterBudget}
      </p>
      <CategorySplit shares={week.categories} />
      {/* Lot 28 : objectif de toute la musique ; le toucher ouvre son réglage. */}
      <GoalRow
        goal={week.goal}
        real={week.real}
        name={labels.goals.general}
        onEdit={() => onEditGoal(GENERAL_GOAL)}
        className="mt-2.5 border-t border-line pt-2.5"
      />
      {/* Lot 30 : une ligne par catégorie qui a un objectif cette semaine. */}
      {week.categoryGoals.map(({ category, real, goal }) => (
        <GoalRow
          key={category.id}
          goal={goal}
          real={real}
          name={category.name}
          title={labels.goals.categoryRow(category.name)}
          onEdit={() => onEditGoal(category.id)}
          className="border-t border-line py-1"
        />
      ))}
    </div>
  )
}

function DailyBudgets({ overview, ws }: { overview: WeekOverview; ws: WeekStart }) {
  const navigate = useNavigate()
  return (
    <>
      <p className={ui.label}>{labels.week.dailyBudgets}</p>
      <div className={ui.card}>
        {overview.days.map((d, i) => (
          <div
            key={d.day}
            className={`flex items-center gap-2.5 py-2.5 ${i ? 'border-t border-line' : ''}`}
          >
            <button
              type="button"
              className="flex min-h-11 min-w-0 flex-1 flex-col gap-[5px] text-left"
              aria-label={labels.week.dayDetail(formatDayLabel(d.day))}
              onClick={() => navigate(`/semaine/jour/${d.day}`, { state: { from: ws } })}
            >
              <span className="flex justify-between gap-2 text-sm font-semibold">
                <span>
                  {formatDayShort(d.day)}
                  {d.isToday && <span className="text-xs text-felt"> · {labels.week.today}</span>}
                </span>
                <small className="font-medium text-muted tabular-nums">
                  {labels.week.dayLine(formatDuration(d.real), d.plannedTaskCount)}
                  {d.budget !== null && (
                    <>
                      {' · '}
                      <Remaining status={formatRemaining(d.real, d.budget, false)!} />
                    </>
                  )}
                </small>
              </span>
              <span className="w-full">
                <Bar value={d.real} reference={d.budget} beyondIsGood />
              </span>
            </button>
            <DurationInput
              value={d.budget}
              label={labels.week.budgetOf(formatDayLabel(d.day))}
              onCommit={(v) => setDailyBudget(d.day, v)}
            />
          </div>
        ))}
        <div className="flex items-center justify-between border-t border-line pt-2.5 pb-1">
          <strong>{labels.week.weekBudget}</strong>
          <span className="font-semibold tabular-nums">{formatDuration(overview.week.budget)}</span>
        </div>
      </div>
    </>
  )
}

/** Onglet Semaine, vue globale (proto `V.semaine`). */
export function WeekScreen() {
  const [params, setParams] = useSearchParams()
  const ws = params.get('w') ?? weekStart(today())
  const now = useNow(30_000)
  const overview = useWeekOverview(ws, now)
  const [editing, setEditing] = useState<string | null>(null)
  const edited =
    overview && editing
      ? editing === GENERAL_GOAL
        ? { name: labels.goals.general, goal: overview.week.goal, real: overview.week.real }
        : (() => {
            const cat = overview.week.categoryGoals.find((c) => c.category.id === editing)
            if (cat) return { name: cat.category.name, goal: cat.goal, real: cat.real }
            const row = overview.projects.find((p) => p.project.id === editing)
            return row && { name: row.project.name, goal: row.goal, real: row.real }
          })()
      : undefined

  return (
    <Screen title={labels.tabs.week}>
      <WeekNav
        weekStart={ws}
        onMove={(delta) => setParams({ w: addWeeks(ws, delta) }, { replace: true })}
      />
      {overview && (
        <>
          <ProgressPanel week={overview.week} onEditGoal={setEditing} />
          <DailyBudgets overview={overview} ws={ws} />
          <PlannedByProject overview={overview} onEditGoal={setEditing} />
        </>
      )}
      <Link to="/revue" className={`${ui.link} block`}>
        {labels.week.review}
      </Link>
      {editing && edited && (
        <GoalSheet
          name={edited.name}
          weekTitle={periodTitle(slidingPeriod('week', ws))}
          recurring={edited.goal.recurring}
          override={edited.goal.override}
          explanation={goalExplanation(edited.goal, edited.real)}
          onClose={() => setEditing(null)}
          onSave={async (recurring, override) => {
            setEditing(null)
            await saveGoalSheet(editing, ws, edited.goal, recurring, override)
          }}
        />
      )}
    </Screen>
  )
}
