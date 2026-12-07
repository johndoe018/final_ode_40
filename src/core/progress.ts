import { EXAM_DATE, TOPICS } from './content'
import type { Attempt, ErrorRecord, MistakeInput, Problem, ProblemProgress } from './types'

const studyDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Qyzylorda', year: 'numeric', month: '2-digit', day: '2-digit',
})

export function today(date = new Date()) {
  return studyDateFormatter.format(date)
}

export function addDays(date: string, days: number) {
  const time = new Date(`${date}T00:00:00Z`)
  time.setUTCDate(time.getUTCDate() + days)
  return time.toISOString().slice(0, 10)
}

export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)
}

export function revisionDate(days: number, from = today()) {
  return [addDays(from, days), EXAM_DATE].sort()[0]
}

export function emptyProgress(): ProblemProgress {
  return {
    status: 'Not started', attempts: [], notes: '', scratchpad: '', bookmarked: false,
    elapsed: 0, hintLevel: 0, answerShown: false, solutionShown: false,
  }
}

export function isRevisionDue(progress: ProblemProgress | undefined, date = today()) {
  return Boolean(progress?.due && progress.due <= date)
}

export function recordAttempt(progress: ProblemProgress, attempt: Omit<Attempt, 'wasDue'>): ProblemProgress {
  const date = today(new Date(attempt.date))
  const attempts = [...progress.attempts, { ...attempt, wasDue: isRevisionDue(progress, date) }]
  const independentSessions = new Set(attempts.filter(item => item.correct && !item.assisted).map(item => item.sessionId))
  const strong = attempt.correct && !attempt.assisted
  const mastered = strong && independentSessions.size >= 2
  const interval = strong ? (mastered || attempts.length === 1 ? 3 : 2) : 1
  return {
    ...progress, attempts, due: revisionDate(interval, date),
    status: !attempt.correct ? 'Incorrect' : attempt.assisted ? 'Solved with hints' : mastered ? 'Mastered' : 'Solved independently',
    timerStartedAt: undefined, elapsed: 0,
  }
}

export function recordMistake(errors: ErrorRecord[], problemId: string, mistake: MistakeInput, date = today()) {
  const categories = [...new Set(mistake.categories)].sort()
  if (!categories.length) return errors
  const existing = errors.find(error => error.problemId === problemId
    && [...error.categories].sort().join('|') === categories.join('|'))
  const entry: ErrorRecord = {
    id: existing?.id ?? crypto.randomUUID(), problemId, date, categories,
    incorrectStep: mistake.incorrectStep || existing?.incorrectStep || '',
    correctStep: mistake.correctStep || existing?.correctStep || '',
    explanation: mistake.explanation || existing?.explanation || '',
    repetitions: (existing?.repetitions ?? 0) + 1,
    nextRevision: revisionDate(1, date),
  }
  return [entry, ...errors.filter(error => error.id !== entry.id)]
}

export function percentage(numerator: number, denominator: number) {
  return denominator ? Math.round(numerator / denominator * 100) : null
}

