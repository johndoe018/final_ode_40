import { describe, expect, test } from 'vitest'
import { DRILLS, EXAM_DATE, isAllowed, PROBLEMS, problemMidterm } from './content'
import { emptyProgress, isRevisionDue, recommend, recordAttempt, recordMistake, revisionDate, summarize, today } from './progress'
import { freshData, parseBackup } from './storage'

const timestamp = '2026-12-07T13:00:00.000Z'
const correct = { date: timestamp, sessionId: 'study-one', correct: true, assisted: false, seconds: 90 }

describe('revision and recorded progress', () => {
  test('uses the study date in Qyzylorda across UTC midnight', () => {
    expect(today(new Date('2026-12-07T20:00:00Z'))).toBe('2026-12-08')
  })

  test('requires independent solves in distinct sessions and respects the exam date', () => {
    const first = recordAttempt(emptyProgress(), correct)
    expect(first.status).toBe('Solved independently')
    expect(first.due).toBe('2026-12-10')
    const same = recordAttempt(first, correct)
    expect(same.status).toBe('Solved independently')
    const assisted = recordAttempt(same, { ...correct, assisted: true, sessionId: 'study-two' })
    expect(assisted.status).toBe('Solved with hints')
    const second = recordAttempt(assisted, { ...correct, date: '2026-12-16T12:00:00Z', sessionId: 'study-two' })
    expect(second.status).toBe('Mastered')
    expect(second.due).toBe(EXAM_DATE)
    expect(revisionDate(3, EXAM_DATE)).toBe(EXAM_DATE)
  })

  test('schedules an incorrect retry for tomorrow and identifies due attempts', () => {
    const first = recordAttempt(emptyProgress(), { ...correct, correct: false })
    expect(first.due).toBe('2026-12-08')
    expect(isRevisionDue(first, '2026-12-07')).toBe(false)
    const retried = recordAttempt(first, { ...correct, date: '2026-12-08T06:00:00Z' })
    expect(retried.attempts[1].wasDue).toBe(true)
  })

  test('adds repetitions to a multi-category error record', () => {
    const mistake = { categories: ['Incorrect plus/minus sign', 'Incorrect Wronskian'], incorrectStep: 'negative', correctStep: 'positive', explanation: 'swapped columns' }
    const entries = recordMistake([], 'S026', mistake, '2026-12-07')
    const repeated = recordMistake(entries, 'S026', { ...mistake, categories: [...mistake.categories].reverse() }, '2026-12-08')
    expect(repeated).toHaveLength(1)
    expect(repeated[0]).toMatchObject({ repetitions: 2, nextRevision: '2026-12-09' })
  })

  test('shows empty analytics and prioritizes actual diagnosed weak topics', () => {
    expect(summarize(PROBLEMS, {})).toMatchObject({ attempted: 0, independentSolved: 0, firstAccuracy: null, due: 0 })
    const ranked = recommend(PROBLEMS, {}, { systems: { score: 2, max: 12 } })
    expect(ranked[0].problem.topic).toBe('systems')
    expect(ranked[0].reason).toMatch(/mock/)
  })
})

describe('scope and backups', () => {
  test('filters parent, subtopic and mixed tags while keeping editable assignments', () => {
    const defaults = freshData().preferences
    const problem = { topic: 'first-order', subtopic: 'linear', midterm: 1 as const, tags: ['exact'] }
    expect(isAllowed(problem, { ...defaults, excludedSubtopics: ['exact'] })).toBe(false)
    expect(isAllowed(problem, { ...defaults, excludedTopics: ['first-order'] })).toBe(false)
    expect(problemMidterm(problem, { ...defaults, midtermOverrides: { 'first-order': 2 } })).toBe(2)
  })

  test('retains a complete backup and rejects malformed components', () => {
    const data = freshData()
    data.preferences.excludedSubtopics.push('linear')
    data.progress.S001 = recordAttempt({ ...emptyProgress(), notes: 'Check the constant.', bookmarked: true }, correct)
    data.drillProgress.D001 = true
    expect(parseBackup(JSON.stringify(data))).toEqual(data)
    expect(() => parseBackup(JSON.stringify({ ...data, plans: [{ date: '2026-02-31', title: '', minutes: 50, tasks: [] }] }))).toThrow(/daily plan/)
    expect(() => parseBackup(JSON.stringify({ ...data, version: 90 }))).toThrow(/version/)
    expect(() => parseBackup(JSON.stringify({ ...data, progress: { S001: { ...data.progress.S001, photo: 'javascript:bad' } } }))).toThrow(/practice progress/)
  })

  test('ships the original banks and separate drill inventory', () => {
    expect(PROBLEMS).toHaveLength(180)
    expect(PROBLEMS.filter(problem => problem.source.style === 'Zill')).toHaveLength(126)
    expect(DRILLS).toHaveLength(32)
    expect(new Set([...PROBLEMS, ...DRILLS].map(problem => problem.id)).size).toBe(212)
  })
})
