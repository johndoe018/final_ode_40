import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, CalendarClock, Check, ChevronDown, CircleAlert, ClipboardList, Edit3, Eye, Plus, RotateCcw, Search, Trash2, Zap } from 'lucide-react'
import { MathText } from '../../components/MathText'
import { DRILLS, EXAM_DATE, MISTAKE_CATEGORIES, PROBLEMS } from '../../core/content'
import { countMistakes, revisionDate, today } from '../../core/progress'
import type { Drill, ErrorRecord, MistakeInput, Problem } from '../../core/types'
import { MistakeForm } from './MistakeForm'
import './study.css'

interface ErrorNotebookProps {
  errors: ErrorRecord[]
  drills: Drill[]
  drillProgress: Record<string, boolean>
  onDrill: (id: string, correct: boolean) => void
  problems: Problem[]
  onPractice: (ids: string[], initialId?: string) => void
  onEdit: (id: string, patch: Partial<ErrorRecord>) => void
  onCreate: (problemId: string, value: MistakeInput) => void
  onRemove: (id: string) => void
}

type Exercise = { id: string; title: string; question: string; topic: string; subtopic: string }

const displayDate = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' })

function dateText(date: string) {
  return displayDate.format(new Date(date.slice(0, 10) + 'T12:00:00Z'))
}

function matchDrill(drills: Drill[], categories: string[], origin?: Exercise) {
  return [...drills]
    .filter(drill => drill.id !== origin?.id)
    .sort((a, b) => (Number(b.subtopic === origin?.subtopic) + Number(b.topic === origin?.topic)) - (Number(a.subtopic === origin?.subtopic) + Number(a.topic === origin?.topic)))
    .find(drill => categories.includes(drill.category))
}

function nextPractice(problems: Problem[], origin?: Exercise) {
  if (!origin) return [...problems].sort((a, b) => a.minutes - b.minutes)[0]
  return [...problems]
    .filter(problem => problem.id !== origin.id && problem.topic === origin.topic)
    .sort((a, b) => Number(b.subtopic === origin.subtopic) - Number(a.subtopic === origin.subtopic) || a.minutes - b.minutes)[0]
    ?? problems.find(problem => problem.id === origin.id)
}

