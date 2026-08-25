import { describe, expect, it } from 'vitest'
import { buildCalendarDays, normalizeInterview, toDateInput, toTimeInput, userDisplayName } from './interviewUtils'

describe('interview utilities', () => {
  it('normalizes the API response with spaced keys', () => {
    expect(normalizeInterview({
      'Interview Id': 1,
      'Candiate Id': 'CID002',
      'Json Code': 'JOB003',
      'Scheduled Status': 2,
    })).toMatchObject({ id: 1, candidateId: 'CID002', jobCode: 'JOB003', status: 2 })
  })

  it('builds a complete six-week calendar grid', () => {
    const days = buildCalendarDays(new Date(2026, 9, 1))
    expect(days).toHaveLength(42)
    expect(days[0].key).toBe('2026-09-27')
    expect(days[41].key).toBe('2026-11-07')
  })

  it('normalizes date, time, and user labels', () => {
    expect(toDateInput('2026-10-14T00:00:00')).toBe('2026-10-14')
    expect(toTimeInput('15:30:00')).toBe('15:30')
    expect(userDisplayName({ id: 4, firstName: 'Arjun', lastName: 'Mehta' })).toBe('Arjun Mehta')
  })
})
