import { beforeEach, describe, expect, it } from 'vitest'
import {
  bubbleYear,
  cardYears,
  closeYearRecapBubble,
  markYearRecapSeen,
  readYearRecapState,
  storyYear,
} from './yearRecapAccess'

beforeEach(() => localStorage.clear())

describe('Liszt de l’année (lot 35) : ouverture', () => {
  it('2026 : story à partir du samedi 19 décembre jusqu’au 31 janvier', () => {
    expect(storyYear('2026-12-15')).toBeNull()
    expect(storyYear('2026-12-18')).toBeNull()
    expect(storyYear('2026-12-19')).toBe(2026)
    expect(storyYear('2027-01-31')).toBe(2026)
    expect(storyYear('2027-02-01')).toBeNull()
  })

  it('années suivantes : du 1er décembre au 31 janvier ; rien avant 2026', () => {
    expect(storyYear('2027-11-30')).toBeNull()
    expect(storyYear('2027-12-01')).toBe(2027)
    expect(storyYear('2028-01-15')).toBe(2027)
    expect(storyYear('2026-01-10')).toBeNull()
    expect(storyYear('2025-12-20')).toBeNull()
  })

  it('après le 31 janvier, seule la fiche de chaque année reste', () => {
    expect(cardYears('2026-12-20')).toEqual([])
    expect(cardYears('2027-01-31')).toEqual([])
    expect(cardYears('2027-02-01')).toEqual([2026])
    expect(cardYears('2028-12-05')).toEqual([2027, 2026])
    expect(cardYears('2029-01-05')).toEqual([2027, 2026])
  })
})

describe('Liszt de l’année : bulle sur Session', () => {
  it('chaque jour tant que la fiche n’est pas vue ; fermée pour la journée', () => {
    expect(bubbleYear('2026-12-18', readYearRecapState())).toBeNull()
    expect(bubbleYear('2026-12-19', readYearRecapState())).toBe(2026)

    closeYearRecapBubble('2026-12-19')
    expect(bubbleYear('2026-12-19', readYearRecapState())).toBeNull()
    expect(bubbleYear('2026-12-20', readYearRecapState())).toBe(2026)

    markYearRecapSeen(2026)
    markYearRecapSeen(2026)
    expect(readYearRecapState().seen).toEqual([2026])
    expect(bubbleYear('2026-12-21', readYearRecapState())).toBeNull()
    expect(bubbleYear('2027-12-01', readYearRecapState())).toBe(2027)
  })

  it('stockage illisible : comme neuf', () => {
    localStorage.setItem('piano.yearRecap', '{oops')
    expect(readYearRecapState()).toEqual({ seen: [], closedDay: null })
  })
})
