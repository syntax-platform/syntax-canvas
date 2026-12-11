import { describe, expect, it, vi } from 'vitest'
import { courseFormatId, startSyntaxBridge, toCourseDoc, trustedSyntaxOrigins } from '../src/lib/syntaxBridge'

const SYNTAX = 'http://localhost:5189'

function fakeWindows() {
  const parentPosts: { message: unknown; origin: string }[] = []
  const listeners = new Set<(event: MessageEvent) => void>()
  const parent = { postMessage: (message: unknown, origin: string) => parentPosts.push({ message, origin }) }
  const win = {
    parent,
    addEventListener: (_: string, fn: (event: MessageEvent) => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: (event: MessageEvent) => void) => listeners.delete(fn),
  } as unknown as Window
  const deliver = (data: unknown, origin = SYNTAX, source: unknown = parent) =>
    listeners.forEach((fn) => fn({ data, origin, source } as MessageEvent))
  return { win, parentPosts, deliver, listeners }
}

describe('the bridge to Syntax', () => {
  it('trusts Syntax’s own origins and any the build names', () => {
    expect(trustedSyntaxOrigins('https://syntax.example/app/, not a url')).toEqual([
      'https://syntax-platform.github.io',
      SYNTAX,
      'https://syntax.example',
    ])
  })

  it('does nothing outside a Syntax layer', () => {
    const win = { parent: null } as unknown as Window
    ;(win as { parent: unknown }).parent = win
    expect(startSyntaxBridge({ win, origins: [SYNTAX], onTheme: vi.fn() })).toBeNull()
  })

  it('says it is ready, follows Syntax’s theme, and hears only Syntax', () => {
    const { win, parentPosts, deliver } = fakeWindows()
    const onTheme = vi.fn()
    const bridge = startSyntaxBridge({ win, origins: [SYNTAX], onTheme })!
    expect(parentPosts).toEqual([{ message: { type: 'canvas.ready', protocol: 1 }, origin: SYNTAX }])

    deliver({ type: 'syntax.hello', protocol: 1, theme: 'dark', intent: { kind: 'new-course' } })
    deliver({ type: 'theme.changed', theme: 'light' }, 'http://evil.test')
    deliver({ type: 'theme.changed', theme: 'light' }, SYNTAX, {})
    deliver({ type: 'theme.changed', theme: 'light' })
    expect(onTheme.mock.calls).toEqual([['dark'], ['light']])

    bridge.back()
    expect(parentPosts.at(-1)).toEqual({ message: { type: 'canvas.back' }, origin: SYNTAX })
  })

  it('sends a saved course in the course format, one graph page per lesson', () => {
    const doc = toCourseDoc({
      id: 'V1StGXR8_Z5jdHi6B',
      name: '  Motion  ',
      builtIn: false,
      lessons: [{ id: 'aB_9', name: 'Peaks', kind: 'cm-4' }],
    })
    expect(doc).toEqual({
      schemaVersion: 1,
      kind: 'course',
      id: 'canvas-v1-st-gxr8-z5jd-hi6-b',
      name: 'Motion',
      author: 'Made in Syntax Canvas',
      lessons: [{ id: 'a-b-9', name: 'Peaks', pages: [{ id: 'graph', kind: 'graph', input: { graph: 'cm-4' } }] }],
    })
    expect(courseFormatId('___', 'fallback')).toBe('fallback')
  })
})
