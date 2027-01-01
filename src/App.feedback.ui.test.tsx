/** @vitest-environment jsdom */
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { FEEDBACK_EMAIL } from './feedback/feedback'

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.restoreAllMocks()
})

describe('in-app feedback', () => {
  it('shows Send Feedback in the app, settings, and footer without a Pro gate', async () => {
    const user = userEvent.setup()
    render(<App />)

    expect(screen.getAllByRole('button', { name: 'Send Feedback' }).length).toBeGreaterThan(0)
    expect(screen.getByRole('contentinfo')).toBeTruthy()
    expect(screen.getAllByText(`Feedback or bugs? Email ${FEEDBACK_EMAIL}`).length).toBeGreaterThan(0)
    expect(screen.getAllByText(FEEDBACK_EMAIL).length).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: 'Settings' }))
    expect(screen.getByRole('dialog', { name: 'Settings' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'About' })).toBeTruthy()
    expect(screen.getAllByRole('button', { name: 'Send Feedback' }).length).toBeGreaterThan(1)
    expect(screen.getByText(/Free tier/)).toBeTruthy()
  })

  it('opens the feedback form and launches a prefilled mailto', async () => {
    const user = userEvent.setup()
    const opened: string[] = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function mockClick(this: HTMLAnchorElement) {
      opened.push(this.href)
    })

    render(<App />)
    await user.click(screen.getAllByRole('button', { name: 'Send Feedback' })[0]!)

    expect(screen.getByRole('dialog', { name: 'Send Feedback' })).toBeTruthy()
    expect(screen.getByLabelText('Type')).toBeTruthy()
    expect(screen.getByLabelText('Message')).toBeTruthy()
    expect(screen.getByLabelText('Reply email (optional)')).toBeTruthy()

    await user.selectOptions(screen.getByLabelText('Type'), 'Feature idea')
    await user.type(screen.getByLabelText('Message'), 'Add a drill chart bookmark.')
    await user.type(screen.getByLabelText('Reply email (optional)'), 'machinist@shop.test')
    await user.click(screen.getByRole('button', { name: 'Open email' }))

    expect(opened.length).toBe(1)
    const decoded = decodeURIComponent(opened[0] ?? '')
    expect(decoded.startsWith(`mailto:${FEEDBACK_EMAIL}`)).toBe(true)
    expect(decoded).toContain('Machinist Calc Pro feedback: Feature idea')
    expect(decoded).toContain('Add a drill chart bookmark.')
    expect(decoded).toContain('Tier: Free')
    expect(decoded).toContain('App version:')
    expect(decoded).toContain('Reply email: machinist@shop.test')
    expect(screen.getByText(/If your email app did not open/)).toBeTruthy()
  })
})
