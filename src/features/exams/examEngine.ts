import type { Problem } from '../../core/types'

export const EXAM_POINTS = [3, 4, 4, 4, 5, 4, 4, 4, 4, 4] as const
export const EXAM_MAX = EXAM_POINTS.reduce<number>((sum, points) => sum + points, 0)

export type ExamMode = 'timed' | 'untimed'

export interface RubricCriterion {
  points: number
  steps: string[]
}

export interface ExamPart {
  problemId: string
  topic: string
  subtopic: string
  points: number
  rubric: RubricCriterion[]
}

export interface ExamQuestion {
  points: number
  parts: ExamPart[]
}

export interface ExamSession {
  id: string
  templateId: string
  title: string
  mode: ExamMode
  startedAt: number
  deadlineAt: number | null
  submittedAt: number | null
  index: number
  questions: ExamQuestion[]
  work: Record<string, string>
  flagged: number[]
  awards: Record<string, number[]>
  mistakes: Record<string, string[]>
}

interface Template {
  id: string
  title: string
  description: string
  sources: string[][]
}

export const EXAM_TEMPLATES: Template[] = [
  {
    id: 'diagnostic',
    title: 'Diagnostic exam',
    description: 'Establish your starting score across both midterms and find the topics that need the most work.',
    sources: [['S001'], ['S009'], ['S026'], ['S056'], ['S071'], ['S106'], ['M011'], ['M019'], ['M027'], ['M042']],
  },
  {
    id: 'mock-1',
    title: 'Mock exam 1',
    description: 'Practice the full exam format with fresh equations and all three eigenvalue cases.',
    sources: [['S002'], ['S010', 'S020'], ['S027'], ['S059'], ['S072'], ['S110'], ['M012'], ['M020'], ['M028'], ['M043']],
  },
  {
    id: 'mock-2',
    title: 'Mock exam 2',
    description: 'Revisit the syllabus with a new mix of scalar methods and system calculations.',
    sources: [['S003'], ['S011', 'S016'], ['S028'], ['S062'], ['S082'], ['S112'], ['M013'], ['M025'], ['M029'], ['M044']],
  },
  {
    id: 'mock-3',
    title: 'Mock exam 3',
    description: 'Test method selection and verification on a different set of initial-value and general-solution problems.',
    sources: [['S004'], ['S012', 'S017'], ['S029'], ['S064'], ['S074'], ['S116'], ['M014'], ['M022'], ['M030'], ['M052']],
  },
  {
    id: 'mock-4',
    title: 'Mock exam 4',
    description: 'Take a final full-length run and identify which remaining errors cost the most points.',
    sources: [['S005'], ['S013', 'S018'], ['S030'], ['S063'], ['S090'], ['S121'], ['M015'], ['M023'], ['M032'], ['M049']],
  },
]

function ids(prefix: string, from: number, to: number) {
  return Array.from({ length: to - from + 1 }, (_, i) => `${prefix}${String(from + i).padStart(3, '0')}`)
}

const replacementPools: string[][][] = [
  [ids('S', 1, 8)],
  [ids('S', 9, 14), ids('S', 15, 20)],
  [ids('S', 26, 33)],
  [ids('S', 56, 70)],
  [[...ids('S', 71, 75), 'S082', 'S090', 'S095', 'S099', 'S102', 'S104']],
  [ids('S', 106, 125)],
  [ids('M', 11, 18)],
  [ids('M', 19, 26)],
  [ids('M', 27, 33)],
  [ids('M', 42, 55)],
]

function rubricFor(steps: string[], points: number): RubricCriterion[] {
  const count = Math.min(steps.length, points)
  const ticks = points * 2
  return Array.from({ length: count }, (_, i) => ({
    points: (Math.floor((i + 1) * ticks / count) - Math.floor(i * ticks / count)) / 2,
    steps: steps.slice(Math.floor(i * steps.length / count), Math.floor((i + 1) * steps.length / count)),
  }))
}

function questionFor(problems: Problem[], points: number): ExamQuestion {
  const parts = problems.map((problem, i): ExamPart => {
    const allocation = Math.floor((i + 1) * points / problems.length) - Math.floor(i * points / problems.length)
    return {
      problemId: problem.id,
      topic: problem.topic,
      subtopic: problem.subtopic,
      points: allocation,
      rubric: rubricFor(problem.steps, allocation),
    }
  })
  return { points, parts }
}

export function buildPreset(template: Template, problems: Problem[]): ExamQuestion[] | null {
  const bank = new Map(problems.map(problem => [problem.id, problem]))
  const questions: ExamQuestion[] = []
  for (const [i, source] of template.sources.entries()) {
    let selected = source.map(id => bank.get(id)).filter((problem): problem is Problem => Boolean(problem?.steps.length))
    if (selected.length !== source.length) {
      selected = replacementPools[i].flatMap((pool, partIndex) => {
        const fallback = [source[partIndex], ...pool].map(id => bank.get(id)).find(problem => problem?.steps.length)
        return fallback ? [fallback] : []
      })
      if (selected.length !== replacementPools[i].length) return null
    }
    questions.push(questionFor(selected, EXAM_POINTS[i]))
  }
  return questions
}

