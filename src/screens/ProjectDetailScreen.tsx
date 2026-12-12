import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Screen } from '../components/Screen'
import { Sheet } from '../components/Sheet'
import { useToast } from '../components/Toast'
import { ui } from '../components/ui'
import { useNow } from '../components/useNow'
import { formatDayMonth, toDay, weekStart } from '../data/dates'
import { saveGoalSheet } from '../data/goals'
import { useProject, useSectionsWithTasks, useWeekOverview } from '../data/hooks'
import { periodTitle, slidingPeriod } from '../data/period'
import {
  archiveProject,
  deleteProject,
  isArchived,
  reactivateProject,
  reactivateSection,
} from '../data/projects'
import type { Project } from '../data/types'
import { labels } from '../labels'
import { GoalRow } from './goals/GoalRow'
import { GoalSheet } from './goals/GoalSheet'
import { goalExplanation } from './goals/goalText'
import { ArchivedTasks } from './projects/Archiving'
import { SectionCard } from './projects/SectionCard'

function projectSubtitle(project: Project) {
  return [
    project.startDate
      ? labels.projects.sinceTitle(formatDayMonth(project.startDate))
      : labels.projects.noStart,
    project.endDate && labels.projects.until(formatDayMonth(project.endDate)),
  ]
    .filter(Boolean)
    .join(' · ')
}

/**
 * Détail d'un projet (proto `V.projet`). La saisie des sections et tâches se fait dans
 * l'écran d'édition (« Modifier », lot 5) ; ici : consultation, avancement, réactivation.
 */
export function ProjectDetailScreen() {
  const { id } = useParams()
  const data = useProject(id)
  const sections = useSectionsWithTasks(id)
  const [confirmDelete, setConfirmDelete] = useState(false)
  // Lot 28 : objectif du projet cette semaine (réglé ici ou à la création du projet).
  const now = useNow(30_000)
  const ws = weekStart(toDay(now))
  const overview = useWeekOverview(ws, now)
  const [editingGoal, setEditingGoal] = useState(false)
  const navigate = useNavigate()
  const toast = useToast()

  if (data === undefined) return <Screen title="" back="/projets" />
  if (data === null || (data.project.deletedAt !== null && !confirmDelete)) {
    return (
      <Screen title={labels.tabs.projects} back="/projets">
        <p className={ui.fact}>{labels.projects.notFound}</p>
      </Screen>
    )
  }

  const { project } = data
  const archived = isArchived(project)
  const active = sections?.filter((d) => !isArchived(d.section))
  const archivedSections = sections?.filter((d) => isArchived(d.section)) ?? []
  const chip = `${ui.chip} inline-flex items-center`
  const week = overview?.projects.find((p) => p.project.id === project.id)
  return (
    <Screen title={project.name} subtitle={projectSubtitle(project)} back="/projets">
      <div className="mt-1 mb-3.5 flex flex-wrap gap-2">
        <Link to={`/projets/${project.id}/modifier`} className={chip}>
          {labels.projects.edit}
        </Link>
        <Link to={`/projets/${project.id}/bilan`} className={chip}>
          {labels.projects.report}
        </Link>
        {!archived && (
          <button
            type="button"
            className={chip}
            onClick={async () => {
              await archiveProject(project.id)
              toast(labels.projects.projectArchived)
            }}
          >
            {labels.projects.archiveProject}
          </button>
        )}
        <button type="button" className={ui.chipDanger} onClick={() => setConfirmDelete(true)}>
          {labels.projects.delete}
        </button>
      </div>

      {!archived && week && (
        <div className={`${ui.card} mb-3.5`}>
          <GoalRow
            goal={week.goal}
            real={week.real}
            name={project.name}
            onEdit={() => setEditingGoal(true)}
          />
        </div>
      )}
      {editingGoal && week && (
        <GoalSheet
          name={project.name}
          weekTitle={periodTitle(slidingPeriod('week', ws))}
          recurring={week.goal.recurring}
          override={week.goal.override}
          explanation={goalExplanation(week.goal, week.real)}
          onClose={() => setEditingGoal(false)}
          onSave={async (recurring, override) => {
            setEditingGoal(false)
            await saveGoalSheet(project.id, ws, week.goal, recurring, override)
          }}
        />
      )}

      {archived && (
        <div className={`${ui.card} mb-3.5`}>
          <p className={`${ui.fact} mb-2`}>{labels.projects.archivedBanner}</p>
          <button
            type="button"
            className={`${ui.secondary} w-full`}
            onClick={async () => {
              await reactivateProject(project.id)
              toast(labels.projects.projectReactivated)
            }}
          >
            {labels.projects.reactivateProject}
          </button>
        </div>
      )}

      {active?.length === 0 && (
        <>
          <p className={`${ui.fact} mb-3`}>{labels.projects.noSection}</p>
          <Link
            to={`/projets/${project.id}/modifier`}
            className={`${ui.secondary} block text-center`}
          >
            {labels.editor.fillProject}
          </Link>
        </>
      )}
      {active?.map((data) => (
        <SectionCard
          key={data.section.id}
          data={data}
          footer={<ArchivedTasks tasks={data.archivedTasks} />}
        />
      ))}

      {/* Lot 14 : sections archivées, en bas, réactivables. */}
      {archivedSections.length > 0 && (
        <section aria-label={labels.projects.archivedSections}>
          <p className={ui.label}>{labels.projects.archivedSections}</p>
          {archivedSections.map(({ section, activeTasks, archivedTasks }) => (
            <div
              key={section.id}
              className={`${ui.card} flex items-center justify-between gap-2.5 text-muted`}
            >
              <div className="min-w-0">
                <strong>{section.name}</strong>
                <div className={ui.crumb}>
                  {labels.projects.archivedSectionTasks(activeTasks.length + archivedTasks.length)}
                </div>
              </div>
              <button
                type="button"
                className="min-h-11 shrink-0 rounded-lg px-2 text-xs font-semibold text-felt"
                aria-label={labels.projects.reactivateSection(section.name)}
                onClick={async () => {
                  await reactivateSection(section.id)
                  toast(labels.projects.sectionReactivated)
                }}
              >
                {labels.projects.reactivate}
              </button>
            </div>
          ))}
        </section>
      )}

      <Sheet
        open={confirmDelete}
        title={labels.projects.deleteTitle(project.name)}
        onClose={() => setConfirmDelete(false)}
        confirmLabel={labels.projects.delete}
        onConfirm={async () => {
          await deleteProject(project.id)
          navigate('/projets', { replace: true })
          toast(labels.projects.deleted)
        }}
      >
        <p className={`${ui.fact} text-[15px]`}>{labels.projects.deleteText}</p>
      </Sheet>
    </Screen>
  )
}
