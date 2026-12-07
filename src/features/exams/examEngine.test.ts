import { describe, expect, it } from 'vitest'
import { isAllowed, PROBLEMS } from '../../core/content'
import type { Problem } from '../../core/types'
import {
  answered, buildCustom, buildPreset, EXAM_MAX, EXAM_POINTS, EXAM_TEMPLATES, examResults, formatRemaining,
  isExamSession, recordedScore, remainingSeconds, scoreQuestion, startExam, updateAward,
} from './examEngine'

function practiceProblem(i: number): Problem {
  return {
    id: `P${String(i).padStart(3, '0')}`,
    title: 'Fixture',
    midterm: i % 2 ? 1 : 2,
    topic: i % 2 ? 'first-order' : 'systems',
    subtopic: i % 2 ? 'separable' : 'distinct',
    tags: [],
    source: { style: 'Boyce', section: 'Boyce test fixture' },
    difficulty: i % 3 ? 'Medium' : 'Hard',
    minutes: 4,
    points: 4,
    question: 'Sample question',
    hints: [],
    answer: 'Sample answer',
    steps: ['Set up the method', 'Compute intermediate values', 'Assemble the result', 'Verify'],
    verify: 'Verify',
    mistakes: [],
    prerequisites: [],
    verification: 'symbolic',
  }
}

function makeExam(mode: 'timed' | 'untimed' = 'timed') {
  const bank = Array.from({ length: 20 }, (_, i) => practiceProblem(i))
  const paper = buildCustom(bank, { midterm: 'all', focus: '', harder: false }, () => 0)
  if (!paper) throw new Error('Expected a generated test exam')
  return startExam('test', 'Test exam', mode, 120, paper, 45_000)
}

describe('preset mock exams', () => {
  for (const template of EXAM_TEMPLATES) {
    it(`${template.title} has ten validated questions and forty rubric points`, () => {
      const paper = buildPreset(template, PROBLEMS)
      expect(paper).not.toBeNull()
      if (!paper) return
      expect(EXAM_MAX).toBe(40)
      expect(paper.map(question => question.points)).toEqual([...EXAM_POINTS])
      expect(paper.map(question => question.parts.map(part => part.problemId))).toEqual(template.sources)
      for (const question of paper) {
        expect(question.parts.reduce((sum, part) => sum + part.points, 0)).toBe(question.points)
        for (const part of question.parts) {
          expect(part.rubric.reduce((sum, criterion) => sum + criterion.points, 0)).toBe(part.points)
          expect(PROBLEMS.some(problem => problem.id === part.problemId &&
            (problem.verification === 'symbolic' || problem.verification === 'manual'))).toBe(true)
        }
      }
      const sources = PROBLEMS.filter(problem => template.sources.flat().includes(problem.id))
      expect([...new Set(sources.map(problem => problem.midterm))].sort()).toEqual([1, 2])
      expect(new Set(sources.map(problem => problem.difficulty)).size).toBeGreaterThanOrEqual(2)
      expect(sources.reduce((minutes, problem) => minutes + problem.minutes, 0)).toBeLessThanOrEqual(120)
    })
  }

  it('returns no preset when an entire required topic is excluded', () => {
    const allowed = PROBLEMS.filter(problem => isAllowed(problem, {
      excludedTopics: ['systems'], excludedSubtopics: [], midtermOverrides: {},
    }))
    expect(buildPreset(EXAM_TEMPLATES[0], allowed)).toBeNull()
  })
})

describe('custom mock exams', () => {
  it('generates ten unique enabled problems in the chosen scope', () => {
    const bank = Array.from({ length: 25 }, (_, i) => practiceProblem(i)).filter(problem => problem.id !== 'P003')
    const exam = buildCustom(bank, { midterm: '1', focus: 'first-order', harder: true }, () => 0.42)
    expect(exam).not.toBeNull()
    if (!exam) return
    const ids = exam.flatMap(question => question.parts.map(part => part.problemId))
    expect(new Set(ids).size).toBe(10)
    expect(ids.every(id => bank.some(problem => problem.id === id && problem.midterm === 1))).toBe(true)
    expect(exam.reduce((sum, question) => sum + question.points, 0)).toBe(40)
  })

  it('reports insufficient enabled problems instead of reusing or including excluded ones', () => {
    const bank = Array.from({ length: 8 }, (_, i) => practiceProblem(i))
    expect(buildCustom(bank, { midterm: 'all', focus: '', harder: false })).toBeNull()
  })
})

describe('exam timer and saved work', () => {
  it('uses the persisted deadline across reloads, and locks at zero', () => {
    const exam = makeExam()
    const restored: unknown = JSON.parse(JSON.stringify(exam))
    expect(isExamSession(restored)).toBe(true)
    if (!isExamSession(restored)) return
    expect(remainingSeconds(restored, 45_000)).toBe(7_200)
    expect(formatRemaining(remainingSeconds(restored, 3_646_001) ?? 0)).toBe('00:59:59')
    expect(remainingSeconds(restored, 7_246_000)).toBe(0)
    expect(remainingSeconds({ ...restored, submittedAt: 105_000 }, 7_246_000)).toBe(7_140)
    expect(remainingSeconds(makeExam('untimed'), 7_246_000)).toBeNull()
  })

  it('checks saved work and review flags, and rejects malformed backups', () => {
    const exam = makeExam()
    const question = exam.questions[0]
    const id = question.parts[0].problemId
    const restored = JSON.parse(JSON.stringify({ ...exam, flagged: [0], work: { [id]: 'An answer' } })) as unknown
    expect(isExamSession(restored)).toBe(true)
    if (!isExamSession(restored)) return
    expect(restored.flagged).toEqual([0])
    expect(answered(question, restored.work)).toBe(true)
    expect(answered(question, { [id]: '  ' })).toBe(false)
    expect(isExamSession({ ...restored, flagged: [10] })).toBe(false)
    expect(isExamSession({ ...restored, deadlineAt: 0 })).toBe(false)
    expect(isExamSession({ ...restored, awards: { [id]: [0] } })).toBe(false)
  })
})

describe('manual scoring and analytics', () => {
  it('supports incomplete and out-of-order scoring with enforced rubric caps', () => {
    const exam = makeExam()
    const question = exam.questions[0]
    const part = question.parts[0]
    let awards = updateAward(exam.awards, part, 2, 20)
    expect(recordedScore(question, awards)).toBeNull()
    awards = updateAward(awards, part, 0, 0.5)
    awards = updateAward(awards, part, 1, 0)
    expect(awards[part.problemId]).toEqual([0.5, 0, part.rubric[2].points])
    expect(recordedScore(question, awards)).toBe(1.5)
    expect(examResults([{ ...exam, awards, submittedAt: 70_000 }])).toEqual([])
  })

  it('counts time, point, topic and mistake data from fully scored submissions', () => {
    const exam = makeExam()
    exam.submittedAt = 70_000
    for (const [i, question] of exam.questions.entries()) exam.awards = scoreQuestion(exam.awards, question, i > 0)
    exam.mistakes[exam.questions[0].parts[0].problemId] = ['Incorrect plus/minus sign']
    expect(isExamSession(exam)).toBe(true)
    const [result] = examResults([exam])
    expect(result.score).toBe(37)
    expect(result.max).toBe(40)
    expect(Object.values(result.topics).reduce((sum, topic) => sum + topic.score, 0)).toBe(37)
    expect(result.mistakes['Incorrect plus/minus sign']).toBe(1)
    expect(isExamSession({ ...exam, awards: { [exam.questions[0].parts[0].problemId]: [100] } })).toBe(false)
  })
})
