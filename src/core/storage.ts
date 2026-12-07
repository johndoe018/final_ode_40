import { isExamSession, type ExamSession } from '../features/exams'
import { MISTAKE_CATEGORIES, STATUS_OPTIONS } from './content'
import { defaultPlan } from './plan'
import type { Attempt, ErrorRecord, PlanDay, PlanTask, Preferences, ProblemProgress } from './types'

export const STORAGE_KEY = 'ode-final-40'
export const SCHEMA_VERSION = 1

export interface Session {
  queue: string[]
  activeId: string
  id: string
}

export interface StudyData {
  version: 1
  preferences: Preferences
  progress: Record<string, ProblemProgress>
  errors: ErrorRecord[]
  exams: ExamSession[]
  plans: PlanDay[]
  drillProgress: Record<string, boolean>
  formulaBookmarks: string[]
  session: Session | null
}

export function freshData(): StudyData {
  return {
    version: SCHEMA_VERSION,
    preferences: {
      theme: 'dark', strictVerification: false, kazakh: false, examDuration: 120,
      excludedTopics: [], excludedSubtopics: [], midtermOverrides: {},
    },
    progress: {}, errors: [], exams: [], plans: defaultPlan(),
    drillProgress: {}, formulaBookmarks: [], session: null,
  }
}

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function string(value: unknown): value is string {
  return typeof value === 'string'
}

function strings(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(string)
}

function integer(value: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
}

function boolean(value: unknown): value is boolean {
  return typeof value === 'boolean'
}

function day(value: unknown): value is string {
  if (!string(value) || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value
}

function instant(value: unknown): value is string {
  return string(value) && value.includes('T') && Number.isFinite(Date.parse(value))
}

function options(value: unknown, choices: readonly string[]) {
  return string(value) && choices.includes(value)
}

function dictionary<T>(value: unknown, validator: (entry: unknown) => entry is T): value is Record<string, T> {
  return object(value) && Object.entries(value).every(([key, entry]) => !['__proto__', 'constructor', 'prototype'].includes(key) && validator(entry))
}

function list<T>(value: unknown, validator: (entry: unknown) => entry is T): value is T[] {
  return Array.isArray(value) && value.every(validator)
}

function validPreferences(value: unknown): value is Preferences {
  return object(value) && options(value.theme, ['light', 'dark']) && boolean(value.strictVerification)
    && boolean(value.kazakh) && integer(value.examDuration, 1, 600) && strings(value.excludedTopics)
    && strings(value.excludedSubtopics) && object(value.midtermOverrides)
    && Object.values(value.midtermOverrides).every(entry => entry === 1 || entry === 2)
}

function validAttempt(value: unknown): value is Attempt {
  return object(value) && instant(value.date) && string(value.sessionId) && boolean(value.correct)
    && boolean(value.assisted) && integer(value.seconds) && boolean(value.wasDue)
}

function validPhoto(value: unknown) {
  return value === undefined || (string(value) && value.length <= 8_000_000
    && /^data:image\/(?:jpeg|png|webp);base64,[\da-z+/=]+$/i.test(value))
}

function validProgress(value: unknown): value is ProblemProgress {
  return object(value) && options(value.status, STATUS_OPTIONS) && list(value.attempts, validAttempt)
    && string(value.notes) && string(value.scratchpad) && boolean(value.bookmarked) && validPhoto(value.photo)
    && (value.due === undefined || day(value.due))
    && (value.timerStartedAt === undefined || integer(value.timerStartedAt))
    && integer(value.elapsed) && integer(value.hintLevel)
    && boolean(value.answerShown) && boolean(value.solutionShown)
}

function validError(value: unknown): value is ErrorRecord {
  return object(value) && string(value.id) && string(value.problemId) && day(value.date)
    && integer(value.repetitions, 1) && day(value.nextRevision) && strings(value.categories)
    && value.categories.length > 0 && value.categories.every(category => MISTAKE_CATEGORIES.includes(category))
    && string(value.incorrectStep) && string(value.correctStep) && string(value.explanation)
}

function validTask(value: unknown): value is PlanTask {
  return object(value) && string(value.id) && string(value.title) && integer(value.minutes, 0, 1440)
    && boolean(value.completed) && (value.problemId === undefined || string(value.problemId))
    && (value.kind === undefined || options(value.kind, ['practice', 'exam', 'formulas', 'drills']))
}

function validDay(value: unknown): value is PlanDay {
  return object(value) && day(value.date) && string(value.title) && integer(value.minutes, 0, 1440)
    && list(value.tasks, validTask)
}

function validSession(value: unknown): value is Session {
  return object(value) && strings(value.queue) && string(value.activeId) && string(value.id)
    && value.queue.includes(value.activeId)
}

export function parseBackup(text: string): StudyData {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    throw new Error('This file is not valid JSON.')
  }
  if (!object(value) || value.version !== SCHEMA_VERSION) throw new Error('This backup uses an unsupported format version.')
  const checks = [
    [validPreferences(value.preferences), 'preferences'], [dictionary(value.progress, validProgress), 'practice progress'],
    [list(value.errors, validError), 'error notebook'], [list(value.exams, isExamSession), 'mock exams'],
    [list(value.plans, validDay), 'daily plan'], [dictionary(value.drillProgress, boolean), 'accuracy drills'],
    [strings(value.formulaBookmarks), 'formula bookmarks'], [value.session === null || validSession(value.session), 'study session'],
  ] as const
  const failed = checks.find(([ok]) => !ok)
  if (failed) throw new Error(`The backup contains invalid ${failed[1]} data.`)
  return value as unknown as StudyData
}

export function loadData() {
  try {
    const text = localStorage.getItem(STORAGE_KEY)
    return { data: text ? parseBackup(text) : freshData(), problem: '' }
  } catch {
    return { data: freshData(), problem: 'Saved data could not be read. Use Settings to export the stored copy or restore a valid backup.' }
  }
}
