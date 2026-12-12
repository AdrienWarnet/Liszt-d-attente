import { useState } from 'react'
import { DurationInput } from '../components/DurationInput'
import { ChevronIcon } from '../components/icons'
import { Screen } from '../components/Screen'
import { Sheet } from '../components/Sheet'
import { useToast } from '../components/Toast'
import { ui } from '../components/ui'
import { useNow } from '../components/useNow'
import {
  archiveCategory,
  createCategory,
  reactivateCategory,
  renameCategory,
  type CategoryRow,
} from '../data/categories'
import { formatDuration } from '../data/durations'
import { isValidationError } from '../data/errors'
import { setGoalFromThisWeek } from '../data/goals'
import { useCategoryRows, useCurrentGoals } from '../data/hooks'
import type { DurationSec } from '../data/types'
import { labels } from '../labels'

const t = labels.categories
const row = 'flex min-h-14 w-full items-center justify-between border-b border-line text-left'

/**
 * Lot 26 : Plus › Catégories — ajouter, renommer, archiver, réactiver. Lot 30 : objectif par
 * semaine de la catégorie (à partir de cette semaine).
 */
export function CategoriesScreen() {
  const rows = useCategoryRows()
  const now = useNow(60_000)
  const goals = useCurrentGoals(now)
  const [goal, setGoal] = useState<DurationSec | null>(null)
  const toast = useToast()
  // `null` = feuille fermée ; `{ row: undefined }` = nouvelle catégorie.
  const [editing, setEditing] = useState<{ row?: CategoryRow } | null>(null)
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)

  const open = (r?: CategoryRow) => {
    setEditing({ row: r })
    setName(r?.category.name ?? '')
    setGoal((r && goals?.get(r.category.id)) ?? null)
    setError(null)
  }
  const close = () => setEditing(null)

  const save = async () => {
    try {
      const id = editing?.row
        ? (await renameCategory(editing.row.category.id, name), editing.row.category.id)
        : (await createCategory(name)).id
      await setGoalFromThisWeek(id, goal, Date.now())
      toast(editing?.row ? t.saved : t.added)
      close()
    } catch (e) {
      if (!isValidationError(e)) throw e
      setError(labels.errors.categoryNameRequired)
    }
  }

  const archive = async (r: CategoryRow) => {
    try {
      await archiveCategory(r.category.id)
      toast(t.archived)
      close()
    } catch (e) {
      if (!isValidationError(e, 'lastCategory')) throw e
      setError(t.lastCategory)
    }
  }

  const active = rows?.filter((r) => !r.archived) ?? []
  const archived = rows?.filter((r) => r.archived) ?? []

  return (
    <Screen title={t.title} back="/plus">
      <p className={`${ui.fact} mb-1.5`}>{t.intro}</p>
      <ul>
        {active.map((r) => (
          <li key={r.category.id}>
            <button type="button" className={`${row} font-semibold`} onClick={() => open(r)}>
              <span>
                {r.category.name}
                {goals?.has(r.category.id) && (
                  <small className="block text-xs font-normal text-muted tabular-nums">
                    {labels.goals.perWeek(formatDuration(goals.get(r.category.id)!))}
                  </small>
                )}
              </span>
              <span className="flex items-center gap-1 text-sm font-normal text-muted">
                {t.sectionCount(r.sectionCount)}
                <ChevronIcon />
              </span>
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className={`${ui.link} block`} onClick={() => open()}>
        {t.add}
      </button>

      {archived.length > 0 && (
        <>
          <p className={ui.label}>{t.archivedTitle}</p>
          <ul>
            {archived.map((r) => (
              <li key={r.category.id} className={`${row} text-muted`}>
                {r.category.name}
                <button
                  type="button"
                  className={`${ui.link} min-w-11 text-right`}
                  aria-label={t.reactivateLabel(r.category.name)}
                  onClick={async () => {
                    await reactivateCategory(r.category.id)
                    toast(t.reactivated)
                  }}
                >
                  {t.reactivate}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <Sheet
        open={editing !== null}
        title={editing?.row ? t.editTitle : t.addTitle}
        onClose={close}
        confirmLabel={labels.common.save}
        confirmDisabled={name.trim() === ''}
        onConfirm={save}
      >
        <label htmlFor="category-name" className={`${ui.label} mt-0`}>
          {t.name}
        </label>
        <input
          id="category-name"
          className={ui.input}
          value={name}
          placeholder={t.namePlaceholder}
          enterKeyHint="done"
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && name.trim() !== '' && save()}
        />
        {error && (
          <p role="alert" className="mt-1 text-[13px] text-danger">
            {error}
          </p>
        )}
        <div className="mt-3.5 flex items-center justify-between gap-3">
          <span className="text-[13px] font-semibold text-muted">{labels.goals.field}</span>
          <DurationInput value={goal} label={labels.goals.field} onCommit={setGoal} />
        </div>
        {editing?.row && (
          <>
            <button
              type="button"
              className={`${ui.link} block text-muted`}
              onClick={() => archive(editing.row!)}
            >
              {t.archive}
            </button>
            <p className={ui.fact}>{t.archiveHint}</p>
          </>
        )}
      </Sheet>
    </Screen>
  )
}
