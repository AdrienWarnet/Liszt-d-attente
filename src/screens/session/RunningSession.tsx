import { useState } from 'react'
import { DurationField } from '../../components/DurationInput'
import { CloseIcon, PauseIcon, PlayIcon } from '../../components/icons'
import { ProjectGroupHeader } from '../../components/ProjectGroupHeader'
import { Sheet } from '../../components/Sheet'
import { useToast } from '../../components/Toast'
import { ui } from '../../components/ui'
import { useNow } from '../../components/useNow'
import { formatTimeOfDay } from '../../data/dates'
import {
  durationFromDigits,
  durationToDigits,
  formatClock,
  formatDuration,
} from '../../data/durations'
import { useSessionView } from '../../data/hooks'
import {
  endSession,
  pauseTask,
  plannedRemaining,
  removeTaskFromSession,
  setRunningTaskDuration,
  startTask,
  type SessionTaskLine,
} from '../../data/sessions'
import type { Session } from '../../data/types'
import { labels } from '../../labels'

/**
 * « prévu 1:00 · reste 0:15 », ou « prévu 1:00 · 0:05 au-dessus du prévu » (constat). Lot 31 :
 * le temps fait plus tôt dans la journée compte (« prévu 1:00 · 0:30 fait avant · reste 0:30 »).
 */
function plannedLine(line: SessionTaskLine) {
  const rest = plannedRemaining(line)!
  const planned = labels.session.planned(formatDuration(line.plannedSec))
  const before =
    line.beforeSec !== null && labels.session.doneBefore(formatDuration(line.beforeSec))
  const tail =
    rest >= 0
      ? labels.session.remaining(formatDuration(rest))
      : labels.session.overPlanned(formatDuration(-rest))
  return [planned, before, tail].filter(Boolean).join(' · ')
}

interface Props {
  session: Session
  onAddTasks: () => void
}

/** Lot 17 : feuille « Corriger » d'un chrono pendant la session (saisie micro-ondes). */
function CorrectSheet({
  session,
  line,
  onClose,
}: {
  session: Session
  line: SessionTaskLine
  onClose: () => void
}) {
  const [digits, setDigits] = useState(() => durationToDigits(line.durationSec))
  const toast = useToast()
  const value = durationFromDigits(digits)
  const save = async () => {
    if (value === null) return
    await setRunningTaskDuration(session.id, line.task.id, value)
    onClose()
    toast(labels.session.corrected)
  }
  return (
    <Sheet
      open
      title={labels.session.correctTitle(line.task.label)}
      onClose={onClose}
      confirmLabel={labels.common.save}
      confirmDisabled={value === null}
      onConfirm={save}
    >
      <p className={`${ui.fact} mb-3 text-[15px]`}>
        {labels.session.correctHint}
        {line.running && ` ${labels.session.correctRunningHint}`}
      </p>
      <label htmlFor="correct-duration" className={ui.label}>
        {labels.session.correctDuration}
      </label>
      <DurationField
        id="correct-duration"
        className={`${ui.input} tabular-nums`}
        label={labels.session.correctDuration}
        digits={digits}
        onChange={setDigits}
        onDone={save}
      />
    </Sheet>
  )
}

/**
 * Session en cours (proto `V.session`) : un chrono par tâche, un seul à la fois.
 * Le rafraîchissement chaque seconde ne sert qu'à l'affichage : les durées sont
 * recalculées depuis les horodatages en base.
 */
export function RunningSession({ session, onAddTasks }: Props) {
  const now = useNow(1000)
  const view = useSessionView(session.id, now)
  const [ending, setEnding] = useState(false)
  const [correcting, setCorrecting] = useState<string | null>(null)
  const toast = useToast()
  if (!view) return null

  return (
    <>
      <div className="flex items-baseline justify-between border-b border-line pt-1 pb-3.5">
        <div>
          <small className="text-muted">
            {labels.session.startedAt(formatTimeOfDay(session.startedAt))}
          </small>
          <strong
            className="block text-[30px] font-semibold tracking-[-0.5px] tabular-nums"
            aria-label={labels.session.total}
          >
            {formatClock(view.totalSec)}
          </strong>
        </div>
        <small className="text-muted">{labels.session.taskCount(view.taskCount)}</small>
      </div>

      {view.taskCount === 0 && (
        <p className="py-10 text-center text-muted">{labels.session.empty}</p>
      )}
      {view.groups.map((group) => (
        <div key={group.project.id}>
          <ProjectGroupHeader project={group.project} color={group.color} />
          {group.items.map((line) => {
            const { task, section, durationSec, running } = line
            return (
              <div
                key={task.id}
                data-running={running || undefined}
                className="relative flex items-center gap-3 border-b border-line py-3.5"
              >
                {running && (
                  <span
                    className="absolute inset-y-3 -left-5 w-[3px] rounded-r-[3px] bg-felt"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className={ui.crumb}>{section.name}</div>
                  <div className="mt-0.5 font-semibold">{task.label}</div>
                  {line.plannedSec !== null && (
                    <div className="text-xs text-muted tabular-nums" data-testid="planned-line">
                      {plannedLine(line)}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  aria-label={labels.session.correctLabel(task.label)}
                  onClick={() => setCorrecting(task.id)}
                  className={`min-h-11 rounded-lg px-1 font-semibold tabular-nums underline decoration-line decoration-dotted underline-offset-4 ${running ? 'text-felt' : 'text-muted'}`}
                >
                  {formatClock(durationSec)}
                </button>
                <button
                  type="button"
                  aria-label={
                    running ? labels.session.pause(task.label) : labels.session.play(task.label)
                  }
                  onClick={() => (running ? pauseTask() : startTask(session.id, task.id))}
                  className={`grid size-14 shrink-0 place-items-center rounded-full border-[1.5px] ${
                    running ? 'border-felt bg-felt text-screen' : 'border-line'
                  }`}
                >
                  {running ? <PauseIcon /> : <PlayIcon />}
                </button>
                {!line.hasTime && (
                  <button
                    type="button"
                    className={ui.iconButton}
                    aria-label={labels.session.removeTask(task.label)}
                    onClick={() => removeTaskFromSession(session.id, task.id)}
                  >
                    <CloseIcon />
                  </button>
                )}
              </div>
            )
          })}
        </div>
      ))}

      <button type="button" className={`${ui.secondary} mt-3.5`} onClick={onAddTasks}>
        {labels.session.addTasks}
      </button>
      <button type="button" className={`${ui.primary} mt-3`} onClick={() => setEnding(true)}>
        {labels.session.end}
      </button>

      {(() => {
        const line = view.groups.flatMap((g) => g.items).find((l) => l.task.id === correcting)
        return line ? (
          <CorrectSheet session={session} line={line} onClose={() => setCorrecting(null)} />
        ) : null
      })()}

      <Sheet
        open={ending}
        title={labels.session.endTitle}
        onClose={() => setEnding(false)}
        confirmLabel={labels.session.endConfirm}
        onConfirm={async () => {
          await endSession(session.id)
          setEnding(false)
          toast(labels.session.saved)
        }}
      >
        <p className={`${ui.fact} text-[15px]`}>
          {labels.session.endText(formatDuration(view.totalSec))}
        </p>
      </Sheet>
    </>
  )
}
