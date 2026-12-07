import { ArrowRight, ArrowUpRight, BookOpen, CalendarCheck, CalendarDays, ChartNoAxesCombined, CircleCheck, ClipboardList, Clock3, Flag, Gauge, NotebookPen, Play, Target } from 'lucide-react'
import { EXAM_DATE, START_DATE, topicTitle } from '../core/content'
import { countMistakes, daysBetween, recommend, summarize, today } from '../core/progress'
import type { ErrorRecord, PlanDay, Problem, ProblemProgress } from '../core/types'
import { HeroPlot } from './HeroPlot'

type Results = ReturnType<typeof summarize>
export type ExamResult = { id: string; date: string; title: string; score: number; max: number; topics: Record<string, { score: number; max: number }>; mistakes: Record<string, number> }
type Navigate = (page: 'bank' | 'plan' | 'curriculum' | 'errors' | 'exams' | 'formulas') => void
type Practice = (ids: string[], initialId?: string) => void

export function friendlyDate(date: string, options: Intl.DateTimeFormatOptions = { month: 'long', day: 'numeric' }) {
  return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...options }).format(new Date(`${date.slice(0, 10)}T00:00:00Z`))
}

function Stat({ icon: Icon, label, value, description, tone }: {
  icon: typeof Target; label: string; value: string | number; description: string; tone: string
}) {
  return <article className="panel stat-card">
    <div className="stat-label"><span className={`stat-icon ${tone}`}><Icon size={16} /></span>{label}</div>
    <p className="stat-value">{value}</p>
    <p className="muted stat-detail">{description}</p>
  </article>
}