export function summarize(problems: Problem[], progress: Record<string, ProblemProgress>) {
  const observed = problems.map(problem => ({ problem, progress: progress[problem.id] }))
  const attempted = observed.filter(entry => entry.progress?.attempts.length)
  const attempts = attempted.flatMap(entry => entry.progress.attempts)
  const independent = attempts.filter(attempt => !attempt.assisted)
  const assisted = attempts.filter(attempt => attempt.assisted)
  const mastered = observed.filter(entry => entry.progress?.status === 'Mastered').length
  const firstCorrect = attempted.filter(entry => entry.progress.attempts[0].correct).length
  const totalSeconds = attempts.reduce((sum, attempt) => sum + attempt.seconds, 0)
  const due = observed.filter(entry => isRevisionDue(entry.progress)).length
  const revisionAttempts = attempts.filter(attempt => attempt.wasDue)
  const revised = observed.filter(entry => entry.progress?.attempts.some(attempt => attempt.wasDue)).length

  const topics = TOPICS.map(topic => {
    const entries = observed.filter(entry => entry.problem.topic === topic.id)
    const topicAttempts = entries.flatMap(entry => entry.progress?.attempts ?? [])
    return {
      ...topic, total: entries.length,
      attempted: entries.filter(entry => entry.progress?.attempts.length).length,
      independent: entries.filter(entry => entry.progress?.attempts.some(attempt => attempt.correct && !attempt.assisted)).length,
      mastered: entries.filter(entry => entry.progress?.status === 'Mastered').length,
      accuracy: percentage(topicAttempts.filter(attempt => attempt.correct).length, topicAttempts.length),
      minutes: topicAttempts.reduce((sum, attempt) => sum + attempt.seconds, 0) / 60,
    }
  })

  return {
    attempted: attempted.length, attempts: attempts.length, mastered, due, revised, totalSeconds,
    independentSolved: attempted.filter(entry => entry.progress.attempts.some(attempt => attempt.correct && !attempt.assisted)).length,
    firstAccuracy: percentage(firstCorrect, attempted.length),
    independentAccuracy: percentage(independent.filter(attempt => attempt.correct).length, independent.length),
    assistedAccuracy: percentage(assisted.filter(attempt => attempt.correct).length, assisted.length),
    averageMinutes: attempts.length ? totalSeconds / attempts.length / 60 : null,
    revisionCompletion: percentage(revisionAttempts.length, revisionAttempts.length + due),
    topics,
  }
}

export function countMistakes(errors: ErrorRecord[], additional: Record<string, number> = {}) {
  const counts = { ...additional }
  for (const error of errors) {
    for (const category of error.categories) counts[category] = (counts[category] ?? 0) + error.repetitions
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
}

export function recommend(
  problems: Problem[],
  progress: Record<string, ProblemProgress>,
  mockTopics: Record<string, { score: number; max: number }> = {},
) {
  const topicStats = summarize(problems, progress).topics
  const incorrect = problems.filter(problem => progress[problem.id]?.status === 'Incorrect')
  const prerequisites = new Set(incorrect.flatMap(problem => problem.prerequisites))
  const open = problems.filter(problem => progress[problem.id]?.status !== 'Mastered' || isRevisionDue(progress[problem.id]))
  return open.map(problem => {
    const state = progress[problem.id]
    const practice = topicStats.find(topic => topic.id === problem.topic)?.accuracy ?? 100
    const mock = mockTopics[problem.topic]
    const examAccuracy = mock?.max ? (mock.score / mock.max) * 100 : 100
    const weak = Math.min(practice, examAccuracy)
    if (weak < 65 && (!state?.attempts.length || state.status === 'Incorrect' || isRevisionDue(state))) {
      return { problem, score: 500 - weak, reason: mock && examAccuracy <= practice ? 'Your latest scored mock shows this topic needs attention.' : 'Your practice accuracy is low for this topic.' }
    }
    if (state?.status === 'Incorrect' && isRevisionDue(state)) return { problem, score: 420, reason: 'You missed this problem and its retry is due.' }
    if (!state?.attempts.length && (prerequisites.has(problem.subtopic) || prerequisites.has(problem.topic))) return { problem, score: 400, reason: 'This builds a prerequisite for a problem you missed.' }
    if (isRevisionDue(state)) return { problem, score: 300, reason: 'Its scheduled revision date has arrived.' }
    if (!state?.attempts.length && problem.difficulty === 'Mixed') return { problem, score: 200, reason: 'This mixed exercise practices several exam skills together.' }
    if (!state?.attempts.length) return { problem, score: 100, reason: 'This is an active syllabus problem you have yet to attempt.' }
    if (state?.status === 'Incorrect') return { problem, score: 70, reason: 'You missed this problem. You can retry ahead of its scheduled revision.' }
    return { problem, score: 0, reason: 'You can review this problem ahead of its scheduled revision.' }
  }).sort((a, b) => b.score - a.score || a.problem.minutes - b.problem.minutes || a.problem.id.localeCompare(b.problem.id))
}
