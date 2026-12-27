/** @vitest-environment jsdom */
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import App from './App'
import { PRICING } from './config/pricing'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

describe('production license UI', () => {
  it('does not show a Preview Pro Mode toggle', () => {
    render(<App />)
    expect(screen.queryByText(/Preview Pro Mode/i)).toBeNull()
    expect(screen.queryByText(/^Preview$/)).toBeNull()
    expect(screen.getByRole('button', { name: /Upgrade to Pro/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Install App/i })).toBeTruthy()
  })

  it('shows Solo and Shop Gumroad checkout links and launch prices', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: /Upgrade to Pro/i }))
    expect(screen.getByText(new RegExp(`\\$${PRICING.solo.price}`))).toBeTruthy()
    expect(screen.getByText(new RegExp(`\\$${PRICING.shop.price}`))).toBeTruthy()
    expect(screen.getByRole('link', { name: /Buy Solo License/i }).getAttribute('href')).toBe(
      'https://ariadigital1.gumroad.com/l/machinist-calc-pro?option=j0I_SacnpRTp0Jdxt0UVzA%3D%3D',
    )
    expect(screen.getByRole('link', { name: /Buy Shop License/i }).getAttribute('href')).toBe(
      'https://ariadigital1.gumroad.com/l/machinist-calc-pro?option=YTcaYtnqkIgGVLMNd8YVgA%3D%3D',
    )
    expect(screen.getByRole('link', { name: /View on Gumroad/i }).getAttribute('href')).toBe(
      'https://ariadigital1.gumroad.com/l/machinist-calc-pro',
    )
  })
})
