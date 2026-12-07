import type { Status } from '../../core/types'

export const statusTones: Record<Status, string> = {
  'Not started': 'neutral',
  'In progress': 'violet',
  'Solved independently': 'green',
  'Solved with hints': 'blue',
  Incorrect: 'red',
  'Needs revision': 'amber',
  Mastered: 'green',
  Skipped: 'neutral',
}

export function dateLabel(date: string): string {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))
}

export function elapsedSeconds(elapsed: number, startedAt?: number, now = Date.now()): number {
  return Math.max(0, Math.floor(elapsed + (startedAt === undefined ? 0 : (now - startedAt) / 1000)))
}

export function timerLabel(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor(seconds / 60) % 60
  const remainder = seconds % 60
  const parts = [minutes, remainder].map(part => String(part).padStart(2, '0'))
  if (hours > 0) parts.unshift(String(hours))
  return parts.join(':')
}
