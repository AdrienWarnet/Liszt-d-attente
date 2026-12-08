import { DurationInput } from '../components/DurationInput'
import { ChevronIcon } from '../components/icons'
import { Screen } from '../components/Screen'
import { useToast } from '../components/Toast'
import { ui } from '../components/ui'
import { useNow } from '../components/useNow'
import { formatDayShort, formatTimeOfDay } from '../data/dates'
import { formatDuration } from '../data/durations'
import { useHistory } from '../data/hooks'
import { correctSessionTaskDuration, type SessionSummary } from '../data/sessions'
import { labels } from '../labels'

const tag = 'ml-1.5 rounded-full px-[7px] py-0.5 text-[11px] font-bold'

/** « mar. 8 · 7:40 » : le jour en gras, l'heure de début discrète (la durée seule reste en gras). */
function When({ day, startedAt }: { day: string; startedAt: number }) {
  return (
    <span data-slot="when">
      <span className="font-semibold">{formatDayShort(day)}</span>
      <span className="text-muted tabular-nums"> · {formatTimeOfDay(startedAt)}</span>
    </span>
  )
}

function SessionCard({ summary }: { summary: SessionSummary }) {
  const toast = useToast()
  const { session } = summary
  return (
    <details className={`group ${ui.card}`}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3">
        <When day={session.day} startedAt={session.startedAt} />
        <span className="flex items-center gap-1.5">
          <span className="font-bold tabular-nums">{formatDuration(summary.totalSec)}</span>
          {/* Chevron : montre que la session se déplie (correction des durées). */}
          <span className="text-muted transition-transform group-open:rotate-90">
            <ChevronIcon />
          </span>
        </span>
      </summary>
      {summary.tasks.map(({ task, section, project, durationSec, corrected }) => (
        <div
          key={task.id}
          className="flex items-center gap-2.5 border-t border-line py-2.5 text-sm"
        >
          <div className="min-w-0 flex-1">
            {task.label}
            {corrected && <span className="text-muted"> {labels.history.corrected}</span>}
            <div className={ui.crumb}>{labels.history.path(project.name, section.name)}</div>
          </div>
          <DurationInput
            value={durationSec}
            label={labels.history.correctLabel(task.label)}
            onCommit={async (v) => {
              if (v === null) return // vider ne corrige rien
              await correctSessionTaskDuration(session.id, task.id, v)
              toast(labels.history.correctedToast)
            }}
          />
          {corrected && (
            <button
              type="button"
              className={ui.iconButton}
              aria-label={labels.history.undoCorrection(task.label)}
              onClick={() => correctSessionTaskDuration(session.id, task.id, null)}
            >
              ↺
            </button>
          )}
        </div>
      ))}
      <p className={ui.fact}>{labels.history.correctHint}</p>
    </details>
  )
}

/** Historique des sessions et des ajouts manuels (proto `V.historique`). */
export function HistoryScreen() {
  const now = useNow(30_000)
  const history = useHistory(now)

  return (
    <Screen title={labels.history.title} subtitle={labels.history.subtitle} back="/">
      {history && !history.current && history.items.length === 0 && (
        <p className={ui.fact}>{labels.history.empty}</p>
      )}
      {history?.current && (
        <div className={ui.card}>
          <div className="flex min-h-11 items-center">
            <When day={history.current.session.day} startedAt={history.current.session.startedAt} />
            <span className={`${tag} bg-felt-soft text-felt`}>{labels.history.inProgress}</span>
          </div>
        </div>
      )}
      {history?.items.map((item) =>
        item.kind === 'session' ? (
          <SessionCard key={item.summary.session.id} summary={item.summary} />
        ) : (
          <div key={item.entry.id} className={ui.card}>
            <div className="flex min-h-11 items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="font-semibold">{formatDayShort(item.day)}</span>
                <span className={`${tag} border border-line text-muted`}>
                  {labels.history.manualTag}
                </span>
                <div className={`${ui.crumb} mt-0.5`}>{item.context.task.label}</div>
              </div>
              {/* Aligné sur la durée des sessions (place du chevron réservée). */}
              <span className="mr-[26px] font-bold tabular-nums">
                {formatDuration(item.entry.durationSec)}
              </span>
            </div>
          </div>
        ),
      )}
    </Screen>
  )
}
