import { useState, type ReactNode } from 'react'
import { ui } from '../../components/ui'
import { createTask, sectionKind, updateSection, type SectionWithTasks } from '../../data/projects'
import type { Section } from '../../data/types'
import { labels } from '../../labels'

/**
 * Zone « Avancement » : enregistrée à la sortie du champ ; vidée → null. `titled` affiche un
 * petit titre au-dessus, pour ne pas confondre un avancement rempli avec une tâche.
 */
export function ProgressField({
  section,
  placeholder,
  titled = false,
}: {
  section: Section
  placeholder: string
  titled?: boolean
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const field = (
    <textarea
      rows={1}
      aria-label={labels.projects.progressLabel(section.name)}
      placeholder={placeholder}
      className={`${ui.input} ${titled ? 'mt-1 mb-2' : 'my-2'} field-sizing-content min-h-11 resize-none text-sm`}
      value={draft ?? section.progress ?? ''}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={async () => {
        if (draft !== null && draft !== (section.progress ?? '')) {
          await updateSection(section.id, { progress: draft })
        }
        setDraft(null)
      }}
    />
  )
  if (!titled) return field
  return (
    <>
      <p className={`${ui.crumb} mt-2`} aria-hidden="true">
        {labels.planning.progress}
      </p>
      {field}
    </>
  )
}

/**
 * Ajout rapide d'une tâche (revue de semaine) : bouton « Ajouter » ou touche Entrée.
 * Le champ se vide tout de suite pour enchaîner la saisie suivante.
 */
export function AddTaskInput({ section }: { section: Section }) {
  const [value, setValue] = useState('')
  const add = async () => {
    if (value.trim() === '') return
    setValue('')
    await createTask(section.id, value)
  }
  return (
    <div className="mt-2 flex gap-2">
      <input
        className={`${ui.input} min-w-0 flex-1`}
        aria-label={labels.projects.addTaskLabel(section.name)}
        placeholder={labels.projects.addTask}
        value={value}
        enterKeyHint="done"
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && add()}
      />
      <button
        type="button"
        className="min-h-11 shrink-0 rounded-[10px] bg-felt-soft px-3.5 text-sm font-semibold text-felt disabled:opacity-40"
        disabled={value.trim() === ''}
        onClick={add}
      >
        {labels.projects.addTaskButton}
      </button>
    </div>
  )
}

/** Carte d'une section dans le détail projet : consultation, avancement, tâches archivées. */
export function SectionCard({ data, footer }: { data: SectionWithTasks; footer?: ReactNode }) {
  const { section, activeTasks } = data
  return (
    <section className={ui.card} aria-label={section.name}>
      <strong>{section.name}</strong>
      {sectionKind(section) === 'table' && (
        <span className="ml-1.5 rounded-full bg-felt-soft px-[7px] py-0.5 text-[11px] font-bold text-felt">
          {labels.kind.tableTag}
        </span>
      )}
      <ProgressField section={section} placeholder={labels.planning.progressPlaceholder} titled />
      <ul>
        {activeTasks.map((task) => (
          <li key={task.id} className="flex min-h-11 items-center border-t border-line text-sm">
            {task.label}
          </li>
        ))}
      </ul>
      {footer}
    </section>
  )
}
