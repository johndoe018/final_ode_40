import katex from 'katex'
import { expect, test } from 'vitest'
import { formulas } from '../data/formulas'
import { DRILLS, PROBLEMS } from './content'
import { splitMath } from './math'

test('renders the math in all bank questions, solutions, formula entries and drills', () => {
  const textSets = [
    ...PROBLEMS.map(problem => ({ id: problem.id, fields: [problem.question, ...problem.hints, problem.answer, ...problem.steps, problem.verify, ...problem.mistakes] })),
    ...DRILLS.map(drill => ({ id: drill.id, fields: [drill.question, drill.answer, drill.explanation] })),
    ...formulas.map(formula => ({ id: formula.id, fields: [formula.recognize, formula.standard, formula.formula, ...formula.steps, formula.example, ...formula.mistakes, formula.verify] })),
  ]
  const failures: string[] = []
  let rendered = 0
  for (const { id, fields } of textSets) {
    for (const field of fields) {
      for (const part of splitMath(field)) {
        if (!part.math) {
          if (part.text.includes('$')) failures.push(`${id} has an unmatched delimiter: ${part.text}`)
          continue
        }
        try {
          katex.renderToString(part.text, { displayMode: part.display, strict: 'error', throwOnError: true })
          rendered += 1
        } catch (error) {
          failures.push(`${id}: ${String(error)}`)
        }
      }
    }
  }
  expect(failures).toEqual([])
  expect(rendered).toBeGreaterThan(3000)
})

test('links worked formulas to matching bank exercises', () => {
  const bank = new Map(PROBLEMS.map(problem => [problem.id, problem]))
  for (const formula of formulas) {
    expect(formula.problemIds.length).toBeGreaterThan(0)
    for (const id of formula.problemIds) {
      const problem = bank.get(id)
      expect(problem?.subtopic === formula.subtopic || problem?.tags.includes(formula.subtopic), `${formula.id} links to ${id}`).toBe(true)
    }
  }
})