export function Dashboard({ problems, progress, errors, plans, results, queue, onContinue, onGo, onPractice }: {
  problems: Problem[]; progress: Record<string, ProblemProgress>; errors: ErrorRecord[]; plans: PlanDay[];
  results: ExamResult[]; queue: string[]; onContinue: () => void; onGo: Navigate; onPractice: Practice
}) {
  const stats = summarize(problems, progress)
  const day = today()
  const daysLeft = Math.max(0, daysBetween(day, EXAM_DATE))
  const studyDay = Math.min(11, Math.max(1, daysBetween(START_DATE, day) + 1))
  const plan = plans.find(item => item.date === day)
  const tasks = plan?.tasks ?? []
  const completed = tasks.filter(task => task.completed).length
  const latest = results.at(-1)
  const next = recommend(problems, progress, latest?.topics)[0]
  const mistakes = countMistakes(errors, latest?.mistakes)
  const goContinue = () => queue.length ? onContinue() : next && onPractice([next.problem.id, ...problems.filter(problem => problem.id !== next.problem.id).map(problem => problem.id)])
  return <div className="dashboard page-stack">
    <div className="page-intro dashboard-intro">
      <div><h1>Study dashboard</h1><p>Your ODE final preparation overview.</p></div>
      <span className="today-chip"><CalendarDays size={15} />{friendlyDate(day, { weekday: 'long', month: 'long', day: 'numeric' })}</span>
    </div>
    <section className="countdown-hero" aria-label="Exam countdown">
      <HeroPlot />
      <div className="hero-content">
        <div className="hero-eyebrow"><span className="hero-dot" /> ODE FINAL · DECEMBER 17, 2026</div>
        <h2>{day > EXAM_DATE ? 'Exam date passed' : daysLeft === 0 ? 'Exam day' : <><strong>{daysLeft}</strong> {daysLeft === 1 ? 'day' : 'days'} until the final</>}</h2>
        <p><Target size={16} /> <span>Mock target <b>35/40</b></span><i /> <span>Required <b>30+/40</b></span></p>
        <button className="btn btn-primary hero-button" onClick={goContinue} disabled={!next && !queue.length}><Play size={15} fill="currentColor" /> Continue studying <ArrowRight size={16} /></button>
      </div>
    </section>
    <section className="stats-grid" aria-label="Practice statistics">
      <Stat label="Problems attempted" icon={ClipboardList} value={stats.attempted} description={`of ${problems.length} active exercises`} tone="violet" />
      <Stat label="Solved independently" icon={CircleCheck} value={stats.independentSolved} description="Correct without hints" tone="green" />
      <Stat label="First-attempt accuracy" icon={Gauge} value={stats.firstAccuracy === null ? '—' : `${stats.firstAccuracy}%`} description={stats.attempted ? `${stats.attempted} first attempts` : 'No attempts recorded'} tone="blue" />
      <Stat label="Due for revision" icon={Clock3} value={stats.due} description={stats.due ? 'Scheduled for review' : 'Nothing due today'} tone="amber" />
    </section>
    <div className="dashboard-grid">
      <section className="panel mastery-panel">
        <header className="panel-header"><div className="panel-title"><span className="stat-icon violet"><ChartNoAxesCombined size={17} /></span><div><h2>Topic mastery</h2><p className="muted">Two independent solves across separate sessions</p></div></div><button className="text-button" onClick={() => onGo('curriculum')}>Curriculum <ArrowUpRight size={14} /></button></header>
        <div className="mastery-rows">{stats.topics.filter(topic => topic.total).map(topic => <div className="mastery-row" key={topic.id}>
          <span>{topic.short}</span><div className="progress-track" role="meter" aria-label={topic.title} aria-valuemin={0} aria-valuemax={topic.total} aria-valuenow={topic.mastered}><span style={{ width: `${100 * topic.mastered / topic.total}%` }} /></div><span className="muted">{topic.mastered}/{topic.total}</span>
        </div>)}
        {!problems.length && <p className="muted">Enable a topic to track mastery.</p>}</div>
      </section>
      <div className="dashboard-side">
        <section className="panel daily-card">
          <header className="panel-header"><div className="panel-title"><span className="stat-icon violet"><CalendarCheck size={17} /></span><div><h2>Today’s plan</h2><p className="muted">Day {studyDay} of 11</p></div></div><button className="icon-btn" aria-label="Open daily plan" onClick={() => onGo('plan')}><ArrowUpRight size={17} /></button></header>
          <div className="daily-card-body"><strong>{plan?.title ?? 'No study tasks scheduled'}</strong><div className="daily-progress"><div className="progress-track" role="meter" aria-label="Daily tasks" aria-valuemin={0} aria-valuemax={Math.max(1, tasks.length)} aria-valuenow={completed}><span style={{ width: `${tasks.length ? completed / tasks.length * 100 : 0}%` }} /></div><span>{completed}/{tasks.length}</span></div></div>
        </section>
        <section className="panel compact-panel">
          <header className="panel-header"><div className="panel-title"><span className="stat-icon blue"><Flag size={17} /></span><div><h2>Latest mock</h2><p className="muted">{latest?.title ?? 'No scored attempts yet'}</p></div></div><button className="icon-btn" aria-label="Open mock exams" onClick={() => onGo('exams')}><ArrowUpRight size={17} /></button></header>
          <p className="mock-score">{latest ? latest.score : '—'} <span>/ 40</span></p>
        </section>
      </div>
    </div>
    <div className="dashboard-grid">
      <section className="panel compact-panel">
        <header className="panel-header"><div className="panel-title"><span className="stat-icon violet"><BookOpen size={17} /></span><div><h2>Recommended next problem</h2><p className="muted">{next ? next.reason : 'Enable problems in Curriculum to get a recommendation.'}</p></div></div></header>
        {next && <button className="recommendation-link" onClick={() => onPractice([next.problem.id])}><span><small>{next.problem.id} · {next.problem.difficulty} · {next.problem.minutes} min</small><strong>{next.problem.title}</strong></span><ArrowRight size={16} /></button>}
      </section>
      <section className="panel compact-panel">
        <header className="panel-header"><div className="panel-title"><span className="stat-icon amber"><NotebookPen size={17} /></span><div><h2>Common mistakes</h2><p className="muted">{mistakes.length ? 'Across practice and the latest mock' : 'No mistakes logged yet'}</p></div></div><button className="icon-btn" aria-label="Open error notebook" onClick={() => onGo('errors')}><ArrowUpRight size={17} /></button></header>
        {mistakes.length > 0 && <ul className="mini-list">{mistakes.slice(0, 3).map(([label, value]) => <li key={label}>{label}<b>{value}</b></li>)}</ul>}
      </section>
    </div>
  </div>
}

export function ScoreHistory({ results }: { results: ExamResult[] }) {
  if (!results.length) return <div className="empty-state">Score a submitted mock to start your history.</div>
  return <div className="history-bars">{results.map(result => <div className="history-item" key={result.id}>
    <strong>{result.score}/40</strong><div className="history-track" aria-hidden="true"><div style={{ height: `${result.score / 40 * 100}%` }} /></div>
    <span title={result.title}>{friendlyDate(today(new Date(result.date)), { month: 'short', day: 'numeric' })}</span><small>{result.title}</small>
  </div>)}</div>
}

