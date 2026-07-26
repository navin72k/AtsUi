import { describe, expect, it } from 'vitest'
import { formatDateTime, normalizeAnalytics, normalizeDashboard } from './dashboardUtils'

describe('dashboard normalizers', () => {
  it('converts summary count strings into numbers', () => {
    const result = normalizeDashboard({ candidateSummary: { joined: '12', inprogress: 'invalid' } })
    expect(result.candidates.joined).toBe(12)
    expect(result.candidates.inprogress).toBe(0)
  })

  it('handles analytics nulls, arrays, and string counts', () => {
    const result = normalizeAnalytics({
      kpis: { totalCandidates: '25' },
      hiringFunnel: [{ stage: null, count: '9' }],
      jobsByDepartment: [{ departmentName: null, openJobs: '3' }],
      candidateStatusDistribution: null,
    })
    expect(result.kpis.totalCandidates).toBe(25)
    expect(result.hiringFunnel).toEqual([{ stage: 'Stage 1', count: 9 }])
    expect(result.jobsByDepartment[0].departmentName).toBe('Unknown')
    expect(result.candidateStatusDistribution).toEqual([])
  })

  it('formats unavailable dates safely', () => {
    expect(formatDateTime(null)).toBe('Schedule unavailable')
    expect(formatDateTime('invalid')).toBe('Schedule unavailable')
  })
})
