import { useState } from 'react'
import { ProjectGroupHeader } from '../components/ProjectGroupHeader'
import { Screen } from '../components/Screen'
import { useToast } from '../components/Toast'
import { ui } from '../components/ui'
import { today, weekDays, weekStart } from '../data/dates'
import { formatDuration } from '../data/durations'
import { useActiveTasksGrouped, useRealTimeByTask } from '../data/hooks'
import { archiveTasks } from '../data/projects'
import { labels } from '../labels'
import { AddTaskInput, ProgressField } from './projects/SectionCard'

/** Revue de semaine (proto `V.revue`) : archiver, ajouter, mettre à jour l'avancement. */
export function ReviewScreen() {
  const groups = useActiveTasksGrouped()
  const [now] = useState(() => Date.now())
  const [days] = useState(() => weekDays(weekStart(today())))
  const realByTask = useRealTimeByTask(days, now)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const toast = useToast()

  const toggle = (taskId: string) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(taskId)) next.delete(taskId)
      else next.add(taskId)
      return next
    })

  const archiveSelection = async () => {
    const ids = [...selected]
    await archiveTasks(ids)
    setSelected(new Set())
    toast(labels.review.archived(ids.length))
  }

  return (
    <Screen title={labels.review.title} subtitle={labels.review.subtitle} back="/projets">
      {groups?.length === 0 && <p className={ui.fact}>{labels.review.empty}</p>}

      {groups?.map(({ project, color, sections }) => (
        <section key={project.id} aria-label={project.name}>
          <ProjectGroupHeader project={project} color={color} />
          {sections.map(({ section, tasks }) => (
            <div key={section.id}>
              <p className="mt-5 text-[13px] font-semibold">{section.name}</p>
              <ProgressField
                section={section}
                placeholder={labels.planning.progressPlaceholder}
                titled
              />
              {tasks.map((task) => (
                <label
                  key={task.id}
                  className="flex min-h-11 cursor-pointer items-center gap-3 border-t border-line py-2.5"
                >
                  <input
                    type="checkbox"
                    className="size-[22px] shrink-0 accent-felt"
                    checked={selected.has(task.id)}
                    onChange={() => toggle(task.id)}
                  />
                  <span className="min-w-0 flex-1">{task.label}</span>
                  <span className={`${ui.crumb} tabular-nums`}>
                    {formatDuration(realByTask?.get(task.id) ?? null)}
                  </span>
                </label>
              ))}
              <AddTaskInput section={section} />
            </div>
          ))}
        </section>
      ))}

      <p className={`${ui.fact} mt-3`}>{labels.review.hint}</p>
      {/* Pied toujours visible : on archive sans redescendre en bas de la liste. */}
      <div className="sticky -bottom-6 -mx-5 mt-3 -mb-6 border-t border-line bg-screen px-5 pt-3 pb-6">
        <button
          type="button"
          className={ui.primary}
          disabled={selected.size === 0}
          onClick={archiveSelection}
        >
          {labels.review.archiveSelection(selected.size)}
        </button>
      </div>
    </Screen>
  )
}
