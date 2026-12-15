import { useState } from 'react'
import { Link } from 'react-router'
import { Bar } from '../components/Bar'
import { CheckIcon } from '../components/icons'
import { ProjectGroupHeader } from '../components/ProjectGroupHeader'
import { Screen } from '../components/Screen'
import { ui } from '../components/ui'
import { useNow } from '../components/useNow'
import { formatDayLabel, today } from '../data/dates'
import { formatDuration } from '../data/durations'
import { useCurrentSession, useDayOverview, useDayTasks } from '../data/hooks'
import { startSession } from '../data/sessions'
import type { Timestamp } from '../data/types'
import { isPlannedTaskDone } from '../data/week'
import { labels } from '../labels'
import { AddTasksSheet } from './session/AddTasksSheet'
import { DaySessions } from './day/DaySessions'
import { DayWordBubble } from './session/DayWordBubble'
import { YearRecapBubble } from './session/YearRecapBubble'
import { RunningSession } from './session/RunningSession'

const TODAY_LINE = 'today-line'

/**
 * Lot 13 : « Fait aujourd'hui » dans le bouton de démarrage : réel du jour face au budget,
 * barre qui montre aussi le dépassement (bonne nouvelle, lot 11). Sans budget : le réel seul.
 */
function DoneToday({ now }: { now: Timestamp }) {
  const overview = useDayOverview(today(), now)
  if (!overview) return null
  const { real, budget } = overview
  return (
    <span id={TODAY_LINE} className="mt-4 w-[72%] font-sans text-[13px]">
      <span className="flex justify-between tabular-nums" aria-hidden="true">
        <span className="opacity-90">{labels.session.doneToday}</span>
        <span>
          <b>{formatDuration(real)}</b>
          {budget !== null && <span className="opacity-90"> / {formatDuration(budget)}</span>}
        </span>
      </span>
      <span className="sr-only">
        {labels.session.doneTodaySpoken(
          formatDuration(real),
          budget === null ? null : formatDuration(budget),
        )}
      </span>
      {budget !== null && (
        <span className="mt-1.5 block">
          <Bar value={real} reference={budget} beyondIsGood tone="onFelt" />
        </span>
      )}
    </span>
  )
}

/** Sans session en cours : démarrer, avancement du prévu aujourd'hui, liens (proto `V.session`). */
function IdleSession({ onStarted }: { onStarted: (sessionId: string) => void }) {
  const now = useNow(30_000)
  const plan = useDayTasks(today(), now)?.planned
  return (
    <>
      <button
        type="button"
        aria-label={labels.session.start}
        aria-describedby={TODAY_LINE}
        className="my-1.5 flex aspect-[2.2] w-full flex-col items-center justify-center gap-1 rounded-[22px] bg-felt font-serif text-[30px] text-screen"
        onClick={async () => onStarted((await startSession()).id)}
      >
        {labels.session.start}
        <DoneToday now={now} />
      </button>

      <p className={ui.label}>{labels.session.plannedToday}</p>
      {plan?.length === 0 && (
        <>
          <p className={ui.fact}>{labels.session.noPlannedToday}</p>
          <Link
            to={`/semaine/jour/${today()}`}
            className={`${ui.chip} mt-2 inline-flex items-center`}
          >
            {labels.session.planMyDay}
          </Link>
        </>
      )}
      {plan?.map((group) => (
        <div key={group.project.id}>
          <ProjectGroupHeader project={group.project} color={group.color} />
          {group.items.map(({ task, section, plannedSec, realSec }, i) => {
            const done = isPlannedTaskDone(plannedSec, realSec)
            return (
              <div
                key={task.id}
                className={`py-2.5 text-sm ${i ? 'border-t border-line' : ''}`}
                data-testid="planned-today"
              >
                <div className="flex items-center justify-between gap-2.5">
                  <div className="min-w-0 flex-1">
                    <span className={done ? 'text-muted' : undefined}>{task.label}</span>
                    <div className={ui.crumb}>{section.name}</div>
                  </div>
                  <span className="text-right tabular-nums" aria-hidden="true">
                    {done ? (
                      <span className="font-semibold text-felt">
                        <CheckIcon /> {formatDuration(realSec)}
                      </span>
                    ) : (
                      <>
                        <span className="font-semibold">{formatDuration(realSec)}</span>
                        {plannedSec !== null && (
                          <small className="text-xs text-muted">
                            {' '}
                            / {formatDuration(plannedSec)}
                          </small>
                        )}
                      </>
                    )}
                  </span>
                  <span className="sr-only">
                    {labels.session.taskProgress(
                      realSec === null ? null : formatDuration(realSec),
                      plannedSec === null ? null : formatDuration(plannedSec),
                      done,
                    )}
                  </span>
                </div>
                {plannedSec !== null && (
                  <div className="mt-2">
                    <Bar value={realSec} reference={plannedSec} beyondIsGood />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ))}

      {/* Lot 24 (demande d'Adele) : sessions d'aujourd'hui, repliées, hors session en cours. */}
      <DaySessions day={today()} now={now} hideEmpty />

      <div className="mt-4 flex flex-wrap gap-2">
        <Link to="/ajout-manuel" className={`${ui.chip} inline-flex items-center`}>
          {labels.session.manualAdd}
        </Link>
        <Link to="/sessions" className={`${ui.chip} inline-flex items-center`}>
          {labels.session.history}
        </Link>
      </div>
    </>
  )
}

/** Onglet Session. */
export function SessionScreen() {
  const current = useCurrentSession()
  const [adding, setAdding] = useState<string | null>(null)

  return (
    <Screen title={labels.tabs.session} subtitle={formatDayLabel(today())} hideBanner>
      {current === null && <YearRecapBubble />}
      {current === null && <DayWordBubble />}
      {current === null && <IdleSession onStarted={setAdding} />}
      {current && <RunningSession session={current} onAddTasks={() => setAdding(current.id)} />}
      {adding && <AddTasksSheet sessionId={adding} onClose={() => setAdding(null)} />}
    </Screen>
  )
}