export interface CustomOptions {
  midterm: 'all' | '1' | '2'
  focus: string
  harder: boolean
}

export function buildCustom(problems: Problem[], options: CustomOptions, random = Math.random): ExamQuestion[] | null {
  const available = problems.filter(problem => problem.steps.length &&
    (options.midterm === 'all' || String(problem.midterm) === options.midterm))
  if (available.length < EXAM_POINTS.length) return null

  const levels = options.harder
    ? ['medium', 'hard', 'hard', 'mixed', 'medium', 'hard', 'hard', 'medium', 'mixed', 'hard']
    : ['easy', 'medium', 'medium', 'hard', 'medium', 'hard', 'easy', 'medium', 'hard', 'mixed']
  const selected: Problem[] = []
  const tieBreaks = new Map(available.map(problem => [problem.id, random()]))
  const midterms = [...new Set(available.map(problem => problem.midterm))]
  for (const target of levels) {
    const remaining = available.filter(problem => !selected.includes(problem))
    const balanced = remaining.filter(problem => selected.filter(other => other.midterm === problem.midterm).length < 5)
    const alternatives = midterms.length > 1 && balanced.length > 0 ? balanced : remaining
    const rank = (problem: Problem) => {
      const sameTopics = selected.filter(other => other.topic === problem.topic).length
      const sameMidterm = selected.filter(other => other.midterm === problem.midterm).length
      const focusBonus = problem.topic === options.focus && sameTopics < 3 ? 6 : 0
      const examBalance = midterms.length > 1 ? 2 * sameMidterm : 0
      return (problem.difficulty.toLowerCase() === target ? 4 : 0) + focusBonus - 3 * sameTopics - examBalance +
        (tieBreaks.get(problem.id) ?? 0)
    }
    alternatives.sort((a, b) => rank(b) - rank(a))
    selected.push(alternatives[0])
  }
  return selected.map((problem, i) => questionFor([problem], EXAM_POINTS[i]))
}

export function startExam(templateId: string, title: string, mode: ExamMode, duration: number, questions: ExamQuestion[], now = Date.now()): ExamSession {
  return {
    id: crypto.randomUUID(),
    templateId,
    title,
    mode,
    startedAt: now,
    deadlineAt: mode === 'timed' ? now + (Number.isFinite(duration) && duration > 0 ? duration : 120) * 60_000 : null,
    submittedAt: null,
    index: 0,
    questions,
    work: {},
    flagged: [],
    awards: {},
    mistakes: {},
  }
}

export function remainingSeconds(session: ExamSession, now = Date.now()): number | null {
  if (session.deadlineAt === null) return null
  return Math.max(0, Math.ceil((session.deadlineAt - (session.submittedAt ?? now)) / 1_000))
}

export function formatRemaining(seconds: number) {
  const hours = Math.floor(seconds / 3_600)
  const minutes = Math.floor(seconds % 3_600 / 60)
  return [hours, minutes, seconds % 60].map(value => String(value).padStart(2, '0')).join(':')
}

export function answered(question: ExamQuestion, work: ExamSession['work']) {
  return question.parts.every(part => Boolean(work[part.problemId]?.trim()))
}

export function updateAward(awards: ExamSession['awards'], part: ExamPart, index: number, score: number): ExamSession['awards'] {
  const marks = [...(awards[part.problemId] ?? [])]
  const cap = part.rubric[index]?.points
  if (cap === undefined || !Number.isFinite(score)) return awards
  while (marks.length < index) marks.push(-1)
  marks[index] = Math.max(0, Math.min(Math.round(score * 2) / 2, cap))
  return { ...awards, [part.problemId]: marks }
}

function partScore(part: ExamPart, awards: ExamSession['awards']): number | null {
  const marks = awards[part.problemId]
  if (marks?.length !== part.rubric.length || marks.some(mark => mark < 0)) return null
  return marks.reduce((sum, mark) => sum + mark, 0)
}

export function recordedScore(question: ExamQuestion, awards: ExamSession['awards']): number | null {
  const partScores = question.parts.map(part => partScore(part, awards))
  return partScores.every(score => score !== null) ? partScores.reduce((sum, score) => sum + score, 0) : null
}

export function scoreQuestion(awards: ExamSession['awards'], question: ExamQuestion, fullCredit: boolean) {
  return {
    ...awards,
    ...Object.fromEntries(question.parts.map(part => [
      part.problemId,
      part.rubric.map(criterion => fullCredit ? criterion.points : 0),
    ])),
  }
}

