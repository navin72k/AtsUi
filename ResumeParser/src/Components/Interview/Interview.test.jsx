// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import axios from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Interview from './Interview'

vi.mock('axios')
vi.mock('../Reuseble/UserAuthGuard', () => ({ useAuthGuard: () => 'test-token' }))

const INTERVIEWER = { id: 1012, firstName: 'Kiran', lastName: 'Singh' }

// Put the interview in the month the calendar opens on, so its event is on screen.
function scheduleDateInCurrentMonth() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-15T00:00:00`
}

function interviewRecord(overrides = {}) {
  return {
    'Interview Id': 3,
    'Candiate Id': 'CID002',
    'Job Code': 'JOB003',
    'Interviewer Id': 1012,
    'Interview Round': 1,
    'Schedule Date': scheduleDateInCurrentMonth(),
    'Schedule StartTime': '11:00:00',
    'Schedule EndTime': '13:00:00',
    'Scheduled Status': 1,
    'Interviewer Comments': null,
    'Interview Status': null,
    ...overrides,
  }
}

// The component loads interviews and users together, then refetches the clicked
// interview by id, so the three responses are consumed in that order.
function mockApi(record) {
  axios.get = vi.fn()
    .mockResolvedValueOnce({ data: [record] })
    .mockResolvedValueOnce({ data: [INTERVIEWER] })
    .mockResolvedValueOnce({ data: record })
}

async function openInterview(record) {
  mockApi(record)
  render(<MemoryRouter><Interview /></MemoryRouter>)
  const event = await screen.findByRole('button', { name: /CID002/ })
  fireEvent.click(event)
}

describe('Interview panel', () => {
  beforeEach(() => vi.clearAllMocks())
  // No vitest setup file registers React Testing Library's automatic cleanup,
  // so unmount explicitly or the previous test's calendar stays in the DOM.
  afterEach(cleanup)

  it('shows the reschedule form for an interview that is not completed', async () => {
    await openInterview(interviewRecord())

    expect(await screen.findByRole('button', { name: /confirm reschedule/i })).toBeTruthy()
    expect(screen.queryByText(/interview completed/i)).toBeNull()
  })

  it('shows a read-only view with comments once the interview is completed', async () => {
    await openInterview(interviewRecord({
      'Interview Status': '1',
      'Interviewer Comments': 'He perfomed well',
    }))

    await waitFor(() => expect(screen.getByText(/interview completed/i)).toBeTruthy())
    expect(screen.getByText('He perfomed well')).toBeTruthy()
    expect(screen.getByText('Kiran Singh')).toBeTruthy()

    // Every scheduling field stays visible but is locked.
    const panel = screen.getByRole('button', { name: /^close$/i }).closest('form')
    panel.querySelectorAll('input, select').forEach((field) => expect(field.disabled).toBe(true))

    // And there is no way to resubmit it.
    expect(screen.queryByRole('button', { name: /confirm reschedule/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /confirm schedule/i })).toBeNull()
  })

  it('keeps the completed state when the by-id refetch omits the interview status', async () => {
    // GetAll reports the interview as completed; GetById returns a leaner shape
    // without the status, but does carry the interviewer's comment.
    const listRecord = interviewRecord({ 'Interview Status': '1' })
    const detailRecord = interviewRecord({ 'Interviewer Comments': 'Comment from the backend' })
    axios.get = vi.fn()
      .mockResolvedValueOnce({ data: [listRecord] })
      .mockResolvedValueOnce({ data: [INTERVIEWER] })
      .mockResolvedValueOnce({ data: detailRecord })

    render(<MemoryRouter><Interview /></MemoryRouter>)
    fireEvent.click(await screen.findByRole('button', { name: /CID002/ }))

    await waitFor(() => expect(axios.get).toHaveBeenCalledTimes(3))
    expect(screen.getByText(/interview completed/i)).toBeTruthy()
    expect(screen.getByText('Comment from the backend')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /confirm reschedule/i })).toBeNull()
  })

  it('does not invent a comment when the backend sends none', async () => {
    const listRecord = interviewRecord({ 'Interview Status': '1', 'Interviewer Comments': 'Stale list comment' })
    const detailRecord = interviewRecord({ 'Interviewer Comments': null })
    axios.get = vi.fn()
      .mockResolvedValueOnce({ data: [listRecord] })
      .mockResolvedValueOnce({ data: [INTERVIEWER] })
      .mockResolvedValueOnce({ data: detailRecord })

    render(<MemoryRouter><Interview /></MemoryRouter>)
    fireEvent.click(await screen.findByRole('button', { name: /CID002/ }))

    await waitFor(() => expect(axios.get).toHaveBeenCalledTimes(3))
    expect(screen.getByText(/interview completed/i)).toBeTruthy()
    expect(screen.queryByText('Stale list comment')).toBeNull()
  })

  it('explains that comments are absent when the interviewer left none', async () => {
    await openInterview(interviewRecord({ 'Interview Status': '1', 'Interviewer Comments': null }))

    await waitFor(() => expect(screen.getByText(/interview completed/i)).toBeTruthy())
    expect(screen.getByText(/no comments were recorded/i)).toBeTruthy()
  })
})
