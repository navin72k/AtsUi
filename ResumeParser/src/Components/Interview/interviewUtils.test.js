import { describe, expect, it } from 'vitest'
import {
  buildCalendarDays,
  groupInterviewsByDay,
  INTERVIEW_OUTCOME,
  interviewOutcome,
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

  it('reads the server response flag, as a boolean or a string', () => {
    expect(normalizeInterview({ 'Enable Response': true }).enableResponse).toBe(true)
    expect(normalizeInterview({ 'Enable Response': 'true' }).enableResponse).toBe(true)
    expect(normalizeInterview({ enableResponse: true }).enableResponse).toBe(true)
  })

  it('treats a missing or false response flag as no response action', () => {
    // GetAll may omit the flag entirely; absent must never grant the action.
    expect(normalizeInterview({ 'Interview Id': 7 }).enableResponse).toBe(false)
    expect(normalizeInterview({ 'Enable Response': false }).enableResponse).toBe(false)
    expect(normalizeInterview({ 'Enable Response': 'false' }).enableResponse).toBe(false)
    expect(normalizeInterview({ 'Enable Response': null }).enableResponse).toBe(false)
  })

  it('defaults the feedback fields when the API omits them', () => {
    expect(normalizeInterview({ 'Interview Id': 5 })).toMatchObject({
      interviewStatus: null,
      interviewerComments: null,
    })
  })

  it('treats every recorded verdict as completed, in either type', () => {
    // 1 moved to next round, 2 rejected, 3 did not attend.
    expect(isInterviewCompleted({ interviewStatus: '1' })).toBe(true)
    expect(isInterviewCompleted({ interviewStatus: 1 })).toBe(true)
    expect(isInterviewCompleted({ interviewStatus: '2' })).toBe(true)
    expect(isInterviewCompleted({ interviewStatus: 2 })).toBe(true)
    expect(isInterviewCompleted({ interviewStatus: '3' })).toBe(true)
    expect(isInterviewCompleted({ interviewStatus: 3 })).toBe(true)
  })

  it('does not treat a missing or unrecognised interview status as completed', () => {
    expect(isInterviewCompleted({ interviewStatus: null })).toBe(false)
    expect(isInterviewCompleted({ interviewStatus: undefined })).toBe(false)
    expect(isInterviewCompleted({ interviewStatus: '0' })).toBe(false)
    expect(isInterviewCompleted({ interviewStatus: '' })).toBe(false)
    expect(isInterviewCompleted({ interviewStatus: '9' })).toBe(false)
    expect(isInterviewCompleted({})).toBe(false)
    expect(isInterviewCompleted()).toBe(false)
  })

  it('reports the recorded verdict as a normalized string', () => {
    expect(interviewOutcome({ interviewStatus: 2 })).toBe(INTERVIEW_OUTCOME.REJECTED)
    expect(interviewOutcome({ interviewStatus: '3' })).toBe(INTERVIEW_OUTCOME.NOT_ATTENDED)
    // An unknown status must not lock an interview the recruiter still needs.
    expect(interviewOutcome({ interviewStatus: '9' })).toBeNull()
    expect(interviewOutcome({ interviewStatus: null })).toBeNull()
    expect(interviewOutcome()).toBeNull()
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

  describe('groupInterviewsByDay', () => {
    const OCTOBER = new Date(2026, 9, 1)
    const rows = [
      { id: 1, scheduledDate: '2026-10-08T00:00:00', startTime: '11:30:00' },
      { id: 2, scheduledDate: '2026-10-08', startTime: '09:00' },
      { id: 3, scheduledDate: '2026-10-02', startTime: '14:00' },
      { id: 4, scheduledDate: '2026-11-03', startTime: '10:00' },
      { id: 5, scheduledDate: '', startTime: '10:00' },
    ]

    it('groups interviews by day in date order', () => {
      expect(groupInterviewsByDay(rows, OCTOBER).map((day) => day.key)).toEqual(['2026-10-02', '2026-10-08'])
    })

    it('drops days outside the visible month and rows with no date', () => {
      const ids = groupInterviewsByDay(rows, OCTOBER).flatMap((day) => day.items.map((item) => item.id))
      expect(ids).not.toContain(4)
      expect(ids).not.toContain(5)
    })

    it('orders the interviews within a day by start time', () => {
      const [, secondDay] = groupInterviewsByDay(rows, OCTOBER)
      expect(secondDay.items.map((item) => item.id)).toEqual([2, 1])
    })

    it('exposes a local date for each group, matching the calendar grid keys', () => {
      const [firstDay] = groupInterviewsByDay(rows, OCTOBER)
      expect(firstDay.date.getFullYear()).toBe(2026)
      expect(firstDay.date.getMonth()).toBe(9)
      expect(firstDay.date.getDate()).toBe(2)
    })

    it('returns nothing when the month holds no interviews', () => {
      expect(groupInterviewsByDay(rows, new Date(2026, 0, 1))).toEqual([])
      expect(groupInterviewsByDay([], OCTOBER)).toEqual([])
      expect(groupInterviewsByDay(undefined, OCTOBER)).toEqual([])
    })
  })

  it('normalizes date, time, and user labels', () => {
    expect(toDateInput('2026-10-14T00:00:00')).toBe('2026-10-14')
    expect(toTimeInput('15:30:00')).toBe('15:30')
    expect(userDisplayName({ id: 4, firstName: 'Arjun', lastName: 'Mehta' })).toBe('Arjun Mehta')
  })
})
