import { beforeEach, describe, expect, it, vi } from 'vitest'
import { startSyntaxBridge, toCourseDoc } from '../src/lib/syntaxBridge'
import { CONNECT_AI_PATH, firstTimeFor, pathFor, readIntent } from '../src/lib/syntaxIntent'
import { createCourse } from '../src/course/courses'

const SYNTAX = 'http://localhost:5189'

function memoryStorage(): Storage {
  const map = new Map<string, string>()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
    removeItem: (key) => void map.delete(key),
    clear: () => map.clear(),
    key: (i) => [...map.keys()][i] ?? null,
    get length() {
      return map.size
    },
  }
}

describe('what Syntax asked for', () => {
  beforeEach(() => localStorage.clear())

  it('reads the three intents and refuses anything else', () => {
    expect(readIntent({ kind: 'new-course' })).toEqual({ kind: 'new-course' })
    expect(readIntent({ kind: 'connect-ai' })).toEqual({ kind: 'connect-ai' })
    expect(readIntent({ kind: 'edit-course', courseId: 'canvas-x' })).toEqual({
      kind: 'edit-course',
      courseId: 'canvas-x',
    })
    expect(readIntent({ kind: 'edit-course' })).toBeNull()
    expect(readIntent({ kind: 'delete-everything' })).toBeNull()
    expect(readIntent(null)).toBeNull()
  })

  it('hands the intent and the opening id from syntax.hello to Canvas', () => {
    const listeners = new Set<(event: MessageEvent) => void>()
    const parent = { postMessage: vi.fn() }
    const win = {
      parent,
      addEventListener: (_: string, fn: (event: MessageEvent) => void) => listeners.add(fn),
      removeEventListener: (_: string, fn: (event: MessageEvent) => void) => listeners.delete(fn),
    } as unknown as Window
    const onIntent = vi.fn()
    startSyntaxBridge({ win, origins: [SYNTAX], onTheme: vi.fn(), onIntent })
    const hello = { type: 'syntax.hello', protocol: 1, theme: 'light', intent: { kind: 'new-course' }, opening: 'op-1' }
    listeners.forEach((fn) =>
      fn({ data: hello, origin: 'https://elsewhere.example', source: parent } as unknown as MessageEvent),
    )
    expect(onIntent).not.toHaveBeenCalled()
    listeners.forEach((fn) => fn({ data: hello, origin: SYNTAX, source: parent } as unknown as MessageEvent))
    expect(onIntent).toHaveBeenCalledWith({ kind: 'new-course' }, 'op-1')
  })

  it('acts once per opening, so a reload never starts a second course', () => {
    const store = memoryStorage()
    expect(firstTimeFor('op-1', store)).toBe(true)
    expect(firstTimeFor('op-1', store)).toBe(false)
    expect(firstTimeFor('op-2', store)).toBe(true)
    expect(firstTimeFor(null, store)).toBe(true)
  })

  it('starts a course, opens one to edit, or goes to connect an AI', () => {
    const made = pathFor({ kind: 'new-course' })
    expect(made).toMatch(/^\/course\//)
    const existing = createCourse('Slopes')
    expect(pathFor({ kind: 'edit-course', courseId: toCourseDoc(existing).id as string })).toBe(
      `/course/${existing.id}`,
    )
    expect(pathFor({ kind: 'connect-ai' })).toBe(CONNECT_AI_PATH)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(pathFor({ kind: 'edit-course', courseId: 'canvas-missing' })).toBe('/')
    expect(warn).toHaveBeenCalled()
  })
})
