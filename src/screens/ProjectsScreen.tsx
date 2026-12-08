import { Link } from 'react-router'
import { Screen } from '../components/Screen'
import { projectBg, ui } from '../components/ui'
import { formatDayMonth } from '../data/dates'
import { useProjects } from '../data/hooks'
import type { Project } from '../data/types'
import { labels } from '../labels'

function projectLine(project: Project, activeTaskCount: number) {
  return [
    project.startDate && labels.projects.since(formatDayMonth(project.startDate)),
    project.endDate && labels.projects.until(formatDayMonth(project.endDate)),
    labels.projects.activeTasks(activeTaskCount),
  ]
    .filter(Boolean)
    .join(' · ')
}

/** Onglet Projets (proto `V.projets`). */
export function ProjectsScreen() {
  const all = useProjects()
  const projects = all?.filter((p) => !p.archived)
  const archived = all?.filter((p) => p.archived) ?? []

  return (
    <Screen title={labels.tabs.projects}>
      {all?.length === 0 && <p className={`${ui.fact} mb-4`}>{labels.projects.empty}</p>}

      {projects?.map(({ project, color, activeTaskCount }) => (
        <Link key={project.id} to={`/projets/${project.id}`} className={ui.cardLink}>
          <strong className="flex items-center gap-2 text-[17px]">
            <i
              className={`size-2.5 shrink-0 rounded-[3px] ${projectBg[color]}`}
              aria-hidden="true"
            />
            {project.name}
          </strong>
          <span className={ui.crumb}>{projectLine(project, activeTaskCount)}</span>
        </Link>
      ))}

      <Link to="/projets/nouveau" className={`${ui.secondary} block text-center`}>
        {labels.projects.newProject}
      </Link>
      <Link to="/revue" className={`${ui.link} mt-2 block`}>
        {labels.projects.reviewLink}
      </Link>

      {/* Lot 14 : projets archivés, en bas, réactivables depuis leur détail. */}
      {archived.length > 0 && (
        <section aria-label={labels.projects.archiveHeading}>
          <p className={ui.label}>{labels.projects.archiveHeading}</p>
          {archived.map(({ project, color, activeTaskCount }) => (
            <Link
              key={project.id}
              to={`/projets/${project.id}`}
              className={`${ui.cardLink} text-muted opacity-70`}
            >
              <strong className="flex items-center gap-2 text-[15px]">
                <i
                  className={`size-2.5 shrink-0 rounded-[3px] ${projectBg[color]}`}
                  aria-hidden="true"
                />
                {project.name}
              </strong>
              <span className={ui.crumb}>{projectLine(project, activeTaskCount)}</span>
            </Link>
          ))}
        </section>
      )}
    </Screen>
  )
}
