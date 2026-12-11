import { useState } from 'react'
import { Sheet } from '../../components/Sheet'
import { projectBg, ui } from '../../components/ui'
import { PROJECT_COLORS, type ProjectColor } from '../../data/colors'
import { labels } from '../../labels'

const t = labels.colors

/**
 * Lot 26 : couleur d'un projet. Un seul champ (pastille + nom, choisie automatiquement) ;
 * « Changer » ouvre une feuille avec les 12 couleurs, celles déjà prises sont signalées.
 */
export function ColorPicker({
  value,
  usage,
  onChange,
}: {
  value: ProjectColor
  usage: Map<ProjectColor, number> | undefined
  onChange: (color: ProjectColor) => void
}) {
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState<ProjectColor>(value)

  return (
    <>
      <p id="project-color" className={ui.label}>
        {t.label}
      </p>
      <button
        type="button"
        aria-labelledby="project-color project-color-value"
        className={`${ui.input} flex min-h-11 items-center gap-2.5 text-left`}
        onClick={() => {
          setPicked(value)
          setOpen(true)
        }}
      >
        <i className={`size-5 shrink-0 rounded-full ${projectBg[value]}`} aria-hidden="true" />
        <span id="project-color-value" className="flex-1 first-letter:uppercase">
          {t.names[value]}
        </span>
        <span className="text-sm font-semibold text-felt">{t.change}</span>
      </button>

      <Sheet
        open={open}
        title={t.sheetTitle}
        onClose={() => setOpen(false)}
        confirmLabel={t.choose}
        onConfirm={() => {
          onChange(picked)
          setOpen(false)
        }}
      >
        <div
          role="radiogroup"
          aria-label={t.sheetTitle}
          className="grid grid-cols-4 gap-x-1 gap-y-3"
        >
          {PROJECT_COLORS.map((c) => {
            const used = usage?.get(c) ?? 0
            const on = c === picked
            return (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={t.option(t.names[c], used)}
                className="flex min-h-11 flex-col items-center gap-1 rounded-xl py-1"
                onClick={() => setPicked(c)}
              >
                <i
                  className={`block size-9 rounded-full ${projectBg[c]} ${
                    on ? 'ring-2 ring-ink ring-offset-2 ring-offset-screen' : ''
                  }`}
                  aria-hidden="true"
                />
                <span
                  className={`text-xs leading-tight ${on ? 'font-bold text-ink' : 'text-muted'}`}
                  aria-hidden="true"
                >
                  {t.names[c]}
                </span>
                {used > 0 && (
                  <span className="text-[11px] leading-none text-muted" aria-hidden="true">
                    {t.taken}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </Sheet>
    </>
  )
}
