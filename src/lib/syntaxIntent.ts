/* What Syntax asked for when it opened Canvas (the `intent` of syntax.hello):
   start a new course, open one to edit, or connect an AI. Canvas holds the
   request until someone is signed in, then acts on it once per opening of
   Syntax's layer, so a reload inside the layer never starts a second course. */
import { useEffect, useSyncExternalStore } from 'react'
import { createCourse, listCourses } from '../course/courses'
import { navigate } from './navigate'
import { toCourseDoc } from './syntaxBridge'

export type SyntaxIntent = { kind: 'new-course' } | { kind: 'edit-course'; courseId: string } | { kind: 'connect-ai' }

/** Where connecting an AI lives in Canvas. */
export const CONNECT_AI_PATH = '/integrations'
const ACTED_KEY = 'syntax-canvas.acted-openings'

/** The intent in a message from Syntax, or null when it is not one Canvas knows. */
export function readIntent(raw: unknown): SyntaxIntent | null {
  if (!raw || typeof raw !== 'object') return null
  const kind = (raw as { kind?: unknown }).kind
  if (kind === 'new-course' || kind === 'connect-ai') return { kind }
  const courseId = (raw as { courseId?: unknown }).courseId
  if (kind === 'edit-course' && typeof courseId === 'string' && courseId) return { kind, courseId }
  return null
}

interface Pending {
  intent: SyntaxIntent
  /** Syntax's id for this opening of its layer; null from a Syntax that sends none. */
  opening: string | null
}

let pending: Pending | null = null
const listeners = new Set<() => void>()

/** Called by the bridge for every syntax.hello that carries an intent. */
export function offerIntent(intent: SyntaxIntent, opening: string | null): void {
  pending = { intent, opening }
  for (const listener of listeners) listener()
}

function actedOpenings(store: Storage | undefined): string[] {
  try {
    const raw = JSON.parse(store?.getItem(ACTED_KEY) ?? '[]') as unknown
    return Array.isArray(raw) ? raw.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

/** True the first time an opening is seen; false after, so each opening is acted on once. */
export function firstTimeFor(opening: string | null, store: Storage | undefined = globalThis.sessionStorage): boolean {
  if (!opening) return true
  const acted = actedOpenings(store)
  if (acted.includes(opening)) return false
  try {
    store?.setItem(ACTED_KEY, JSON.stringify([...acted, opening].slice(-20)))
  } catch {
    /* storage refused: acting again on a reload is the lesser harm */
  }
  return true
}

/** The path Canvas opens for an intent, starting a course when one is asked for. */
export function pathFor(intent: SyntaxIntent): string {
  if (intent.kind === 'new-course') return `/course/${createCourse().id}`
  if (intent.kind === 'connect-ai') return CONNECT_AI_PATH
  const course = listCourses().find((item) => toCourseDoc(item).id === intent.courseId)
  if (course) return `/course/${course.id}`
  console.warn(
    `[syntax-canvas] Syntax asked to edit course "${intent.courseId}", which is not in this Canvas account. Opening Home.`,
  )
  return '/'
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Acts on Syntax's request once someone is signed in. */
export function useSyntaxIntent(signedIn: boolean): void {
  const current = useSyncExternalStore(subscribe, () => pending)
  useEffect(() => {
    if (!signedIn || !current) return
    pending = null
    if (!firstTimeFor(current.opening)) return
    const path = pathFor(current.intent)
    console.info(`[syntax-canvas] Acting on Syntax's "${current.intent.kind}": opening ${path}.`)
    navigate(path)
  }, [signedIn, current])
}
