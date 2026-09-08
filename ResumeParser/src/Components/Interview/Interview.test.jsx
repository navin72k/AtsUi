// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import axios from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Interview from './Interview'

vi.mock('axios')
vi.mock('../Reuseble/UserAuthGuard', () => ({ useAuthGuard: () => 'test-token' }))

// Signed-in user. Tests override userId to play recruiter or interviewer.
const session = { userId: '999' }
vi.mock('../Reuseble/authSession', () => ({ getAuthSession: () => session }))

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

// Each interview renders twice: in the month grid from sm up, and in the agenda
// that replaces it on phones. jsdom applies no CSS, so both are in the DOM and
// an unscoped query matches either. Ask for the month grid by name.
function calendarEvent(name) {
  return screen.findByRole('region', { name: /month calendar/i })
    .then((calendar) => within(calendar).findByRole('button', { name }))
}

async function openInterview(record) {
  mockApi(record)
  render(<MemoryRouter><Interview /></MemoryRouter>)
  fireEvent.click(await calendarEvent(/CID002/))
}

describe('Interview panel', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    session.userId = '999' // someone other than the assigned interviewer
  })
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
    fireEvent.click(await calendarEvent(/CID002/))

    await waitFor(() => expect(axios.get).toHaveBeenCalledTimes(3))
    expect(screen.getByText(/interview completed/i)).toBeTruthy()
    expect(screen.getByText('Comment from the backend')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /confirm reschedule/i })).toBeNull()
  })

  it('offers the reschedule form, not the response action, to a non-interviewer', async () => {
    await openInterview(interviewRecord())

    expect(await screen.findByRole('button', { name: /confirm reschedule/i })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /move to next round/i })).toBeNull()
  })

  it('offers the response action to the assigned interviewer, and locks the schedule fields', async () => {
    session.userId = '1012' // matches the interview's Interviewer Id
    await openInterview(interviewRecord())

    const action = await screen.findByRole('button', { name: /move to next round/i })
    expect(action).toBeTruthy()
    expect(screen.queryByRole('button', { name: /confirm reschedule/i })).toBeNull()

    const panel = action.closest('form')
    panel.querySelectorAll('input, select').forEach((field) => expect(field.disabled).toBe(true))
  })

  it('submits the interviewer comment to the response endpoint', async () => {
    session.userId = '1012'
    axios.post = vi.fn().mockResolvedValue({ data: {} })
    await openInterview(interviewRecord())

    fireEvent.click(await screen.findByRole('button', { name: /move to next round/i }))
    const dialog = await screen.findByRole('dialog', { name: /move to next round/i })
    fireEvent.change(dialog.querySelector('textarea'), { target: { value: 'Strong on fundamentals' } })
    fireEvent.click(screen.getByRole('button', { name: /^submit$/i }))

    await waitFor(() => expect(axios.post).toHaveBeenCalledTimes(1))
    expect(axios.post.mock.calls[0][1]).toEqual({
      candidateId: 'CID002',
      jobCode: 'JOB003',
      interviewerComments: 'Strong on fundamentals',
      interviewStatus: '1',
    })
  })

  it('refuses to submit an empty interviewer comment', async () => {
    session.userId = '1012'
    axios.post = vi.fn().mockResolvedValue({ data: {} })
    await openInterview(interviewRecord())

    fireEvent.click(await screen.findByRole('button', { name: /move to next round/i }))
    await screen.findByRole('dialog', { name: /move to next round/i })
    fireEvent.click(screen.getByRole('button', { name: /^submit$/i }))

    await waitFor(() => expect(screen.getByText(/add a comment before submitting/i)).toBeTruthy())
    expect(axios.post).not.toHaveBeenCalled()
  })

  it('does not invent a comment when the backend sends none', async () => {
    const listRecord = interviewRecord({ 'Interview Status': '1', 'Interviewer Comments': 'Stale list comment' })
    const detailRecord = interviewRecord({ 'Interviewer Comments': null })
    axios.get = vi.fn()
      .mockResolvedValueOnce({ data: [listRecord] })
      .mockResolvedValueOnce({ data: [INTERVIEWER] })
      .mockResolvedValueOnce({ data: detailRecord })

    render(<MemoryRouter><Interview /></MemoryRouter>)
    fireEvent.click(await calendarEvent(/CID002/))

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