function Percent({ value }: { value: number | null }) {
  return <>{value === null ? '—' : `${value}%`}</>
}

function MidtermStats({ value, number }: { value: Results; number: number }) {
  return <div className="midterm-stat"><h3>Midterm {number}</h3><span>{value.attempted} attempted</span><span><Percent value={value.firstAccuracy} /> first-attempt accuracy</span><span>{value.mastered} mastered</span></div>
}

export function Analytics({ problems, progress, errors, results, onPractice }: {
  problems: Problem[]; progress: Record<string, ProblemProgress>; errors: ErrorRecord[]; results: ExamResult[]; onPractice: Practice
}) {
  const stats = summarize(problems, progress)
  const latest = results.at(-1)
  const examMistakes: Record<string, number> = {}
  for (const result of results) for (const [mistake, count] of Object.entries(result.mistakes)) examMistakes[mistake] = (examMistakes[mistake] ?? 0) + count
  const mistakes = countMistakes(errors, examMistakes)
  const actions = recommend(problems, progress, latest?.topics).filter(item => item.score >= 300).slice(0, 3)
  const percent = (value: number | null) => value === null ? '—' : `${value}%`
  return <div className="page-stack">
    <div className="page-intro"><div><h1>Analytics</h1><p>Performance from your recorded practice and scored mocks.</p></div></div>
    <div className="stats-grid">
      <Stat icon={Gauge} tone="blue" label="First-attempt accuracy" value={percent(stats.firstAccuracy)} description={`${stats.attempted} problems attempted`} />
      <Stat icon={CircleCheck} tone="green" label="Independent accuracy" value={percent(stats.independentAccuracy)} description="Attempted without assistance" />
      <Stat icon={BookOpen} tone="violet" label="Accuracy after hints" value={percent(stats.assistedAccuracy)} description="Attempted with assistance" />
      <Stat icon={Clock3} tone="amber" label="Average timed minutes" value={stats.averageMinutes === null ? '—' : stats.averageMinutes.toFixed(1)} description="Per recorded attempt" />
    </div>
    <div className="dashboard-grid">
      <section className="panel analytics-panel"><h2>Mock score history</h2><ScoreHistory results={results} /><div className="score-goals"><span>Required {latest ? Math.min(latest.score, 30) : 0}/30</span><span>Mock target {latest ? Math.min(latest.score, 35) : 0}/35</span></div></section>
      <section className="panel analytics-panel"><h2>Midterm comparison</h2><div className="midterm-stats">{[1, 2].map(number => <MidtermStats key={number} number={number} value={summarize(problems.filter(problem => problem.midterm === number), progress)} />)}</div><h3>Revision</h3><p className="muted">{stats.revised} problems revisited · {stats.due} due · {percent(stats.revisionCompletion)} of due reviews completed</p></section>
    </div>
    <section className="panel analytics-panel"><h2>Topic breakdown</h2><div className="table-scroll"><table className="data-table"><thead><tr><th>Topic</th><th>Attempts by problem</th><th>Accuracy</th><th>Mastered</th><th>Minutes</th><th>Latest mock</th></tr></thead><tbody>{stats.topics.filter(topic => topic.total).map(topic => <tr key={topic.id}><th>{topic.short}</th><td>{topic.attempted}/{topic.total}</td><td>{percent(topic.accuracy)}</td><td>{topic.mastered}/{topic.total}</td><td>{topic.minutes.toFixed(1)}</td><td>{latest?.topics[topic.id] ? `${latest.topics[topic.id].score}/${latest.topics[topic.id].max}` : '—'}</td></tr>)}</tbody></table></div></section>
    <div className="dashboard-grid">
      <section className="panel analytics-panel"><h2>Recommended actions</h2>{actions.length ? actions.map(action => <button key={action.problem.id} className="recommendation-link" onClick={() => onPractice([action.problem.id])}><span><strong>{topicTitle(action.problem.topic)}</strong><small>{action.reason}</small></span><ArrowRight size={16} /></button>) : <p className="muted empty-state">Weak topics and due revisions will appear as you study.</p>}</section>
      <section className="panel analytics-panel"><h2>Mistake frequency</h2>{mistakes.length ? <ul className="mini-list">{mistakes.map(([label, value]) => <li key={label}>{label}<b>{value}</b></li>)}</ul> : <p className="muted empty-state">No mistakes logged yet.</p>}</section>
    </div>
  </div>
}
