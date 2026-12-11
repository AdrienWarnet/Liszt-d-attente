import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { DurationInput } from '../components/DurationInput'
import { Screen } from '../components/Screen'
import { Sheet } from '../components/Sheet'
import { useToast } from '../components/Toast'
import { ui } from '../components/ui'
import { defaultCategory, isCategoryActive } from '../data/categories'
import { colorUsage, PROJECT_COLORS, pickColor, type ProjectColor } from '../data/colors'
import { formatDuration } from '../data/durations'
import { isValidationError, type ValidationCode } from '../data/errors'
import { useAllProjects, useCategories } from '../data/hooks'
import { loadProjectDraft, saveProjectDraft, type ProjectDraft } from '../data/projectEditor'
import type { DurationSec } from '../data/types'
import { labels } from '../labels'
import { ColorPicker } from './projects/ColorPicker'
import { SectionSheet, TaskSheet } from './projects/EditorSheets'
import { moveTask } from './projects/reorder'
import { SortableSections } from './projects/SortableSections'

// Brouillon de l'écran : rien n'est écrit en base avant « Enregistrer ».
interface TaskRow {
  key: string
  id?: string
  label: string
  removed: boolean
  archive: boolean
  /** Lot 26 : temps réel déjà enregistré (`null` = aucun : la tâche peut être retirée). */
  realSec: DurationSec | null
}
interface SectionRow {
  key: string
  id?: string
  name: string
  removed: boolean
  /** Lot 14 : section existante à archiver à l'enregistrement. */
  archive?: boolean
  /** Lot 26 : catégorie ; `null` = la catégorie par défaut (la première active). */
  categoryId: string | null
  /** Lot 26 : une tâche archivée de la section a du temps (la section ne peut pas être retirée). */
  archivedTasksHaveTime: boolean
  tasks: TaskRow[]
}
interface Form {
  name: string
  startDate: string
  endDate: string
  /** Lot 26 : `null` = couleur automatique (la moins utilisée par les projets en cours). */
  color: ProjectColor | null
  /** Lot 28 : objectif par semaine (`null` = aucun), à partir de cette semaine. */
  goal: DurationSec | null
  sections: SectionRow[]
}
/** Feuille ouverte : une section (`null` = nouvelle) ou une tâche. */
type Open = { section: string | null } | { section: string; task: string }

let seq = 0
const key = () => `k${++seq}`

function fromDraft(d: ProjectDraft): Form {
  return {
    name: d.name,
    startDate: d.startDate ?? '',
    endDate: d.endDate ?? '',
    color: d.color ?? null,
    goal: d.goal ?? null,
    sections: d.sections.map((s) => ({
      key: key(),
      id: s.id,
      name: s.name,
      removed: false,
      categoryId: s.categoryId ?? null,
      archivedTasksHaveTime: s.archivedTasksHaveTime ?? false,
      tasks: s.tasks.map((t) => ({
        key: key(),
        id: t.id,
        label: t.label,
        removed: false,
        archive: false,
        realSec: t.realSec ?? null,
      })),
    })),
  }
}

function toDraft(form: Form, id?: string): ProjectDraft {
  return {
    id,
    name: form.name,
    startDate: form.startDate || null,
    endDate: form.endDate || null,
    color: form.color ?? undefined,
    goal: form.goal,
    sections: form.sections
      .filter((s) => !s.removed)
      .map((s) => ({
        id: s.id,
        name: s.name,
        archive: s.archive,
        categoryId: s.categoryId ?? undefined,
        tasks: s.tasks
          .filter((t) => !t.removed)
          .map((t) => ({ id: t.id, label: t.label, archive: t.archive })),
      })),
  }
}

const NEW_FORM: Form = {
  name: '',
  startDate: '',
  endDate: '',
  color: null,
  goal: null,
  sections: [],
}

const hasTime = (t: TaskRow) => t.realSec !== null
const sectionHasTime = (s: SectionRow) => s.archivedTasksHaveTime || s.tasks.some(hasTime)
const isPending = (x: { removed: boolean; archive?: boolean }) => x.removed || x.archive === true

const restoreButton = 'min-h-11 shrink-0 px-2 text-[13px] font-bold text-felt'

/**
 * Écran d'édition du projet (lot 5, revu au lot 26) : création et « Modifier ». Une section ou
 * une tâche se modifie dans une feuille (toucher la ligne) ; ⠿ pour déplacer ; « Ajouter une
 * tâche » en bas de chaque section, Entrée pour enchaîner.
 */
