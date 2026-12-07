import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, ClipboardCheck, Clock, Flag, ListChecks,
  Play, SlidersHorizontal, Trophy,
} from 'lucide-react'
import { MathText } from '../../components/MathText'
import { MISTAKE_CATEGORIES, PROBLEMS, subtopicTitle, topicTitle } from '../../core/content'
import type { Problem } from '../../core/types'
import {
  answered, buildCustom, buildPreset, EXAM_MAX, EXAM_TEMPLATES, examResults, formatRemaining, localExamDate,
  recordedScore, remainingSeconds, scoreQuestion, startExam, summarizeExam, updateAward,
  type CustomOptions, type ExamMode, type ExamPart, type ExamSession,
} from './examEngine'
import './exams.css'

interface ExamsProps {
  sessions: ExamSession[]
  onChange: (next: ExamSession[]) => void
  problems: Problem[]
  duration: number
  onPractice: (ids: string[], initialId?: string) => void
}

const archivedProblems = new Map(PROBLEMS.map(problem => [problem.id, problem]))

export function Exams({ sessions, onChange, problems, duration, onPractice }: ExamsProps) {
  const [selectedId, setSelectedId] = useState<string | null>()
  const [mode, setMode] = useState<ExamMode>('timed')
  const [custom, setCustom] = useState(false)
  const [options, setOptions] = useState<CustomOptions>({ midterm: 'all', focus: '', harder: false })
  const [error, setError] = useState('')
  const active = sessions.find(session => selectedId === undefined ? session.submittedAt === null : session.id === selectedId)
  const available = useMemo(() => new Map(problems.map(problem => [problem.id, problem])), [problems])
  const scopes = useMemo(() => [...new Set(problems.filter(problem => options.midterm === 'all' ||
    String(problem.midterm) === options.midterm).map(problem => problem.topic))], [problems, options.midterm])
  const presets = useMemo(() => EXAM_TEMPLATES.map(template => ({ template, paper: buildPreset(template, problems) })), [problems])

  function open(session: ExamSession) {
    setSelectedId(session.id)
    setError('')
  }

  function create(id: string, title: string, paper: ReturnType<typeof buildPreset>) {
    if (!paper) {
      setError('The selected scope needs at least ten available problems to build a 40-point exam.')
      return
    }
    const session = startExam(id, title, mode, duration, paper)
    onChange([session, ...sessions])
    open(session)
  }

  if (active) {
    return (
      <ExamPaper
        key={active.id}
        session={active}
        available={available}
        update={changes => {
          if (selectedId === undefined) setSelectedId(active.id)
          onChange(sessions.map(session => session.id === active.id ? { ...session, ...changes } : session))
        }}
        onBack={() => setSelectedId(null)}
        onPractice={onPractice}
      />
    )
  }

  return (
    <div className="exam-stack">
      <section className="panel exam-library-header">
        <div className="exam-header-copy">
          <h1>Mock exams</h1>
          <p className="muted">Original generated practice exams. Each paper is worth {EXAM_MAX} points.</p>
        </div>
        <div className="exam-toolbar">
          <div className="exam-segment" role="group" aria-label="Exam mode">
            <button type="button" aria-pressed={mode === 'timed'} onClick={() => setMode('timed')}><Clock size={16} /> Timed</button>
            <button type="button" aria-pressed={mode === 'untimed'} onClick={() => setMode('untimed')}>Untimed practice</button>
          </div>
          <button className="btn btn-secondary" type="button" aria-expanded={custom} onClick={() => { setCustom(value => !value); setError('') }}>
            <SlidersHorizontal size={17} /> Custom mock
          </button>
        </div>
      </section>

      {custom && (
        <section className="panel exam-custom">
          <h2>Build a custom mock</h2>
          <p className="muted">Select a scope and a topic to emphasize. A paper uses ten enabled problems.</p>
          <div className="exam-custom-fields">
            <label>
              Curriculum scope
              <select className="field" value={options.midterm} onChange={event => setOptions({ ...options, midterm: event.target.value as CustomOptions['midterm'], focus: '' })}>
                <option value="all">Both midterms</option>
                <option value="1">Midterm 1</option>
                <option value="2">Midterm 2</option>
              </select>
            </label>
            <label>
              Topic emphasis
              <select className="field" value={options.focus} onChange={event => setOptions({ ...options, focus: event.target.value })}>
                <option value="">Balanced across topics</option>
                {scopes.map(scope => <option key={scope} value={scope}>{topicTitle(scope)}</option>)}
              </select>
            </label>
            <label>
              Difficulty mix
              <select className="field" value={options.harder ? 'harder' : 'balanced'} onChange={event => setOptions({ ...options, harder: event.target.value === 'harder' })}>
                <option value="balanced">Balanced</option>
                <option value="harder">More hard and mixed</option>
              </select>
            </label>
            <button className="btn btn-primary" type="button" onClick={() => create('custom', 'Custom mock', buildCustom(problems, options))}><Play size={15} /> Start custom mock</button>
          </div>
          {error && <p className="exam-alert" role="alert">{error}</p>}
        </section>
      )}

      <div className="exam-card-grid">
        {presets.map(({ template, paper }) => {
          const draft = sessions.find(session => session.templateId === template.id && session.submittedAt === null)
          const diagnostic = template.id === 'diagnostic'
          return (
            <article className={`panel exam-preset ${diagnostic ? 'exam-preset-primary' : ''}`} key={template.id}>
              <div className="exam-card-symbol">{diagnostic ? <ClipboardCheck size={22} /> : <ListChecks size={20} />}</div>
              <h2>{template.title}</h2>
              <p className="muted">{template.description}</p>
              <div className="exam-preset-meta muted">
                <span>{EXAM_MAX} points</span><span>10 questions</span><span>{mode === 'timed' ? `${duration} min` : 'Untimed'}</span>
              </div>
              {!paper && !draft && <p className="exam-alert">A required method is disabled in the current curriculum. A custom mock can use the remaining topics.</p>}
              <button
                className={`btn ${diagnostic ? 'btn-primary' : 'btn-secondary'}`}
                type="button"
                disabled={!paper && !draft}
                aria-label={draft ? `Resume ${template.title}` : `Start ${template.title}`}
                onClick={() => draft ? open(draft) : create(template.id, template.title, paper)}
              >
                {draft ? 'Resume exam' : diagnostic ? 'Start diagnostic' : 'Start exam'} <ArrowRight size={15} />
              </button>
            </article>
          )
        })}
      </div>

      <ExamHistory sessions={sessions} onOpen={open} />
    </div>
  )
}

