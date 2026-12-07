import type { PlanDay, PlanTask } from './types'

const defaults: [string, number, [string, number, NonNullable<PlanTask['kind']>][]][] = [
  ['General overview', 55, [['Survey the syllabus and reference formulas', 20, 'formulas'], ['Try a first-order warm-up', 20, 'practice'], ['Start the sign accuracy drill', 10, 'drills']]],
  ['Diagnostic mock exam and analysis', 150, [['Take the diagnostic mock exam', 120, 'exam'], ['Score the diagnostic and log mistakes', 30, 'exam']]],
  ['First-order equations and uniqueness', 90, [['Solve linear and separable equations', 35, 'practice'], ['Practice exactness and uniqueness', 35, 'practice'], ['Recall standard forms', 15, 'formulas']]],
  ['Homogeneous equations, Wronskian and reduction of order', 105, [['Practice characteristic roots', 40, 'practice'], ['Verify Wronskians and use reduction of order', 45, 'practice'], ['Review recurring errors', 15, 'drills']]],
  ['Higher-order nonhomogeneous equations, annihilator and resonance', 110, [['Practice annihilator and resonance problems', 55, 'practice'], ['Solve higher-order equations by undetermined coefficients', 45, 'practice']]],
  ['Variation of parameters', 100, [['Practice second-order variation of parameters', 45, 'practice'], ['Solve a higher-order problem', 40, 'practice'], ['Check Wronskian and parameter signs', 10, 'drills']]],
  ['Homogeneous linear systems and all eigenvalue cases', 110, [['Practice distinct and complex eigenvalues', 45, 'practice'], ['Practice repeated roots and generalized eigenvectors', 45, 'practice'], ['Check determinant signs', 15, 'drills']]],
  ['Fundamental matrices and nonhomogeneous systems', 105, [['Construct and verify a fundamental matrix', 40, 'practice'], ['Practice both forced-system methods', 50, 'practice'], ['Recall matrix verification steps', 10, 'formulas']]],
  ['Full mock exam and targeted correction', 155, [['Sit a full practice mock', 120, 'exam'], ['Correct mistakes and retry weak topics', 30, 'practice']]],
  ['Final mock exam, accuracy drills and formula recall', 160, [['Sit the final practice mock', 120, 'exam'], ['Complete sign accuracy drills', 15, 'drills'], ['Recall formulas from memory', 20, 'formulas']]],
  ['Light revision only', 35, [['Review bookmarked formulas', 15, 'formulas'], ['Revisit the latest sign mistakes', 10, 'drills']]],
]

export function defaultPlan(): PlanDay[] {
  return defaults.map(([title, minutes, tasks], index) => {
    const date = `2026-12-${String(7 + index).padStart(2, '0')}`
    return {
      date, title, minutes,
      tasks: tasks.map(([taskTitle, taskMinutes, kind], taskIndex) => ({
        id: `${date}-${taskIndex + 1}`, title: taskTitle, minutes: taskMinutes, kind, completed: false,
      })),
    }
  })
}
