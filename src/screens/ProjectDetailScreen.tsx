import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Screen } from '../components/Screen'
import { Sheet } from '../components/Sheet'
import { useToast } from '../components/Toast'
import { ui } from '../components/ui'
import { formatDayMonth } from '../data/dates'
import { useProject, useSectionsWithTasks } from '../data/hooks'
import {
  archiveProject,
  deleteProject,
  isArchived,
  reactivateProject,
  reactivateSection,
} from '../data/projects'
import type { Project } from '../data/types'
import { labels } from '../labels'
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
  return (
    <Screen title={project.name} subtitle={projectSubtitle(project)} back="/projets">
      <div className="mt-1 mb-3.5 flex flex-wrap gap-2">
        <Link to={`/projets/${project.id}/modifier`} className={chip}>
          {labels.projects.edit}
        </Link>
        <Link to={`/projets/${project.id}/planning`} className={chip}>
          {labels.projects.planning}
        </Link>
        <Link to={`/projets/${project.id}/bilan`} className={chip}>
          {labels.projects.report}
        </Link>
      </div>

      {archived && (
        <div className={`${ui.card} mb-3.5`}>
          <p className={`${ui.fact} mb-2`}>{labels.projects.archivedBanner}</p>
          <button
            type="button"
            className={`${ui.ghost} w-full`}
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

      {/* Actions rares en bas de page, loin du pouce : archiver, supprimer. */}
      <div className="mt-6 flex flex-wrap gap-2">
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
