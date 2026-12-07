import type { CurriculumPreferences, Midterm, Problem, Status, Subtopic, Topic } from './types'

export const EXAM_DATE = '2026-12-17'
export const START_DATE = '2026-12-07'
export const STATUS_OPTIONS: Status[] = ['Not started', 'In progress', 'Solved independently', 'Solved with hints', 'Incorrect', 'Needs revision', 'Mastered', 'Skipped']

export const MISTAKE_CATEGORIES = [
  'Incorrect plus/minus sign', 'Incorrect derivative', 'Incorrect integral', 'Incorrect determinant',
  'Incorrect matrix inverse', 'Incorrect characteristic polynomial', 'Incorrect eigenvalue',
  'Incorrect eigenvector', 'Incorrect Wronskian', 'Incorrect standard form',
  'Incorrect trial particular solution', 'Forgotten resonance multiplier', 'Missing homogeneous solution',
  'Incorrect initial condition', 'Forgotten equilibrium solution', 'Wrong solving method',
  'Conceptual misunderstanding', 'Time management', 'Other',
]

function sub(id: string, title: string, midterm: Midterm, ...refs: string[]): Subtopic {
  return { id, title, midterm, refs }
}

export const TOPICS: Topic[] = [
  { id: 'first-order', title: 'First-order equations and classification', short: 'First-order equations', subtopics: [
    sub('classification', 'Basic solutions and classification', 1, 'Boyce 1.2', 'Boyce 1.3'),
    sub('linear', 'Linear equations and integrating factors', 1, 'Boyce 2.1'),
    sub('separable', 'Separable equations', 1, 'Boyce 2.2'),
    sub('uniqueness', 'Linearity, existence and uniqueness', 1, 'Boyce 2.4'),
    sub('exact', 'Exact equations and integrating factors', 1, 'Boyce 2.6'),
  ] },
  { id: 'theory', title: 'Theory, Wronskian, Abel and reduction of order', short: 'Wronskian & theory', subtopics: [
    sub('fundamental', 'Superposition and fundamental solutions', 1, 'Boyce 3.2'),
    sub('wronskian', 'Wronskians and linear independence', 1, 'Boyce 3.2'),
    sub('abel', 'Abel’s identity', 1, 'Boyce 3.2'),
    sub('reduction', 'Reduction of order', 1, 'Boyce 3.4'),
    sub('higher-theory', 'General theory of nth-order equations', 2, 'Boyce 4.1'),
  ] },
  { id: 'homogeneous', title: 'Second- and higher-order homogeneous equations', short: 'Homogeneous equations', subtopics: [
    sub('real-roots', 'Distinct real characteristic roots', 1, 'Boyce 3.1'),
    sub('complex-roots', 'Complex characteristic roots', 1, 'Boyce 3.3'),
    sub('repeated-roots', 'Repeated characteristic roots', 1, 'Boyce 3.4'),
    sub('higher-homogeneous', 'Higher-order homogeneous equations', 2, 'Boyce 4.2'),
  ] },
  { id: 'coefficients', title: 'Undetermined coefficients and annihilators', short: 'Coefficients & annihilators', subtopics: [
    sub('undetermined', 'Undetermined coefficients', 1, 'Boyce 3.5'),
    sub('resonance', 'Resonance and trial functions', 1, 'Boyce 3.5'),
    sub('higher-undetermined', 'Higher-order undetermined coefficients', 2, 'Boyce 4.3'),
    sub('annihilator', 'Annihilator method', 2, 'Zill 4.5'),
  ] },
  { id: 'scalar-variation', title: 'Scalar variation of parameters', short: 'Variation of parameters', subtopics: [
    sub('variation-second', 'Second-order variation of parameters', 1, 'Boyce 3.6'),
    sub('variation-higher', 'Higher-order variation of parameters', 2, 'Boyce 4.4'),
  ] },
  { id: 'matrices', title: 'Matrices and eigenvalue calculations', short: 'Matrices & eigenvalues', subtopics: [
    sub('matrix-algebra', 'Matrix operations and inverses', 2, 'Boyce 7.2'),
    sub('eigendata', 'Linear systems, independence and eigenvectors', 2, 'Boyce 7.3'),
  ] },
  { id: 'systems', title: 'Homogeneous linear systems', short: 'Homogeneous systems', subtopics: [
    sub('system-theory', 'General and preliminary system theory', 2, 'Boyce 7.4', 'Zill 8.1'),
    sub('distinct', 'Distinct real eigenvalues', 2, 'Boyce 7.5', 'Zill 8.2.1'),
    sub('complex', 'Complex eigenvalues', 2, 'Boyce 7.6', 'Zill 8.2.3'),
    sub('repeated', 'Repeated eigenvalues and Jordan chains', 2, 'Boyce 7.8', 'Zill 8.2.2'),
  ] },
  { id: 'fundamental', title: 'Fundamental matrices and nonhomogeneous systems', short: 'Fundamental matrices', subtopics: [
    sub('fundamental-matrix', 'Fundamental matrices and normalized propagators', 2, 'Boyce 7.7'),
    sub('system-undetermined', 'Undetermined coefficients for systems', 2, 'Boyce 7.9', 'Zill 8.3.1'),
    sub('system-variation', 'Variation of parameters for systems', 2, 'Boyce 7.9', 'Zill 8.3.2'),
  ] },
]

export function topicTitle(id: string) {
  return TOPICS.find(topic => topic.id === id)?.title ?? id
}

export function subtopicTitle(id: string) {
  return TOPICS.flatMap(topic => topic.subtopics).find(subtopic => subtopic.id === id)?.title ?? id
}

export function isAllowed(problem: { topic: string; subtopic: string; tags?: string[] }, preferences: CurriculumPreferences) {
  const { excludedTopics, excludedSubtopics } = preferences
  return !excludedTopics.includes(problem.topic)
    && !excludedSubtopics.includes(problem.subtopic)
    && !problem.tags?.some(tag => excludedTopics.includes(tag) || excludedSubtopics.includes(tag))
}

export function problemMidterm(problem: { topic: string; subtopic: string; midterm: Midterm }, preferences: CurriculumPreferences) {
  return preferences.midtermOverrides[problem.topic] ?? problem.midterm
}

// Vite discovers structured practice banks without making curriculum metadata depend on their load order.
const bankFiles = import.meta.glob('../data/{scalar,systems}.json', { eager: true, import: 'default' })
export const PROBLEMS = Object.values(bankFiles).flat() as Problem[]

const drillFiles = import.meta.glob('../data/drills.json', { eager: true, import: 'default' })
export const DRILLS = Object.values(drillFiles).flat() as import('./types').Drill[]