function DrillView({ drills, selected, onSelect, drillProgress, onDrill, onCreate }: {
  drills: Drill[]
  selected: string
  onSelect: (id: string) => void
  drillProgress: Record<string, boolean>
  onDrill: (id: string, correct: boolean) => void
  onCreate: (problemId: string, value: MistakeInput) => void
}) {
  const [category, setCategory] = useState('')
  const [revealed, setRevealed] = useState(false)
  const [feedback, setFeedback] = useState<boolean | undefined>()
  const available = drills.filter(drill => !category || drill.category === category)
  const active = available.find(drill => drill.id === selected) ?? available[0]
  const index = available.findIndex(drill => drill.id === active?.id)
  const correctCount = drills.filter(drill => drillProgress[drill.id] === true).length
  const attempted = drills.filter(drill => typeof drillProgress[drill.id] === 'boolean').length

  function reset() {
    setRevealed(false)
    setFeedback(undefined)
  }

  function navigate(id: string) {
    onSelect(id)
    reset()
  }

  function grade(correct: boolean) {
    if (!active) return
    onDrill(active.id, correct)
    setFeedback(correct)
    if (!correct) {
      onCreate(active.id, {
        categories: [active.category],
        incorrectStep: '',
        correctStep: active.answer,
        explanation: active.explanation,
      })
    }
  }

  return (
    <section className="panel study-drill">
      <div className="study-line-between study-drill-header">
        <div className="study-drill-name"><span className="study-drill-icon"><Zap size={20} /></span><div><h2>Sign Accuracy Drill</h2><p className="muted">Solve a short calculation and compare with the worked answer.</p></div></div>
        <label className="study-field-label">Calculation
          <select className="field" value={category} onChange={event => {
            setCategory(event.target.value)
            reset()
          }}>
            <option value="">All mistake categories</option>
            {[...new Set(drills.map(drill => drill.category))].sort().map(item => <option value={item} key={item}>{item}</option>)}
          </select>
        </label>
      </div>
      <div className="study-drill-summary">
        <span><strong>{attempted}/{drills.length}</strong> attempted</span>
        <span><strong>{correctCount}</strong> correct</span>
        <progress max={Math.max(drills.length, 1)} value={attempted} aria-label="Sign drill progress" />
      </div>
      {!active && <div className="study-inline-empty muted">No sign drills are available for your active curriculum.</div>}
      {active && <>
        <div className="study-drill-question">
          <div className="study-line-between">
            <span className="badge">{active.category}</span>
            <span className="muted">{index + 1} of {available.length}</span>
          </div>
          <h3>{active.title}</h3>
          <MathText text={active.question} />
        </div>
        {!revealed && <button className="btn btn-primary" onClick={() => setRevealed(true)}><Eye size={17} /> Reveal answer</button>}
        {revealed && <div className="study-drill-answer">
          <h3>Worked answer</h3>
          <MathText text={active.answer} />
          <MathText text={active.explanation} />
          <div className="study-actions">
            {feedback === undefined ? <>
              <button className="btn btn-secondary" onClick={() => grade(true)}><Check size={17} /> I matched it</button>
              <button className="btn btn-secondary" onClick={() => grade(false)}><CircleAlert size={17} /> I missed it</button>
            </> : <>
              <span className="study-notice" role="status">{feedback ? 'Correct answer recorded.' : 'Added to your error notebook.'}</span>
              <button className="btn btn-quiet" onClick={reset}><RotateCcw size={16} /> Retry</button>
            </>}
          </div>
        </div>}
        <div className="study-line-between study-drill-nav">
          <button className="btn btn-quiet" disabled={index <= 0} onClick={() => navigate(available[index - 1].id)}><ArrowLeft size={17} /> Previous</button>
          <button className="btn btn-quiet" disabled={index >= available.length - 1} onClick={() => navigate(available[index + 1].id)}>Next <ArrowRight size={17} /></button>
        </div>
      </>}
    </section>
  )
}

