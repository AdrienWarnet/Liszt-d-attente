import { useState } from 'react'
import { Link } from 'react-router'
import { CloseIcon } from '../../components/icons'
import { useNow } from '../../components/useNow'
import { toDay } from '../../data/dates'
import { bubbleYear, closeYearRecapBubble, readYearRecapState } from '../../data/yearRecapAccess'
import { labels } from '../../labels'

/**
 * Lot 35 : « Ton année au piano est prête ♪ » en haut de Session, chaque jour tant que la story
 * n'a pas été vue jusqu'à la fiche ; ✕ la ferme pour la journée.
 */
export function YearRecapBubble() {
  const now = useNow(60_000)
  const day = toDay(now)
  const [closed, setClosed] = useState<string | null>(null)
  const year = bubbleYear(now, readYearRecapState())
  if (year === null || closed === day) return null
  return (
    <div className="mb-4 flex items-center gap-2 rounded-2xl bg-felt pl-3.5 text-[15px] font-semibold text-screen">
      <Link to={`/liszt/${year}`} className="flex min-h-12 flex-1 items-center">
        {labels.yearRecap.bubble}
      </Link>
      <button
        type="button"
        aria-label={labels.yearRecap.closeBubble}
        className="flex size-12 shrink-0 items-center justify-center"
        onClick={() => {
          closeYearRecapBubble(day)
          setClosed(day)
        }}
      >
        <CloseIcon />
      </button>
    </div>
  )
}
