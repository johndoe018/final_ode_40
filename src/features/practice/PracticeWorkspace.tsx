import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react'
import { ArrowLeft, Bookmark, BookOpen, Check, ChevronLeft, ChevronRight, CircleHelp, Clock3, FileImage, Flag, Lightbulb, ListChecks, NotebookPen, Pause, Play, RotateCcw, SkipForward, X } from 'lucide-react'
import { MathText } from '../../components/MathText'
import { subtopicTitle, topicTitle } from '../../core/content'
import { isRevisionDue, revisionDate } from '../../core/progress'
import type { MistakeInput, Problem, ProblemProgress } from '../../core/types'
import { MistakeForm } from '../study/MistakeForm'
import { sectionLabel } from './bankFilters'
import { checkExpression } from './expression'
import { dateLabel, elapsedSeconds, statusTones, timerLabel } from './presentation'

type Props = {
  problem: Problem
  progress: ProblemProgress
  queue: string[]
  sessionId: string
  strictVerification: boolean
  onUpdate: (patch: Partial<ProblemProgress>) => void
  onAttempt: (correct: boolean, assisted: boolean, seconds: number, mistake?: MistakeInput) => void
  onMistake: (mistake: MistakeInput) => void
  onNavigate: (id: string) => void
  onClose: () => void
}

function verificationTasks(problem: Problem): string[] {
  if (problem.subtopic === 'classification') return [
    'Check the highest derivative to identify the order.',
    'For linearity, check every dependent-variable term and its coefficient.',
    'For a candidate solution, substitute on its stated interval.',
  ]
  if (problem.topic === 'first-order') return [
    'Check the standard form and where its coefficients are continuous.',
    'Check any equilibrium solutions or factors lost through division.',
    'Substitute into the original equation and check any initial condition.',
  ]
  if (problem.topic === 'theory') return [
    'Check the equation and the assumptions on the interval.',
    'Verify independence or any Wronskian argument used.',
    'Check the requested conclusion for the given functions or initial data.',
  ]
  if (problem.subtopic === 'matrix-algebra') return [
    'Recheck the entry signs and the order of matrix multiplication.',
    'Check the determinant sign. For an inverse, multiply to recover the identity.',
  ]
  if (problem.subtopic === 'eigendata') return [
    'Check the characteristic polynomial or the pivots used in elimination.',
    'For a 2 × 2 matrix, compare the eigenvalue sum and product with the trace and determinant.',
    'Substitute the computed vectors or unknowns into the defining equations.',
  ]
  if (problem.topic === 'systems' || problem.topic === 'fundamental') return [
    'Check eigenvalues and verify each eigenvector or Jordan chain used.',
    'Confirm any fundamental matrix is invertible and satisfies $\\Phi\'=A\\Phi$.',
    'Check $X\'=AX+F$ and the initial condition, when given.',
  ]
  if (problem.topic === 'scalar-variation') return [
    'Normalize the leading coefficient and check the Wronskian.',
    problem.subtopic === 'variation-second'
      ? 'Check the negative sign in $u_1\'=-y_2g/W$ and the positive sign in $u_2\'=y_1g/W$.'
      : 'Check the positions and signs in the linear system for the parameter derivatives.',
    'Substitute the particular solution and check the interval and any initial data.',
  ]
  return [
    'Check the characteristic roots, including their multiplicities.',
    ...(problem.topic === 'coefficients' ? ['Check the forcing trial and its resonance multiplier.'] : []),
    'Substitute into the original equation and check any initial conditions.',
  ]
}

