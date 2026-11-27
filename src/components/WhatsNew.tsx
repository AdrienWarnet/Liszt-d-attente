import { useState } from 'react'
import { createPortal } from 'react-dom'
import { labels } from '../labels'
import { hasSeenWhatsNew, markWhatsNewSeen, WHATS_NEW_VIDEO } from '../whatsNew'
import { CloseIcon } from './icons'
import { Sheet } from './Sheet'
import { useToast } from './Toast'

/** Lecteur plein écran de la vidéo des nouveautés (lot 19). */
export function WhatsNewVideo({ onClose }: { onClose: () => void }) {
  return createPortal(
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-ebony"
      role="dialog"
      aria-modal="true"
      aria-label={labels.whatsNew.video}
    >
      <video
        src={WHATS_NEW_VIDEO}
        className="max-h-full max-w-full"
        controls
        autoPlay
        playsInline
        onEnded={onClose}
      />
      <button
        type="button"
        aria-label={labels.whatsNew.close}
        onClick={onClose}
        className="absolute top-[calc(env(safe-area-inset-top)+12px)] right-3 grid size-11 place-items-center rounded-full bg-screen text-ink"
      >
        <CloseIcon />
      </button>
    </div>,
    document.body,
  )
}

/**
 * Proposition à la première ouverture après la mise à jour : « Voir la vidéo » ou
 * « Plus tard » (message : elle reste dans Plus › Nouveautés). Ne revient plus ensuite.
 */
export function WhatsNewPrompt() {
  const [asking, setAsking] = useState(() => !hasSeenWhatsNew())
  const [playing, setPlaying] = useState(false)
  const toast = useToast()
  const answer = (watch: boolean) => {
    markWhatsNewSeen()
    setAsking(false)
    if (watch) setPlaying(true)
    else toast(labels.whatsNew.laterToast)
  }
  return (
    <>
      <Sheet
        open={asking}
        title={labels.whatsNew.title}
        onClose={() => answer(false)}
        cancelLabel={labels.whatsNew.later}
        confirmLabel={labels.whatsNew.watch}
        onConfirm={() => answer(true)}
      >
        <p className="text-[15px] text-muted">{labels.whatsNew.text}</p>
      </Sheet>
      {playing && <WhatsNewVideo onClose={() => setPlaying(false)} />}
    </>
  )
}
