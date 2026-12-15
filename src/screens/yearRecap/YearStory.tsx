import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CloseIcon } from '../../components/icons'
import { formatDayMonth } from '../../data/dates'
import { formatDuration } from '../../data/durations'
import { useYearRecap } from '../../data/hooks'
import type { YearRecap } from '../../data/yearRecap'
import { labels } from '../../labels'
import { markYearRecapSeen } from '../../data/yearRecapAccess'
import { YearCard } from './YearCard'
import { FIRST_YEAR, storySlides, type SlideKind } from './slides'

const L = labels.yearRecap
const count = (n: number) => new Intl.NumberFormat('fr-FR').format(n)

/** Fond vif de chaque écran (couleurs de projet assez foncées pour un texte blanc). */
const BACKGROUNDS = ['bg-c9', 'bg-c1', 'bg-c3', 'bg-c6', 'bg-c5', 'bg-c0', 'bg-c2']

/**
 * « Liszt de l'année » : écrans plein écran, toucher à droite pour avancer, à gauche pour revenir.
 * `cardOnly` : seulement la fiche récap (après le 31 janvier).
 */
export function YearStory({
  year,
  cardOnly = false,
  onClose,
}: {
  year: number
  cardOnly?: boolean
  onClose: () => void
}) {
  const [drawValue] = useState(() => Math.random())
  const recap = useYearRecap(year, drawValue)
  const [index, setIndex] = useState(0)
  const slides: SlideKind[] = !recap
    ? []
    : cardOnly
      ? recap.total
        ? ['card']
        : []
      : storySlides(recap)
  const last = slides.length - 1

  const next = () => (index >= last ? onClose() : setIndex(index + 1))
  const previous = () => setIndex(Math.max(0, index - 1))

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowRight') next()
      else if (e.key === 'ArrowLeft') previous()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  const kind = slides[Math.min(index, last)]
  // Arrivée jusqu'à la fiche = story vue : la bulle de Session ne revient plus.
  useEffect(() => {
    if (kind === 'card' && !cardOnly) markYearRecapSeen(year)
  }, [kind, cardOnly, year])
  return createPortal(
    <div
      className={`fixed inset-0 z-30 flex flex-col text-white transition-colors duration-300 ${BACKGROUNDS[index % BACKGROUNDS.length]}`}
      role="dialog"
      aria-modal="true"
      aria-label={L.story}
    >
      <div className="relative z-10 flex items-center gap-3 px-3 pt-[calc(env(safe-area-inset-top)+10px)]">
        <ol className="flex flex-1 gap-1" aria-label={L.step(index + 1, slides.length)}>
          {slides.map((s, i) => (
            <li
              key={s}
              className={`h-1 flex-1 rounded-full ${i <= index ? 'bg-white' : 'bg-white/35'}`}
            />
          ))}
        </ol>
        <button
          type="button"
          aria-label={L.close}
          onClick={onClose}
          className="grid size-11 place-items-center rounded-full"
        >
          <CloseIcon />
        </button>
      </div>
      {recap && kind && (
        <>
          <section className="flex flex-1 flex-col justify-center gap-4 px-7 pb-16">
            <Slide kind={kind} recap={recap} />
          </section>
          {index === 0 && (
            <p className="absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+24px)] text-center text-sm text-white/80">
              {L.tapHint}
            </p>
          )}
          <button
            type="button"
            aria-label={L.previous}
            onClick={previous}
            className="absolute bottom-0 left-0 top-16 w-1/3 outline-none"
          />
          <button
            type="button"
            aria-label={L.next}
            onClick={next}
            className="absolute right-0 bottom-0 top-16 w-2/3 outline-none"
          />
        </>
      )}
    </div>,
    document.body,
  )
}

function Title({ children }: { children: ReactNode }) {
  return <h2 className="font-serif text-[2rem] leading-tight text-balance">{children}</h2>
}

function Big({ children }: { children: ReactNode }) {
  return (
    <p className="text-[4rem] leading-none font-extrabold tracking-tight tabular-nums text-balance">
      {children}
    </p>
  )
}

function Line({ children, strong }: { children: ReactNode; strong?: boolean }) {
  return (
    <p className={`text-xl text-balance ${strong ? 'font-bold' : 'text-white/90'}`}>{children}</p>
  )
}

