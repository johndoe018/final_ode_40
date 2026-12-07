import { useState, type FormEvent } from 'react'
import { ArrowRight, CalendarDays, Check, ChevronRight, Clock3, ListPlus, Pencil, Play, Plus, Trash2 } from 'lucide-react'
import { EXAM_DATE } from '../../core/content'
import { today } from '../../core/progress'
import type { PlanDay, PlanTask, Problem } from '../../core/types'
import './study.css'

interface DailyPlanProps {
  days: PlanDay[]
  onChange: (days: PlanDay[]) => void
  problems: Problem[]
  onPractice: (ids: string[], initialId?: string) => void
  onGo: (page: 'exams' | 'formulas' | 'errors') => void
}

const dateLabel = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const weekdayLabel = new Intl.DateTimeFormat('en', { weekday: 'long', timeZone: 'UTC' })
const taskPages = { exam: 'exams', formulas: 'formulas', drills: 'errors' } as const
const practiceTopics: Record<string, string[]> = {
  '2026-12-07-2': ['classification', 'linear', 'separable'],
  '2026-12-09-1': ['linear', 'separable'],
  '2026-12-09-2': ['exact', 'uniqueness'],
  '2026-12-10-1': ['real-roots', 'complex-roots', 'repeated-roots'],
  '2026-12-10-2': ['wronskian', 'abel', 'reduction'],
  '2026-12-11-1': ['annihilator', 'resonance'],
  '2026-12-11-2': ['higher-undetermined'],
  '2026-12-12-1': ['variation-second'],
  '2026-12-12-2': ['variation-higher'],
  '2026-12-13-1': ['distinct', 'complex'],
  '2026-12-13-2': ['repeated'],
  '2026-12-14-1': ['fundamental-matrix'],
  '2026-12-14-2': ['system-undetermined', 'system-variation'],
}

function displayDate(date: string) {
  return dateLabel.format(new Date(date + 'T12:00:00Z'))
}

function minutesText(minutes: number) {
  const hours = Math.floor(minutes / 60)
  const remainder = minutes % 60
  if (!hours) return `${remainder} min`
  return remainder ? `${hours} h ${remainder} min` : `${hours} h`
}

function workload(day: PlanDay) {
  return day.tasks.reduce((total, task) => total + task.minutes, 0)
}

export function carryPractice(days: PlanDay[], date: string, earliest = date) {
  const next = days.map(day => ({ ...day, tasks: [...day.tasks] }))
  const original = next.find(day => day.date === date)
  if (!original) return { days, moved: 0, remaining: 0 }
  const unfinished = original.tasks.filter(task => !task.completed && (task.kind === 'practice' || task.problemId))
  const destinations = next.filter(day => day.date > date && day.date >= earliest && day.date <= EXAM_DATE)
    .sort((a, b) => a.date.localeCompare(b.date))
  let moved = 0
  for (const task of unfinished) {
    const destination = destinations.find(day =>
      workload(day) + task.minutes <= day.minutes
      && (!task.problemId || !day.tasks.some(existing => existing.problemId === task.problemId)),
    )
    if (!destination) continue
    destination.tasks.push(task)
    original.tasks = original.tasks.filter(existing => existing.id !== task.id)
    moved += 1
  }
  return { days: next, moved, remaining: unfinished.length - moved }
}

function plannedExercises(tasks: PlanTask[], problems: Problem[]) {
  const available = new Set(problems.map(problem => problem.id))
  const queues = new Map<string, string[]>()
  const used = new Set(tasks.flatMap(task => task.problemId ? [task.problemId] : []))
  for (const task of tasks) {
    if (task.problemId) {
      if (available.has(task.problemId)) queues.set(task.id, [task.problemId])
    } else if (task.kind === 'practice') {
      const topics = practiceTopics[task.id]
      let timeLeft = task.minutes
      const selected: string[] = []
      for (const problem of problems) {
        if (used.has(problem.id) || problem.minutes > timeLeft || (topics && !topics.includes(problem.subtopic))) continue
        selected.push(problem.id)
        used.add(problem.id)
        timeLeft -= problem.minutes
      }
      queues.set(task.id, selected)
    }
  }
  return queues
}

