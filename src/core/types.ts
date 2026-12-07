export type Midterm = 1 | 2
export type Difficulty = 'Easy' | 'Medium' | 'Hard' | 'Mixed'
export type Status = 'Not started' | 'In progress' | 'Solved independently' | 'Solved with hints' | 'Incorrect' | 'Needs revision' | 'Mastered' | 'Skipped'

export interface Problem {
  id: string
  title: string
  midterm: Midterm
  topic: string
  subtopic: string
  tags: string[]
  source: { style: 'Boyce' | 'Zill'; section: string }
  difficulty: Difficulty
  minutes: number
  points: number
  question: string
  hints: string[]
  answer: string
  steps: string[]
  verify: string
  mistakes: string[]
  prerequisites: string[]
  verification: 'symbolic' | 'manual'
  check?: { expected: string; variable?: string; prompt?: string }
}

export interface Subtopic {
  id: string
  title: string
  midterm: Midterm
  refs: string[]
}

export interface Topic {
  id: string
  title: string
  short: string
  subtopics: Subtopic[]
}

export interface Attempt {
  date: string
  sessionId: string
  correct: boolean
  assisted: boolean
  seconds: number
  wasDue: boolean
}

export interface ProblemProgress {
  status: Status
  attempts: Attempt[]
  notes: string
  scratchpad: string
  photo?: string
  bookmarked: boolean
  due?: string
  timerStartedAt?: number
  elapsed: number
  hintLevel: number
  answerShown: boolean
  solutionShown: boolean
}

export interface MistakeInput {
  categories: string[]
  incorrectStep: string
  correctStep: string
  explanation: string
}

export interface ErrorRecord extends MistakeInput {
  id: string
  problemId: string
  date: string
  repetitions: number
  nextRevision: string
}

export interface PlanDay {
  date: string
  title: string
  minutes: number
  tasks: PlanTask[]
}

export interface PlanTask {
  id: string
  title: string
  minutes: number
  completed: boolean
  problemId?: string
  kind?: 'practice' | 'exam' | 'formulas' | 'drills'
}

export interface Formula {
  id: string
  title: string
  topic: string
  subtopic: string
  recognize: string
  standard: string
  formula: string
  steps: string[]
  example: string
  mistakes: string[]
  verify: string
  kazakh: string
  problemIds: string[]
  source?: string
}

export interface Drill {
  id: string
  title: string
  topic: string
  subtopic: string
  question: string
  answer: string
  explanation: string
  category: string
}

export interface CurriculumPreferences {
  excludedTopics: string[]
  excludedSubtopics: string[]
  midtermOverrides: Record<string, Midterm>
}

export interface Preferences extends CurriculumPreferences {
  theme: 'dark' | 'light'
  strictVerification: boolean
  kazakh: boolean
  examDuration: number
}