export function ProjectEditorScreen() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()
  const [form, setForm] = useState<Form | null>(id ? null : NEW_FORM)
  // Instantané à l'ouverture (ou au dernier enregistrement) pour savoir s'il y a des modifications.
  const [initialJson, setInitialJson] = useState(() => (id ? '' : JSON.stringify(NEW_FORM)))
  const [error, setError] = useState<ValidationCode | null>(null)
  const [confirmLeave, setConfirmLeave] = useState(false)
  const [open, setOpen] = useState<Open | null>(null)
  // Texte en cours dans « Ajouter une tâche », par section.
  const [adding, setAdding] = useState<Record<string, string>>({})
  const [focusKey, setFocusKey] = useState<string | null>(null)
  const addInputs = useRef(new Map<string, HTMLInputElement>())
  const categories = useCategories()
  const allProjects = useAllProjects()

  useEffect(() => {
    if (!id) return
    loadProjectDraft(id).then((draft) => {
      if (!draft) return navigate('/projets', { replace: true })
      const f = fromDraft(draft)
      setInitialJson(JSON.stringify(f))
      setForm(f)
    })
  }, [id, navigate])

  // Après l'ajout d'une section, le curseur va une seule fois dans son « Ajouter une tâche ».
  useEffect(() => {
    const input = focusKey ? addInputs.current.get(focusKey) : undefined
    if (!input) return
    input.focus()
    setFocusKey(null)
  }, [focusKey, form])

  if (!form) return <Screen title={labels.editor.editTitle} back="/projets" />

  // Lot 26 : couleur affichée (choisie, sinon proposée) et couleurs déjà prises.
  const usage = allProjects ? colorUsage(allProjects, id) : undefined
  const shownColor = form.color ?? (allProjects ? pickColor(allProjects, id) : PROJECT_COLORS[0])
  const fallbackCategory = categories ? defaultCategory(categories)?.id : undefined
  const categoryOf = (s: SectionRow) => s.categoryId ?? fallbackCategory

  const dirty = JSON.stringify(form) !== initialJson
  const leave = () => {
    if (location.key !== 'default') navigate(-1)
    else navigate(id ? `/projets/${id}` : '/projets', { replace: true })
  }
  const askLeave = () => (dirty ? setConfirmLeave(true) : leave())

  const update = (fn: (f: Form) => Form) => setForm((f) => (f ? fn(f) : f))
  const updateSections = (fn: (s: SectionRow[]) => SectionRow[]) =>
    update((f) => ({ ...f, sections: fn(f.sections) }))
  const updateSection = (sKey: string, fn: (s: SectionRow) => SectionRow) =>
    updateSections((all) => all.map((s) => (s.key === sKey ? fn(s) : s)))
  const updateTask = (sKey: string, tKey: string, fn: (t: TaskRow) => TaskRow) =>
    updateSection(sKey, (s) => ({ ...s, tasks: s.tasks.map((t) => (t.key === tKey ? fn(t) : t)) }))
  const dropTask = (sKey: string, tKey: string) =>
    updateSection(sKey, (s) => ({ ...s, tasks: s.tasks.filter((t) => t.key !== tKey) }))

  /** Ajoute le texte saisi comme tâche en fin de section ; le champ reste prêt pour la suivante. */
  const addTask = (sKey: string) => {
    const label = (adding[sKey] ?? '').trim()
    if (label === '') return
    const task: TaskRow = { key: key(), label, removed: false, archive: false, realSec: null }
    updateSection(sKey, (s) => ({ ...s, tasks: [...s.tasks, task] }))
    setAdding((a) => ({ ...a, [sKey]: '' }))
  }

  const save = async () => {
    setError(null)
    try {
      const savedId = await saveProjectDraft(toDraft(form, id))
      setInitialJson(JSON.stringify(form))
      toast(labels.editor.saved)
      if (id) leave()
      else navigate(`/projets/${savedId}`, { replace: true })
    } catch (e) {
      if (!isValidationError(e)) throw e
      if (e.code === 'hasTime')
        toast(labels.editor.hasTime(e.details.map((d) => `« ${d} »`).join(', ')))
      else if (e.code === 'sectionNameRequired') toast(labels.editor.sectionNameRequired)
      else setError(e.code)
    }
  }

  const fieldError = (code: ValidationCode) =>
    error === code && (
      <p role="alert" className="mt-1 text-[13px] text-danger">
        {labels.errors[code as keyof typeof labels.errors]}
      </p>
    )

  // Feuille ouverte.
  const openSection = open ? form.sections.find((s) => s.key === open.section) : undefined
  const openTask =
    open && 'task' in open ? openSection?.tasks.find((t) => t.key === open.task) : undefined
  const sheetCategories = (s?: SectionRow) =>
    (categories ?? []).filter((c) => isCategoryActive(c) || c.id === s?.categoryId)
  const close = () => setOpen(null)

  return (
    <Screen
      title={id ? labels.editor.editTitle : labels.editor.newTitle}
      back="/projets"
      onBack={askLeave}
    >
      <label htmlFor="project-name" className={ui.label}>
        {labels.projects.name}
      </label>
      <input
        id="project-name"
        className={ui.input}
        value={form.name}
        placeholder={labels.projects.namePlaceholder}
        onChange={(e) => update((f) => ({ ...f, name: e.target.value }))}
      />
      {fieldError('nameRequired')}
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label htmlFor="project-start" className={ui.label}>
            {labels.projects.startDate}
          </label>
          <input
            id="project-start"
            type="date"
            className={ui.input}
            value={form.startDate}
            onChange={(e) => update((f) => ({ ...f, startDate: e.target.value }))}
          />
        </div>
        <div>
          <label htmlFor="project-end" className={ui.label}>
            {labels.projects.endDate}
          </label>
          <input
            id="project-end"
            type="date"
            className={ui.input}
            value={form.endDate}
            onChange={(e) => update((f) => ({ ...f, endDate: e.target.value }))}
          />
        </div>
      </div>
      {fieldError('endBeforeStart')}

      {/* Lot 28 : objectif par semaine, à partir de cette semaine. */}
      <div className="mt-3.5 flex items-center justify-between gap-3">
        <span>
          <span className="block text-[13px] font-semibold text-muted">
            {labels.goals.projectField}
          </span>
          <small className="text-xs text-muted">{labels.goals.allWeeksHint}</small>
        </span>
        <DurationInput
          value={form.goal}
          label={labels.goals.projectField}
          onCommit={(goal) => update((f) => ({ ...f, goal }))}
        />
      </div>

      <ColorPicker
        value={shownColor}
        usage={usage}
        onChange={(color) => update((f) => ({ ...f, color }))}
      />

      <div className="mt-6 mb-1.5 flex items-baseline justify-between gap-2">
        <p className="text-[13px] font-semibold text-muted">{labels.editor.sections}</p>
        {form.sections.length > 0 && (
          <p className="text-xs text-muted">{labels.editor.sectionsHint}</p>
        )}
      </div>
      {/* Pas de sélection de texte quand on maintient une poignée. */}
      <div className="select-none">
        <SortableSections
          sections={form.sections}
          onChange={updateSections}
          sectionHead={(s) => {
            const category = (categories ?? []).find((c) => c.id === categoryOf(s))
            return (
              <button
                type="button"
                aria-label={labels.editor.editSection(labels.editor.sectionLabel(s.name))}
                className="flex min-h-[50px] min-w-0 flex-1 items-center gap-2 py-3 pl-3.5 text-left"
                onClick={() => setOpen({ section: s.key })}
              >
                <span className="truncate text-[17px] font-bold">
                  {labels.editor.sectionLabel(s.name)}
                </span>
                {category && category.id !== fallbackCategory && (
                  <span className="shrink-0 rounded-full bg-felt-soft px-2 py-0.5 text-[11px] font-bold text-felt">
                    {category.name}
                  </span>
                )}
              </button>
            )
          }}
          task={(t, s) => (
            <button
              type="button"
              aria-label={labels.editor.editTask(t.label)}
              className="flex min-h-12 min-w-0 flex-1 items-center py-3 text-left text-[15px]"
              onClick={() => setOpen({ section: s.key, task: t.key })}
            >
              <span className="truncate">{t.label}</span>
              {hasTime(t) && (
                <span className="ml-auto shrink-0 pl-2 text-xs text-muted tabular-nums">
                  {formatDuration(t.realSec)}
                </span>
              )}
            </button>
          )}
          pendingTask={(t, s) => (
            <>
              <span className="min-w-0 flex-1 truncate">
                {t.removed ? <s>{t.label}</s> : t.label} ·{' '}
                {t.removed ? labels.editor.taskRemoved : labels.editor.taskArchived}
              </span>
              <button
                type="button"
                className={restoreButton}
                aria-label={labels.editor.restoreLabel(t.label)}
                onClick={() =>
                  updateTask(s.key, t.key, (x) => ({ ...x, removed: false, archive: false }))
                }
              >
                {labels.editor.restore}
              </button>
            </>
          )}
          pendingSection={(s) => (
            <div className="mb-3 flex min-h-[52px] items-center gap-2 rounded-2xl border border-dashed border-line py-1 pr-1.5 pl-3.5 text-sm text-muted">
              <span className="min-w-0 flex-1 truncate">
                {s.removed
                  ? labels.editor.sectionRemoved(labels.editor.sectionLabel(s.name))
                  : labels.editor.sectionArchived(labels.editor.sectionLabel(s.name))}
              </span>
              <button
                type="button"
                className={restoreButton}
                aria-label={labels.editor.restoreLabel(labels.editor.sectionLabel(s.name))}
                onClick={() =>
                  updateSection(s.key, (x) => ({ ...x, removed: false, archive: false }))
                }
              >
                {labels.editor.restore}
              </button>
            </div>
          )}
          sectionEnd={(s) => (
            <label className="ml-3.5 flex min-h-12 items-center gap-2 border-t border-line pr-3.5 focus-within:shadow-[inset_0_-2px_0_var(--color-felt)]">
              <span aria-hidden="true" className="w-4 text-center text-lg text-felt">
                +
              </span>
              <input
                ref={(el) => {
                  if (el) addInputs.current.set(s.key, el)
                  else addInputs.current.delete(s.key)
                }}
                className="min-h-11 min-w-0 flex-1 bg-transparent outline-none placeholder:font-semibold placeholder:text-felt focus:placeholder:font-normal focus:placeholder:text-muted"
                aria-label={labels.editor.addTaskLabel(labels.editor.sectionLabel(s.name))}
                placeholder={labels.editor.addTask}
                value={adding[s.key] ?? ''}
                enterKeyHint="next"
                autoComplete="off"
                onChange={(e) => setAdding((a) => ({ ...a, [s.key]: e.target.value }))}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter') return
                  e.preventDefault()
                  addTask(s.key)
                }}
                onBlur={() => addTask(s.key)}
              />
            </label>
          )}
        />
      </div>
      <button type="button" className={ui.secondary} onClick={() => setOpen({ section: null })}>
        {labels.editor.addSection}
      </button>
      <p className={`${ui.fact} mt-3`}>{labels.editor.hint}</p>

      {/* Pied toujours visible : on enregistre quand on veut. */}
      <div className="sticky -bottom-6 -mx-5 mt-3 -mb-6 flex gap-2.5 border-t border-line bg-screen px-5 pt-3 pb-9">
        <button type="button" className={`${ui.ghost} flex-1`} onClick={askLeave}>
          {labels.common.cancel}
        </button>
        <button
          type="button"
          className={`${ui.primary} flex-1`}
          onClick={save}
          disabled={form.name.trim() === ''}
        >
          {labels.common.save}
        </button>
      </div>

      {open && !('task' in open) && (open.section === null || openSection) && (
        <SectionSheet
          isNew={open.section === null}
          existing={openSection?.id !== undefined}
          name={openSection?.name ?? ''}
          categoryId={openSection ? categoryOf(openSection) : fallbackCategory}
          categories={sheetCategories(openSection)}
          canRemove={!openSection || !sectionHasTime(openSection)}
          onClose={close}
          onConfirm={(name, categoryId) => {
            close()
            if (!openSection) {
              const s: SectionRow = {
                key: key(),
                name,
                removed: false,
                categoryId: categoryId === fallbackCategory ? null : (categoryId ?? null),
                archivedTasksHaveTime: false,
                tasks: [],
              }
              updateSections((all) => [...all, s])
              setFocusKey(s.key)
              return
            }
            updateSection(openSection.key, (x) => ({
              ...x,
              name,
              categoryId: categoryId === categoryOf(x) ? x.categoryId : (categoryId ?? null),
            }))
          }}
          onArchive={() => {
            close()
            if (openSection) updateSection(openSection.key, (x) => ({ ...x, archive: true }))
          }}
          onRemove={() => {
            close()
            if (!openSection) return
            if (openSection.id) updateSection(openSection.key, (x) => ({ ...x, removed: true }))
            else updateSections((all) => all.filter((x) => x.key !== openSection.key))
          }}
        />
      )}

      {openSection && openTask && (
        <TaskSheet
          label={openTask.label}
          sectionKey={openSection.key}
          sections={form.sections
            .filter((s) => !isPending(s))
            .map((s) => ({ key: s.key, name: s.name }))}
          existing={openTask.id !== undefined}
          canRemove={!hasTime(openTask)}
          onClose={close}
          onConfirm={(label, sectionKey) => {
            close()
            updateTask(openSection.key, openTask.key, (x) => ({ ...x, label }))
            if (sectionKey !== openSection.key)
              updateSections((all) => moveTask(all, openTask.key, sectionKey, null))
          }}
          onArchive={() => {
            close()
            updateTask(openSection.key, openTask.key, (x) => ({ ...x, archive: true }))
          }}
          onRemove={() => {
            close()
            if (openTask.id)
              updateTask(openSection.key, openTask.key, (x) => ({ ...x, removed: true }))
            else dropTask(openSection.key, openTask.key)
          }}
        />
      )}

      <Sheet
        open={confirmLeave}
        title={labels.editor.discardTitle}
        onClose={() => setConfirmLeave(false)}
        confirmLabel={labels.editor.discard}
        onConfirm={() => {
          setConfirmLeave(false)
          leave()
        }}
      >
        <p className={`${ui.fact} text-[15px]`}>{labels.editor.discardText}</p>
      </Sheet>
    </Screen>
  )
}
