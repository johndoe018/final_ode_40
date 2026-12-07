import { useMemo, useState } from 'react'
import { ArrowRight, Bookmark, Check, CircleAlert, Clock3, Filter, Grid2X2, List, Search, X } from 'lucide-react'
import { STATUS_OPTIONS, TOPICS, subtopicTitle } from '../../core/content'
import { isRevisionDue, today } from '../../core/progress'
import type { Problem, ProblemProgress } from '../../core/types'
import { difficultyOrder, filterProblems, initialFilters, sectionLabel, type BankFilters } from './bankFilters'
import { dateLabel, statusTones } from './presentation'

type Props = {
  problems: Problem[]
  progress: Record<string, ProblemProgress>
  onPractice: (ids: string[], initialId?: string) => void
}

function ProblemStatus({ state, date }: { state?: ProblemProgress; date: string }) {
  const status = state?.status ?? 'Not started'
  return <>
    <span className={`practice-status practice-status--${statusTones[status]}`}><span aria-hidden="true" />{status}</span>
    {state?.due && <span className={`bank-revision${isRevisionDue(state, date) ? ' bank-revision--due' : ''}`}>
      {isRevisionDue(state, date) ? 'Revision due' : `Review ${dateLabel(state.due)}`}
    </span>}
  </>
}

function Difficulty({ value }: { value: Problem['difficulty'] }) {
  return <span className={`bank-difficulty bank-difficulty--${value.toLowerCase()}`}>{value}</span>
}

