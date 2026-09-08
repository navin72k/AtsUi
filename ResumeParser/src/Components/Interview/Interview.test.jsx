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

    await waitFor(() => expect(screen.getByText(/moved to next round/i)).toBeTruthy())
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
    expect(screen.getByText(/moved to next round/i)).toBeTruthy()
    expect(screen.getByText('Comment from the backend')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /confirm reschedule/i })).toBeNull()
  })

  it('withholds the response action when the server does not send Enable Response', async () => {
    await openInterview(interviewRecord())

    expect(await screen.findByRole('button', { name: /confirm reschedule/i })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /submit response/i })).toBeNull()
  })

  it('withholds the response action when Enable Response is false, even for the assigned interviewer', async () => {
    session.userId = '1012' // matches the interview's Interviewer Id
    await openInterview(interviewRecord({ 'Enable Response': false }))

    expect(await screen.findByRole('button', { name: /confirm reschedule/i })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /submit response/i })).toBeNull()
  })

  it('offers the response action alongside the reschedule form when Enable Response is set', async () => {
    // The signed-in id is deliberately not the interviewer's: the server's flag
    // is what grants the action now, not a claim compared in the browser.
    session.userId = '999'
    await openInterview(interviewRecord({ 'Enable Response': true }))

    const action = await screen.findByRole('button', { name: /submit response/i })
    expect(screen.getByRole('button', { name: /confirm reschedule/i })).toBeTruthy()

    // The interviewer keeps the slot up to date, so the fields stay editable.
    const panel = action.closest('form')
    panel.querySelectorAll('input, select').forEach((field) => expect(field.disabled).toBe(false))
  })

  it('accepts Enable Response as a string, as some endpoints send it', async () => {
    await openInterview(interviewRecord({ 'Enable Response': 'true' }))

    expect(await screen.findByRole('button', { name: /submit response/i })).toBeTruthy()
  })

  // Opens the response dialog on a record the server has enabled, and types a
  // comment.
  async function openResponseDialog(comment) {
    axios.post = vi.fn().mockResolvedValue({ data: {} })
    await openInterview(interviewRecord({ 'Enable Response': true }))

    fireEvent.click(await screen.findByRole('button', { name: /submit response/i }))
    const dialog = await screen.findByRole('dialog', { name: /interview response/i })
    if (comment) fireEvent.change(dialog.querySelector('textarea'), { target: { value: comment } })
    return dialog
  }

  // Each verdict writes its own value to the interviewStatus column.
  it.each([
    ['move to next round', '1'],
    ['reject', '2'],
    ['did not attend', '3'],
  ])('submits the %s verdict as interviewStatus %s', async (label, status) => {
    const dialog = await openResponseDialog('Strong on fundamentals')
    fireEvent.click(within(dialog).getByRole('button', { name: new RegExp(`^${label}$`, 'i') }))

    await waitFor(() => expect(axios.post).toHaveBeenCalledTimes(1))
    expect(axios.post.mock.calls[0][1]).toEqual({
      candidateId: 'CID002',
      jobCode: 'JOB003',
      interviewerComments: 'Strong on fundamentals',
      interviewStatus: status,
    })
  })

  it('refuses to submit an empty interviewer comment, whichever verdict is chosen', async () => {
    const dialog = await openResponseDialog()
    fireEvent.click(within(dialog).getByRole('button', { name: /^reject$/i }))

    await waitFor(() => expect(screen.getByText(/add a comment before submitting/i)).toBeTruthy())
    expect(axios.post).not.toHaveBeenCalled()
  })

  // A rejection or a no-show closes the interview just as a pass does, so the
  // panel must stop offering to reschedule it.
  it.each([
    ['2', /rejected/i],
    ['3', /did not attend/i],
  ])('shows interviewStatus %s read-only with its own label', async (status, label) => {
    // Enable Response is deliberately still set: a concluded interview must
    // hide the action regardless, or a verdict could be recorded twice.
    await openInterview(interviewRecord({ 'Interview Status': status, 'Interviewer Comments': 'Not a fit', 'Enable Response': true }))

    // The calendar legend names the same outcomes, so read the panel itself.
    await waitFor(() => expect(screen.getByRole('complementary', { name: /interview details/i })).toBeTruthy())
    const panel = within(screen.getByRole('complementary', { name: /interview details/i }))
    await waitFor(() => expect(panel.getByText(label)).toBeTruthy())
    expect(panel.getByText('Not a fit')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /confirm reschedule/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /submit response/i })).toBeNull()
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
    expect(screen.getByText(/moved to next round/i)).toBeTruthy()
    expect(screen.queryByText('Stale list comment')).toBeNull()
  })

  it('explains that comments are absent when the interviewer left none', async () => {
    await openInterview(interviewRecord({ 'Interview Status': '1', 'Interviewer Comments': null }))

    await waitFor(() => expect(screen.getByText(/moved to next round/i)).toBeTruthy())
    expect(screen.getByText(/no comments were recorded/i)).toBeTruthy()
  })
})
