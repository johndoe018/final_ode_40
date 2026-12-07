import { useEffect, useMemo, useRef, useState } from 'react'
import { Activity, ArrowRight, BookOpen, CalendarDays, ChartNoAxesCombined, ChevronRight, CircleAlert, ClipboardList, FlaskConical, LayoutDashboard, Menu, Moon, NotebookPen, Settings2, Sun, X } from 'lucide-react'
import { createRoot } from 'react-dom/client'
import { Analytics, Dashboard } from './components/Dashboard'
import { Curriculum } from './components/Curriculum'
import { Settings } from './components/Settings'
import { DRILLS, isAllowed, PROBLEMS, problemMidterm } from './core/content'
import { emptyProgress, recommend, recordAttempt, recordMistake } from './core/progress'
import { freshData, loadData, STORAGE_KEY, type StudyData } from './core/storage'
import type { MistakeInput, Preferences, ProblemProgress } from './core/types'
import { formulas } from './data/formulas'
import { Exams, examResults } from './features/exams'
import { PracticeWorkspace, ProblemBank } from './features/practice'
import { DailyPlan, ErrorNotebook, FormulaSheet } from './features/study'
import './styles.css'

const NAVIGATION = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'curriculum', label: 'Curriculum', icon: BookOpen },
  { id: 'bank', label: 'Problem Bank', icon: ClipboardList },
  { id: 'plan', label: 'Daily Plan', icon: CalendarDays },
  { id: 'exams', label: 'Mock Exams', icon: FlaskConical },
  { id: 'errors', label: 'Error Notebook', icon: NotebookPen },
  { id: 'formulas', label: 'Formula Sheet', icon: Activity },
  { id: 'analytics', label: 'Analytics', icon: ChartNoAxesCombined },
  { id: 'settings', label: 'Settings', icon: Settings2 },
] as const

type Page = typeof NAVIGATION[number]['id'] | 'practice'

function currentPage(): Page {
  const id = window.location.hash.slice(1)
  if (id === 'practice') return id
  return NAVIGATION.find(item => item.id === id)?.id ?? 'dashboard'
}

function pauseTimer(progress?: ProblemProgress): ProblemProgress | undefined {
  if (!progress?.timerStartedAt) return progress
  const elapsed = progress.elapsed + Math.max(0, Math.floor((Date.now() - progress.timerStartedAt) / 1000))
  return { ...progress, elapsed, timerStartedAt: undefined }
}