export function ProblemBank({ problems, progress, onPractice }: Props) {
  const [filters, setFilters] = useState<BankFilters>(initialFilters)
  const [showFilters, setShowFilters] = useState(false)
  const [view, setView] = useState<'list' | 'cards'>('list')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const date = today()
  const filtered = useMemo(() => filterProblems(problems, progress, filters, date), [problems, progress, filters, date])
  const visibleIds = filtered.map(problem => problem.id)
  const selectedIds = problems.filter(problem => selected.has(problem.id)).map(problem => problem.id)
  const fromSelection = [...visibleIds.filter(id => selected.has(id)), ...selectedIds.filter(id => !visibleIds.includes(id))]
  const allSelected = visibleIds.length > 0 && visibleIds.every(id => selected.has(id))
  const someSelected = visibleIds.some(id => selected.has(id))
  const filterCount = [filters.style, filters.topic, filters.section, filters.difficulty, filters.status].filter(filter => filter !== 'all').length
    + [filters.incorrect, filters.bookmarks, filters.revisionDue, filters.mixed].filter(Boolean).length
  const topicsWithProblems = new Set(problems.map(problem => problem.topic))
  const sections = [...new Set(problems.filter(problem => filters.style === 'all' || problem.source.style === filters.style)
    .map(sectionLabel))].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))

  function change<K extends keyof BankFilters>(key: K, value: BankFilters[K]) {
    setFilters(current => ({ ...current, [key]: value, ...(key === 'style' ? { section: 'all' } : {}) }))
  }

  function toggleSelection(id: string) {
    setSelected(current => {
      const next = new Set(current)
      if (!next.delete(id)) next.add(id)
      return next
    })
  }

  function toggleAll() {
    setSelected(current => {
      const next = new Set(current)
      visibleIds.forEach(id => allSelected ? next.delete(id) : next.add(id))
      return next
    })
  }

  return <section className="problem-bank" aria-labelledby="bank-title">
    <header className="section-heading bank-heading">
      <div><h1 id="bank-title">Problem Bank</h1><p>{problems.length} original problems aligned with Boyce and Zill.</p></div>
      <button type="button" className={`btn ${selectedIds.length ? 'btn-primary' : 'btn-secondary'}`} disabled={!selectedIds.length} onClick={() => onPractice(fromSelection)}>
        Start session{selectedIds.length > 0 && ` (${selectedIds.length})`}<ArrowRight size={16} aria-hidden="true" />
      </button>
    </header>

    <div className="panel bank-panel">
      <div className="bank-toolbar">
        <div className="bank-search"><Search size={17} aria-hidden="true" /><input className="field" type="search" aria-label="Search problems" placeholder="Search problems, topics, or sections…" value={filters.search} onChange={event => change('search', event.target.value)} /></div>
        <div className="bank-toolbar-options">
          <button className={`btn btn-secondary bank-filter-button${filterCount ? ' practice-filter-active' : ''}`} aria-controls="bank-filters" aria-expanded={showFilters} type="button" onClick={() => setShowFilters(value => !value)}>
            <Filter size={15} aria-hidden="true" />Filters{filterCount > 0 && <span className="bank-filter-count">{filterCount}</span>}
          </button>
          <label className="bank-sort"><span>Sort by</span><select className="field" aria-label="Sort by" value={filters.sort} onChange={event => change('sort', event.target.value as BankFilters['sort'])}>
            <option value="priority">Priority</option><option value="difficulty">Difficulty</option><option value="section">Textbook section</option><option value="time">Estimated time</option><option value="weakest">Weakest topic</option>
          </select></label>
          <div className="bank-view-toggle" aria-label="Problem bank layout" role="group">
            <button type="button" className="icon-btn" onClick={() => setView('list')} aria-label="List view" aria-pressed={view === 'list'} title="List view"><List size={17} aria-hidden="true" /></button>
            <button type="button" className="icon-btn" onClick={() => setView('cards')} aria-label="Card view" aria-pressed={view === 'cards'} title="Card view"><Grid2X2 size={16} aria-hidden="true" /></button>
          </div>
        </div>
      </div>

      <div className="bank-scope">
        <div className="bank-midterms" role="group" aria-label="Midterm">
          {(['all', 1, 2] as const).map(value => <button type="button" key={value} aria-pressed={filters.midterm === value} onClick={() => change('midterm', value)}>{value === 'all' ? 'All problems' : `Midterm ${value}`}</button>)}
        </div>
        <div className="bank-count" aria-live="polite">
          <span>{filtered.length} {filtered.length === 1 ? 'result' : 'results'}</span>
          {selectedIds.length > 0 && <button className="btn btn-quiet bank-clear-selection" type="button" onClick={() => setSelected(new Set())}><X size={13} aria-hidden="true" />Clear {selectedIds.length} selected</button>}
        </div>
      </div>

      <div id="bank-filters" className="bank-filters" hidden={!showFilters}>
        <div className="bank-filter-fields">
          <label>Source style<select className="field" value={filters.style} onChange={event => change('style', event.target.value as BankFilters['style'])}><option value="all">All styles</option><option>Boyce</option><option>Zill</option></select></label>
          <label>Topic<select className="field" value={filters.topic} onChange={event => change('topic', event.target.value)}><option value="all">All topics</option>{TOPICS.filter(topic => topicsWithProblems.has(topic.id)).map(topic => <option value={topic.id} key={topic.id}>{topic.title}</option>)}</select></label>
          <label>Textbook section<select className="field" value={filters.section} onChange={event => change('section', event.target.value)}><option value="all">All sections</option>{sections.map(section => <option key={section}>{section}</option>)}</select></label>
          <label>Difficulty<select className="field" value={filters.difficulty} onChange={event => change('difficulty', event.target.value as BankFilters['difficulty'])}><option value="all">All levels</option>{difficultyOrder.map(difficulty => <option key={difficulty}>{difficulty}</option>)}</select></label>
          <label>Status<select className="field" value={filters.status} onChange={event => change('status', event.target.value as BankFilters['status'])}><option value="all">All statuses</option>{STATUS_OPTIONS.map(status => <option key={status}>{status}</option>)}</select></label>
        </div>
        <div className="bank-filter-checks">
          {([['incorrect', 'Incorrect attempts'], ['bookmarks', 'Bookmarked'], ['revisionDue', 'Revision due'], ['mixed', 'Mixed problems']] as const).map(([name, label]) => <label key={name}><input type="checkbox" checked={filters[name]} onChange={event => change(name, event.target.checked)} />{label}</label>)}
          <button type="button" className="btn btn-quiet" onClick={() => setFilters(initialFilters)}>Clear filters</button>
        </div>
      </div>

      {!filtered.length ? <div className="empty-state bank-empty">
        <Search size={24} aria-hidden="true" /><h2>No matching problems</h2><p>Try a different search or clear the active filters.</p>
        <button className="btn btn-secondary" type="button" onClick={() => setFilters(initialFilters)}>Clear filters</button>
      </div> : view === 'list' ? <div className="bank-table-wrap">
        <table className="bank-table">
          <thead><tr>
            <th scope="col" className="bank-check-cell"><input type="checkbox" checked={allSelected} ref={element => { if (element) element.indeterminate = someSelected && !allSelected }} aria-label="Select all visible problems" onChange={toggleAll} /></th>
            <th scope="col">Problem</th><th scope="col" className="bank-difficulty-cell">Difficulty</th><th scope="col" className="bank-source-cell">Source</th><th scope="col" className="bank-time-cell">Time</th><th scope="col" className="bank-attempt-cell">Attempts</th><th scope="col" className="bank-status-cell">Status</th>
          </tr></thead>
          <tbody>{filtered.map(problem => {
            const state = progress[problem.id]
            return <tr key={problem.id} data-selected={selected.has(problem.id) || undefined}>
              <td className="bank-check-cell"><input type="checkbox" checked={selected.has(problem.id)} aria-label={`Select ${problem.id}: ${problem.title}`} onChange={() => toggleSelection(problem.id)} /></td>
              <td className="bank-problem-cell">
                <button className="bank-problem-link" type="button" onClick={() => onPractice(visibleIds, problem.id)}><span className="bank-problem-id">{problem.id}</span> {problem.title}{state?.bookmarked && <Bookmark size={12} fill="currentColor" className="bank-bookmark" aria-label="Bookmarked" />}</button>
                <span className="bank-row-topic">{subtopicTitle(problem.subtopic)}</span>
                <span className="bank-mobile-meta">{problem.difficulty} · {problem.source.style} · {problem.minutes} min · {state?.attempts.length ?? 0} attempts</span>
              </td>
              <td className="bank-difficulty-cell"><Difficulty value={problem.difficulty} /></td>
              <td className="bank-source-cell" title={sectionLabel(problem)}>{problem.source.style}</td>
              <td className="bank-time-cell">{problem.minutes} min</td>
              <td className="bank-attempt-cell">{state?.attempts.length ?? 0}</td>
              <td className="bank-status-cell"><ProblemStatus state={state} date={date} /></td>
            </tr>
          })}</tbody>
        </table>
      </div> : <>
        <label className="bank-card-select-all"><input type="checkbox" checked={allSelected} ref={element => { if (element) element.indeterminate = someSelected && !allSelected }} onChange={toggleAll} />Select all visible problems</label>
        <div className="bank-cards">{filtered.map(problem => {
          const state = progress[problem.id]
          return <article key={problem.id} className="bank-card" data-selected={selected.has(problem.id) || undefined}>
            <div className="bank-card-heading"><input type="checkbox" checked={selected.has(problem.id)} aria-label={`Select ${problem.id}: ${problem.title}`} onChange={() => toggleSelection(problem.id)} /><span className="bank-problem-id">{problem.id}</span><Difficulty value={problem.difficulty} /></div>
            <button className="bank-problem-link" type="button" onClick={() => onPractice(visibleIds, problem.id)}>{problem.title}{state?.bookmarked && <Bookmark size={13} fill="currentColor" className="bank-bookmark" aria-label="Bookmarked" />}</button>
            <p className="bank-row-topic">{subtopicTitle(problem.subtopic)}</p>
            <div className="bank-card-meta"><span>{sectionLabel(problem)}</span><span><Clock3 size={13} aria-hidden="true" />{problem.minutes} min</span><span>{state?.attempts.length ?? 0} attempts</span></div>
            <div className="bank-card-status"><ProblemStatus state={state} date={date} /></div>
          </article>
        })}</div>
      </>}
      {selectedIds.length > 0 && <div className="bank-selection-note" role="status"><Check size={15} aria-hidden="true" />{selectedIds.length} selected{fromSelection.length > visibleIds.filter(id => selected.has(id)).length && ' across filters'}</div>}
      {!problems.length && <div className="bank-selection-note"><CircleAlert size={15} aria-hidden="true" />Enable topics in Curriculum to resume practice.</div>}
    </div>
  </section>
}