async function compressPhoto(file: File): Promise<string> {
  if (file.size > 20 * 1024 * 1024) throw new Error('Choose an image smaller than 20 MB.')
  if (file.type && !['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'image/heic', 'image/heif'].includes(file.type)) {
    throw new Error('Choose a photo or screenshot in JPEG, PNG, WebP, GIF, or AVIF format.')
  }
  const url = URL.createObjectURL(file)
  try {
    const source = new Image()
    source.src = url
    await source.decode()
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d', { alpha: false })
    if (!context || !source.width || !source.height) throw new Error('The photo could not be opened.')
    for (const maxEdge of [1500, 1200, 960]) {
      const scale = Math.min(1, maxEdge / Math.max(source.width, source.height))
      canvas.width = Math.max(1, Math.round(source.width * scale))
      canvas.height = Math.max(1, Math.round(source.height * scale))
      context.fillStyle = '#fff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(source, 0, 0, canvas.width, canvas.height)
      for (const quality of [0.84, 0.7, 0.55]) {
        const result = canvas.toDataURL('image/jpeg', quality)
        if (result.startsWith('data:image/jpeg;') && result.length <= 340_000) return result
      }
    }
    throw new Error('This photo is too detailed to save locally. Try cropping to the handwritten work first.')
  } finally {
    URL.revokeObjectURL(url)
  }
}

function PracticeAttempt({ problem, progress, queue, strictVerification, onUpdate, onAttempt, onMistake, onNavigate, onClose }: Props) {
  const [now, setNow] = useState(Date.now)
  const [checked, setChecked] = useState<number[]>([])
  const [expression, setExpression] = useState('')
  const [expressionResult, setExpressionResult] = useState<ReturnType<typeof checkExpression> | null>(null)
  const [photoMessage, setPhotoMessage] = useState('')
  const [photoBusy, setPhotoBusy] = useState(false)
  const [mistakeMode, setMistakeMode] = useState<'attempt' | 'note' | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const mistakeDialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const photoInput = useId()
  const scratchpadId = useId()
  const notesId = useId()
  const checklistId = useId()
  const mistakeHeadingId = useId()
  const status = progress.status
  const active = status === 'Not started' || status === 'In progress'
  const assisted = progress.hintLevel > 0 || progress.answerShown || progress.solutionShown
  const running = progress.timerStartedAt !== undefined
  const position = queue.indexOf(problem.id)
  const previous = position > 0 ? queue[position - 1] : undefined
  const next = position >= 0 ? queue[position + 1] : undefined
  const checklist = verificationTasks(problem)
  const readyToMarkCorrect = !strictVerification || checked.length === checklist.length
  const seconds = elapsedSeconds(progress.elapsed, progress.timerStartedAt, now)

  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [])
  useEffect(() => {
    if (!running) return
    const interval = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(interval)
  }, [running])
  useEffect(() => {
    if (mistakeMode && !mistakeDialog.current?.open) mistakeDialog.current?.showModal()
  }, [mistakeMode])

  function update(patch: Partial<ProblemProgress>, startsWork = true) {
    onUpdate({ ...(startsWork && status === 'Not started' ? { status: 'In progress' } : {}), ...patch })
  }

  function pauseTimer() {
    if (running) update({ timerStartedAt: undefined, elapsed: elapsedSeconds(progress.elapsed, progress.timerStartedAt) })
  }

  function startTimer() {
    const start = Date.now()
    setNow(start)
    update({ timerStartedAt: start })
  }

  function newAttempt() {
    onUpdate({ status: 'In progress', elapsed: 0, timerStartedAt: undefined, hintLevel: 0, answerShown: false, solutionShown: false })
    setChecked([])
    setExpression('')
    setExpressionResult(null)
    setAnnouncement('New attempt started. Hints, answer, and solution are hidden.')
  }

  function closeMistakes() {
    mistakeDialog.current?.close()
    setMistakeMode(null)
  }

  function record(correct: boolean, mistake?: MistakeInput) {
    onAttempt(correct, assisted, elapsedSeconds(progress.elapsed, progress.timerStartedAt), mistake)
    setAnnouncement(correct ? 'Correct attempt recorded.' : 'Incorrect attempt recorded. A retry is scheduled.')
    closeMistakes()
  }

  function retryLater() {
    const due = revisionDate(1)
    onUpdate({ status: 'Needs revision', due, timerStartedAt: undefined, elapsed: elapsedSeconds(progress.elapsed, progress.timerStartedAt) })
    setAnnouncement(`Revision scheduled for ${dateLabel(due)}.`)
  }

  function skip() {
    onUpdate({ status: 'Skipped', timerStartedAt: undefined, elapsed: elapsedSeconds(progress.elapsed, progress.timerStartedAt) })
    setAnnouncement('Problem skipped.')
  }

  function navigate(id?: string) {
    if (!id) return
    pauseTimer()
    onNavigate(id)
  }

  async function savePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setPhotoBusy(true)
    setPhotoMessage('Preparing photo…')
    try {
      const photo = await compressPhoto(file)
      onUpdate({ photo })
      setPhotoMessage('Photo attached to this problem.')
    } catch (error) {
      setPhotoMessage(error instanceof DOMException ? 'The photo could not be opened. Try a JPEG or PNG image.' : error instanceof Error ? error.message : 'The photo could not be attached.')
    } finally {
      setPhotoBusy(false)
    }
  }

  return <section className="practice-workspace" aria-labelledby="workspace-title">
    <div className="practice-navigation">
      <button className="btn btn-quiet practice-back" type="button" onClick={() => { pauseTimer(); onClose() }}><ArrowLeft size={16} aria-hidden="true" />Problem Bank</button>
      <div className="practice-pager" role="group" aria-label="Practice session navigation">
        <button className="icon-btn" type="button" disabled={!previous} aria-label="Previous problem" title="Previous problem" onClick={() => navigate(previous)}><ChevronLeft size={18} aria-hidden="true" /></button>
        <span>{position >= 0 ? `${position + 1} of ${queue.length}` : 'Practice problem'}</span>
        <button className="icon-btn" type="button" disabled={!next} aria-label="Next problem" title="Next problem" onClick={() => navigate(next)}><ChevronRight size={18} aria-hidden="true" /></button>
      </div>
    </div>
    <header className="section-heading practice-heading">
      <div>
        <div className="practice-kicker"><span className="bank-problem-id">{problem.id}</span><span>Midterm {problem.midterm}</span><span>{subtopicTitle(problem.subtopic)}</span></div>
        <h1 ref={heading} id="workspace-title" tabIndex={-1}>{problem.title}</h1>
        <p>Original {problem.source.style}-style exercise · {sectionLabel(problem)}</p>
      </div>
      <button className="btn btn-secondary practice-bookmark" type="button" aria-pressed={progress.bookmarked} onClick={() => update({ bookmarked: !progress.bookmarked }, false)}>
        <Bookmark size={16} fill={progress.bookmarked ? 'currentColor' : 'none'} aria-hidden="true" />{progress.bookmarked ? 'Bookmarked' : 'Bookmark'}
      </button>
    </header>

    <div className="practice-layout">
      <article className="panel practice-problem">
        <div className="practice-problem-top">
          <div className="practice-problem-meta"><span className={`bank-difficulty bank-difficulty--${problem.difficulty.toLowerCase()}`}>{problem.difficulty}</span><span><Clock3 size={14} aria-hidden="true" />{problem.minutes} min</span><span>{problem.points} {problem.points === 1 ? 'point' : 'points'}</span></div>
          <span className={`practice-status practice-status--${statusTones[status]}`}><span aria-hidden="true" />{status}</span>
        </div>
        <MathText text={problem.question} className="practice-question" />
        <div className="practice-reveal-actions">
          <button className="btn btn-secondary" type="button" disabled={problem.hints.length === 0 || progress.hintLevel >= problem.hints.length} onClick={() => update({ hintLevel: progress.hintLevel + 1 })}><Lightbulb size={16} aria-hidden="true" />{progress.hintLevel ? `Show hint (${progress.hintLevel}/${problem.hints.length})` : 'Show hint'}</button>
          <button className="btn btn-secondary" type="button" disabled={progress.answerShown} onClick={() => update({ answerShown: true })}>Show final answer</button>
          <button className="btn btn-secondary" type="button" disabled={progress.solutionShown} onClick={() => update({ solutionShown: true })}><BookOpen size={15} aria-hidden="true" />Show full solution</button>
        </div>
        {progress.hintLevel > 0 && <div className="practice-reveal practice-hints" aria-live="polite"><h2><Lightbulb size={17} aria-hidden="true" />Hints</h2><ol>{problem.hints.slice(0, progress.hintLevel).map((hint, index) => <li key={index}><MathText text={hint} /></li>)}</ol></div>}
        {progress.answerShown && <div className="practice-reveal practice-answer"><h2>Final answer</h2><MathText text={problem.answer} /></div>}
        {progress.solutionShown && <div className="practice-reveal practice-solution"><h2>Worked solution</h2><ol>{problem.steps.map((step, index) => <li key={index}><MathText text={step} /></li>)}</ol>
          <div className="practice-solution-extra"><h3>Verification</h3><MathText text={problem.verify} /></div>
          {problem.mistakes.length > 0 && <div className="practice-solution-extra"><h3>Common mistakes</h3><ul>{problem.mistakes.map((mistake, index) => <li key={index}><MathText text={mistake} /></li>)}</ul></div>}
        </div>}
        {problem.check && <details className="practice-expression">
          <summary><CircleHelp size={16} aria-hidden="true" />Check an expression</summary>
          <form onSubmit={event => { event.preventDefault(); setExpressionResult(checkExpression(expression, problem.check!.expected, problem.check!.variable)) }}>
            <label htmlFor={`${checklistId}-expression`}>{problem.check.prompt ?? 'Type your expression'}</label>
            <p className="muted">Use {problem.check.variable ?? 'x'} as the variable. Enter fractions with / and powers with ^.</p>
            <div><input className="field" id={`${checklistId}-expression`} autoComplete="off" spellCheck={false} maxLength={180} value={expression} onChange={event => { setExpression(event.target.value); setExpressionResult(null) }} /><button className="btn btn-secondary" disabled={!expression.trim()}>Check</button></div>
            {expressionResult && <p role="status" className={`practice-expression-result practice-expression-result--${expressionResult}`}>
              {expressionResult === 'equivalent' ? 'Algebraically equivalent on their common domain. Check the required interval separately.' : expressionResult === 'different' ? 'The expressions differ. Recheck your calculations before grading.' : 'This checker accepts rational expressions with integer powers. Use the worked solution to compare other forms.'}
            </p>}
          </form>
        </details>}
      </article>

      <aside className="practice-side" aria-label="Work area">
        <section className="panel practice-timer" aria-labelledby="practice-timer-title">
          <h2 id="practice-timer-title"><Clock3 size={16} aria-hidden="true" />Timer</h2>
          <output className="practice-clock" aria-live="off" aria-label="Elapsed time">{timerLabel(seconds)}</output>
          <button className="btn btn-secondary" type="button" disabled={!active} onClick={running ? pauseTimer : startTimer}>
            {running ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}{running ? 'Pause timer' : 'Start timer'}
          </button>
        </section>
        <section className="panel practice-notes" aria-labelledby="practice-notes-title">
          <h2 id="practice-notes-title"><NotebookPen size={16} aria-hidden="true" />Work area</h2>
          <div className="practice-note-field"><label htmlFor={scratchpadId}>Scratchpad</label><textarea id={scratchpadId} className="field" rows={5} value={progress.scratchpad} placeholder="Work through the intermediate steps…" onChange={event => update({ scratchpad: event.target.value })} /></div>
          <div className="practice-note-field"><label htmlFor={notesId}>Notes</label><textarea id={notesId} className="field" rows={3} value={progress.notes} placeholder="Save a shortcut or a point to revisit…" onChange={event => update({ notes: event.target.value })} /></div>
          {progress.notes.includes('$') && <details><summary>Preview notes</summary><MathText text={progress.notes} /></details>}
          <div className="practice-photo">
            <h3>Handwritten work</h3>
            {progress.photo && <img src={progress.photo} alt={`Handwritten work for ${problem.title}`} />}
            <div className="practice-photo-actions">
              <input id={photoInput} className="practice-photo-input" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/heic,image/heif" disabled={photoBusy} onChange={savePhoto} />
              <label htmlFor={photoInput} className="btn btn-secondary"><FileImage size={15} aria-hidden="true" />{progress.photo ? 'Replace photo' : 'Upload photo'}</label>
              {progress.photo && <button className="btn btn-quiet" type="button" onClick={() => { update({ photo: undefined }, false); setPhotoMessage('Photo removed.') }}>Remove</button>}
            </div>
            <p className="muted" role="status">{photoMessage || 'Saved on this device.'}</p>
          </div>
        </section>
      </aside>

      <section className="panel practice-grading" aria-labelledby="self-grade-title">
        <header><h2 id="self-grade-title">Self-grade</h2>{progress.due && <span className={`bank-revision${isRevisionDue(progress) ? ' bank-revision--due' : ''}`}>{isRevisionDue(progress) ? 'Revision due' : `Revision ${dateLabel(progress.due)}`}</span>}</header>
        {active ? <>
          <details className="practice-checklist" open={strictVerification || undefined}>
            <summary><ListChecks size={17} aria-hidden="true" />Verification checklist{strictVerification && <span>Required</span>}</summary>
            <div>{checklist.map((task, index) => <label key={task}><input type="checkbox" checked={checked.includes(index)} onChange={event => { const enabled = event.target.checked; setChecked(values => enabled ? [...values, index] : values.filter(value => value !== index)) }} /><MathText text={task} /></label>)}</div>
          </details>
          <p id={checklistId} className="practice-grade-help muted">{strictVerification && !readyToMarkCorrect ? 'Complete the checklist to mark this attempt correct.' : assisted ? 'You revealed help. A correct result will count as assisted.' : 'Record your result after checking your work.'}</p>
          <div className="practice-grade-actions">
            <button className="btn btn-primary" type="button" disabled={!readyToMarkCorrect} aria-describedby={checklistId} onClick={() => record(true)}><Check size={16} aria-hidden="true" />Mark correct</button>
            <button className="btn btn-secondary" type="button" onClick={() => { pauseTimer(); setMistakeMode('attempt') }}><X size={16} aria-hidden="true" />Mark incorrect</button>
            <button className="btn btn-quiet" type="button" onClick={retryLater}><RotateCcw size={15} aria-hidden="true" />Retry later</button>
            <button className="btn btn-quiet" type="button" onClick={skip}><SkipForward size={15} aria-hidden="true" />Skip</button>
          </div>
        </> : <div className="practice-grade-actions">
          <button className="btn btn-primary" type="button" onClick={newAttempt}><RotateCcw size={16} aria-hidden="true" />Start new attempt</button>
          {status !== 'Needs revision' && <button className="btn btn-quiet" type="button" onClick={retryLater}>Retry later</button>}
        </div>}
        <div className="practice-grade-notes">
          <button className="btn btn-quiet" type="button" onClick={() => setMistakeMode('note')}><Flag size={15} aria-hidden="true" />Add mistake</button>
          <span className="muted">{progress.attempts.length} recorded {progress.attempts.length === 1 ? 'attempt' : 'attempts'}</span>
        </div>
      </section>
      {problem.prerequisites.length > 0 && <details className="panel practice-prerequisites">
        <summary>Prerequisites</summary><ul>{problem.prerequisites.map(prerequisite => <li key={prerequisite}>{subtopicTitle(topicTitle(prerequisite))}</li>)}</ul>
      </details>}
    </div>
    <span className="practice-sr-only" role="status">{announcement}</span>

    <dialog className="panel practice-mistake-dialog" ref={mistakeDialog} aria-labelledby={mistakeHeadingId} onClose={() => setMistakeMode(null)}>
      <div className="practice-dialog-heading"><h2 id={mistakeHeadingId}>{mistakeMode === 'attempt' ? 'Record an incorrect attempt' : 'Add a mistake'}</h2><button type="button" className="icon-btn" aria-label="Close mistake form" onClick={closeMistakes}><X size={19} aria-hidden="true" /></button></div>
      {mistakeMode && <MistakeForm problem={problem} submitLabel={mistakeMode === 'attempt' ? 'Record attempt and mistake' : 'Save mistake'} onCancel={closeMistakes} onSubmit={mistake => {
        if (mistakeMode === 'attempt') record(false, mistake)
        else { onMistake(mistake); setAnnouncement('Mistake saved to the Error Notebook.'); closeMistakes() }
      }} />}
      {mistakeMode === 'attempt' && <button className="btn btn-quiet practice-grade-without-note" type="button" onClick={() => record(false)}>Record without a mistake note</button>}
    </dialog>
  </section>
}

export function PracticeWorkspace(props: Props) {
  return <PracticeAttempt key={props.problem.id} {...props} />
}
