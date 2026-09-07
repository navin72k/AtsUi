import { describe, expect, it } from 'vitest'
import {
  buildCalendarDays,
  isAssignedInterviewer,
  isInterviewCompleted,
  normalizeInterview,
  toDateInput,
  toTimeInput,
  userDisplayName,
} from './interviewUtils'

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

  it('keeps the interviewer feedback fields from the API', () => {
    expect(normalizeInterview({
      'Interview Id': 3,
      'Scheduled Status': 1,
      'Interview Status': '1',
      'Interviewer Comments': 'He perfomed well',
    })).toMatchObject({ interviewStatus: '1', interviewerComments: 'He perfomed well' })
  })

  it('defaults the feedback fields when the API omits them', () => {
    expect(normalizeInterview({ 'Interview Id': 5 })).toMatchObject({
      interviewStatus: null,
      interviewerComments: null,
    })
  })

  it('treats an interview status of 1 as completed, in either type', () => {
    expect(isInterviewCompleted({ interviewStatus: '1' })).toBe(true)
    expect(isInterviewCompleted({ interviewStatus: 1 })).toBe(true)
  })

  it('does not treat a missing or other interview status as completed', () => {
    expect(isInterviewCompleted({ interviewStatus: null })).toBe(false)
    expect(isInterviewCompleted({ interviewStatus: undefined })).toBe(false)
    expect(isInterviewCompleted({ interviewStatus: '0' })).toBe(false)
    expect(isInterviewCompleted({ interviewStatus: '' })).toBe(false)
    expect(isInterviewCompleted({})).toBe(false)
    expect(isInterviewCompleted()).toBe(false)
  })

  it('matches the signed-in user against the assigned interviewer', () => {
    // The interviewer id arrives as a number, the JWT claim as a string.
    expect(isAssignedInterviewer({ interviewerId: 1012 }, '1012')).toBe(true)
    expect(isAssignedInterviewer({ interviewerId: '1012' }, 1012)).toBe(true)
  })

  it('does not match a different user, or a missing id on either side', () => {
    expect(isAssignedInterviewer({ interviewerId: 1012 }, '1010')).toBe(false)
    expect(isAssignedInterviewer({ interviewerId: null }, '1012')).toBe(false)
    expect(isAssignedInterviewer({ interviewerId: 1012 }, '')).toBe(false)
    expect(isAssignedInterviewer({ interviewerId: 1012 }, null)).toBe(false)
    expect(isAssignedInterviewer(null, '1012')).toBe(false)
    expect(isAssignedInterviewer()).toBe(false)
  })

  it('normalizes date, time, and user labels', () => {
    expect(toDateInput('2026-10-14T00:00:00')).toBe('2026-10-14')
    expect(toTimeInput('15:30:00')).toBe('15:30')
    expect(userDisplayName({ id: 4, firstName: 'Arjun', lastName: 'Mehta' })).toBe('Arjun Mehta')
  })
})
