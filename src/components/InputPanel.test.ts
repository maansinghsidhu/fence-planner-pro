// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/auth/AuthContext', () => ({
  useAuth: () => ({ user: null }),
}))

vi.mock('@/state/EntitlementContext', () => ({
  useEntitlements: () => ({
    tier: 'pro',
    entitlements: { sync: false, cloudAi: false, pdf: true, whatIf: true },
    setTier: vi.fn(),
  }),
}))

const { CalcProvider, useCalc } = await import('@/state/CalcContext')
const { InputPanel } = await import('@/components/InputPanel')
type FenceInput = import('@/engine').FenceInput

function setInputValue(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
  setter?.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

describe('InputPanel multi-run gates', () => {
  let container: HTMLDivElement
  let root: Root
  let latestInput: FenceInput

  function Harness() {
    latestInput = useCalc().input
    return createElement(InputPanel, { onNavigate: () => {} })
  }

  beforeEach(() => {
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    localStorage.clear()
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    act(() => {
      root.render(createElement(CalcProvider, null, createElement(Harness)))
    })
  })

  afterEach(() => {
    act(() => {
      root.unmount()
    })
    container.remove()
  })

  it('adds, edits, and removes gates independently on every fence run', () => {
    const addRunBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('+ Add a run'),
    )
    expect(addRunBtn).toBeDefined()

    // Add a second run (index 1).
    act(() => {
      addRunBtn!.click()
    })
    expect(latestInput.layout.segments).toHaveLength(2)

    // Both Run 1 and Run 2 must expose "+ Add gate opening".
    const addGateRun0 = container.querySelector('[data-testid="add-gate"]') as HTMLButtonElement | null
    const addGateRun1 = container.querySelector('[data-testid="add-gate-1"]') as HTMLButtonElement | null
    expect(addGateRun0).not.toBeNull()
    expect(addGateRun1).not.toBeNull()

    // Add a gate to Run 2 only.
    act(() => {
      addGateRun1!.click()
    })
    expect(latestInput.layout.segments[0].gates).toHaveLength(0)
    expect(latestInput.layout.segments[1].gates).toHaveLength(1)
    expect(latestInput.layout.segments[1].gates[0].widthFt).toBe(4)

    // Edit Run 2 gate width and position without mutating Run 1.
    const widthInputRun1 = container.querySelector('#gate-width-1-0') as HTMLInputElement | null
    const offsetInputRun1 = container.querySelector('#gate-offset-1-0') as HTMLInputElement | null
    expect(widthInputRun1).not.toBeNull()
    expect(offsetInputRun1).not.toBeNull()

    act(() => {
      setInputValue(widthInputRun1!, '8')
      setInputValue(offsetInputRun1!, '12')
    })
    expect(latestInput.layout.segments[0].gates).toHaveLength(0)
    expect(latestInput.layout.segments[1].gates[0].widthFt).toBe(8)
    expect(latestInput.layout.segments[1].gates[0].offsetFt).toBe(12)

    // Add a gate to Run 1 as well, then edit it and remove only Run 2's gate.
    act(() => {
      addGateRun0!.click()
    })
    expect(latestInput.layout.segments[0].gates).toHaveLength(1)

    const widthInputRun0 = container.querySelector('#gate-width-0-0') as HTMLInputElement | null
    expect(widthInputRun0).not.toBeNull()
    act(() => {
      setInputValue(widthInputRun0!, '6')
    })
    expect(latestInput.layout.segments[0].gates[0].widthFt).toBe(6)
    expect(latestInput.layout.segments[1].gates[0].widthFt).toBe(8)

    const removeGateRun1 = container.querySelector(
      '[data-testid="remove-gate-1-0"]',
    ) as HTMLButtonElement | null
    expect(removeGateRun1).not.toBeNull()
    act(() => {
      removeGateRun1!.click()
    })

    expect(latestInput.layout.segments[1].gates).toHaveLength(0)
    expect(latestInput.layout.segments[0].gates).toHaveLength(1)
    expect(latestInput.layout.segments[0].gates[0].widthFt).toBe(6)
  })
})
