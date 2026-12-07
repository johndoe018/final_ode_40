import { describe, expect, it } from 'vitest'
import type { PlanDay, PlanTask } from '../../core/types'
import { carryPractice } from './DailyPlan'

const task = (id: string, minutes: number, overrides: Partial<PlanTask> = {}): PlanTask => ({
  id, title: id, minutes, completed: false, kind: 'practice', ...overrides,
})
const day = (date: string, minutes: number, ...tasks: PlanTask[]): PlanDay => ({ date, title: date, minutes, tasks })

describe('carrying unfinished practice', () => {
  it('keeps existing work and stops at the daily capacity', () => {
    const original = [
      day('2026-12-07', 60, task('short', 15), task('long', 35), task('finished', 10, { completed: true })),
      day('2026-12-08', 30, task('planned', 15, { kind: 'formulas' })),
      day('2026-12-09', 40, task('planned mock', 25, { kind: 'exam', completed: true })),
    ]
    const result = carryPractice(original, '2026-12-07')
    expect(result).toMatchObject({ moved: 1, remaining: 1 })
    expect(result.days.map(item => item.tasks.map(entry => entry.id))).toEqual([
      ['long', 'finished'], ['planned', 'short'], ['planned mock'],
    ])
    expect(original[0].tasks[0].id).toBe('short')
  })

  it('avoids expired dates, duplicate exercises, and dates after the exam', () => {
    const original = [
      day('2026-12-07', 30, task('practice', 10, { problemId: 'P-1' })),
      day('2026-12-08', 30),
      day('2026-12-10', 30, task('same exercise', 10, { problemId: 'P-1' })),
      day('2026-12-18', 30),
    ]
    expect(carryPractice(original, '2026-12-07', '2026-12-09')).toMatchObject({ moved: 0, remaining: 1, days: original })
  })
})
