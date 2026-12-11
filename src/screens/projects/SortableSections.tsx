import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useRef, useState, type ReactNode } from 'react'
import { GripIcon } from '../../components/icons'
import { labels } from '../../labels'
import { moveSection, moveTask, sectionOfTask } from './reorder'

export interface SortableTaskRow {
  key: string
  label: string
  removed: boolean
  archive: boolean
}
export interface SortableSectionRow {
  key: string
  name: string
  removed: boolean
  archive?: boolean
  tasks: SortableTaskRow[]
}
type TaskOf<S extends SortableSectionRow> = S['tasks'][number]

// Identifiants dnd-kit : section, tâche, et zone des tâches d'une section (pour une section vide).
const sid = (key: string) => `s:${key}`
const tid = (key: string) => `t:${key}`
const lid = (key: string) => `l:${key}`
const kindOf = (id: UniqueIdentifier) => String(id).slice(0, 1) as 's' | 't' | 'l'
const keyOf = (id: UniqueIdentifier) => String(id).slice(2)

/** Section ou tâche marquée « sera retirée / archivée » : affichée, mais ne se déplace pas. */
const isPending = (x: { removed: boolean; archive?: boolean }) => x.removed || x.archive === true
const movableTasks = (s: SortableSectionRow) => s.tasks.filter((t) => !isPending(t))

type Sortable = ReturnType<typeof useSortable>

/** Poignée ⠿ : seul endroit qui lance le glisser (le reste de l'écran défile normalement). */
function Handle({
  label,
  setActivator,
  attributes,
  listeners,
}: {
  label: string
  setActivator: Sortable['setActivatorNodeRef']
  attributes: Sortable['attributes']
  listeners: Sortable['listeners']
}) {
  return (
    <button
      type="button"
      ref={setActivator}
      aria-label={label}
      className="mr-0.5 grid size-11 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-muted active:cursor-grabbing active:bg-felt-soft"
      {...attributes}
      {...listeners}
    >
      <GripIcon />
    </button>
  )
}

function SortableTask({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: tid(id) })
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`ml-3.5 flex min-h-12 items-center border-t border-line ${isDragging ? 'opacity-30' : ''}`}
    >
      {children}
      <Handle
        label={labels.editor.dragTask(label)}
        setActivator={setActivatorNodeRef}
        attributes={attributes}
        listeners={listeners}
      />
    </li>
  )
}

function SortableSection({
  id,
  name,
  head,
  children,
}: {
  id: string
  name: string
  head: ReactNode
  children: ReactNode
}) {
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: sid(id) })
  return (
    <section
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      aria-label={labels.editor.sectionLabel(name)}
      className={`mb-3 rounded-2xl border border-line bg-screen ${isDragging ? 'opacity-30' : ''}`}
    >
      <div className="flex min-h-[50px] items-center">
        {head}
        <Handle
          label={labels.editor.dragSection(labels.editor.sectionLabel(name))}
          setActivator={setActivatorNodeRef}
          attributes={attributes}
          listeners={listeners}
        />
      </div>
      {children}
    </section>
  )
}

/** Tâches d'une section ; une section sans tâche reste une zone où poser une tâche. */
function TaskZone({ id, children }: { id: string; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: lid(id) })
  return (
    <div ref={setNodeRef} className={`rounded-b-2xl ${isOver ? 'bg-felt-soft' : ''}`}>
      {children}
    </div>
  )
}

/**
 * Lot 18, revu aux lots 23 et 26 : liste des sections et tâches de l'éditeur, toujours
 * réordonnable. On fait glisser la poignée ⠿ pour changer l'ordre des sections et des tâches, ou
 * passer une tâche dans une autre section. Au clavier : Espace pour saisir, flèches, Espace pour
 * poser, Échap pour annuler. Le contenu des lignes (boutons qui ouvrent les feuilles, ajout de
 * tâche) est fourni par l'écran. Rien n'est écrit avant « Enregistrer ».
 */
