import { useEffect, useState } from 'react'
import { useToast } from '../../components/Toast'
import type { YearRecap } from '../../data/yearRecap'
import { labels } from '../../labels'
import { getThemeChoice } from '../../theme'
import { drawYearCard } from './drawYearCard'

const L = labels.yearRecap.card

/** Thème de l'app au moment d'ouvrir la fiche (Automatique = celui du téléphone). */
function appIsDark() {
  const choice = getThemeChoice()
  if (choice !== 'auto') return choice === 'dark'
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false
}

const button = 'relative z-20 min-h-11 rounded-full px-5 text-[15px] font-semibold outline-offset-2'

/** Fiche récap (dernier écran de la story) : version claire ou sombre, enregistrable en image. */
export function YearCard({ recap }: { recap: YearRecap }) {
  const [dark, setDark] = useState(appIsDark)
  const [image, setImage] = useState<string | null>(null)
  const toast = useToast()

  useEffect(() => {
    let live = true
    void drawYearCard(recap, dark).then((url) => live && setImage(url))
    return () => {
      live = false
    }
  }, [recap, dark])

  const save = () => {
    if (!image) return
    const link = document.createElement('a')
    link.href = image
    link.download = L.fileName(recap.year)
    link.click()
    toast(L.saved)
  }

  return (
    <>
      <h2 className="font-serif text-[2rem] leading-tight">{L.title}</h2>
      {image && (
        <img
          src={image}
          alt={L.alt(recap.year)}
          className="mx-auto w-full max-w-[300px] rounded-2xl shadow-xl"
        />
      )}
      <div className="mx-auto flex w-full max-w-[300px] flex-col gap-3">
        <button
          type="button"
          onClick={() => setDark(!dark)}
          className={`${button} border border-story-ivory/70 text-story-ivory`}
        >
          {dark ? L.toLight : L.toDark}
        </button>
        <button
          type="button"
          onClick={save}
          disabled={!image}
          className={`${button} bg-story-ivory text-story-felt disabled:opacity-60`}
        >
          {L.save}
        </button>
      </div>
    </>
  )
}
