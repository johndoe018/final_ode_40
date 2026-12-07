import { describe, expect, it } from 'vitest'
import { emptyProgress } from '../../core/progress'
import type { Problem, ProblemProgress } from '../../core/types'
import { filterProblems, initialFilters, sectionLabel } from './bankFilters'
import { checkExpression } from './expression'
import { elapsedSeconds, timerLabel } from './presentation'

const first: Problem = {
  id: 'FO-01', title: 'An integrating factor', topic: 'first-order', subtopic: 'linear', midterm: 1,
  tags: ['integrating factor'], source: { style: 'Zill', section: 'Boyce 2.1' }, difficulty: 'Medium', minutes: 6, points: 3,
  question: 'Solve the linear equation.', hints: [], answer: '', steps: [], verify: '', mistakes: [], prerequisites: [], verification: 'manual',
}
const mixed: Problem = { ...first, id: 'SY-02', title: 'Build a Jordan chain', topic: 'systems', subtopic: 'repeated', midterm: 2, source: { style: 'Boyce', section: '7.8' }, difficulty: 'Mixed', tags: ['generalized eigenvector'], minutes: 12 }
const mastered: Problem = { ...first, id: 'FO-03', title: 'Solve a separable equation', subtopic: 'separable', source: { style: 'Boyce', section: '2.2' }, difficulty: 'Easy', minutes: 4 }
const progress: Record<string, ProblemProgress> = {
  [first.id]: { ...emptyProgress(), status: 'Incorrect', due: '2026-12-08', bookmarked: true, attempts: [{ date: '2026-12-07T08:00:00Z', sessionId: 'morning', correct: false, assisted: false, seconds: 42, wasDue: false }] },
  [mastered.id]: { ...emptyProgress(), status: 'Mastered', due: '2026-12-09', attempts: [{ date: '2026-12-07T08:00:00Z', sessionId: 'morning', correct: true, assisted: false, seconds: 60, wasDue: false }] },
}
const problems = [first, mixed, mastered]
const date = '2026-12-08'

describe('practice bank', () => {
  it('searches topic and tag vocabulary together with normalized references', () => {
    expect(filterProblems(problems, progress, { ...initialFilters, search: 'chain eigenvector' }, date)).toEqual([mixed])
    expect(filterProblems(problems, progress, { ...initialFilters, search: 'boyce 2.1 factor' }, date)).toEqual([first])
    expect(sectionLabel(first)).toBe('Boyce 2.1')
  })

  it('combines curriculum, difficulty, source, mistake history, bookmarks and due filters', () => {
    expect(filterProblems(problems, progress, { ...initialFilters, midterm: 1, style: 'Zill', difficulty: 'Medium', status: 'Incorrect', incorrect: true, revisionDue: true, bookmarks: true }, date)).toEqual([first])
    expect(filterProblems(problems, progress, { ...initialFilters, midterm: 2, status: 'Not started', mixed: true }, date)).toEqual([mixed])
    expect(filterProblems(problems, progress, { ...initialFilters, status: 'Mastered', revisionDue: true }, date)).toEqual([])
  })

  it('sorts difficulty, section, and estimated time while keeping input order intact', () => {
    expect(filterProblems(problems, progress, { ...initialFilters, sort: 'difficulty' }, date)).toEqual([mastered, first, mixed])
    expect(filterProblems(problems, progress, { ...initialFilters, sort: 'time' }, date)).toEqual([mastered, first, mixed])
    expect(filterProblems(problems, progress, { ...initialFilters, sort: 'section' }, date)).toEqual([first, mastered, mixed])
    expect(problems).toEqual([first, mixed, mastered])
  })
})

describe('exact expression checker', () => {
  it('accepts algebraically equivalent expressions and fractions in different forms', () => {
    expect(checkExpression('(x+1)(x-1)', 'x² − 1')).toBe('equivalent')
    expect(checkExpression('(x^2-1)/(x+1)', 'x - 1')).toBe('equivalent')
    expect(checkExpression('0.125', '1/8')).toBe('equivalent')
    expect(checkExpression('x⁻²', '1/x²')).toBe('equivalent')
    expect(checkExpression('lambda^2 - 4lambda + 4', '(lambda-2)^2', 'lambda')).toBe('equivalent')
  })

  it('distinguishes precedence and incorrect coefficients with exact arithmetic', () => {
    expect(checkExpression('-x^2', '(-x)^2')).toBe('different')
    expect(checkExpression('0.3333', '1/3')).toBe('different')
    expect(checkExpression('x^2^3', 'x^8')).toBe('equivalent')
  })

  it('does not blame formatting outside the supported syntax', () => {
    for (const input of ['sqrt(x)', 'sin(x)^2 + cos(x)^2', '1/0', 'x^x', '(x + 1', '']) {
      expect(checkExpression(input, '1')).toBe('unsupported')
    }
  })
})

describe('practice time', () => {
  it('combines persisted paused seconds with elapsed wall time', () => {
    expect(elapsedSeconds(12, 16_250, 21_000)).toBe(16)
    expect(elapsedSeconds(12, undefined, 99_000)).toBe(12)
    expect(timerLabel(125)).toBe('02:05')
    expect(timerLabel(3_662)).toBe('1:01:02')
  })
})
