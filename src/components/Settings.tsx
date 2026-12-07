import { useRef, useState } from 'react'
import { Download, HardDrive, Moon, RotateCcw, Sun, Upload } from 'lucide-react'
import { parseBackup, type StudyData } from '../core/storage'
import type { Preferences } from '../core/types'

export function Settings({ data, recovery, onUpdate, onReplace, onReset, onCurriculum }: {
  data: StudyData; recovery: string | null; onUpdate: (patch: Partial<Preferences>) => void
  onReplace: (data: StudyData) => boolean; onReset: () => boolean; onCurriculum: () => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [notice, setNotice] = useState('')
  const preferences = data.preferences
  const exportData = () => {
    const text = recovery ?? JSON.stringify(data, null, 2)
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
    const link = Object.assign(document.createElement('a'), { href: url, download: 'ode-final-40-backup.json' })
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const importData = async (file: File | undefined) => {
    if (!file) return
    setNotice('')
    try {
      if (file.size > 35_000_000) throw new Error('Choose a JSON backup under 35 MB.')
      const imported = parseBackup(await file.text())
      if (!window.confirm('Replace your current ODE Final 40 data with this backup?')) return
      setNotice(onReplace(imported) ? 'Backup restored.' : 'The backup could not be stored on this browser.')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not import this backup.')
    } finally {
      if (input.current) input.current.value = ''
    }
  }
  const reset = () => {
    if (!window.confirm('Clear all study progress, notes, images, mock scores and preferences from this browser?')) return
    setNotice(onReset() ? 'Study data reset.' : 'The browser could not reset the data.')
  }
  return <div className="page-stack settings-view">
    <div className="page-intro"><div><h1>Settings</h1><p>Customize your workspace and manage your local data.</p></div></div>
    <section className="panel settings-panel">
      <h2>Study preferences</h2>
      <div className="settings-row"><div><h3>Appearance</h3><p className="muted">Choose a color theme.</p></div><div className="segmented" role="group" aria-label="Appearance">
        <button className="btn btn-quiet" aria-pressed={preferences.theme === 'dark'} onClick={() => onUpdate({ theme: 'dark' })}><Moon size={15} /> Dark</button>
        <button className="btn btn-quiet" aria-pressed={preferences.theme === 'light'} onClick={() => onUpdate({ theme: 'light' })}><Sun size={15} /> Light</button>
      </div></div>
      <div className="settings-row"><div><h3>Strict verification</h3><p className="muted">Complete the method checklist before marking a solution correct.</p></div><input aria-label="Strict verification" className="toggle" type="checkbox" checked={preferences.strictVerification} onChange={event => onUpdate({ strictVerification: event.target.checked })} /></div>
      <div className="settings-row"><div><h3>Kazakh vocabulary</h3><p className="muted">Show optional Kazakh notes in the formula sheet.</p></div><input aria-label="Kazakh vocabulary" className="toggle" type="checkbox" checked={preferences.kazakh} onChange={event => onUpdate({ kazakh: event.target.checked })} /></div>
      <div className="settings-row"><div><h3>Default mock duration</h3><p className="muted">Applies to newly started timed examinations.</p></div><label className="inline-field"><input className="field duration-field" aria-label="Mock duration in minutes" type="number" min={1} max={600} value={preferences.examDuration} onChange={event => {
        const duration = event.target.valueAsNumber
        if (Number.isInteger(duration) && duration >= 1 && duration <= 600) onUpdate({ examDuration: duration })
      }} /> min</label></div>
      <div className="settings-row"><div><h3>Curriculum scope</h3><p className="muted">Move or exclude topics and individual methods.</p></div><button className="btn btn-secondary" onClick={onCurriculum}>Edit scope</button></div>
    </section>
    <section className="panel settings-panel">
      <h2><HardDrive size={18} /> Data and backups</h2>
      <p className="muted">Progress, notes and images are stored in this browser. Export a backup to transfer them to a different device.</p>
      <div className="settings-actions">
        <button className="btn btn-secondary" onClick={exportData}><Download size={15} /> Export JSON</button>
        <button className="btn btn-secondary" onClick={() => input.current?.click()}><Upload size={15} /> Import JSON</button>
        <button className="btn btn-quiet danger-button" onClick={reset}><RotateCcw size={15} /> Reset data</button>
        <input hidden ref={input} type="file" accept=".json,application/json" onChange={event => void importData(event.target.files?.[0])} />
      </div>
      {notice && <p className="settings-notice" role="status">{notice}</p>}
    </section>
  </div>
}