function App() {
  const initial = useRef<ReturnType<typeof loadData>>(null)
  if (!initial.current) initial.current = loadData()
  const [data, setData] = useState(initial.current.data)
  const dataRef = useRef(data)
  const [problem, setProblem] = useState(initial.current.problem)
  const [recovery, setRecovery] = useState(() => {
    if (!initial.current?.problem) return null
    try { return localStorage.getItem(STORAGE_KEY) } catch { return null }
  })
  const [page, setPage] = useState(currentPage)
  const [menu, setMenu] = useState(false)
  const main = useRef<HTMLElement>(null)
  const preferences = data.preferences
  const active = useMemo(() => PROBLEMS.filter(problem => isAllowed(problem, preferences))
    .map(problem => ({ ...problem, midterm: problemMidterm(problem, preferences) })), [preferences])
  const enabledIds = useMemo(() => new Set(active.map(problem => problem.id)), [active])
  const activeFormulas = useMemo(() => formulas.filter(formula => isAllowed(formula, preferences)), [preferences])
  const activeDrills = useMemo(() => DRILLS.filter(drill => isAllowed(drill, preferences)), [preferences])
  const results = useMemo(() => examResults(data.exams).sort((a, b) => a.date.localeCompare(b.date)), [data.exams])
  const queue = data.session?.queue.filter(id => enabledIds.has(id)) ?? []
  const activeId = data.session && queue.includes(data.session.activeId) ? data.session.activeId : queue[0]
  const selected = active.find(problem => problem.id === activeId)
  const label = page === 'practice' ? 'Practice session' : NAVIGATION.find(item => item.id === page)?.label
  const resetReveals = { hintLevel: 0, answerShown: false, solutionShown: false }

  useEffect(() => {
    const listener = () => {
      setPage(currentPage())
      setMenu(false)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', listener)
    return () => window.removeEventListener('hashchange', listener)
  }, [])

  useEffect(() => {
    const synchronize = (event: StorageEvent) => {
      if (event.storageArea !== localStorage || event.key !== STORAGE_KEY) return
      const loaded = loadData()
      if (loaded.problem) return
      dataRef.current = loaded.data
      setData(loaded.data)
      setProblem('')
      setRecovery(null)
    }
    window.addEventListener('storage', synchronize)
    return () => window.removeEventListener('storage', synchronize)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = preferences.theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', preferences.theme === 'dark' ? '#101118' : '#f6f6fa')
  }, [preferences.theme])

  useEffect(() => {
    if (!menu) return
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenu(false) }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [menu])

  function store(next: StudyData, replacing = false) {
    if (!recovery || replacing) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
        setProblem('')
        if (replacing) setRecovery(null)
      } catch {
        setProblem('This browser could not save all study data. Export a backup from Settings before refreshing.')
        if (replacing) return false
      }
    }
    dataRef.current = next
    setData(next)
    return true
  }

  function update(fn: (previous: StudyData) => StudyData) {
    store(fn(dataRef.current))
  }

  function navigate(next: Page) {
    if (page === 'practice' && next !== 'practice' && activeId && dataRef.current.progress[activeId]?.timerStartedAt) {
      update(previous => ({ ...previous, progress: { ...previous.progress, [activeId]: pauseTimer(previous.progress[activeId])! } }))
    }
    setMenu(false)
    setPage(next)
    if (next === 'dashboard') {
      if (window.location.hash) window.location.hash = 'dashboard'
    } else if (window.location.hash !== `#${next}`) {
      window.location.hash = next
    }
    window.scrollTo(0, 0)
  }

  function updatePreferences(patch: Partial<Preferences>) {
    update(previous => ({ ...previous, preferences: { ...previous.preferences, ...patch } }))
  }

  function openPractice(ids: string[], initialId?: string) {
    const nextQueue = [...new Set(ids.filter(id => enabledIds.has(id)))]
    if (!nextQueue.length) return
    const nextId = initialId && nextQueue.includes(initialId) ? initialId : nextQueue[0]
    update(previous => {
      const progress = { ...previous.progress }
      if (previous.session?.activeId) {
        const oldId = previous.session.activeId
        const paused = pauseTimer(progress[oldId])
        if (paused) progress[oldId] = paused
      }
      for (const id of nextQueue) {
        if (progress[id]) progress[id] = { ...progress[id], ...resetReveals }
      }
      return { ...previous, progress, session: { queue: nextQueue, activeId: nextId, id: crypto.randomUUID() } }
    })
    navigate('practice')
  }

  function navigatePractice(id: string) {
    if (!queue.includes(id)) return
    update(previous => {
      if (!previous.session || !activeId) return previous
      const paused = pauseTimer(previous.progress[activeId])
      return {
        ...previous, session: { ...previous.session, activeId: id },
        progress: paused ? { ...previous.progress, [activeId]: paused } : previous.progress,
      }
    })
    window.scrollTo(0, 0)
  }

  function closePractice() {
    navigate('bank')
  }

  function editProgress(id: string, patch: Partial<ProblemProgress>) {
    update(previous => ({
      ...previous, progress: { ...previous.progress, [id]: { ...(previous.progress[id] ?? emptyProgress()), ...patch } },
    }))
  }

  function addMistake(id: string, mistake: MistakeInput) {
    update(previous => ({ ...previous, errors: recordMistake(previous.errors, id, mistake) }))
  }

  function attempt(id: string, correct: boolean, assisted: boolean, seconds: number, mistake?: MistakeInput) {
    update(previous => {
      if (!previous.session) return previous
      const progress = previous.progress[id] ?? emptyProgress()
      const next = recordAttempt(progress, {
        correct, assisted: assisted || progress.hintLevel > 0 || progress.answerShown || progress.solutionShown,
        sessionId: previous.session.id, date: new Date().toISOString(), seconds: Math.max(0, Math.floor(seconds)),
      })
      return {
        ...previous, progress: { ...previous.progress, [id]: next },
        errors: mistake ? recordMistake(previous.errors, id, mistake) : previous.errors,
      }
    })
  }

  const ranked = useMemo(() => {
    const recommended = recommend(active, data.progress, results.at(-1)?.topics).map(item => item.problem)
    const rankedIds = new Set(recommended.map(problem => problem.id))
    return [...recommended, ...active.filter(problem => !rankedIds.has(problem.id))]
  }, [active, data.progress, results])

  let content
  switch (page) {
    case 'curriculum':
      content = <Curriculum preferences={preferences} problems={PROBLEMS} onUpdate={updatePreferences} onPractice={openPractice} />
      break
    case 'bank':
      content = <ProblemBank problems={active} progress={data.progress} onPractice={openPractice} />
      break
    case 'practice':
      content = selected && data.session
        ? <PracticeWorkspace key={selected.id} problem={selected} progress={data.progress[selected.id] ?? emptyProgress()} queue={queue} sessionId={data.session.id} strictVerification={preferences.strictVerification}
            onUpdate={patch => editProgress(selected.id, patch)} onAttempt={(correct, assisted, seconds, mistake) => attempt(selected.id, correct, assisted, seconds, mistake)}
            onMistake={mistake => addMistake(selected.id, mistake)} onNavigate={navigatePractice} onClose={closePractice} />
        : <div className="page-stack"><div className="page-intro"><div><h1>Practice session</h1><p>Choose an available problem to start a session.</p></div></div><button className="btn btn-primary" onClick={() => navigate('bank')}>Open problem bank <ArrowRight size={16} /></button></div>
      break
    case 'plan':
      content = <DailyPlan days={data.plans} onChange={plans => update(previous => ({ ...previous, plans }))} problems={ranked} onPractice={openPractice} onGo={navigate} />
      break
    case 'exams':
      content = <Exams sessions={data.exams} onChange={exams => update(previous => ({ ...previous, exams }))} problems={active} duration={preferences.examDuration} onPractice={openPractice} />
      break
    case 'errors':
      content = <ErrorNotebook errors={data.errors} drills={activeDrills} drillProgress={data.drillProgress} onDrill={(id, correct) => update(previous => ({ ...previous, drillProgress: { ...previous.drillProgress, [id]: correct } }))} problems={ranked} onPractice={openPractice}
        onCreate={addMistake} onEdit={(id, patch) => update(previous => ({ ...previous, errors: previous.errors.map(error => error.id === id ? { ...error, ...patch } : error) }))}
        onRemove={id => update(previous => ({ ...previous, errors: previous.errors.filter(error => error.id !== id) }))} />
      break
    case 'formulas':
      content = <FormulaSheet formulas={activeFormulas} problems={active} bookmarks={data.formulaBookmarks} onToggleBookmark={id => update(previous => ({
        ...previous, formulaBookmarks: previous.formulaBookmarks.includes(id) ? previous.formulaBookmarks.filter(bookmark => bookmark !== id) : [...previous.formulaBookmarks, id],
      }))} kazakh={preferences.kazakh} onPractice={openPractice} />
      break
    case 'analytics':
      content = <Analytics problems={active} progress={data.progress} errors={data.errors} results={results} onPractice={openPractice} />
      break
    case 'settings':
      content = <Settings data={data} recovery={recovery} onUpdate={updatePreferences} onReplace={imported => store(imported, true)} onReset={() => store(freshData(), true)} onCurriculum={() => navigate('curriculum')} />
      break
    default:
      content = <Dashboard problems={active} progress={data.progress} errors={data.errors} plans={data.plans} results={results} queue={queue} onContinue={() => navigate('practice')} onGo={navigate} onPractice={openPractice} />
  }

  return <div className="app-shell">
    <a className="skip-link" href="#main-content" onClick={event => { event.preventDefault(); main.current?.focus() }}>Skip to content</a>
    {menu && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMenu(false)} />}
    <aside className={`sidebar ${menu ? 'sidebar-open' : ''}`} aria-label="Workspace navigation">
      <button className="brand" onClick={() => navigate('dashboard')}><span className="brand-mark" aria-hidden="true">∫</span><span><strong>ODE Final 40</strong><small>Study workspace</small></span></button>
      <button className="icon-btn menu-close" aria-label="Close navigation" onClick={() => setMenu(false)}><X size={20} /></button>
      <nav aria-label="Main navigation">
        {NAVIGATION.map(({ id, label: name, icon: Icon }) => {
          const selectedPage = page === id || (id === 'bank' && page === 'practice')
          return <a key={id} className={`nav-link ${selectedPage ? 'nav-active' : ''}`} href={`#${id}`} onClick={event => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
            event.preventDefault()
            navigate(id)
          }} aria-current={selectedPage ? 'page' : undefined}><Icon size={17} strokeWidth={1.75} />{name}{selectedPage && <span className="nav-indicator" />}</a>
        })}
      </nav>
      <div className="sidebar-footer"><span className="local-dot" /> {problem ? 'Check local storage' : 'Progress saved on this device'}</div>
    </aside>
    <div className="app-main">
      <header className="topbar">
        <div className="breadcrumb"><button className="icon-btn menu-open" aria-label="Open navigation" aria-expanded={menu} onClick={() => setMenu(true)}><Menu size={20} /></button><span className="crumb-root">Workspace</span><ChevronRight className="crumb-root" size={14} /><strong>{label}</strong></div>
        <button aria-label={preferences.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} title="Toggle theme" className="icon-btn theme-button" onClick={() => updatePreferences({ theme: preferences.theme === 'dark' ? 'light' : 'dark' })}>
          {preferences.theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>
      </header>
      <main id="main-content" ref={main} tabIndex={-1} className="main-content">
        {problem && <div className="alert-banner" role="alert"><CircleAlert size={17} />{problem} <button className="text-button" onClick={() => navigate('settings')}>Settings</button></div>}
        {content}
      </main>
    </div>
  </div>
}

createRoot(document.getElementById('root')!).render(<App />)
