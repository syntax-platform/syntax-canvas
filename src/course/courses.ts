import { nanoid } from 'nanoid'
import { activeBridge } from '../lib/syntaxBridge'

/** A lesson is one designed graph. `kind` is which graph the lesson page draws. */
export type LessonKind = 'cm-1' | 'cm-2' | 'cm-3' | 'cm-4' | 'cm-5' | 'cm-6' | 'cm-7' | 'cm-8'

export type CourseLesson = {
  id: string
  name: string
  kind: LessonKind
}

export type SyntaxCourse = {
  id: string
  name: string
  /** The Curves course is the one from Syntax. A course a teacher makes can grow. */
  builtIn: boolean
  lessons: CourseLesson[]
}

const LESSON_KINDS: readonly { kind: LessonKind; name: string }[] = [
  { kind: 'cm-1', name: 'Distance over time' },
  { kind: 'cm-2', name: 'Average speed' },
  { kind: 'cm-3', name: 'Steeper curves' },
  { kind: 'cm-4', name: 'Turning points' },
  { kind: 'cm-5', name: 'Area under a path' },
  { kind: 'cm-6', name: 'Acceleration' },
  { kind: 'cm-7', name: 'Curved trajectories' },
  { kind: 'cm-8', name: 'Putting motion together' },
]

/** Curves in Motion, the course the lesson graphs were drawn for. */
export const CURVES_IN_MOTION: SyntaxCourse = {
  id: 'curves',
  name: 'Curves in Motion',
  builtIn: true,
  lessons: LESSON_KINDS.map((lesson) => ({ id: lesson.kind, name: lesson.name, kind: lesson.kind })),
}

const STORAGE_KEY = 'syntax-canvas-courses'

const KINDS = new Set<string>(LESSON_KINDS.map((lesson) => lesson.kind))

function isKind(value: unknown): value is LessonKind {
  return typeof value === 'string' && KINDS.has(value)
}

function isLesson(value: unknown): value is CourseLesson {
  if (!value || typeof value !== 'object') return false
  const lesson = value as Record<string, unknown>
  return typeof lesson.id === 'string' && typeof lesson.name === 'string' && isKind(lesson.kind)
}

function isCourse(value: unknown): value is SyntaxCourse {
  if (!value || typeof value !== 'object') return false
  const course = value as Record<string, unknown>
  return (
    typeof course.id === 'string' &&
    course.id !== CURVES_IN_MOTION.id &&
    typeof course.name === 'string' &&
    course.builtIn === false &&
    Array.isArray(course.lessons) &&
    course.lessons.length > 0 &&
    course.lessons.every(isLesson)
  )
}

function readMade(): SyntaxCourse[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter(isCourse) : []
  } catch {
    return []
  }
}

function writeMade(courses: SyntaxCourse[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(courses))
}

/** The Syntax course, then any course made on this account. */
export function listCourses(): SyntaxCourse[] {
  return [CURVES_IN_MOTION, ...readMade()]
}

export function getCourse(id: string): SyntaxCourse | null {
  if (id === CURVES_IN_MOTION.id) return CURVES_IN_MOTION
  return readMade().find((course) => course.id === id) ?? null
}

/** A course starts as the distance graph. More lessons are the other graphs. */
export function createCourse(name = 'Untitled course'): SyntaxCourse {
  const first = LESSON_KINDS[0]!
  const course: SyntaxCourse = {
    id: nanoid(10),
    name,
    builtIn: false,
    lessons: [{ id: nanoid(8), name: first.name, kind: first.kind }],
  }
  writeMade([course, ...readMade()])
  activeBridge()?.courseSaved(course)
  return course
}

/** The next graph, on a course the teacher made. The Syntax course stays as it is. */
export function addLesson(courseId: string): CourseLesson | null {
  const made = readMade()
  const course = made.find((item) => item.id === courseId)
  if (!course) return null
  const spec = LESSON_KINDS[course.lessons.length % LESSON_KINDS.length]!
  const copy = Math.floor(course.lessons.length / LESSON_KINDS.length)
  const lesson: CourseLesson = {
    id: nanoid(8),
    name: copy === 0 ? spec.name : `${spec.name} ${copy + 1}`,
    kind: spec.kind,
  }
  course.lessons = [...course.lessons, lesson]
  writeMade(made)
  activeBridge()?.courseSaved(course)
  return lesson
}

export function lessonPath(course: SyntaxCourse, lessonId?: string): string {
  const lesson = course.lessons.find((item) => item.id === lessonId) ?? course.lessons[0]
  return lesson ? `/course/${course.id}/${lesson.id}` : `/course/${course.id}`
}
