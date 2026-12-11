// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Canvas } from '../shared/types'

const mocks = vi.hoisted(() => ({
  addCard: vi.fn(() => Promise.resolve({})),
  agentAllowance: vi.fn(() => Promise.resolve({ used: 0, limit: 5, byoModel: false })),
}))
vi.mock('../src/lib/api', () => ({
  api: { addCard: mocks.addCard, agentAllowance: mocks.agentAllowance },
  ApiError: class ApiError extends Error {},
}))
vi.mock('../src/lib/posthog', () => ({ posthog: { capture: vi.fn() } }))
vi.mock('../src/lib/frameClipboard', () => ({
  uploadImageFrames: vi.fn(() => Promise.resolve([])),
}))

const { useStore } = await import('../src/lib/store')
const { SimplifyPiece } = await import('../src/components/PromptBar')

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const frame = {
  id: 'slope',
  canvasId: 'c1',
  name: 'Slope',
  x: 0,
  y: 0,
  width: 1,
  height: 1,
  html: '<p/>',
} as unknown as Canvas['frames'][number]

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  vi.clearAllMocks()
  useStore.setState({
    canvas: { id: 'c1', name: 'Grade 4', frames: [frame], pages: [] } as unknown as Canvas,
    composerDrafts: { c1: 'keep this' },
    composerSend: null,
    selectedId: 'slope',
    selectedIds: ['slope'],
    selectedElement: null,
    selectedElements: [],
  })
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

describe('Simplify on the selected piece', () => {
  it('names the piece and leaves a typed draft in place', async () => {
    await act(async () => {
      root.render(<SimplifyPiece canvasId="c1" />)
    })
    const button = Array.from(container.querySelectorAll('button')).find((node) => node.textContent?.includes('Slope'))
    expect(button?.textContent).toContain('Simplify')
    await act(async () => {
      button?.click()
    })
    expect(mocks.addCard).toHaveBeenCalledWith(
      'c1',
      expect.stringContaining('Slope'),
      expect.any(Array),
      [],
      expect.anything(),
      undefined,
    )
    expect(useStore.getState().composerDrafts.c1).toBe('keep this')
  })

  it('stays hidden when two pieces are selected', async () => {
    const quiz = { ...frame, id: 'quiz', name: 'Quiz' }
    useStore.setState({
      canvas: { id: 'c1', name: 'Grade 4', frames: [frame, quiz], pages: [] } as unknown as Canvas,
      selectedId: 'slope',
      selectedIds: ['slope', 'quiz'],
    })
    await act(async () => {
      root.render(<SimplifyPiece canvasId="c1" />)
    })
    expect(container.querySelector('button')).toBeNull()
  })
})
