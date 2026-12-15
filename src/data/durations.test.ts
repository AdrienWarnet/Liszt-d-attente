import { describe, expect, it } from 'vitest'
import {
  durationFromDigits,
  formatDurationHours,
  durationToDigits,
  editDurationDigits,
  formatClock,
  formatDuration,
  formatDurationDigits,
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

describe('saisie micro-ondes (lot 10)', () => {
  // Simule la case : chaque frappe s'ajoute au texte affiché (« < » = retour arrière).
  const type = (keys: string, from = '') =>
    [...keys].reduce(
      (d, k) =>
        editDurationDigits(
          d,
          { raw: formatDurationDigits(d) + (k === '<' ? '' : k), deleting: k === '<' },
          false,
        ),
      from,
    )

  it('valeur absente (null) ↔ aucun chiffre', () => {
    expect(durationToDigits(null)).toBe('')
    expect(durationFromDigits('')).toBeNull()
    expect(formatDurationDigits('')).toBe('')
  })

  it('zéro saisi → 0 (différent de null)', () => {
    expect(type('0')).toBe('0')
    expect(formatDurationDigits('0')).toBe('0:00')
    expect(durationFromDigits('0')).toBe(0)
    expect(durationToDigits(0)).toBe('0')
  })

  it('les chiffres entrent par la droite : 1 → 0:01, 13 → 0:13, 130 → 1:30', () => {
    expect(formatDurationDigits(type('1'))).toBe('0:01')
    expect(formatDurationDigits(type('13'))).toBe('0:13')
    expect(formatDurationDigits(type('130'))).toBe('1:30')
    expect(durationFromDigits(type('130'))).toBe(5400)
    expect(durationFromDigits(type('200'))).toBe(7200)
    expect(durationFromDigits(type('1045'))).toBe(10 * 3600 + 45 * 60)
  })

  it('« 90 » s’affiche 0:90 pendant la saisie et vaut 1:30', () => {
    expect(formatDurationDigits(type('90'))).toBe('0:90')
    expect(durationFromDigits(type('90'))).toBe(5400)
    expect(durationToDigits(5400)).toBe('130')
  })

  it('retour arrière : enlève le dernier chiffre, jusqu’à vide', () => {
    expect(type('130<')).toBe('13')
    expect(type('1<')).toBe('')
    expect(type('<')).toBe('')
  })

  it('zéros de tête ignorés, 4 chiffres au plus, lettres ignorées', () => {
    expect(type('0045')).toBe('45')
    expect(type('123456')).toBe('1234')
    expect(type('1a3:0')).toBe('130')
  })

  it('après le focus, la première frappe remplace la valeur', () => {
    // Texte sélectionné au focus : le navigateur a déjà remplacé.
    expect(editDurationDigits('130', { raw: '4', deleting: false, typed: '4' }, true)).toBe('4')
    // Curseur resté en fin de texte (tap sur Android) : la frappe remplace quand même.
    expect(editDurationDigits('130', { raw: '1:304', deleting: false, typed: '4' }, true)).toBe('4')
    expect(editDurationDigits('130', { raw: '', deleting: true }, true)).toBe('')
  })

  it('valeur existante → chiffres, arrondis à la minute', () => {
    expect(durationToDigits(2700)).toBe('45')
    expect(durationToDigits(3929)).toBe('105')
    expect(durationToDigits(36000)).toBe('1000')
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

describe('formatDurationHours (lot 35)', () => {
  it('52h03, 0h30, arrondi à la minute comme h:mm', () => {
    expect(formatDurationHours(52 * 3600 + 3 * 60 + 28)).toBe('52h03')
    expect(formatDurationHours(30 * 60)).toBe('0h30')
    expect(formatDurationHours(89)).toBe('0h01')
  })
})
