import { useState } from 'react'
import type { ActiveTasksGroup } from '../data/projects'
import { labels } from '../labels'
import { ChevronIcon } from './icons'
import { projectBg } from './ui'

interface TaskChecklistProps {
  groups: readonly ActiveTasksGroup[]
  checked: ReadonlySet<string>
  onToggle: (taskId: string) => void
  /** Tâches déjà proposées ailleurs dans la feuille (ex. « Prévu aujourd'hui »). */
  exclude?: ReadonlySet<string>
  /** Tâches cochées d'office et non décochables (ex. déjà dans la session), avec une mention. */
  locked?: ReadonlySet<string>
  lockedHint?: string
}

/**
 * Lot 22 : un projet = un bloc repliable (fermé par défaut, ouvert s'il contient déjà une
 * tâche cochée à l'ouverture de la feuille). L'en-tête rappelle le nombre de tâches et de
 * tâches cochées, pour savoir ce qu'on a choisi sans tout déplier.
 */
function ProjectGroup({
  group,
  checked,
  onToggle,
  exclude,
  locked,
  lockedHint,
}: Omit<TaskChecklistProps, 'groups'> & { group: ActiveTasksGroup }) {
  const sections = group.sections
    .map(({ section, tasks }) => ({ section, tasks: tasks.filter((t) => !exclude?.has(t.id)) }))
    .filter((s) => s.tasks.length > 0)
  const ids = sections.flatMap((s) => s.tasks.map((t) => t.id))
  const isOn = (id: string) => locked?.has(id) || checked.has(id)
  const [open, setOpen] = useState(() => ids.some(isOn))
  if (ids.length === 0) return null
  const on = ids.filter(isOn).length

  return (
    <details
      className="group mt-2 border-b border-line"
      open={open}
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 py-2 [&::-webkit-details-marker]:hidden">
        <i
          className={`size-2.5 shrink-0 rounded-[3px] ${projectBg[group.color]}`}
          aria-hidden="true"
        />
        <span className="min-w-0 flex-1 text-sm font-bold">{group.project.name}</span>
        <span className="text-xs text-muted tabular-nums">
          {on > 0 && (
            <span className="font-semibold text-felt">{labels.checklist.checked(on)} · </span>
          )}
          {labels.checklist.tasks(ids.length)}
        </span>
        <span className="text-muted transition-transform group-open:rotate-90 motion-reduce:transition-none">
          <ChevronIcon />
        </span>
      </summary>
      <div className="pb-2">
        {sections.map(({ section, tasks }) => (
          <div key={section.id}>
            <div className="mt-1 text-xs text-muted">{section.name}</div>
            {tasks.map((task) => (
              <label
                key={task.id}
                className="flex min-h-11 cursor-pointer items-center gap-3 border-t border-line py-2.5"
              >
                <input
                  type="checkbox"
                  className="size-[22px] shrink-0 accent-felt"
                  checked={isOn(task.id)}
                  disabled={locked?.has(task.id)}
                  onChange={() => onToggle(task.id)}
                />
                <span className="min-w-0 flex-1">
                  {task.label}
                  {locked?.has(task.id) && lockedHint && (
                    <span className="block text-xs text-muted">{lockedHint}</span>
                  )}
                </span>
              </label>
            ))}
          </div>
        ))}
      </div>
    </details>
  )
}

/** Tâches actives groupées projet → section, cases à cocher (feuilles du proto). */
export function TaskChecklist({ groups, ...rest }: TaskChecklistProps) {
  return (
    <>
      {groups.map((group) => (
        <ProjectGroup key={group.project.id} group={group} {...rest} />
      ))}
    </>
  )
}
