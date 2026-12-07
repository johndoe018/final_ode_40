import { useMemo, useState } from 'react'
import { BookOpen, Bookmark, ChevronDown, Eye, EyeOff, Printer, Search } from 'lucide-react'
import { MathText } from '../../components/MathText'
import { topicTitle } from '../../core/content'
import type { Formula, Problem } from '../../core/types'
import './study.css'

interface FormulaSheetProps {
  formulas: Formula[]
  problems: Problem[]
  bookmarks: string[]
  onToggleBookmark: (id: string) => void
  kazakh: boolean
  onPractice: (ids: string[], initialId?: string) => void
}

function matchesSearch(formula: Formula, search: string, kazakh: boolean) {
  const entries = [
    formula.title,
    topicTitle(formula.topic),
    formula.source,
    formula.recognize,
    formula.standard,
    formula.formula,
    ...formula.steps,
    ...(kazakh ? [formula.kazakh] : []),
  ]
  return entries.some(value => value?.toLowerCase().includes(search))
}

function MathList({ entries }: { entries: string[] }) {
  return <ul>{entries.map((entry, index) => <li key={index}><MathText text={entry} /></li>)}</ul>
}

export function FormulaSheet({ formulas, problems, bookmarks, onToggleBookmark, kazakh, onPractice }: FormulaSheetProps) {
  const [query, setQuery] = useState('')
  const [onlyBookmarked, setOnlyBookmarked] = useState(false)
  const [recall, setRecall] = useState(false)
  const [closedTopics, setClosedTopics] = useState<Set<string>>(new Set())
  const [revealed, setRevealed] = useState<Set<string>>(new Set())
  const problemById = useMemo(() => new Map(problems.map(problem => [problem.id, problem])), [problems])
  const groups = useMemo(() => {
    const result = new Map<string, Formula[]>()
    const search = query.trim().toLowerCase()
    for (const formula of formulas) {
      if (onlyBookmarked && !bookmarks.includes(formula.id)) continue
      if (search && !matchesSearch(formula, search, kazakh)) continue
      result.set(formula.topic, [...(result.get(formula.topic) ?? []), formula])
    }
    return result
  }, [formulas, query, kazakh, bookmarks, onlyBookmarked])

  function toggleTopic(topic: string) {
    setClosedTopics(current => {
      const next = new Set(current)
      if (next.has(topic)) next.delete(topic)
      else next.add(topic)
      return next
    })
  }

  function toggleReveal(id: string) {
    setRevealed(current => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div className="study-view study-formulas">
      <header className="page-intro study-print-hide"><div><h1>Formula Sheet</h1></div></header>
      <div className="study-toolbar study-formula-toolbar">
        <label className="study-search">
          <Search size={17} aria-hidden="true" />
          <input aria-label="Search formulas" className="field" placeholder="Search formulas and methods" value={query} onChange={event => setQuery(event.target.value)} />
        </label>
        <div className="study-actions">
          <button className="btn btn-secondary study-toggle" aria-pressed={onlyBookmarked} onClick={() => setOnlyBookmarked(value => !value)}><Bookmark size={16} /> Bookmarks</button>
          <button
            className="btn btn-secondary study-toggle"
            aria-pressed={recall}
            onClick={() => {
              setRecall(value => !value)
              setRevealed(new Set())
            }}
          >
            {recall ? <Eye size={16} /> : <EyeOff size={16} />} Active recall
          </button>
          <button className="btn btn-secondary" onClick={() => window.print()}><Printer size={16} /> Print</button>
        </div>
      </div>

      {groups.size === 0 && <div className="panel empty-state study-empty-centered"><BookOpen size={23} /><p>{onlyBookmarked ? 'No bookmarked formulas match your search.' : 'No formulas match your search.'}</p></div>}
      {[...groups].map(([topic, entries]) => (
        <section className="panel study-formula-group" key={topic}>
          <h2 className="study-summary-heading">
            <button
              className="study-summary"
              aria-expanded={!closedTopics.has(topic)}
              aria-controls={`formula-topic-${topic}`}
              onClick={() => toggleTopic(topic)}
            >
              <span>{topicTitle(topic)}</span>
              <span className="study-summary-meta">{entries.length} {entries.length === 1 ? 'method' : 'methods'}<ChevronDown size={18} /></span>
            </button>
          </h2>
          <div className="study-formula-entries" id={`formula-topic-${topic}`} hidden={closedTopics.has(topic)}>
            {entries.map(formula => {
              const linked = formula.problemIds.flatMap(id => {
                const problem = problemById.get(id)
                return problem ? [problem] : []
              })
              const related = linked.length ? linked : problems.filter(problem => problem.topic === formula.topic && problem.subtopic === formula.subtopic).slice(0, 3)
              return (
                <article className="study-formula-entry" key={formula.id}>
                  <div className="study-line-between">
                    <div>
                      <h3>{formula.title}</h3>
                      {formula.source && <small className="muted">{formula.source}</small>}
                    </div>
                    <button className="icon-btn study-toggle study-print-hide" aria-label={bookmarks.includes(formula.id) ? `Remove bookmark for ${formula.title}` : `Bookmark ${formula.title}`} aria-pressed={bookmarks.includes(formula.id)} onClick={() => onToggleBookmark(formula.id)}>
                      <Bookmark size={18} fill={bookmarks.includes(formula.id) ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                  <div className="study-formula-recognition">
                    <h4>Recognition</h4>
                    <MathText text={formula.recognize} />
                  </div>
                  {recall && (
                    <button className="btn btn-secondary study-print-hide" aria-expanded={revealed.has(formula.id)} aria-controls={`formula-details-${formula.id}`} onClick={() => toggleReveal(formula.id)}>
                      {revealed.has(formula.id) ? <EyeOff size={16} /> : <Eye size={16} />}
                      {revealed.has(formula.id) ? 'Hide formula' : 'Reveal formula'}
                    </button>
                  )}
                  <div className="study-formula-details" id={`formula-details-${formula.id}`} hidden={recall && !revealed.has(formula.id)}>
                    <div className="study-formula-math">
                      <h4>Standard form</h4>
                      <MathText text={formula.standard} />
                      <h4>Main formula</h4>
                      <MathText text={formula.formula} />
                    </div>
                    <h4>Method</h4>
                    <ol>{formula.steps.map((step, index) => <li key={index}><MathText text={step} /></li>)}</ol>
                    <h4>Worked example</h4>
                    <MathText text={formula.example} />
                    <h4>Common sign errors</h4>
                    <MathList entries={formula.mistakes} />
                    <h4>Verification</h4>
                    <MathText text={formula.verify} />
                    {kazakh && formula.kazakh && <div className="study-kazakh" lang="kk"><h4>Қазақша</h4><MathText text={formula.kazakh} /></div>}
                    {!!related.length && (
                      <div className="study-print-hide">
                        <h4>Related practice</h4>
                        <div className="study-actions">
                          {related.map(problem => (
                            <button className="btn btn-quiet" key={problem.id} onClick={() => onPractice(related.map(item => item.id), problem.id)}>
                              {problem.id} · {problem.title}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
