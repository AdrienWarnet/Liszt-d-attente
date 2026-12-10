import { ChevronIcon } from '../../components/icons'
import { ui } from '../../components/ui'
import { formatTimeOfDay } from '../../data/dates'
import { formatDuration } from '../../data/durations'
import { useDaySessions } from '../../data/hooks'
import type { Day, Timestamp } from '../../data/types'
import { labels } from '../../labels'

const tag = 'ml-1.5 rounded-full bg-felt-soft px-[7px] py-0.5 text-[11px] font-bold text-felt'

/**
 * Lot 12 : sessions du jour, dans l'ordre de la journée, avec le temps de chaque tâche.
 * Lot 22 : chaque session est repliée (heures, nombre de tâches, total) ; on la touche pour
 * voir ses tâches.
 */
export function DaySessions({
  day,
  now,
  hideEmpty = false,
}: {
  day: Day
  now: Timestamp
  /** Lot 24 : sur l'écran Session, rien n'est affiché tant qu'il n'y a pas de session. */
  hideEmpty?: boolean
}) {
  const sessions = useDaySessions(day, now)
  if (!sessions || (hideEmpty && sessions.length === 0)) return null

  return (
    <section aria-label={labels.day.sessions}>
      <p className={ui.label}>{labels.day.sessions}</p>
      {sessions.length === 0 && <p className={ui.fact}>{labels.day.noSessions}</p>}
      {sessions.map(({ session, totalSec, tasks }) => (
        <details key={session.id} className={`${ui.card} group`} data-testid="day-session">
          <summary className="-my-1 flex min-h-11 cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
            <strong className="flex-1 tabular-nums">
              {session.endedAt === null ? (
                <>
                  {formatTimeOfDay(session.startedAt)}
                  <span className={tag}>{labels.history.inProgress}</span>
                </>
              ) : (
                labels.day.sessionTime(
                  formatTimeOfDay(session.startedAt),
                  formatTimeOfDay(session.endedAt),
                )
              )}
            </strong>
            <span className="text-xs text-muted">{labels.session.taskCount(tasks.length)}</span>
            <span className="font-semibold tabular-nums">{formatDuration(totalSec)}</span>
            <span className="-mr-1 text-muted transition-transform group-open:rotate-90 motion-reduce:transition-none">
              <ChevronIcon />
            </span>
          </summary>
          <div className="mt-2">
            {tasks.map(({ task, section, project, durationSec }) => (
              <div
                key={task.id}
                className="flex items-center justify-between gap-2.5 border-t border-line py-2 text-sm"
              >
                <div className="min-w-0">
                  {task.label}
                  <div className={ui.crumb}>{labels.history.path(project.name, section.name)}</div>
                </div>
                <span className="text-muted tabular-nums">{formatDuration(durationSec)}</span>
              </div>
            ))}
          </div>
        </details>
      ))}
    </section>
  )
}
