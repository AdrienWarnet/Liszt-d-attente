import { useState, type KeyboardEvent } from 'react'
import { Sheet } from '../../components/Sheet'
import { ui } from '../../components/ui'
import type { Category } from '../../data/types'
import { labels } from '../../labels'

const t = labels.editor

/** Puce à choix unique (catégorie, section). */
function Choice({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      className={`min-h-11 max-w-full truncate rounded-full px-4 text-sm font-semibold ${
        on ? 'bg-felt text-screen' : 'border border-line text-muted'
      }`}
      onClick={onClick}
    >
      {label}
    </button>
  )
}

/** Ligne d'action d'une feuille (archiver, retirer) avec sa phrase d'explication. */
function Action({
  label,
  hint,
  danger,
  disabled,
  onClick,
}: {
  label: string
  hint: string
  danger?: boolean
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      className={`block min-h-14 w-full border-b border-line py-2.5 text-left font-bold ${
        disabled ? 'text-muted' : danger ? 'text-danger' : ''
      }`}
      onClick={onClick}
    >
      {label}
      <span className="mt-px block text-[13px] font-normal text-muted">{hint}</span>
    </button>
  )
}

const onEnter = (fn: () => void) => (e: KeyboardEvent<HTMLInputElement>) => {
  if (e.key !== 'Enter') return
  e.preventDefault()
  fn()
}

/**
 * Lot 26 : feuille d'une section (nom, catégorie, archiver, retirer). `existing` = section déjà
 * enregistrée (sinon : nouvelle section, ni archiver ni retirer).
 */
export function SectionSheet({
  isNew,
  existing,
  name: initialName,
  categoryId: initialCategory,
  categories,
  canRemove,
  onClose,
  onConfirm,
  onArchive,
  onRemove,
}: {
  isNew: boolean
  existing: boolean
  name: string
  categoryId: string | undefined
  /** Catégories proposées (actives, plus celle de la section si elle est archivée). */
  categories: Category[]
  canRemove: boolean
  onClose: () => void
  onConfirm: (name: string, categoryId: string | undefined) => void
  onArchive: () => void
  onRemove: () => void
}) {
  const [name, setName] = useState(initialName)
  const [categoryId, setCategoryId] = useState(initialCategory)
  const valid = name.trim() !== ''
  const confirm = () => valid && onConfirm(name.trim(), categoryId)

  return (
    <Sheet
      open
      title={isNew ? t.newSectionTitle : t.sectionTitle}
      onClose={onClose}
      confirmLabel={isNew ? t.addSectionConfirm : t.ok}
      confirmDisabled={!valid}
      onConfirm={confirm}
    >
      <label htmlFor="section-name" className={`${ui.label} mt-1`}>
        {t.sectionName}
      </label>
      <input
        id="section-name"
        className={ui.input}
        value={name}
        placeholder={t.sectionPlaceholder}
        autoComplete="off"
        enterKeyHint="done"
        onChange={(e) => setName(e.target.value)}
        onKeyDown={onEnter(confirm)}
      />
      <p id="section-category" className={ui.label}>
        {t.category}
      </p>
      <div role="group" aria-labelledby="section-category" className="flex flex-wrap gap-1.5">
        {categories.map((c) => (
          <Choice
            key={c.id}
            on={c.id === categoryId}
            label={c.name}
            onClick={() => setCategoryId(c.id)}
          />
        ))}
      </div>
      {!isNew && (
        <div className="mt-4 border-t border-line">
          {existing && (
            <Action label={t.archiveSection} hint={t.archiveSectionHint} onClick={onArchive} />
          )}
          <Action
            label={t.removeSection}
            hint={canRemove ? t.removeSectionHint : t.removeSectionBlocked}
            danger
            disabled={!canRemove}
            onClick={onRemove}
          />
        </div>
      )}
    </Sheet>
  )
}

/** Lot 26 : feuille d'une tâche (libellé, section, archiver, retirer). */
export function TaskSheet({
  label: initialLabel,
  sectionKey: initialSection,
  sections,
  existing,
  canRemove,
  onClose,
  onConfirm,
  onArchive,
  onRemove,
}: {
  label: string
  sectionKey: string
  /** Sections où la tâche peut aller (ni retirées ni archivées). */
  sections: { key: string; name: string }[]
  existing: boolean
  canRemove: boolean
  onClose: () => void
  onConfirm: (label: string, sectionKey: string) => void
  onArchive: () => void
  onRemove: () => void
}) {
  const [label, setLabel] = useState(initialLabel)
  const [sectionKey, setSectionKey] = useState(initialSection)
  const valid = label.trim() !== ''
  const confirm = () => valid && onConfirm(label.trim(), sectionKey)

  return (
    <Sheet
      open
      title={t.taskTitle}
      onClose={onClose}
      confirmLabel={t.ok}
      confirmDisabled={!valid}
      onConfirm={confirm}
    >
      <label htmlFor="task-label" className={`${ui.label} mt-1`}>
        {t.taskLabel}
      </label>
      <input
        id="task-label"
        className={ui.input}
        value={label}
        autoComplete="off"
        enterKeyHint="done"
        onChange={(e) => setLabel(e.target.value)}
        onKeyDown={onEnter(confirm)}
      />
      {sections.length > 1 && (
        <>
          <p id="task-section" className={ui.label}>
            {t.taskSection}
          </p>
          <div role="group" aria-labelledby="task-section" className="flex flex-wrap gap-1.5">
            {sections.map((s) => (
              <Choice
                key={s.key}
                on={s.key === sectionKey}
                label={t.sectionLabel(s.name)}
                onClick={() => setSectionKey(s.key)}
              />
            ))}
          </div>
        </>
      )}
      <div className="mt-4 border-t border-line">
        {existing && <Action label={t.archiveTask} hint={t.archiveTaskHint} onClick={onArchive} />}
        <Action
          label={t.removeTask}
          hint={canRemove ? t.removeTaskHint : t.removeTaskBlocked}
          danger
          disabled={!canRemove}
          onClick={onRemove}
        />
      </div>
    </Sheet>
  )
}