export function SortableSections<S extends SortableSectionRow>({
  sections,
  onChange,
  sectionHead,
  task,
  pendingTask,
  pendingSection,
  sectionEnd,
}: {
  sections: S[]
  onChange: (fn: (sections: S[]) => S[]) => void
  /** Partie gauche de l'en-tête d'une section (la poignée est ajoutée à droite). */
  sectionHead: (s: S) => ReactNode
  /** Partie gauche d'une ligne de tâche (la poignée est ajoutée à droite). */
  task: (t: TaskOf<S>, s: S) => ReactNode
  /** Ligne d'une tâche qui sera retirée ou archivée. */
  pendingTask: (t: TaskOf<S>, s: S) => ReactNode
  /** Bloc d'une section qui sera retirée ou archivée. */
  pendingSection: (s: S) => ReactNode
  /** Bas de section (ajout de tâche). */
  sectionEnd: (s: S) => ReactNode
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const [active, setActive] = useState<UniqueIdentifier | null>(null)
  const before = useRef<S[] | null>(null)
  const movable = sections.filter((s) => !isPending(s))

  const nameOf = (id: UniqueIdentifier): string => {
    const key = keyOf(id)
    if (kindOf(id) === 't') {
      return sections.flatMap((s) => s.tasks).find((t) => t.key === key)?.label ?? ''
    }
    const section = sections.find((s) => s.key === key)
    return section ? labels.editor.sectionLabel(section.name) : ''
  }

  // Une section ne se pose que sur une section ; une tâche sur une tâche, ou dans une section
  // qui n'a pas de tâche à déplacer.
  const collision: CollisionDetection = (args) => {
    const kind = kindOf(args.active.id)
    const containers = args.droppableContainers.filter((c) => {
      const k = kindOf(c.id)
      if (kind === 's') return k === 's'
      if (k === 't') return true
      const section = sections.find((s) => s.key === keyOf(c.id))
      return k === 'l' && section !== undefined && movableTasks(section).length === 0
    })
    return closestCenter({ ...args, droppableContainers: containers })
  }

  const overSection = (id: UniqueIdentifier) =>
    kindOf(id) === 'l' ? keyOf(id) : sectionOfTask(sections, keyOf(id))?.key

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collision}
      accessibility={{
        screenReaderInstructions: { draggable: labels.editor.dragInstructions },
        announcements: {
          onDragStart: ({ active }) => labels.editor.dragStart(nameOf(active.id)),
          onDragOver: ({ active, over }) =>
            over ? labels.editor.dragOver(nameOf(active.id), nameOf(over.id)) : undefined,
          onDragEnd: ({ active }) => labels.editor.dragEnd(nameOf(active.id)),
          onDragCancel: ({ active }) => labels.editor.dragCancel(nameOf(active.id)),
        },
      }}
      onDragStart={({ active }) => {
        before.current = sections
        setActive(active.id)
      }}
      onDragOver={({ active, over }) => {
        // Une tâche qui passe au-dessus d'une autre section y change de section tout de suite.
        if (!over || kindOf(active.id) !== 't') return
        const taskKey = keyOf(active.id)
        const to = overSection(over.id)
        if (!to || to === sectionOfTask(sections, taskKey)?.key) return
        onChange((s) => moveTask(s, taskKey, to, kindOf(over.id) === 't' ? keyOf(over.id) : null))
      }}
      onDragEnd={({ active, over }) => {
        setActive(null)
        if (!over) return
        if (kindOf(active.id) === 's') {
          onChange((s) => moveSection(s, keyOf(active.id), keyOf(over.id)))
          return
        }
        const to = overSection(over.id)
        if (to && kindOf(over.id) === 't') {
          onChange((s) => moveTask(s, keyOf(active.id), to, keyOf(over.id)))
        }
      }}
      onDragCancel={() => {
        setActive(null)
        const restore = before.current
        if (restore) onChange(() => restore)
      }}
    >
      <SortableContext
        items={movable.map((s) => sid(s.key))}
        strategy={verticalListSortingStrategy}
      >
        {sections.map((s) =>
          isPending(s) ? (
            <div key={s.key}>{pendingSection(s)}</div>
          ) : (
            <SortableSection key={s.key} id={s.key} name={s.name} head={sectionHead(s)}>
              <TaskZone id={s.key}>
                <SortableContext
                  items={movableTasks(s).map((t) => tid(t.key))}
                  strategy={verticalListSortingStrategy}
                >
                  <ul>
                    {s.tasks.map((t) =>
                      isPending(t) ? (
                        <li
                          key={t.key}
                          className="ml-3.5 flex min-h-12 items-center gap-2 border-t border-line pr-1.5 text-sm text-muted"
                        >
                          {pendingTask(t, s)}
                        </li>
                      ) : (
                        <SortableTask key={t.key} id={t.key} label={t.label}>
                          {task(t, s)}
                        </SortableTask>
                      ),
                    )}
                  </ul>
                </SortableContext>
                {sectionEnd(s)}
              </TaskZone>
            </SortableSection>
          ),
        )}
      </SortableContext>
      <DragOverlay>
        {active !== null && (
          <div className="flex min-h-12 items-center gap-2 rounded-xl border border-felt bg-screen pl-3.5 text-[15px] font-semibold shadow-lg">
            <span className="min-w-0 flex-1 truncate">{nameOf(active)}</span>
            <span className="grid size-11 place-items-center text-muted">
              <GripIcon />
            </span>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}