export function ErrorNotebook({ errors, drills, drillProgress, onDrill, problems, onPractice, onEdit, onCreate, onRemove }: ErrorNotebookProps) {
  const [mode, setMode] = useState<'notebook' | 'drills'>('notebook')
  const [selectedDrill, setSelectedDrill] = useState('')
  const [adding, setAdding] = useState(false)
  const [selectedProblem, setSelectedProblem] = useState('')
  const [editing, setEditing] = useState('')
  const [removing, setRemoving] = useState('')
  const [category, setCategory] = useState('')
  const [query, setQuery] = useState('')
  const [dueOnly, setDueOnly] = useState(false)
  const [notice, setNotice] = useState('')
  const currentDate = today()
  const activeExercises = useMemo(() => [...problems, ...drills], [drills, problems])
  const visibleOrigin = useMemo(() => new Map([...PROBLEMS, ...DRILLS, ...activeExercises].map(item => [item.id, item])), [activeExercises])
  const frequent = countMistakes(errors).slice(0, 5)
  const dueCount = errors.filter(error => error.nextRevision <= currentDate).length
  const search = query.trim().toLowerCase()
  const visibleErrors = errors.filter(error => {
    if (dueOnly && error.nextRevision > currentDate) return false
    if (category && !error.categories.includes(category)) return false
    const title = visibleOrigin.get(error.problemId)?.title
    return !search || [title, error.problemId, ...error.categories, error.incorrectStep, error.correctStep, error.explanation].some(value => value?.toLowerCase().includes(search))
  }).sort((a, b) => a.nextRevision.localeCompare(b.nextRevision) || b.date.localeCompare(a.date))

  function beginDrill(id = '') {
    setSelectedDrill(id)
    setMode('drills')
  }

  return (
    <div className="study-view study-notebook">
      <header className="page-intro"><div><h1>Error Notebook</h1></div></header>
      <div className="study-toolbar">
        <nav className="study-segmented" aria-label="Error practice views">
          <button className="btn btn-quiet" aria-pressed={mode === 'notebook'} onClick={() => setMode('notebook')}><ClipboardList size={17} /> Notebook</button>
          <button className="btn btn-quiet" aria-pressed={mode === 'drills'} onClick={() => beginDrill()}><Zap size={17} /> Sign Accuracy Drill</button>
        </nav>
        {mode === 'notebook' && <button className="btn btn-primary" aria-expanded={adding} onClick={() => {
          setAdding(value => !value)
          setEditing('')
          setSelectedProblem('')
          setNotice('')
        }}><Plus size={17} /> {adding ? 'Close form' : 'Add mistake'}</button>}
      </div>

      {mode === 'drills' && <DrillView drills={drills} selected={selectedDrill} onSelect={setSelectedDrill} drillProgress={drillProgress} onDrill={onDrill} onCreate={onCreate} />}
      {mode === 'notebook' && <>
        {adding && <section className="panel study-error-editor">
          <h2>Record a mistake</h2>
          <label className="study-field-label">Original problem
            <select className="field" value={selectedProblem} onChange={event => setSelectedProblem(event.target.value)}>
              <option value="">Select a problem or sign drill</option>
              {activeExercises.map(item => <option key={item.id} value={item.id}>{item.id} · {item.title}</option>)}
            </select>
          </label>
          {selectedProblem && <MistakeForm
            key={selectedProblem}
            problem={visibleOrigin.get(selectedProblem)}
            onCancel={() => setAdding(false)}
            onSubmit={value => {
              onCreate(selectedProblem, value)
              setAdding(false)
              setNotice('Mistake saved.')
            }}
          />}
        </section>}

        <div className="study-notebook-grid">
          <section className="panel study-error-list">
            <div className="study-line-between study-subheading">
              <h2>Recorded mistakes</h2><span className="muted">{errors.length} {errors.length === 1 ? 'entry' : 'entries'}</span>
            </div>
            <div className="study-error-filters">
              <label className="study-search">
                <Search size={17} aria-hidden="true" />
                <input className="field" aria-label="Search mistakes" placeholder="Search mistakes" value={query} onChange={event => setQuery(event.target.value)} />
              </label>
              <select className="field" aria-label="Filter by mistake category" value={category} onChange={event => setCategory(event.target.value)}>
                <option value="">All categories</option>
                {MISTAKE_CATEGORIES.map(item => <option value={item} key={item}>{item}</option>)}
              </select>
              <button className="btn btn-secondary study-toggle" aria-pressed={dueOnly} onClick={() => setDueOnly(value => !value)}><CalendarClock size={16} /> Due ({dueCount})</button>
            </div>
            {notice && <p className="study-notice" role="status">{notice}</p>}
            {!visibleErrors.length && <div className="empty-state study-errors-empty"><ClipboardList size={26} /><p>{errors.length ? 'No mistakes match these filters.' : 'Your error notebook is empty. Log a mistake from practice or add one here.'}</p></div>}
            {visibleErrors.map(error => {
              const origin = visibleOrigin.get(error.problemId)
              const drill = matchDrill(drills, error.categories, origin)
              const practice = drill ? undefined : nextPractice(problems, origin)
              const isDue = error.nextRevision <= currentDate
              return <article className="study-error-entry" key={error.id}>
                <div className="study-line-between">
                  <div>
                    <p className="study-error-date">{dateText(error.date)} · {error.problemId}</p>
                    <h3>{origin?.title ?? 'Archived problem'}</h3>
                  </div>
                  <div className="study-actions">
                    <button className="icon-btn" aria-label={`Edit mistake for ${error.problemId}`} onClick={() => {
                      setEditing(current => current === error.id ? '' : error.id)
                      setRemoving('')
                      setAdding(false)
                    }}><Edit3 size={16} /></button>
                    <button className="icon-btn" aria-label={`Remove mistake for ${error.problemId}`} onClick={() => {
                      setRemoving(current => current === error.id ? '' : error.id)
                      setEditing('')
                    }}><Trash2 size={16} /></button>
                  </div>
                </div>
                <div className="study-actions study-badges">
                  {error.categories.map(item => <span className="badge" key={item}>{item}</span>)}
                </div>
                {editing === error.id ? <MistakeForm
                  problem={origin}
                  initial={error}
                  onCancel={() => setEditing('')}
                  onSubmit={value => {
                    onEdit(error.id, value)
                    setEditing('')
                    setNotice('Mistake updated.')
                  }}
                /> : <>
                  {origin && <details className="study-original">
                    <summary><span>Original problem</span><ChevronDown size={16} /></summary>
                    <MathText text={origin.question} />
                  </details>}
                  {(error.incorrectStep || error.correctStep || error.explanation) && <div className="study-error-steps">
                    {error.incorrectStep && <div><h4>Incorrect step</h4><MathText text={error.incorrectStep} /></div>}
                    {error.correctStep && <div><h4>Correct step</h4><MathText text={error.correctStep} /></div>}
                    {error.explanation && <div><h4>Explanation</h4><MathText text={error.explanation} /></div>}
                  </div>}
                </>}
                {removing === error.id && <div className="study-remove-confirm">
                  <span>Remove this notebook entry?</span>
                  <button className="btn btn-quiet" onClick={() => setRemoving('')}>Cancel</button>
                  <button className="btn btn-secondary" onClick={() => {
                    onRemove(error.id)
                    setRemoving('')
                    setNotice('Mistake removed.')
                  }}>Remove entry</button>
                </div>}
                <div className="study-meta">
                  <span>{error.repetitions} {error.repetitions === 1 ? 'occurrence' : 'occurrences'}</span>
                  <span className={isDue ? 'study-attention' : undefined}><CalendarClock size={15} /> {isDue ? 'Due' : 'Review'} {dateText(error.nextRevision)}</span>
                </div>
                <div className="study-actions">
                  {drill && <button className="btn btn-secondary" onClick={() => beginDrill(drill.id)}><Zap size={16} /> Drill · {drill.title}</button>}
                  {practice && <button className="btn btn-secondary" onClick={() => onPractice([practice.id], practice.id)}><ArrowRight size={16} /> Practice · {practice.title} ({practice.minutes} min)</button>}
                  {currentDate < EXAM_DATE && <button className="btn btn-quiet" onClick={() => {
                    const nextRevision = revisionDate(2, currentDate)
                    onEdit(error.id, { nextRevision })
                    setNotice(`Review scheduled for ${dateText(nextRevision)}.`)
                  }}><Check size={16} /> Mark reviewed</button>}
                </div>
                {!drill && !practice && <p className="muted">No related practice is available in your active curriculum.</p>}
              </article>
            })}
          </section>

          <aside className="panel study-patterns">
            <h2>Most frequent mistakes</h2>
            {!frequent.length && <p className="muted">Categories appear as you record mistakes.</p>}
            {!!frequent.length && <ul>
              {frequent.map(([item, count]) => <li key={item}>
                <div className="study-line-between"><button className="study-category-link" onClick={() => setCategory(current => current === item ? '' : item)}>{item}</button><strong>{count}</strong></div>
                <progress max={frequent[0][1]} value={count} aria-label={`${item}: ${count} occurrences`} />
              </li>)}
            </ul>}
            {!!drills.length && <div className="study-patterns-action">
              <button className="btn btn-secondary" onClick={() => beginDrill(drills.find(drill => frequent[0]?.[0] === drill.category)?.id)}><Zap size={17} /> Start sign drills</button>
            </div>}
          </aside>
        </div>
      </>}
    </div>
  )
}
