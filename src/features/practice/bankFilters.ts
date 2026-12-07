import { subtopicTitle, topicTitle } from '../../core/content'
import { isRevisionDue, recommend, summarize } from '../../core/progress'
import type { Problem, ProblemProgress, Status } from '../../core/types'

export type BankSort = 'priority' | 'difficulty' | 'section' | 'time' | 'weakest'

export type BankFilters = {
  search: string
  midterm: 'all' | Problem['midterm']
  style: 'all' | Problem['source']['style']
  topic: string
  section: string
  difficulty: 'all' | Problem['difficulty']
  status: 'all' | Status
  incorrect: boolean
  bookmarks: boolean
  revisionDue: boolean
  mixed: boolean
  sort: BankSort
}

export const initialFilters: BankFilters = {
  search: '', midterm: 'all', style: 'all', topic: 'all', section: 'all',
  difficulty: 'all', status: 'all', incorrect: false, bookmarks: false,
  revisionDue: false, mixed: false, sort: 'priority',
}

export const difficultyOrder = ['Easy', 'Medium', 'Hard', 'Mixed'] as const

export function sectionLabel(problem: Problem): string {
  const { style, section } = problem.source
  if (/^(boyce|zill)\b/i.test(section)) return section
  return `${style} ${section.replace(/^§\s*/, '')}`
}

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })

export function filterProblems(problems: Problem[], progress: Record<string, ProblemProgress>, filters: BankFilters, date: string): Problem[] {
  const query = filters.search.toLowerCase().trim().split(/\s+/).filter(Boolean)
  const filtered = problems.filter(problem => {
    const state = progress[problem.id]
    if (filters.midterm !== 'all' && problem.midterm !== filters.midterm) return false
    if (filters.style !== 'all' && problem.source.style !== filters.style) return false
    if (filters.topic !== 'all' && problem.topic !== filters.topic) return false
    if (filters.section !== 'all' && sectionLabel(problem) !== filters.section) return false
    if (filters.difficulty !== 'all' && problem.difficulty !== filters.difficulty) return false
    if (filters.status !== 'all' && (state?.status ?? 'Not started') !== filters.status) return false
    if (filters.incorrect && !state?.attempts.some(attempt => !attempt.correct)) return false
    if (filters.bookmarks && !state?.bookmarked) return false
    if (filters.revisionDue && !isRevisionDue(state, date)) return false
    if (filters.mixed && problem.difficulty !== 'Mixed') return false
    if (!query.length) return true
    const searchText = [problem.id, problem.title, problem.question, topicTitle(problem.topic), subtopicTitle(problem.subtopic), sectionLabel(problem), ...problem.tags].join(' ').toLowerCase()
    return query.every(term => searchText.includes(term))
  })
  const scores = filters.sort === 'weakest' ? new Map(summarize(problems, progress).topics.map(topic => [topic.id, topic.accuracy])) : undefined
  const priorities = filters.sort === 'priority' ? new Map(recommend(problems, progress).map(({ problem }, index) => [problem.id, index])) : undefined
  const weakness = (problem: Problem) => scores?.get(problem.topic) ?? 65
  return filtered.sort((a, b) => {
    const byId = collator.compare(a.id, b.id)
    switch (filters.sort) {
      case 'difficulty': return difficultyOrder.indexOf(a.difficulty) - difficultyOrder.indexOf(b.difficulty) || byId
      case 'section': return collator.compare(sectionLabel(a), sectionLabel(b)) || byId
      case 'time': return a.minutes - b.minutes || byId
      case 'weakest': return weakness(a) - weakness(b) || byId
      case 'priority': return (priorities?.get(a.id) ?? problems.length) - (priorities?.get(b.id) ?? problems.length) || byId
    }
  })
}
