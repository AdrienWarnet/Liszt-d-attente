import { projectBg, ui } from '../../components/ui'
import { PROJECT_COLORS, type ProjectColor } from '../../data/colors'
import { labels } from '../../labels'

/**
 * Lot 26 : choix de la couleur d'un projet (12 pastilles). Le petit chiffre = nombre
 * d'autres projets en cours qui ont déjà cette couleur.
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
  return (
    <>
      <p id="project-color" className={ui.label}>
        {labels.colors.label}
      </p>
      <div
        role="radiogroup"
        aria-labelledby="project-color"
        className="grid grid-cols-6 justify-items-center gap-y-2"
      >
        {PROJECT_COLORS.map((c) => {
          const used = usage?.get(c) ?? 0
          const on = c === value
          return (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={labels.colors.option(labels.colors.names[c], used)}
              className={`relative grid size-11 place-items-center rounded-full ${
                on ? 'ring-2 ring-ink ring-offset-2 ring-offset-screen' : ''
              }`}
              onClick={() => onChange(c)}
            >
              <i className={`block size-[30px] rounded-full ${projectBg[c]}`} aria-hidden="true" />
              {used > 0 && (
                <b
                  className="absolute -top-0.5 -right-0.5 min-w-[18px] rounded-full border border-line bg-screen px-1 text-[11px] leading-4 font-semibold text-muted tabular-nums"
                  aria-hidden="true"
                >
                  {used}
                </b>
              )}
            </button>
          )
        })}
      </div>
      <p className={ui.fact}>{labels.colors.hint}</p>
    </>
  )
}
