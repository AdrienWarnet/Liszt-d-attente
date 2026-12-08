import { describe, expect, it } from 'vitest'
import { moveSection, moveTask } from './reorder'

const form = () => [
  { key: 'p1', tasks: [{ key: 'a' }, { key: 'b' }, { key: 'c' }] },
  { key: 'p2', tasks: [{ key: 'd' }] },
  { key: 'p3', tasks: [] as { key: string }[] },
]
const shape = (s: ReturnType<typeof form>) => s.map((x) => [x.key, x.tasks.map((t) => t.key)])

describe('Réorganiser par glisser-déposer (lot 23)', () => {
  it('section posée sur une autre : elle prend sa place', () => {
    expect(shape(moveSection(form(), 'p1', 'p3'))).toEqual([
      ['p2', ['d']],
      ['p3', []],
      ['p1', ['a', 'b', 'c']],
    ])
    expect(shape(moveSection(form(), 'p3', 'p1'))[0]).toEqual(['p3', []])
  })

  it('tâche dans sa section : vers le bas et vers le haut', () => {
    expect(shape(moveTask(form(), 'a', 'p1', 'c'))[0]).toEqual(['p1', ['b', 'c', 'a']])
    expect(shape(moveTask(form(), 'c', 'p1', 'a'))[0]).toEqual(['p1', ['c', 'a', 'b']])
  })

  it('tâche vers une autre section : avant la tâche survolée, ou à la fin', () => {
    expect(shape(moveTask(form(), 'b', 'p2', 'd'))).toEqual([
      ['p1', ['a', 'c']],
      ['p2', ['b', 'd']],
      ['p3', []],
    ])
    expect(shape(moveTask(form(), 'b', 'p3', null))[2]).toEqual(['p3', ['b']])
  })

  it('rien ne bouge si la cible est la tâche elle-même ou inconnue', () => {
    const f = form()
    expect(moveTask(f, 'a', 'p1', 'a')).toBe(f)
    expect(moveTask(f, 'zz', 'p1', null)).toBe(f)
    expect(moveSection(f, 'p1', 'p1')).toBe(f)
  })
})
