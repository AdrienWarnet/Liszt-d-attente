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
import { ui } from '../../components/ui'
import { labels } from '../../labels'
import { moveSection, moveTask, sectionOfTask } from './reorder'

export interface ReorderTask {
  key: string
  label: string
}
export interface ReorderSection {
  key: string
  name: string
  removed: boolean
  archive?: boolean
  tasks: ReorderTask[]
}

// Identifiants dnd-kit : section, tâche, et zone vide d'une section (pour y poser une tâche).
const sid = (key: string) => `s:${key}`
const tid = (key: string) => `t:${key}`
const lid = (key: string) => `l:${key}`
const kindOf = (id: UniqueIdentifier) => String(id).slice(0, 1) as 's' | 't' | 'l'
const keyOf = (id: UniqueIdentifier) => String(id).slice(2)

const visible = (s: ReorderSection) => s.tasks.filter((t) => t.label.trim() !== '')
const sectionName = (s: ReorderSection) => s.name || labels.editor.unnamedSection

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
      className="grid size-11 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-muted active:cursor-grabbing active:bg-felt-soft"
      {...attributes}
      {...listeners}
    >
      <GripIcon />
    </button>
  )
}

function SortableTask({ task }: { task: ReorderTask }) {
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: tid(task.key) })
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`flex items-center gap-2 border-t border-line text-sm ${isDragging ? 'opacity-30' : ''}`}
    >
      <span className="min-w-0 flex-1 truncate">{task.label}</span>
      <Handle
        label={labels.editor.dragTask(task.label)}
        setActivator={setActivatorNodeRef}
        attributes={attributes}
        listeners={listeners}
      />
    </li>
  )
}

function TaskList({ section }: { section: ReorderSection }) {
  const tasks = visible(section)
  const { setNodeRef, isOver } = useDroppable({ id: lid(section.key) })
  return (
    <SortableContext items={tasks.map((t) => tid(t.key))} strategy={verticalListSortingStrategy}>
      <ul ref={setNodeRef}>
        {tasks.map((t) => (
          <SortableTask key={t.key} task={t} />
        ))}
        {tasks.length === 0 && (
          <li
            className={`mt-1 grid min-h-11 place-items-center rounded-lg border border-dashed text-xs text-muted ${
              isOver ? 'border-felt bg-felt-soft' : 'border-line'
            }`}
          >
            {labels.editor.dropHere}
          </li>
        )}
      </ul>
    </SortableContext>
  )
}

function SortableSection({
  section,
  index,
  children,
}: {
  section: ReorderSection
  index: number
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
  } = useSortable({ id: sid(section.key) })
  return (
    <section
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      aria-label={labels.editor.sectionLabel(index + 1)}
      className={`${ui.card} ${section.removed || section.archive ? 'opacity-60' : ''} ${
        isDragging ? 'opacity-30' : ''
      }`}
    >
      <div className="-my-1 flex items-center gap-2">
        <strong className="min-w-0 flex-1 truncate">{sectionName(section)}</strong>
        <Handle
          label={labels.editor.dragSection(sectionName(section))}
          setActivator={setActivatorNodeRef}
          attributes={attributes}
          listeners={listeners}
        />
      </div>
      {children}
    </section>
  )
}

/**
 * Lot 18, revu au lot 23 : mode « Réorganiser » de l'écran d'édition. On fait glisser la
 * poignée ⠿ pour changer l'ordre des sections et des tâches, ou passer une tâche dans une
 * autre section. Au clavier : Espace pour saisir, flèches, Espace pour poser, Échap pour
 * annuler. Rien n'est écrit avant « Enregistrer ».
 */
export function ReorderList<S extends ReorderSection>({
  sections,
  onChange,
}: {
  sections: S[]
  onChange: (fn: (sections: S[]) => S[]) => void
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const [active, setActive] = useState<UniqueIdentifier | null>(null)
  const before = useRef<S[] | null>(null)

  const nameOf = (id: UniqueIdentifier): string => {
    const key = keyOf(id)
    if (kindOf(id) === 't') {
      const task = sections.flatMap((s) => s.tasks).find((t) => t.key === key)
      return task?.label ?? ''
    }
    const section = sections.find((s) => s.key === key)
    return section ? sectionName(section) : ''
  }

  // Une section ne se pose que sur une section ; une tâche sur une tâche, ou dans une section
  // vide (sa zone « Glisse une tâche ici »).
  const collision: CollisionDetection = (args) => {
    const kind = kindOf(args.active.id)
    const containers = args.droppableContainers.filter((c) => {
      const k = kindOf(c.id)
      if (kind === 's') return k === 's'
      if (k === 't') return true
      const section = sections.find((s) => s.key === keyOf(c.id))
      return k === 'l' && section !== undefined && visible(section).length === 0
    })
    return closestCenter({ ...args, droppableContainers: containers })
  }

  const overSection = (id: UniqueIdentifier) =>
    kindOf(id) === 'l' ? keyOf(id) : sectionOfTask(sections, keyOf(id))?.key

  const activeName = active === null ? '' : nameOf(active)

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
      <p className={`${ui.fact} mb-2`}>{labels.editor.reorderHint}</p>
      {/* Pas de sélection de texte quand on maintient une poignée. */}
      <div className="select-none">
        <SortableContext
          items={sections.map((s) => sid(s.key))}
          strategy={verticalListSortingStrategy}
        >
          {sections.map((s, i) => (
            <SortableSection key={s.key} section={s} index={i}>
              <TaskList section={s} />
            </SortableSection>
          ))}
        </SortableContext>
      </div>
      <DragOverlay>
        {active !== null && (
          <div className="flex min-h-11 items-center gap-2 rounded-xl border border-line bg-screen px-3 text-sm font-semibold shadow-lg">
            <span className="min-w-0 flex-1 truncate">{activeName}</span>
            <span className="text-muted">
              <GripIcon />
            </span>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}
