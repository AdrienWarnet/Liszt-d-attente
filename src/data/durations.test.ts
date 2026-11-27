import { describe, expect, it } from 'vitest'
import {
  durationFromParts,
  durationToParts,
  formatClock,
  formatDuration,
  sumNullable,
} from './durations'

describe('formatDuration', () => {
  it('valeur absente (null) → « — »', () => {
    expect(formatDuration(null)).toBe('—')
  })

  it('zéro saisi → « 0:00 » (différent de null)', () => {
    expect(formatDuration(0)).toBe('0:00')
  })

  it('formate en h:mm', () => {
    expect(formatDuration(3900)).toBe('1:05')
    expect(formatDuration(600)).toBe('0:10')
    expect(formatDuration(36000)).toBe('10:00')
    expect(formatDuration(27 * 3600)).toBe('27:00')
  })

  it('arrondit à la minute la plus proche', () => {
    expect(formatDuration(29)).toBe('0:00')
    expect(formatDuration(30)).toBe('0:01')
    expect(formatDuration(59)).toBe('0:01')
    expect(formatDuration(3929)).toBe('1:05')
    expect(formatDuration(3959)).toBe('1:06')
    expect(formatDuration(3570)).toBe('1:00') // 59 min 30 s → passe à l'heure suivante
  })

  it('un écart négatif de moins de 30 s s’affiche « 0:00 », sans signe', () => {
    expect(formatDuration(-20)).toBe('0:00')
  })

  it('garde le signe d’un écart négatif', () => {
    expect(formatDuration(-4800)).toBe('-1:20')
  })
})

describe('durationToParts / durationFromParts (lot 10)', () => {
  it('valeur absente (null) → deux cases vides, et inversement', () => {
    expect(durationToParts(null)).toEqual({ hours: '', minutes: '' })
    expect(durationFromParts({ hours: '', minutes: '' })).toBeNull()
    expect(durationFromParts({ hours: ' ', minutes: '' })).toBeNull()
  })

  it('zéro saisi → 0 (différent de null)', () => {
    expect(durationToParts(0)).toEqual({ hours: '0', minutes: '00' })
    expect(durationFromParts({ hours: '0', minutes: '' })).toBe(0)
    expect(durationFromParts({ hours: '', minutes: '0' })).toBe(0)
  })

  it('« 1 » h « 30 » min = 1:30 ; une case vide compte 0', () => {
    expect(durationFromParts({ hours: '1', minutes: '30' })).toBe(5400)
    expect(durationFromParts({ hours: '2', minutes: '' })).toBe(7200)
    expect(durationFromParts({ hours: '', minutes: '45' })).toBe(2700)
  })

  it('minutes au-delà de 59 acceptées : « 90 » min = 1:30', () => {
    expect(durationFromParts({ hours: '', minutes: '90' })).toBe(5400)
    expect(durationToParts(5400)).toEqual({ hours: '1', minutes: '30' })
  })

  it('découpe arrondie à la minute, comme l’affichage', () => {
    expect(durationToParts(3929)).toEqual({ hours: '1', minutes: '05' })
    expect(durationToParts(3570)).toEqual({ hours: '1', minutes: '00' })
  })

  it('caractères autres que des chiffres ignorés', () => {
    expect(durationFromParts({ hours: '1h', minutes: ':05' })).toBe(3900)
  })
})

describe('sumNullable', () => {
  it('toutes null → null', () => {
    expect(sumNullable([null, null])).toBeNull()
  })

  it('liste vide → null', () => {
    expect(sumNullable([])).toBeNull()
  })

  it('au moins une valeur saisie → somme des valeurs saisies', () => {
    expect(sumNullable([null, 600])).toBe(600)
    expect(sumNullable([300, null, 600])).toBe(900)
  })

  it('un zéro saisi compte comme une valeur', () => {
    expect(sumNullable([null, 0])).toBe(0)
  })
})

describe('formatClock', () => {
  it('h:mm:ss pour un chrono en cours', () => {
    expect(formatClock(0)).toBe('0:00:00')
    expect(formatClock(754)).toBe('0:12:34')
    expect(formatClock(3600 + 59.9)).toBe('1:00:59')
  })
})
