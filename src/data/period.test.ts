import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import {
  granularityChoices,
  customPeriod,
  defaultGranularity,
  movePeriod,
  periodColumns,
  periodTitle,
  reportRange,
  slidingPeriod,
} from './period'

beforeAll(() => vi.stubEnv('TZ', 'Europe/Paris'))
afterAll(() => vi.unstubAllEnvs())

const span = (p: { start: string; end: string }) => [p.start, p.end]

describe('périodes du Bilan (lot 27)', () => {
  it('semaine, mois, trimestre, année autour d’un jour', () => {
    expect(span(slidingPeriod('week', '2026-12-11'))).toEqual(['2026-12-07', '2026-12-13'])
    expect(span(slidingPeriod('month', '2026-12-11'))).toEqual(['2026-12-01', '2026-12-31'])
    expect(span(slidingPeriod('month', '2026-02-11'))).toEqual(['2026-02-01', '2026-02-28'])
    expect(span(slidingPeriod('quarter', '2026-12-11'))).toEqual(['2026-10-01', '2026-12-31'])
    expect(span(slidingPeriod('year', '2026-12-11'))).toEqual(['2026-01-01', '2026-12-31'])
  })

  it('‹ › : période d’avant ou d’après, y compris en changeant d’année', () => {
    expect(span(movePeriod(slidingPeriod('month', '2026-12-11'), 1))).toEqual([
      '2027-01-01',
      '2027-01-31',
    ])
    expect(span(movePeriod(slidingPeriod('quarter', '2026-02-11'), -1))).toEqual([
      '2025-10-01',
      '2025-12-31',
    ])
    expect(span(movePeriod(slidingPeriod('week', '2026-12-11'), -1))).toEqual([
      '2026-11-30',
      '2026-12-06',
    ])
  })

  it('dates libres saisies à l’envers : remises dans l’ordre', () => {
    expect(span(customPeriod('2026-11-30', '2026-11-01'))).toEqual(['2026-11-01', '2026-11-30'])
  })

  it('une barre par jour (semaine, dates courtes), par semaine (mois, trimestre), par mois (année, dates longues)', () => {
    expect(defaultGranularity(slidingPeriod('week', '2026-12-11'))).toBe('day')
    expect(defaultGranularity(slidingPeriod('month', '2026-12-11'))).toBe('week')
    expect(defaultGranularity(slidingPeriod('quarter', '2026-12-11'))).toBe('week')
    expect(defaultGranularity(slidingPeriod('year', '2026-12-11'))).toBe('month')
    expect(defaultGranularity(customPeriod('2026-11-01', '2026-12-01'))).toBe('day') // 31 jours
    expect(defaultGranularity(customPeriod('2026-11-01', '2026-12-02'))).toBe('week')
    expect(defaultGranularity(customPeriod('2026-01-01', '2026-12-31'))).toBe('month')
  })

  it('décembre par semaine : semaines coupées au mois', () => {
    const cols = periodColumns(slidingPeriod('month', '2026-12-11'), 'week')
    expect(cols.map((c) => c.label)).toEqual(['1–6', '7–13', '14–20', '21–27', '28–31'])
    expect(cols[1].full).toBe('Du 7 déc. au 13 déc.')
    expect(cols[1].rowLabel).toBe('7–13 déc.')
  })

  it('décembre par jour : 31 colonnes, une étiquette de temps en temps', () => {
    const cols = periodColumns(slidingPeriod('month', '2026-12-11'), 'day')
    expect(cols).toHaveLength(31)
    expect(cols.filter((c) => c.label !== '').map((c) => c.label)).toEqual([
      '1',
      '5',
      '10',
      '15',
      '20',
      '25',
      '30',
    ])
    expect(cols[10].full).toBe('Vendredi 11 déc.')
  })

  it('année : 12 mois ; semaine : lun … dim', () => {
    const year = periodColumns(slidingPeriod('year', '2026-12-11'), 'month')
    expect(year.map((c) => c.label).join('')).toBe('JFMAMJJASOND')
    expect(year[11].full).toBe('Décembre 2026')
    const week = periodColumns(slidingPeriod('week', '2026-12-11'), 'day')
    expect(week.map((c) => c.label)).toEqual(['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'])
  })

  it('titres', () => {
    expect(periodTitle(slidingPeriod('week', '2026-12-11'))).toBe('Semaine du 7 déc.')
    expect(periodTitle(slidingPeriod('month', '2026-12-11'))).toBe('Décembre 2026')
    expect(periodTitle(slidingPeriod('quarter', '2026-12-11'))).toBe('4e trimestre 2026')
    expect(periodTitle(slidingPeriod('quarter', '2027-01-11'))).toBe('1er trimestre 2027')
    expect(periodTitle(slidingPeriod('year', '2026-12-11'))).toBe('2026')
    expect(periodTitle(customPeriod('2026-11-01', '2026-11-30'))).toBe('Du 1 nov. au 30 nov.')
  })
})

describe('barres au choix (lot 31)', () => {
  it('mois, trimestre et dates libres selon la longueur ; ni semaine ni année', () => {
    expect(granularityChoices(slidingPeriod('week', '2026-11-18'))).toEqual([])
    expect(granularityChoices(slidingPeriod('month', '2026-11-18'))).toEqual(['week', 'day'])
    expect(granularityChoices(slidingPeriod('quarter', '2026-11-18'))).toEqual(['week', 'month'])
    expect(granularityChoices(slidingPeriod('year', '2026-11-18'))).toEqual([])
    expect(granularityChoices(customPeriod('2026-11-01', '2026-11-05'))).toEqual([])
    expect(granularityChoices(customPeriod('2026-11-01', '2026-11-20'))).toEqual(['day', 'week'])
    expect(granularityChoices(customPeriod('2026-10-01', '2026-11-20'))).toEqual([
      'day',
      'week',
      'month',
    ])
    expect(granularityChoices(customPeriod('2026-06-01', '2027-03-31'))).toEqual(['week', 'month'])
  })
})

describe('Bilan : mois et trimestre par semaine en semaines entières (lot 36, retour d’Adele)', () => {
  it('chaque semaine va au mois de son jeudi : pas de semaine coupée ni comptée deux fois', () => {
    const nov = slidingPeriod('month', '2026-11-15')
    const dec = slidingPeriod('month', '2026-12-15')
    // 1er nov. = dimanche : sa semaine (jeudi 29 oct.) est en octobre. 30 nov. = lundi : jeudi 3 déc.
    expect(span(reportRange(nov, 'week'))).toEqual(['2026-11-02', '2026-11-29'])
    expect(span(reportRange(dec, 'week'))).toEqual(['2026-11-30', '2027-01-03'])
    expect(periodColumns(reportRange(dec, 'week'), 'week').map((c) => c.label)).toEqual([
      '30–6',
      '7–13',
      '14–20',
      '21–27',
      '28–3',
    ])
    expect(reportRange(dec, 'week').kind).toBe('month')
  })

  it('par jour, par mois, semaine, année, dates libres : la période telle quelle', () => {
    const dec = slidingPeriod('month', '2026-12-15')
    expect(reportRange(dec, 'day')).toEqual(dec)
    const q4 = slidingPeriod('quarter', '2026-11-15')
    expect(reportRange(q4, 'month')).toEqual(q4)
    expect(span(reportRange(q4, 'week'))).toEqual(['2026-09-28', '2027-01-03'])
    const free = customPeriod('2026-12-01', '2026-12-31')
    expect(reportRange(free, 'week')).toEqual(free)
  })
})
