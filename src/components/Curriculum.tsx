import { ArrowRight, BookOpen, Check, ChevronDown, ListFilter } from 'lucide-react'
import { isAllowed, TOPICS } from '../core/content'
import type { Midterm, Preferences, Problem } from '../core/types'

export function Curriculum({ preferences, problems, onUpdate, onPractice }: {
  preferences: Preferences
  problems: Problem[]
  onUpdate: (patch: Partial<Preferences>) => void
  onPractice: (ids: string[], initialId?: string) => void
}) {
  const active = problems.filter(problem => isAllowed(problem, preferences))
  const toggle = (kind: 'excludedTopics' | 'excludedSubtopics', id: string) => {
    const values = preferences[kind]
    onUpdate({ [kind]: values.includes(id) ? values.filter(value => value !== id) : [...values, id] })
  }
  const move = (id: string, value: string) => {
    const midtermOverrides = { ...preferences.midtermOverrides }
    if (value) midtermOverrides[id] = Number(value) as Midterm
    else delete midtermOverrides[id]
    onUpdate({ midtermOverrides })
  }
  return <div className="page-stack">
    <div className="page-intro"><div><h1>Curriculum</h1><p>Set your exam scope and assign topics to a midterm.</p></div><div className="today-chip"><ListFilter size={16} />{active.length} active of {problems.length}</div></div>
    <div className="curriculum-list">
      {TOPICS.map(topic => {
        const enabled = !preferences.excludedTopics.includes(topic.id)
        const topicProblems = active.filter(problem => problem.topic === topic.id)
        return <details key={topic.id} className="panel curriculum-card">
          <summary><span className="stat-icon violet"><BookOpen size={17} /></span><span className="curriculum-title"><strong>{topic.title}</strong><small className="muted">{topicProblems.length} active problems · {topic.subtopics.length} subtopics</small></span><span className={`badge ${enabled ? '' : 'excluded-badge'}`}>{enabled ? 'Included' : 'Excluded'}</span><ChevronDown size={16} className="detail-chevron" /></summary>
          <div className="curriculum-detail">
            <div className="curriculum-controls">
              <label className="switch-label"><input className="toggle" type="checkbox" checked={enabled} onChange={() => toggle('excludedTopics', topic.id)} /> Include this topic</label>
              <label className="inline-field">Midterm <select className="field" value={preferences.midtermOverrides[topic.id] ?? ''} onChange={event => move(topic.id, event.target.value)}><option value="">Syllabus default</option><option value="1">Midterm 1</option><option value="2">Midterm 2</option></select></label>
            </div>
            <ul className="curriculum-subtopics">{topic.subtopics.map(subtopic => {
              const allowed = !preferences.excludedSubtopics.includes(subtopic.id)
              const ids = topicProblems.filter(problem => problem.subtopic === subtopic.id).map(problem => problem.id)
              return <li key={subtopic.id}>
                <label className="subtopic-toggle"><input type="checkbox" checked={allowed} onChange={() => toggle('excludedSubtopics', subtopic.id)} /><span><strong>{subtopic.title}</strong><small className="muted">Midterm {preferences.midtermOverrides[topic.id] ?? subtopic.midterm} · {subtopic.refs.join(', ')}</small></span></label>
                {ids.length > 0 && <button className="text-button" onClick={() => onPractice(ids)}>Practice <ArrowRight size={15} /></button>}
              </li>
            })}</ul>
          </div>
        </details>
      })}
    </div>
    <p className="curriculum-note muted"><Check size={16} /> Scope changes save automatically and apply to new practice and mock sessions.</p>
  </div>
}
