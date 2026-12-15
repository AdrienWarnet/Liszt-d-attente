import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CloseIcon } from '../../components/icons'
import { formatDayMonth } from '../../data/dates'
import { formatDurationHours } from '../../data/durations'
import { useYearRecap } from '../../data/hooks'
import type { YearRecap } from '../../data/yearRecap'
import { labels } from '../../labels'
import { markYearRecapSeen } from '../../data/yearRecapAccess'
import { delay, useCountUp } from './motion'
import { DaysKeyboard, Grain, SlideArt, Staff } from './StoryArt'
import { YearCard } from './YearCard'
import { FIRST_YEAR, storySlides, type SlideKind } from './slides'

const L = labels.yearRecap
const count = (n: number) => new Intl.NumberFormat('fr-FR').format(n)

/**
 * Couleurs de chaque écran (palette chaude, tokens `story-*`) : fond assez foncé pour un texte
 * ivoire, figure dans un ton clair voisin ; hauteur de la portée qui défile (`null` = pas de portée).
 */
const LOOK: Record<SlideKind, { bg: string; art: string; staff: string | null }> = {
  intro: { bg: 'bg-story-felt', art: 'text-story-honey', staff: '24%' },
  total: { bg: 'bg-story-walnut', art: 'text-story-honey', staff: '13%' },
  days: { bg: 'bg-story-slate', art: 'text-story-sage', staff: '84%' },
  topProjects: { bg: 'bg-story-moss', art: 'text-story-sand', staff: '12%' },
  topProject: { bg: 'bg-story-plum', art: 'text-story-clay', staff: '74%' },
  categories: { bg: 'bg-story-brass', art: 'text-story-ivory', staff: '12%' },
  moments: { bg: 'bg-story-felt', art: 'text-story-honey', staff: '12%' },
  records: { bg: 'bg-story-walnut', art: 'text-story-sand', staff: '13%' },
  goals: { bg: 'bg-story-moss', art: 'text-story-sage', staff: '76%' },
  budget: { bg: 'bg-story-brass', art: 'text-story-sand', staff: '76%' },
  personality: { bg: 'bg-story-plum', art: 'text-story-clay', staff: '12%' },
  feedbacks: { bg: 'bg-story-slate', art: 'text-story-honey', staff: '76%' },
  card: { bg: 'bg-story-felt', art: 'text-story-honey', staff: null },
}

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
      className={`fixed inset-0 z-30 flex flex-col overflow-hidden text-story-ivory transition-colors duration-500 ${kind ? LOOK[kind].bg : 'bg-story-felt'}`}
      role="dialog"
      aria-modal="true"
      aria-label={L.story}
    >
      <Grain />
      <div className="relative z-10 flex items-center gap-3 px-3 pt-[calc(env(safe-area-inset-top)+10px)]">
        <ol className="flex flex-1 gap-1" aria-label={L.step(index + 1, slides.length)}>
          {slides.map((s, i) => (
            <li
              key={s}
              className={`h-1 flex-1 rounded-full ${i <= index ? 'bg-story-ivory' : 'bg-story-ivory/35'}`}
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
          {LOOK[kind].staff && <Staff top={LOOK[kind].staff} />}
          <div key={`art-${index}`} className={LOOK[kind].art}>
            <SlideArt kind={kind} />
          </div>
          <section
            key={index}
            className="relative flex flex-1 flex-col justify-center gap-4 px-7 pb-16"
          >
            <Slide kind={kind} recap={recap} />
          </section>
          {index === 0 && (
            <p className="absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+24px)] text-center text-sm text-story-ivory/80">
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
  return (
    <h2 className="story-rise font-serif text-[2rem] leading-tight text-balance">{children}</h2>
  )
}

function Big({ children, d = 150 }: { children: ReactNode; d?: number }) {
  return (
    <p
      className="story-rise text-[4rem] leading-none font-extrabold tracking-tight tabular-nums text-balance"
      style={delay(d)}
    >
      {children}
    </p>
  )
}

function Line({
  children,
  strong,
  d = 450,
}: {
  children: ReactNode
  strong?: boolean
  d?: number
}) {
  return (
    <p
      className={`story-rise text-xl text-balance ${strong ? 'font-bold' : 'text-story-ivory/90'}`}
      style={delay(d)}
    >
      {children}
    </p>
  )
}

/** Durée qui compte de 0:00 jusqu'à sa valeur. */
function CountedDuration({ sec }: { sec: number }) {
  return <>{formatDurationHours(useCountUp(sec))}</>
}

function Slide({ kind, recap }: { kind: SlideKind; recap: YearRecap }) {
  switch (kind) {
    case 'intro':
      return (
        <>
          <p className="story-rise text-lg font-semibold text-story-ivory/85">{L.name}</p>
          <p
            className="story-rise font-serif text-[3.25rem] leading-[1.05] text-balance"
            style={delay(200)}
          >
            {recap.year === FIRST_YEAR ? L.intro.firstYear(recap.year) : L.intro.year(recap.year)}
          </p>
        </>
      )
    case 'total': {
      const { sec, comparison } = recap.total!
      return (
        <>
          <Title>{L.total.title}</Title>
          <Big>
            <CountedDuration sec={sec} />
          </Big>
          <Line strong>{L.total.unit}</Line>
          {comparison && (
            <Line d={1300}>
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
          <Line strong d={300}>
            {L.days.since(formatDayMonth(d.since))}
          </Line>
          <DaysKeyboard since={d.since} span={d.span} playedDays={d.playedDays} />
          {firstYear ? (
            <>
              <Line d={1100}>{L.days.pauses(d.span - d.played)}</Line>
              <Line d={1250}>{L.days.streak(d.longestStreak)}</Line>
            </>
          ) : (
            <Line d={1100}>{L.days.longestStreak(d.longestStreak)}</Line>
          )}
        </>
      )
    }
    case 'topProjects':
      return (
        <>
          <Title>{L.topProjects.title}</Title>
          <ol className="flex flex-col gap-4">
            {recap.topProjects!.map((p, i) => (
              <li key={p.project.id} className="story-rise" style={delay(150 + i * 120)}>
                <p className="flex items-baseline gap-3 text-xl">
                  <span className="w-6 shrink-0 text-2xl font-extrabold tabular-nums">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate font-bold">{p.project.name}</span>
                  <span className="shrink-0 tabular-nums text-story-ivory/90">{p.percent} %</span>
                </p>
                <span
                  className="story-grow mt-1.5 ml-9 block h-2 rounded-full bg-story-ivory/85"
                  style={{
                    ...delay(350 + i * 120),
                    width: `calc((100% - 2.25rem) * ${p.sec / recap.topProjects![0].sec})`,
                  }}
                />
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
          <p
            className="story-rise text-[2.75rem] leading-[1.05] font-extrabold text-balance"
            style={delay(150)}
          >
            {p.project.name}
          </p>
          <Line strong>{L.topProject.share(formatDurationHours(p.sec), p.percent)}</Line>
          {p.sessions > 0 && <Line>{L.topProject.sessions(p.sessions)}</Line>}
        </>
      )
    }
    case 'categories':
      return (
        <>
          <Title>{L.categories.title}</Title>
          <ul className="flex flex-col gap-3">
            {recap.categories!.map((c, i) => (
              <li
                key={c.categoryId}
                className="story-rise flex items-baseline justify-between gap-3"
                style={delay(150 + i * 120)}
              >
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
          <ul className="flex h-40 items-end gap-3">
            {(['morning', 'afternoon', 'evening'] as const).map((k, i) => {
              const top = Math.max(m.percent.morning, m.percent.afternoon, m.percent.evening)
              const fav = k === m.favorite
              return (
                <li key={k} className="flex h-full flex-1 flex-col justify-end text-center">
                  <span
                    className={`story-rise text-lg tabular-nums ${fav ? 'font-bold' : 'text-story-ivory/85'}`}
                    style={delay(500 + i * 150)}
                  >
                    {m.percent[k]} %
                  </span>
                  <span
                    className={`story-rise-up mt-1 block rounded-t-xl ${fav ? 'bg-story-ivory' : 'bg-story-ivory/35'}`}
                    style={{ ...delay(300 + i * 150), height: `${(m.percent[k] / top) * 70}%` }}
                  />
                  <span className={`mt-2 text-base ${fav ? 'font-bold' : 'text-story-ivory/85'}`}>
                    {L.moments.short[k]}
                  </span>
                </li>
              )
            })}
          </ul>
          {recap.favoriteWeekday && (
            <Line strong d={900}>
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
              d={150}
              label={L.records.longestSession}
              sec={r.longestSession.sec}
              day={r.longestSession.day}
            />
          )}
          {/* Même journée que la plus longue session : une seule ligne. */}
          {!(r.longestSession?.day === r.bestDay.day && r.longestSession.sec === r.bestDay.sec) && (
            <Record d={450} label={L.records.bestDay} sec={r.bestDay.sec} day={r.bestDay.day} />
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
          <p
            className="story-rise text-[2.75rem] leading-[1.05] font-extrabold text-balance"
            style={delay(150)}
          >
            {b.kind === 'aboveTotal'
              ? L.budget.aboveTotal(formatDurationHours(b.aboveSec))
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
          <p
            className="story-rise text-[2.75rem] leading-[1.05] font-extrabold text-balance"
            style={delay(150)}
          >
            {L.personality.titles[p.title]}
          </p>
          <ul className="mt-2 flex flex-col gap-3">
            {p.traits.map((t, i) => (
              <li key={t.kind} className="story-rise" style={delay(500 + i * 200)}>
                <p className="text-xl font-bold">{L.personality.traits[t.kind]}</p>
                <p className="text-lg text-story-ivory/90">
                  {t.kind === 'streak'
                    ? L.personality.streak(t.days)
                    : t.kind === 'marathon'
                      ? L.personality.marathon(formatDurationHours(t.averageSessionSec))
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

function Record({ label, sec, day, d }: { label: string; sec: number; day: string; d: number }) {
  return (
    <div className="story-rise" style={delay(d)}>
      <p className="text-lg text-story-ivory/90">{label}</p>
      <p className="text-5xl font-extrabold tabular-nums">
        <CountedDuration sec={sec} />
      </p>
      <p className="text-lg text-story-ivory/90">{L.records.on(formatDayMonth(day))}</p>
    </div>
  )
}