function ExamHistory({ sessions, onOpen }: { sessions: ExamSession[]; onOpen: (session: ExamSession) => void }) {
  const history = examResults(sessions)
  return (
    <section className="panel exam-history">
      <div className="exam-history-heading">
        <div className="exam-card-symbol"><Trophy size={19} /></div>
        <h2>Exam history</h2>
      </div>
      {!sessions.length && <p className="muted">Your submitted exams and self-awarded scores will appear here.</p>}
      {history.length > 0 && (
        <div className="exam-history-chart" role="list" aria-label="Mock examination score history">
          {history.map(result => (
            <div className="exam-chart-row" role="listitem" key={result.id}>
              <span>{result.title} <small className="muted">{result.date}</small></span>
              <span className="exam-bar" aria-hidden="true"><span style={{ width: `${result.score / result.max * 100}%` }} /></span>
              <strong>{result.score}/{result.max}</strong>
            </div>
          ))}
        </div>
      )}
      {sessions.length > 0 && (
        <ul className="exam-history-list">
          {[...sessions].sort((a, b) => b.startedAt - a.startedAt).map(session => {
            const result = history.find(item => item.id === session.id)
            return (
              <li key={session.id}>
                <div><strong>{session.title}</strong><span className="muted">{localExamDate(session.startedAt)} · {session.mode === 'timed' ? 'Timed' : 'Untimed'}</span></div>
                <span className="badge">{result ? `${result.score}/${result.max}` : session.submittedAt !== null ? 'Awaiting scoring' : 'In progress'}</span>
                <button className="btn btn-quiet" aria-label={`${session.submittedAt !== null ? 'Review' : 'Resume'} ${session.title}`} onClick={() => onOpen(session)}>
                  {session.submittedAt !== null ? 'Review' : 'Resume'} <ArrowRight size={15} />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

interface PaperProps {
  session: ExamSession
  available: Map<string, Problem>
  update: (changes: Partial<ExamSession>) => void
  onBack: () => void
  onPractice: ExamsProps['onPractice']
}

function ExamPaper({ session, available, update, onBack, onPractice }: PaperProps) {
  const submitted = session.submittedAt !== null
  const [now, setNow] = useState(Date.now)
  const [showConfirmation, setShowConfirmation] = useState(false)
  const index = session.index
  const question = session.questions[index]
  const flagged = session.flagged.includes(index)
  const remaining = remainingSeconds(session, now)
  const expired = remaining === 0
  const answeredCount = session.questions.filter(item => answered(item, session.work)).length
  const currentScore = recordedScore(question, session.awards)

  useEffect(() => {
    if (!session.deadlineAt || submitted) return
    function tick() { setNow(Date.now()) }
    tick()
    const timer = window.setInterval(tick, 500)
    window.addEventListener('focus', tick)
    return () => { window.clearInterval(timer); window.removeEventListener('focus', tick) }
  }, [session.deadlineAt, submitted])

  function navigate(next: number) {
    update({ index: next })
    document.getElementById('exam-question-heading')?.focus()
  }

  function setWork(problemId: string, value: string) {
    if (remainingSeconds(session) === 0) return
    update({ work: { ...session.work, [problemId]: value } })
  }

  function setFlag() {
    if (remainingSeconds(session) === 0) return
    update({ flagged: flagged ? session.flagged.filter(value => value !== index) : [...session.flagged, index] })
  }

  function submit() {
    update({ submittedAt: Date.now(), index: 0 })
    setShowConfirmation(false)
    document.getElementById('exam-question-heading')?.focus()
  }

  return (
    <div className="exam-stack">
      <header className="panel exam-paper-heading">
        <div>
          <button className="btn btn-quiet" type="button" onClick={onBack}><ArrowLeft size={16} /> All exams</button>
          <h1>{session.title}</h1>
          <p className="muted">{submitted ? 'Review and score' : session.mode === 'timed' ? 'Timed exam' : 'Untimed practice'} · {EXAM_MAX} points</p>
        </div>
        {!submitted && (
          <div className="exam-paper-actions">
            {remaining !== null && <span className={`exam-time ${remaining <= 300 ? 'exam-time-low' : ''}`} role="timer" aria-label="Time remaining"><Clock size={18} /> {formatRemaining(remaining)}</span>}
            <button className="btn btn-primary" type="button" onClick={() => setShowConfirmation(true)}>Submit exam <ArrowRight size={16} /></button>
          </div>
        )}
      </header>

      {!submitted && expired && <p className="panel exam-expired" role="status">Time has ended. Your saved work is ready to submit.</p>}
      {!submitted && showConfirmation && (
        <section className="panel exam-confirm" aria-labelledby="exam-confirm-heading">
          <div>
            <h3 id="exam-confirm-heading">Submit this exam?</h3>
            <p className="muted">You answered {answeredCount} of {session.questions.length} questions. Submission locks your work and reveals the model solutions.</p>
          </div>
          <div className="exam-toolbar">
            <button className="btn btn-secondary" type="button" onClick={() => setShowConfirmation(false)}>Keep reviewing</button>
            <button className="btn btn-primary" autoFocus type="button" onClick={submit}>Confirm submission</button>
          </div>
        </section>
      )}

      {submitted && <ReviewSummary session={session} available={available} onPractice={onPractice} />}

      <div className="exam-paper-grid">
        <section className="panel exam-question">
          <div className="exam-question-heading">
            <h3 id="exam-question-heading" tabIndex={-1}>Question {index + 1} of {session.questions.length}</h3>
            <span className="badge">{currentScore === null ? `${question.points} points` : `${currentScore}/${question.points} points`}</span>
          </div>
          {question.parts.map((part, partIndex) => {
            const problem = available.get(part.problemId) ?? archivedProblems.get(part.problemId)
            return (
              <div className="exam-question-part" key={part.problemId}>
                {(submitted || question.parts.length > 1) && (
                  <div className="exam-question-topic">
                    <span>{question.parts.length > 1 && `Part ${String.fromCharCode(65 + partIndex)}`}{submitted && question.parts.length > 1 && ' · '}{submitted && subtopicTitle(part.subtopic)}</span>
                    {question.parts.length > 1 && <span className="muted">{part.points} points</span>}
                  </div>
                )}
                {problem ? <MathText className="exam-statement" text={problem.question} /> : <p className="muted">Problem {part.problemId} is unavailable in this version.</p>}
                {submitted ? (
                  <RubricPart session={session} part={part} problem={problem} update={update} />
                ) : (
                  <label className="exam-answer-field">
                    Your work {question.parts.length > 1 && `for part ${String.fromCharCode(65 + partIndex)}`}
                    <textarea
                      className="field"
                      rows={9}
                      value={session.work[part.problemId] ?? ''}
                      spellCheck={false}
                      readOnly={expired}
                      onChange={event => setWork(part.problemId, event.target.value)}
                      placeholder="Record your steps and final answer. Your work is saved as you type."
                    />
                  </label>
                )}
              </div>
            )
          })}
          <div className="exam-question-footer">
            <button className="btn btn-secondary" disabled={index === 0} onClick={() => navigate(index - 1)}><ChevronLeft size={16} /> Previous</button>
            {!submitted && <button className="btn btn-quiet" aria-pressed={flagged} disabled={expired} onClick={setFlag}><Flag size={16} fill={flagged ? 'currentColor' : 'none'} /> {flagged ? 'Marked for review' : 'Mark for review'}</button>}
            {submitted && (
              <div className="exam-toolbar exam-quick-score">
                <button className="btn btn-quiet" onClick={() => update({ awards: scoreQuestion(session.awards, question, false) })}>Award zero</button>
                <button className="btn btn-secondary" onClick={() => update({ awards: scoreQuestion(session.awards, question, true) })}>Award full credit</button>
              </div>
            )}
            <button className="btn btn-secondary" disabled={index === session.questions.length - 1} onClick={() => navigate(index + 1)}>Next <ChevronRight size={16} /></button>
          </div>
        </section>

        <nav className="panel exam-question-nav" aria-label="Exam questions">
          <h3>Questions</h3>
          <p className="muted">{submitted ? `${summarizeExam(session).scored} of ${session.questions.length} graded` : `${answeredCount} of ${session.questions.length} answered`}</p>
          <div className="exam-question-buttons">
            {session.questions.map((item, itemIndex) => {
              const itemFlag = session.flagged.includes(itemIndex)
              const complete = submitted ? recordedScore(item, session.awards) !== null : answered(item, session.work)
              return (
                <button
                  type="button"
                  className={`exam-number ${complete ? 'exam-number-complete' : ''}`}
                  aria-current={index === itemIndex ? 'step' : undefined}
                  aria-label={`Question ${itemIndex + 1}${complete ? submitted ? ', graded' : ', answered' : ''}${itemFlag ? ', marked for review' : ''}`}
                  onClick={() => navigate(itemIndex)}
                  key={itemIndex}
                >
                  {itemIndex + 1}{itemFlag ? <Flag size={10} /> : complete ? <Check size={10} /> : null}
                </button>
              )
            })}
          </div>
        </nav>
      </div>
    </div>
  )
}

function RubricPart({ session, part, problem, update }: {
  session: ExamSession
  part: ExamPart
  problem?: Problem
  update: PaperProps['update']
}) {
  const marks = session.awards[part.problemId] ?? []
  const categories = session.mistakes[part.problemId] ?? []
  return (
    <div className="exam-review-part">
      <details className="exam-details">
        <summary>Your submitted work</summary>
        {session.work[part.problemId]?.trim() ? <MathText text={session.work[part.problemId]} /> : <p className="muted">No written work was saved for this part.</p>}
      </details>
      <section aria-label="Model solution and partial credit" className="exam-rubric">
        <h4>Model solution and partial credit</h4>
        <ol>
          {part.rubric.map((criterion, stepIndex) => (
            <li key={stepIndex}>
              <div>
                <strong>Step {stepIndex + 1}</strong>
                {criterion.steps.map((step, i) => <MathText key={i} text={step} />)}
              </div>
              <label>
                <span className="muted">Award points</span>
                <select
                  className="field"
                  aria-label={`Points for ${part.problemId}, step ${stepIndex + 1}`}
                  value={marks[stepIndex] === undefined || marks[stepIndex] < 0 ? '' : marks[stepIndex]}
                  onChange={event => update({ awards: updateAward(session.awards, part, stepIndex, Number(event.target.value)) })}
                >
                  <option value="" disabled>Unscored</option>
                  {Array.from({ length: criterion.points * 2 + 1 }, (_, points) => (
                    <option value={points / 2} key={points}>{points / 2} / {criterion.points}</option>
                  ))}
                </select>
              </label>
            </li>
          ))}
        </ol>
        {problem && (
          <div className="exam-model-answer">
            <h4>Final answer</h4><MathText text={problem.answer} />
            <h4>Verification</h4><MathText text={problem.verify} />
          </div>
        )}
      </section>
      <details className="exam-details">
        <summary>Mistake categories {categories.length > 0 && <span className="badge">{categories.length}</span>}</summary>
        <div className="exam-category-options">
          {MISTAKE_CATEGORIES.map(category => (
            <label key={category}>
              <input
                type="checkbox"
                checked={categories.includes(category)}
                onChange={event => {
                  const next = event.target.checked ? [...categories, category] : categories.filter(item => item !== category)
                  update({ mistakes: { ...session.mistakes, [part.problemId]: next } })
                }}
              /> {category}
            </label>
          ))}
        </div>
      </details>
    </div>
  )
}

function ReviewSummary({ session, available, onPractice }: Pick<PaperProps, 'session' | 'available' | 'onPractice'>) {
  const summary = summarizeExam(session)
  const complete = summary.scored === session.questions.length
  const topicScores = Object.entries(summary.topics).sort((a, b) => a[1].score / a[1].max - b[1].score / b[1].max)
  const mistakes = Object.entries(summary.mistakes).sort((a, b) => b[1] - a[1])
  const missed = session.questions.flatMap(question => question.parts.filter(part => {
    const marks = session.awards[part.problemId]
    return marks?.length === part.rubric.length && marks.every(mark => mark >= 0) &&
      marks.reduce((a, b) => a + b, 0) < part.points && available.has(part.problemId)
  }).map(part => part.problemId))
  const priorities = Object.entries(summary.subtopics)
    .filter(([, result]) => result.score < result.max)
    .sort(([, first], [, second]) => {
      const byAccuracy = first.score / first.max - second.score / second.max
      return byAccuracy || (second.max - second.score) - (first.max - first.score)
    })
    .slice(0, 3)

  return (
    <section className="panel exam-review-summary">
      <div className="exam-review-lead">
        <div>
          <h3>{complete ? 'Exam score' : 'Partial-credit review'}</h3>
          <p className="muted">{summary.scored} of {session.questions.length} questions graded</p>
        </div>
        <div className="exam-toolbar">
          {complete && <strong className="exam-total">{summary.score}<small>/{EXAM_MAX}</small></strong>}
          {missed.length > 0 && <button className="btn btn-secondary" onClick={() => onPractice(missed)}>Retry missed questions <ArrowRight size={16} /></button>}
        </div>
      </div>
      {topicScores.length > 0 && (
        <div className="exam-summary-grid">
          <div>
            <h4>Performance by topic</h4>
            <ul className="exam-summary-list">
              {topicScores.map(([topic, result]) => <li key={topic}><span>{topicTitle(topic)}</span><strong>{result.score}/{result.max}</strong></li>)}
            </ul>
          </div>
          <div>
            <h4>Priorities for your next study days</h4>
            {priorities.length === 0 && <p className="muted">Full credit so far on the topics you scored.</p>}
            {priorities.map(([subtopic, result]) => {
              const related = [...available.values()]
                .filter(problem => (problem.subtopic === subtopic || problem.tags.includes(subtopic)) &&
                  !session.questions.some(question => question.parts.some(part => part.problemId === problem.id)))
                .slice(0, 4).map(problem => problem.id)
              return (
                <div className="exam-priority" key={subtopic}>
                  <div><strong>{subtopicTitle(subtopic)}</strong><small className="muted">{result.max - result.score} points to recover</small></div>
                  {related.length > 0 && <button className="btn btn-quiet" aria-label={`Practice ${subtopicTitle(subtopic)}`} onClick={() => onPractice(related)}>Practice <ArrowRight size={14} /></button>}
                </div>
              )
            })}
          </div>
        </div>
      )}
      {mistakes.length > 0 && (
        <div className="exam-review-mistakes">
          <h4>Recorded mistake types</h4>
          <div className="exam-toolbar">{mistakes.map(([category, count]) => <span key={category} className="badge">{category} · {count}</span>)}</div>
        </div>
      )}
    </section>
  )
}
