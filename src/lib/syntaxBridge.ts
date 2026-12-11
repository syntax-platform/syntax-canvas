/* Syntax Canvas inside Syntax. When Syntax opens Canvas in its full-window
   layer, the two talk through a few checked messages (Syntax's
   src/site/canvas/canvasLink.ts holds the other half):
     Canvas -> Syntax: canvas.ready, canvas.back, course.saved
     Syntax -> Canvas: syntax.hello, theme.changed
   Only Syntax's own origins are heard. Outside a Syntax layer nothing runs. */
import type { SyntaxCourse } from '../course/courses'
import { SYNTAX_DEV_URL, SYNTAX_STUDY_URL } from './accountSurface'
import { readIntent, type SyntaxIntent } from './syntaxIntent'

const BRIDGE_PROTOCOL = 1

type BridgeTheme = 'light' | 'dark'

/** Syntax's origins this build trusts: the study site, Syntax dev, and any address the build names. */
export function trustedSyntaxOrigins(configured: string | undefined): string[] {
  const origins = new Set([new URL(SYNTAX_STUDY_URL).origin, new URL(SYNTAX_DEV_URL).origin])
  for (const raw of (configured ?? '').split(',')) {
    const value = raw.trim()
    if (!value) continue
    try {
      const url = new URL(value)
      if (url.protocol === 'https:' || url.protocol === 'http:') origins.add(url.origin)
    } catch {
      /* not an address; ignored */
    }
  }
  return [...origins]
}

/** An id the course format accepts: lowercase letters and digits joined by hyphens. */
export function courseFormatId(raw: string, fallback: string): string {
  const id = raw
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
  return id || fallback
}

/** A Canvas course in the course format (syntax-platform/syntax-course): each lesson is one graph page. */
export function toCourseDoc(course: SyntaxCourse): Record<string, unknown> {
  return {
    schemaVersion: 1,
    kind: 'course',
    id: courseFormatId(`canvas-${course.id}`, 'canvas-course'),
    name: course.name.trim() || 'Untitled course',
    author: 'Made in Syntax Canvas',
    lessons: course.lessons.map((lesson, index) => ({
      id: courseFormatId(lesson.id, `lesson-${index + 1}`),
      name: lesson.name,
      pages: [{ id: 'graph', kind: 'graph', input: { graph: lesson.kind } }],
    })),
  }
}

export interface SyntaxBridge {
  /** Ask Syntax to close the layer. */
  back(): void
  /** Hand a saved course to Syntax, which checks it and adds it to the Library. */
  courseSaved(course: SyntaxCourse): void
  stop(): void
}

interface BridgeOptions {
  win: Window
  origins: readonly string[]
  onTheme(theme: BridgeTheme): void
  /** What Syntax asked for, and its id for this opening of the layer. */
  onIntent?(intent: SyntaxIntent, opening: string | null): void
}

/** Starts the bridge when Canvas runs inside Syntax's layer, or returns null when it does not. */
export function startSyntaxBridge({ win, origins, onTheme, onIntent }: BridgeOptions): SyntaxBridge | null {
  if (win.parent === win) return null
  let syntaxOrigin: string | null = null
  const send = (message: unknown) => {
    if (syntaxOrigin) win.parent.postMessage(message, syntaxOrigin)
    else for (const origin of origins) win.parent.postMessage(message, origin)
  }

  const onMessage = (event: MessageEvent) => {
    if (event.source !== win.parent || !origins.includes(event.origin)) return
    const data = event.data as {
      type?: unknown
      theme?: unknown
      protocol?: unknown
      intent?: unknown
      opening?: unknown
    } | null
    if (!data || typeof data !== 'object') return
    const theme = data.theme === 'dark' || data.theme === 'light' ? data.theme : null
    if (data.type === 'syntax.hello' && data.protocol === BRIDGE_PROTOCOL) {
      syntaxOrigin = event.origin
      if (theme) onTheme(theme)
      const intent = readIntent(data.intent)
      if (intent) onIntent?.(intent, typeof data.opening === 'string' && data.opening ? data.opening : null)
    } else if (data.type === 'theme.changed' && theme) {
      onTheme(theme)
    }
  }
  win.addEventListener('message', onMessage)
  send({ type: 'canvas.ready', protocol: BRIDGE_PROTOCOL })

  return {
    back: () => send({ type: 'canvas.back' }),
    courseSaved: (course) => send({ type: 'course.saved', course: toCourseDoc(course) }),
    stop: () => win.removeEventListener('message', onMessage),
  }
}

/* The bridge for this page, once started by main.tsx. */
let active: SyntaxBridge | null = null

export function setActiveBridge(bridge: SyntaxBridge | null): void {
  active = bridge
}

export function activeBridge(): SyntaxBridge | null {
  return active
}
