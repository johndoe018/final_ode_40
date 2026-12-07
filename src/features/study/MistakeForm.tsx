import { useId, useState, type FormEvent } from 'react'
import { MathText } from '../../components/MathText'
import { MISTAKE_CATEGORIES } from '../../core/content'
import type { MistakeInput } from '../../core/types'
import './study.css'

interface MistakeFormProps {
  problem?: { id: string; title: string; question: string }
  initial?: MistakeInput
  onSubmit: (value: MistakeInput) => void
  onCancel: () => void
  submitLabel?: string
}

export function MistakeForm({ problem, initial, onSubmit, onCancel, submitLabel = 'Save mistake' }: MistakeFormProps) {
  const fieldId = useId()
  const [categories, setCategories] = useState<string[]>(initial?.categories ?? [])
  const [incorrectStep, setIncorrectStep] = useState(initial?.incorrectStep ?? '')
  const [correctStep, setCorrectStep] = useState(initial?.correctStep ?? '')
  const [explanation, setExplanation] = useState(initial?.explanation ?? '')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!categories.length) return
    onSubmit({
      categories,
      incorrectStep: incorrectStep.trim(),
      correctStep: correctStep.trim(),
      explanation: explanation.trim(),
    })
  }

  return (
    <form className="study-mistake-form" onSubmit={submit}>
      {problem && (
        <details className="study-original">
          <summary><strong>{problem.id} · {problem.title}</strong><span>Show problem</span></summary>
          <MathText text={problem.question} />
        </details>
      )}
      <fieldset className="study-mistake-categories">
        <legend>Mistake categories</legend>
        <p className="muted">Select one or more categories. Step notes are optional.</p>
        <div className="study-chip-options">
          {MISTAKE_CATEGORIES.map(category => (
            <label className="study-choice-chip" key={category}>
              <input
                type="checkbox"
                name={fieldId + '-category'}
                checked={categories.includes(category)}
                onChange={event => {
                  const checked = event.currentTarget.checked
                  setCategories(items => checked ? [...items, category] : items.filter(item => item !== category))
                }}
              />
              <span>{category}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="study-two-col">
        <label className="study-field-label">
          Incorrect step
          <textarea className="field" rows={2} value={incorrectStep} onChange={event => setIncorrectStep(event.target.value)} />
        </label>
        <label className="study-field-label">
          Correct step
          <textarea className="field" rows={2} value={correctStep} onChange={event => setCorrectStep(event.target.value)} />
        </label>
      </div>
      <label className="study-field-label">
        What caused the mistake?
        <textarea className="field" rows={2} value={explanation} onChange={event => setExplanation(event.target.value)} />
      </label>
      <div className="study-actions study-actions-end">
        <button className="btn btn-quiet" type="button" onClick={onCancel}>Cancel</button>
        <button className="btn btn-primary" type="submit" disabled={!categories.length}>{submitLabel}</button>
      </div>
    </form>
  )
}
