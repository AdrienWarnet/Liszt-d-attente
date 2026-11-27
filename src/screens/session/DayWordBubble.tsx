import { useEffect, useState, useSyncExternalStore } from 'react'
import { CloseIcon } from '../../components/icons'
import type { DayWord } from '../../data/dayWord'
import {
  closeDayWord,
  dayWordFor,
  getOpening,
  isDayWordClosed,
  subscribeOpenings,
} from '../../data/dayWordStore'
import { labels } from '../../labels'

/**
 * Lot 15 : « Mot du jour » en haut de l'accueil, un message par ouverture de l'app.
 * ♪ pour l'app, ♥ (monochrome, même rendu) pour un mot d'Adrien. ✕ jusqu'à la prochaine ouverture.
 */
export function DayWordBubble() {
  const opening = useSyncExternalStore(subscribeOpenings, getOpening)
  const [shown, setShown] = useState<{ openingId: number; word: DayWord } | null>(null)
  const [closedId, setClosedId] = useState<number | null>(null)

  useEffect(() => {
    if (opening.id === 0) return
    let live = true
    void dayWordFor(opening).then((word) => live && setShown({ openingId: opening.id, word }))
    return () => {
      live = false
    }
  }, [opening])

  if (!shown || shown.openingId !== opening.id) return null
  if (closedId === opening.id || isDayWordClosed(opening.id)) return null
  const { word } = shown

  return (
    <div
      className="mb-4 flex items-start gap-2 rounded-2xl rounded-tl-sm bg-felt-soft px-3.5 py-3 text-[15px] text-ink"
      data-testid="day-word"
    >
      <span aria-hidden="true" className="text-lg leading-none">
        {word.fromAdrien ? '♥︎' : '♪'}
      </span>
      <p className="flex-1 leading-snug">
        {word.fromAdrien && <span className="sr-only">{labels.dayWord.fromAdrien} : </span>}
        {word.text}
      </p>
      <button
        type="button"
        aria-label={labels.dayWord.close}
        className="-my-2 -mr-2 flex size-11 shrink-0 items-center justify-center text-muted"
        onClick={() => {
          closeDayWord(opening.id)
          setClosedId(opening.id)
        }}
      >
        <CloseIcon />
      </button>
    </div>
  )
}
