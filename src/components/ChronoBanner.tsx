import { Link } from 'react-router'
import { formatClock } from '../data/durations'
import { useBannerState } from '../data/hooks'
import { pauseTask, startTask } from '../data/sessions'
import { labels } from '../labels'
import { PauseIcon, PlayIcon } from './icons'
import { useNow } from './useNow'

/**
 * Bandeau du chrono (proto `#band`) sous le titre de chaque écran, sauf l'onglet
 * Session. Masqué sans session en cours. Toucher le libellé ouvre l'onglet Session.
 */
export function ChronoBanner() {
  const now = useNow(1000)
  const state = useBannerState(now)

  return (
    <div data-slot="chrono-banner" className="shrink-0 empty:hidden">
      {state && (
        <div className="mx-5 mb-2.5 flex items-center gap-2.5 rounded-[14px] bg-felt py-1 pr-1 pl-3.5 text-sm text-screen">
          {/* Lien et bouton côte à côte (jamais un bouton dans un bouton). */}
          <Link
            to="/"
            aria-label={labels.banner.open}
            className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5"
          >
            {state.running && (
              <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-screen" />
            )}
            <span className="min-w-0 flex-1 truncate">
              {state.running ? state.running.label : labels.banner.paused}
            </span>
            {state.running && (
              <b className="text-[15px] tabular-nums">{formatClock(state.running.durationSec)}</b>
            )}
          </Link>
          {(state.running || state.resumeTaskId) && (
            <button
              type="button"
              aria-label={state.running ? labels.banner.pause : labels.banner.resume}
              onClick={() => {
                if (state.running) pauseTask()
                else startTask(state.sessionId, state.resumeTaskId!)
              }}
              className="grid size-11 shrink-0 place-items-center rounded-full bg-screen text-felt"
            >
              {state.running ? <PauseIcon /> : <PlayIcon />}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