function Slide({ kind, recap }: { kind: SlideKind; recap: YearRecap }) {
  switch (kind) {
    case 'intro':
      return (
        <>
          <p className="text-lg font-semibold text-white/85">{L.name}</p>
          <p className="font-serif text-[3.25rem] leading-[1.05] text-balance">
            {recap.year === FIRST_YEAR ? L.intro.firstYear(recap.year) : L.intro.year(recap.year)}
          </p>
        </>
      )
    case 'total': {
      const { sec, comparison } = recap.total!
      return (
        <>
          <Title>{L.total.title}</Title>
          <Big>{formatDuration(sec)}</Big>
          <Line strong>{L.total.unit}</Line>
          {comparison && (
            <Line>
              {comparison.piece === 'rachmaninov'
                ? L.total.rachmaninov(count(comparison.count))
                : L.total.bach(count(comparison.count))}
            </Line>
          )}
        </>
      )
    }
    case 'days': {
      const d = recap.days!
      const firstYear = recap.year === FIRST_YEAR
      return (
        <>
          <Title>{firstYear ? L.days.workaholic : L.days.title}</Title>
          <Big>{L.days.count(d.played, d.span)}</Big>
          <Line strong>{L.days.since(formatDayMonth(d.since))}</Line>
          {firstYear ? (
            <>
              <Line>{L.days.pauses(d.span - d.played)}</Line>
              <Line>{L.days.streak(d.longestStreak)}</Line>
            </>
          ) : (
            <Line>{L.days.longestStreak(d.longestStreak)}</Line>
          )}
        </>
      )
    }
    case 'topProjects':
      return (
        <>
          <Title>{L.topProjects.title}</Title>
          <ol className="flex flex-col gap-3">
            {recap.topProjects!.map((p, i) => (
              <li key={p.project.id} className="flex items-baseline gap-3 text-xl">
                <span className="w-6 shrink-0 text-2xl font-extrabold tabular-nums">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate font-bold">{p.project.name}</span>
                <span className="shrink-0 tabular-nums text-white/90">{p.percent} %</span>
              </li>
            ))}
          </ol>
        </>
      )
    case 'topProject': {
      const p = recap.topProject!
      return (
        <>
          <Title>{L.topProject.title}</Title>
          <p className="text-[2.75rem] leading-[1.05] font-extrabold text-balance">
            {p.project.name}
          </p>
          <Line strong>{L.topProject.share(formatDuration(p.sec), p.percent)}</Line>
          {p.sessions > 0 && <Line>{L.topProject.sessions(p.sessions)}</Line>}
        </>
      )
    }
    case 'categories':
      return (
        <>
          <Title>{L.categories.title}</Title>
          <ul className="flex flex-col gap-3">
            {recap.categories!.map((c) => (
              <li key={c.categoryId} className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate text-2xl font-bold">{c.name}</span>
                <span className="text-3xl font-extrabold tabular-nums">{c.percent} %</span>
              </li>
            ))}
          </ul>
        </>
      )
    case 'moments': {
      const m = recap.moments!
      return (
        <>
          <Title>{L.moments.title}</Title>
          <Big>{L.moments.names[m.favorite]}</Big>
          <ul className="flex flex-col gap-1">
            {(['morning', 'afternoon', 'evening'] as const).map((k) => (
              <li
                key={k}
                className={`flex justify-between text-xl tabular-nums ${k === m.favorite ? 'font-bold' : 'text-white/85'}`}
              >
                <span>{L.moments.short[k]}</span>
                <span>{m.percent[k]} %</span>
              </li>
            ))}
          </ul>
          {recap.favoriteWeekday && (
            <Line strong>
              {L.moments.weekday(L.moments.weekdays[recap.favoriteWeekday.weekday])}
            </Line>
          )}
        </>
      )
    }
    case 'records': {
      const r = recap.records!
      return (
        <>
          <Title>{L.records.title}</Title>
          {r.longestSession && (
            <Record
              label={L.records.longestSession}
              sec={r.longestSession.sec}
              day={r.longestSession.day}
            />
          )}
          {/* Même journée que la plus longue session : une seule ligne. */}
          {!(r.longestSession?.day === r.bestDay.day && r.longestSession.sec === r.bestDay.sec) && (
            <Record label={L.records.bestDay} sec={r.bestDay.sec} day={r.bestDay.day} />
          )}
        </>
      )
    }
    case 'goals':
      return (
        <>
          <Title>{L.goals.title}</Title>
          <Big>{recap.goalsReached}</Big>
          <Line strong>{L.goals.count(recap.goalsReached!)}</Line>
        </>
      )
    case 'budget': {
      const b = recap.budget!
      return (
        <>
          <Title>{L.budget.title}</Title>
          <p className="text-[2.75rem] leading-[1.05] font-extrabold text-balance">
            {b.kind === 'aboveTotal'
              ? L.budget.aboveTotal(formatDuration(b.aboveSec))
              : L.budget.daysAbove(b.daysAbove, b.budgetDays)}
          </p>
        </>
      )
    }
    case 'personality': {
      const p = recap.personality!
      return (
        <>
          <Title>{L.personality.title}</Title>
          <p className="text-[2.75rem] leading-[1.05] font-extrabold text-balance">
            {L.personality.titles[p.title]}
          </p>
          <ul className="mt-2 flex flex-col gap-3">
            {p.traits.map((t) => (
              <li key={t.kind}>
                <p className="text-xl font-bold">{L.personality.traits[t.kind]}</p>
                <p className="text-lg text-white/90">
                  {t.kind === 'streak'
                    ? L.personality.streak(t.days)
                    : t.kind === 'marathon'
                      ? L.personality.marathon(formatDuration(t.averageSessionSec))
                      : t.kind === 'obsession'
                        ? L.personality.obsession(t.project.name, t.percent)
                        : L.personality.explorer(t.projects)}
                </p>
              </li>
            ))}
          </ul>
        </>
      )
    }
    case 'card':
      return <YearCard recap={recap} />
    case 'feedbacks': {
      const f = recap.feedbacks!
      return (
        <>
          <Title>{L.feedbacks.title}</Title>
          <Big>{L.feedbacks.sent(f.sent)}</Big>
          {f.done > 0 && <Line strong>{L.feedbacks.done(f.done)}</Line>}
          <Line>{L.feedbacks.thanks}</Line>
        </>
      )
    }
  }
}

function Record({ label, sec, day }: { label: string; sec: number; day: string }) {
  return (
    <div>
      <p className="text-lg text-white/90">{label}</p>
      <p className="text-5xl font-extrabold tabular-nums">{formatDuration(sec)}</p>
      <p className="text-lg text-white/90">{L.records.on(formatDayMonth(day))}</p>
    </div>
  )
}
