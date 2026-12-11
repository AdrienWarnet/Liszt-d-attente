import { DurationInput } from '../components/DurationInput'
import { Screen } from '../components/Screen'
import { projectBg, ui } from '../components/ui'
import { useNow } from '../components/useNow'
import { GENERAL_GOAL, setRecurringGoal } from '../data/goals'
import { useGoalSettings } from '../data/hooks'
import { labels } from '../labels'

const t = labels.goals
const row = 'flex min-h-15 items-center gap-2.5 border-t border-line py-2 first:border-t-0'

/**
 * Plus › Objectifs (lot 28) : objectif par semaine de toute la musique et de chaque projet en
 * cours. Une valeur changée ici vaut à partir de cette semaine (les semaines passées gardent
 * l'objectif qu'elles avaient).
 */
export function GoalsScreen() {
  const now = useNow(60_000)
  const settings = useGoalSettings(now)
  if (!settings) return <Screen title={t.title} back="/plus" />
  const save = (key: string) => (v: number | null) => setRecurringGoal(key, settings.weekStart, v)

  return (
    <Screen title={t.title} back="/plus">
      <p className="mb-2 text-sm text-muted">{t.intro}</p>
      <div className={ui.card}>
        <div className={row}>
          <span className="flex-1">
            <b className="block font-semibold">{t.general}</b>
            <small className="text-xs text-muted">{t.perWeek}</small>
          </span>
          <DurationInput
            value={settings.general}
            label={t.of(t.general)}
            onCommit={save(GENERAL_GOAL)}
          />
        </div>
      </div>
      <p className={ui.label}>{t.byProject}</p>
      <div className={ui.card}>
        {settings.projects.length === 0 && <p className={ui.fact}>{t.noProjects}</p>}
        {settings.projects.map(({ project, color, goal }) => (
          <div key={project.id} className={row}>
            <i
              className={`size-2.5 shrink-0 rounded-[3px] ${projectBg[color]}`}
              aria-hidden="true"
            />
            <b className="min-w-0 flex-1 font-semibold">{project.name}</b>
            <DurationInput value={goal} label={t.of(project.name)} onCommit={save(project.id)} />
          </div>
        ))}
      </div>
      <p className={`${ui.fact} mt-2.5`}>{t.weekHint}</p>
    </Screen>
  )
}