export function summarizeExam(session: ExamSession) {
  const topics: Record<string, { score: number; max: number }> = Object.create(null)
  const subtopics: Record<string, { score: number; max: number }> = Object.create(null)
  const mistakes: Record<string, number> = Object.create(null)
  let score = 0
  let scored = 0
  for (const question of session.questions) {
    const award = recordedScore(question, session.awards)
    if (award !== null) {
      score += award
      scored++
    }
    for (const part of question.parts) {
      const mark = partScore(part, session.awards)
      if (mark === null) continue
      const aggregate = topics[part.topic] ??= { score: 0, max: 0 }
      aggregate.score += mark
      aggregate.max += part.points
      const detail = subtopics[part.subtopic] ??= { score: 0, max: 0 }
      detail.score += mark
      detail.max += part.points
    }
  }
  for (const categories of Object.values(session.mistakes)) {
    for (const category of categories) mistakes[category] = (mistakes[category] ?? 0) + 1
  }
  return { topics, subtopics, mistakes, score, scored }
}

const localDateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Qyzylorda',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export function localExamDate(time: number) {
  const parts = localDateFormat.formatToParts(time)
  return ['year', 'month', 'day'].map(type => parts.find(part => part.type === type)?.value).join('-')
}

export function examResults(sessions: ExamSession[]) {
  return sessions.flatMap(session => {
    const { topics, mistakes, score, scored } = summarizeExam(session)
    return session.submittedAt !== null && scored === EXAM_POINTS.length ? [{
      id: session.id,
      date: localExamDate(session.submittedAt),
      title: session.title,
      score,
      max: EXAM_MAX,
      topics,
      mistakes,
      submittedAt: session.submittedAt,
    }] : []
  }).sort((a, b) => a.submittedAt - b.submittedAt).map(({ submittedAt: _submittedAt, ...result }) => result)
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function timestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 8_640_000_000_000_000
}

function pointValue(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value * 2) && value > 0 && value <= EXAM_MAX
}

function isCriterion(value: unknown): value is RubricCriterion {
  return record(value) && pointValue(value.points) && Array.isArray(value.steps) &&
    value.steps.length > 0 && value.steps.every(step => typeof step === 'string')
}

function isPart(value: unknown): value is ExamPart {
  return record(value) && typeof value.problemId === 'string' && /^[A-Z][A-Z0-9-]{1,30}$/.test(value.problemId) &&
    typeof value.topic === 'string' && /^[a-z0-9-]+$/.test(value.topic) &&
    typeof value.subtopic === 'string' && /^[a-z0-9-]+$/.test(value.subtopic) && pointValue(value.points) &&
    Array.isArray(value.rubric) && value.rubric.length > 0 && value.rubric.every(isCriterion) &&
    value.rubric.reduce((sum, criterion) => sum + criterion.points, 0) === value.points
}

function isQuestion(value: unknown, index: number): value is ExamQuestion {
  return record(value) && value.points === EXAM_POINTS[index] && Array.isArray(value.parts) &&
    value.parts.length > 0 && value.parts.every(isPart) &&
    value.parts.reduce((sum, part) => sum + part.points, 0) === value.points
}

export function isExamSession(value: unknown): value is ExamSession {
  if (!record(value) || typeof value.id !== 'string' || !value.id || typeof value.templateId !== 'string' ||
      typeof value.title !== 'string' || !value.title || !timestamp(value.startedAt) ||
      (value.submittedAt !== null && (!timestamp(value.submittedAt) || value.submittedAt < value.startedAt)) ||
      (value.mode === 'untimed' ? value.deadlineAt !== null :
        value.mode !== 'timed' || !timestamp(value.deadlineAt) || value.deadlineAt <= value.startedAt) ||
      typeof value.index !== 'number' || !Number.isInteger(value.index) || value.index < 0 || value.index >= EXAM_POINTS.length ||
      !Array.isArray(value.questions) || value.questions.length !== EXAM_POINTS.length || !value.questions.every(isQuestion) ||
      !Array.isArray(value.flagged) || !value.flagged.every(index => Number.isInteger(index) && index >= 0 && index < EXAM_POINTS.length) ||
      !record(value.work) || !record(value.awards) || !record(value.mistakes)) return false

  const parts = value.questions.flatMap(question => question.parts)
  const byId = new Map(parts.map(part => [part.problemId, part]))
  if (byId.size !== parts.length || (value.submittedAt === null &&
      (Object.keys(value.awards).length || Object.keys(value.mistakes).length))) return false

  return Object.entries(value.work).every(([id, answer]) => byId.has(id) && typeof answer === 'string') &&
    Object.entries(value.mistakes).every(([id, categories]) => byId.has(id) && Array.isArray(categories) &&
      categories.every(category => typeof category === 'string')) &&
    Object.entries(value.awards).every(([id, marks]) => {
      const part = byId.get(id)
      return part && Array.isArray(marks) && marks.length <= part.rubric.length &&
        marks.every((mark, i) => typeof mark === 'number' && Number.isInteger(mark * 2) &&
          (mark === -1 || (mark >= 0 && mark <= part.rubric[i].points)))
    })
}
