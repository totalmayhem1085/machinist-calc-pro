/** @vitest-environment jsdom */
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { STANDARD_SUPPLIED_RACK } from '../engine/excellO'
import type { UnitSystem } from '../engine/units'
import { QuickLookupPanel } from './QuickLookupPanel'

afterEach(() => cleanup())

describe('Quick Lookup panel', () => {
  it('looks up 1/2-13, switches to 2B optical inspection, and copies a summary', async () => {
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })

    render(
      <QuickLookupPanel
        units="in"
        pro
        rack={STANDARD_SUPPLIED_RACK}
        onUnits={() => undefined}
        onNeedPro={() => undefined}
        onOpenSpec={() => undefined}
      />,
    )

    await user.click(screen.getByRole('button', { name: '1/2-13' }))
    expect(screen.getByRole('heading', { name: /1\/2-13 UNC 2A/ })).toBeTruthy()
    expect(screen.getAllByText(/MOW/).length).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: '2B' }))
    expect(screen.getByText(/Optical Comparator \/ Thread Plug Gage/)).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'On' }))
    expect(screen.getByText('MOLD CORE (OD GRIND)')).toBeTruthy()
    expect(screen.getAllByText(/MOW/).length).toBeGreaterThan(0)
    expect(screen.getByText('0.5% (0.005 in/in)')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'in/in' }))
    expect((screen.getByLabelText('Mold shrink inches per inch') as HTMLInputElement).value).toBe('0.005')
    expect(screen.getByText('0.005 in/in (0.5%)')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Copy Summary' }))
    expect(writeText).toHaveBeenCalled()
    expect(String(writeText.mock.calls[0]?.[0])).toMatch(/1\/2-13 UNC 2B/)
    expect(String(writeText.mock.calls[0]?.[0])).toMatch(/0\.005 in\/in \(0\.5%\)/)
    expect(screen.getByRole('button', { name: 'Copied!' })).toBeTruthy()
  })

  it('opens the selected spec in Full Thread Spec', async () => {
    const user = userEvent.setup()
    const onOpenSpec = vi.fn()
    render(
      <QuickLookupPanel
        units="in"
        pro
        rack={STANDARD_SUPPLIED_RACK}
        onUnits={() => undefined}
        onNeedPro={() => undefined}
        onOpenSpec={onOpenSpec}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Open in Full Thread Spec' }))
    expect(onOpenSpec).toHaveBeenCalledWith(
      expect.objectContaining({ family: 'UNC', sizeId: '1/4-20 UNC', threadClass: '2A' }),
    )
  })

  it('hands the shrink value and in/in unit to Full Thread Spec', async () => {
    const user = userEvent.setup()
    const onOpenSpec = vi.fn()
    render(
      <QuickLookupPanel
        units="in"
        pro
        rack={STANDARD_SUPPLIED_RACK}
        onUnits={() => undefined}
        onNeedPro={() => undefined}
        onOpenSpec={onOpenSpec}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'On' }))
    await user.click(screen.getByRole('button', { name: 'in/in' }))
    await user.click(screen.getByRole('button', { name: 'Open in Full Thread Spec' }))
    expect(onOpenSpec).toHaveBeenCalledWith(
      expect.objectContaining({ shrinkOn: true, shrinkRate: 0.005, shrinkUnit: 'in-per-in' }),
    )
  })

  it('shows inch mic conversions for M10×1.5 and keeps Inch selected', async () => {
    const user = userEvent.setup()
    function Harness() {
      const [units, setUnits] = useState<UnitSystem>('mm')
      return (
        <QuickLookupPanel
          units={units}
          pro
          rack={STANDARD_SUPPLIED_RACK}
          onUnits={setUnits}
          onNeedPro={() => undefined}
          onOpenSpec={() => undefined}
        />
      )
    }
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'M10×1.5' }))
    expect(screen.getByRole('heading', { name: /M10×1.5 6g/ })).toBeTruthy()
    expect(screen.getByText('9.968 / 9.732 mm')).toBeTruthy()
    expect(screen.getByText('0.3924" / 0.3831"')).toBeTruthy()
    expect(screen.getByText(/Best wire 0\.0341"/)).toBeTruthy()
    expect(screen.getByText(/0\.4053" \/ 0\.4001"/)).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Inch' }))
    expect(screen.getByRole('button', { name: 'Inch' }).className).toMatch(/active/)
    expect(screen.getByText('0.3924" / 0.3831"')).toBeTruthy()
    expect(screen.getByText('9.968 / 9.732 mm')).toBeTruthy()
    expect(screen.getByRole('heading', { name: /M10×1.5 6g/ })).toBeTruthy()
  })

  it('resolves .250-28 live to 1/4-28 UNF and does not suggest 1.250-28', async () => {
    const user = userEvent.setup()
    render(
      <QuickLookupPanel
        units="in"
        pro
        rack={STANDARD_SUPPLIED_RACK}
        onUnits={() => undefined}
        onNeedPro={() => undefined}
        onOpenSpec={() => undefined}
      />,
    )
    const input = screen.getByPlaceholderText('.250-28, 1/2-13, M10x1.5')
    await user.clear(input)
    await user.type(input, '.250-28')
    expect(screen.getByRole('heading', { name: /1\/4-28 UNF/ })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /1\.250-28/ })).toBeNull()
    expect(screen.getByRole('button', { name: '1/4-20 UNC' })).toBeTruthy()
  })
})