export function DailyPlan({ days, onChange, problems, onPractice, onGo }: DailyPlanProps) {
  const currentDate = today()
  const initialDay = days.find(day => day.date >= currentDate) ?? days.at(-1)
  const [selectedDate, setSelectedDate] = useState(initialDay?.date ?? '')
  const [editing, setEditing] = useState(false)
  const [adding, setAdding] = useState<'practice' | 'task' | 'edit' | null>(null)
  const [editId, setEditId] = useState('')
  const [problemId, setProblemId] = useState('')
  const [title, setTitle] = useState('')
  const [duration, setDuration] = useState('15')
  const [message, setMessage] = useState('')
  const day = days.find(item => item.date === selectedDate) ?? initialDay

  if (!day) return <div className="panel empty-state"><CalendarDays size={25} /><p>No study days are scheduled.</p></div>

  const activeDay = day
  const totalMinutes = workload(day)
  const remaining = day.tasks.reduce((total, task) => total + (task.completed ? 0 : task.minutes), 0)
  const finished = day.tasks.filter(task => task.completed).length
  const problemById = new Map(problems.map(problem => [problem.id, problem]))
  const taskExercises = plannedExercises(day.tasks, problems)
  const practiceQueue = day.tasks.flatMap(task => !task.completed ? taskExercises.get(task.id) ?? [] : [])
  const availableProblems = problems.filter(problem => !day.tasks.some(task => task.problemId === problem.id))
  const selectedProblem = availableProblems.find(problem => problem.id === problemId)
  const futureDays = days.filter(item => item.date > day.date)
  const carryCount = day.tasks.filter(task => !task.completed && (task.kind === 'practice' || task.problemId)).length

  function updateDay(patch: Partial<PlanDay>) {
    onChange(days.map(item => item.date === activeDay.date ? { ...item, ...patch } : item))
  }

  function toggleTask(id: string, completed: boolean) {
    updateDay({ tasks: activeDay.tasks.map(task => task.id === id ? { ...task, completed } : task) })
  }

  function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    let task: PlanTask
    const previous = adding === 'edit' ? activeDay.tasks.find(item => item.id === editId) : undefined
    const id = previous?.id ?? crypto.randomUUID()
    if (adding === 'practice') {
      if (!selectedProblem) return
      task = { id, title: selectedProblem.title, minutes: selectedProblem.minutes, completed: false, problemId: selectedProblem.id, kind: 'practice' }
    } else {
      const minutes = Number(duration)
      if (!title.trim() || !Number.isInteger(minutes) || minutes < 1) return
      task = { id, completed: false, ...previous, title: title.trim(), minutes }
    }
    const totalWithoutTask = totalMinutes - (previous?.minutes ?? 0)
    const capacity = previous ? Math.max(totalMinutes, activeDay.minutes) : activeDay.minutes
    if (totalWithoutTask + task.minutes > capacity) {
      setMessage(`This task needs ${minutesText(task.minutes)}. There are ${minutesText(Math.max(0, capacity - totalWithoutTask))} available on ${displayDate(activeDay.date)}.`)
      return
    }
    updateDay({ tasks: previous ? activeDay.tasks.map(item => item.id === previous.id ? task : item) : [...activeDay.tasks, task] })
    setMessage(previous ? 'Task updated.' : `Added to ${displayDate(activeDay.date)}.`)
    setAdding(null)
    setTitle('')
    setProblemId('')
  }

  function editTask(task: PlanTask) {
    setEditId(task.id)
    setAdding('edit')
    setTitle(task.title)
    setDuration(String(task.minutes))
    setMessage('')
  }

  function carry() {
    const result = carryPractice(days, activeDay.date, currentDate)
    if (result.moved) onChange(result.days)
    if (!result.moved) {
      setMessage('The later days have no available time for these practice tasks.')
      return
    }
    setMessage(`Moved ${result.moved} practice ${result.moved === 1 ? 'task' : 'tasks'} to later days. ${result.remaining ? `${result.remaining} still need a time slot.` : ''}`)
  }

  function chooseDate(date: string) {
    setSelectedDate(date)
    setEditing(false)
    setAdding(null)
    setProblemId('')
    setMessage('')
  }

  return (
    <div className="study-view study-planner">
      <header className="page-intro study-planner-intro"><div><h1>Daily Plan</h1></div></header>
      <nav className="panel study-day-list" aria-label="Study days">
        <div className="study-plan-days-title"><CalendarDays size={18} /><h2>Study schedule</h2></div>
        <div>
          {days.map(item => {
            const done = item.tasks.filter(task => task.completed).length
            return (
              <button
                type="button"
                className="study-day-button"
                key={item.date}
                aria-current={item.date === day.date ? 'date' : undefined}
                onClick={() => chooseDate(item.date)}
              >
                <span className="study-day-label"><strong>{displayDate(item.date)}</strong><small>{item.date === currentDate ? 'Today' : weekdayLabel.format(new Date(item.date + 'T12:00:00Z'))}</small></span>
                <span className="study-day-description">{item.title || 'Study session'}<small>{done}/{item.tasks.length} complete</small></span>
                <ChevronRight size={16} />
              </button>
            )
          })}
        </div>
      </nav>

      <section className="panel study-day-content">
        <div className="study-line-between study-day-title">
          <div>
            <p className="study-date-caption">{weekdayLabel.format(new Date(day.date + 'T12:00:00Z'))}, {displayDate(day.date)}</p>
            <h2>{day.title || 'Study session'}</h2>
          </div>
          <button className="btn btn-secondary" aria-expanded={editing} onClick={() => setEditing(value => !value)}>{editing ? 'Done editing' : 'Edit day'}</button>
        </div>

        {editing && <div className="study-edit-day study-two-col">
          <label className="study-field-label">Daily focus<input className="field" value={day.title} maxLength={120} onChange={event => updateDay({ title: event.target.value })} /></label>
          <label className="study-field-label">Available study time (minutes)<input className="field" type="number" min={0} max={720} value={day.minutes} onChange={event => updateDay({ minutes: Math.max(0, Math.min(720, Math.trunc(Number(event.target.value)))) })} /></label>
        </div>}

        <div className="study-workload">
          <div className="study-line-between">
            <span><Clock3 size={16} /> {minutesText(totalMinutes)} planned / {minutesText(day.minutes)} available</span>
            <span>{minutesText(remaining)} unfinished</span>
          </div>
          <progress max={Math.max(day.minutes, 1)} value={Math.min(totalMinutes, Math.max(day.minutes, 1))} aria-label="Planned study time" />
          {totalMinutes > day.minutes && <p className="study-attention">This day is over its available time by {minutesText(totalMinutes - day.minutes)}.</p>}
        </div>

        <div className="study-line-between study-subheading">
          <h3>Tasks</h3><span className="muted">{finished} of {day.tasks.length} complete</span>
        </div>
        {day.tasks.length === 0 && <div className="study-inline-empty muted">No tasks are scheduled for this day.</div>}
        {day.tasks.length > 0 && <ul className="study-task-list">
          {day.tasks.map(task => {
            const page = task.kind && task.kind !== 'practice' ? taskPages[task.kind] : undefined
            const problem = task.problemId ? problemById.get(task.problemId) : undefined
            const exercises = taskExercises.get(task.id) ?? []
            return (
              <li key={task.id}>
                <label className="study-task-label">
                  <input type="checkbox" checked={task.completed} onChange={event => toggleTask(task.id, event.target.checked)} />
                  <span>
                    {task.title}
                    {task.problemId && !problem && <small className="muted">Excluded from curriculum</small>}
                    {!task.problemId && exercises.length > 0 && <small className="muted">{exercises.length} {exercises.length === 1 ? 'problem' : 'problems'}</small>}
                  </span>
                </label>
                <span className="muted study-task-minutes">{task.minutes} min</span>
                {exercises.length > 0 && <button className="icon-btn" aria-label={`Open ${task.title}`} onClick={() => onPractice(exercises)}><Play size={16} /></button>}
                {page && <button className="icon-btn" aria-label={`Open ${task.title}`} onClick={() => onGo(page)}><ArrowRight size={17} /></button>}
                {editing && <>
                  <button className="icon-btn" aria-label={`Edit ${task.title}`} onClick={() => editTask(task)}><Pencil size={16} /></button>
                  <button className="icon-btn" aria-label={`Remove ${task.title}`} onClick={() => {
                    if (editId === task.id) setAdding(null)
                    updateDay({ tasks: day.tasks.filter(item => item.id !== task.id) })
                  }}><Trash2 size={16} /></button>
                </>}
              </li>
            )
          })}
        </ul>}

        <div className="study-actions study-plan-actions">
          <button className="btn btn-secondary" aria-expanded={adding === 'practice'} onClick={() => {
            setAdding(adding === 'practice' ? null : 'practice')
            setMessage('')
          }}><ListPlus size={17} /> Add practice</button>
          <button className="btn btn-secondary" aria-expanded={adding === 'task'} onClick={() => {
            setAdding(adding === 'task' ? null : 'task')
            setTitle('')
            setDuration('15')
            setMessage('')
          }}><Plus size={17} /> Add task</button>
          {!!practiceQueue.length && <button className="btn btn-primary" onClick={() => onPractice(practiceQueue)}><Play size={16} /> Start planned practice</button>}
        </div>

        {adding && (
          <form className="study-add-task" onSubmit={addTask}>
            {adding === 'practice' ? (
              <label className="study-field-label">
                Practice problem
                <select className="field" value={problemId} onChange={event => setProblemId(event.target.value)} required>
                  <option value="">Select a problem</option>
                  {availableProblems.map(problem => <option key={problem.id} value={problem.id}>{problem.id} · {problem.title} · {problem.minutes} min</option>)}
                </select>
              </label>
            ) : (
              <div className="study-two-col">
                <label className="study-field-label">Task title<input className="field" value={title} maxLength={120} onChange={event => setTitle(event.target.value)} required /></label>
                <label className="study-field-label">Duration (minutes)<input className="field" type="number" min={1} max={720} value={duration} onChange={event => setDuration(event.target.value)} required /></label>
              </div>
            )}
            <div className="study-actions">
              <button className="btn btn-primary" type="submit"><Check size={16} /> {adding === 'edit' ? 'Save task' : 'Add to this day'}</button>
              <button className="btn btn-quiet" type="button" onClick={() => setAdding(null)}>Cancel</button>
            </div>
          </form>
        )}

        {carryCount > 0 && futureDays.length > 0 && <div className="study-carry study-line-between">
          <p className="muted">Move unfinished practice to later days with time available.</p>
          <button className="btn btn-secondary" onClick={carry}>Carry practice forward <ArrowRight size={16} /></button>
        </div>}
        {!!message && <p className="study-notice" role="status">{message}</p>}
      </section>
    </div>
  )
}
