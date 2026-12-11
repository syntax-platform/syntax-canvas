/* Clerk on both (the owner, 2026-12-11): Canvas signs in with Syntax's Clerk
   application, through the same sign-in screen Syntax shows. Blueprint:
   syntax-platform/syntax, plan/design/canvas-sign-in.md.

   Clerk says who the person is. Canvas's server still keeps its own session
   record, which the rest of Canvas reads as before, so the two are kept in
   step here:
   - Clerk signed in, no Canvas session: send Clerk's session token to
     /api/clerk/session (server/clerkSession.ts), which checks it and opens one.
   - Clerk signed out, a Canvas session left: close it.
   - Signing out from Canvas signs out of both.

   Without VITE_CLERK_PUBLISHABLE_KEY nothing here runs and Canvas keeps its
   own sign-in form, so a self-hosted Canvas still works. */
import { ClerkProvider, useAuth, useClerk, useUser } from '@clerk/react'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { authClient } from './auth'
import { clerkAppearance, clerkLocalization } from '../syntax/clerkTheme'
import '../syntax/tokens.css'
import '../syntax/clerkAppearance.css'

const CLERK_KEY = String(import.meta.env.VITE_CLERK_PUBLISHABLE_KEY ?? '').trim()
const SESSION_PATH = '/api/clerk/session'
/** The Clerk person the Canvas session in this browser was opened for. */
const LINKED_KEY = 'syntax-canvas.clerk-linked.v1'

/** True when this build signs in with Syntax's Clerk application. */
export const syntaxSignIn = /^pk_(test|live)_[A-Za-z0-9+/=_-]+$/.test(CLERK_KEY)

export type ClerkLink =
  /** Clerk has not said yet, or a Canvas session is being opened. */
  | { state: 'busy' }
  | { state: 'ready' }
  /** Clerk signed the person in, but Canvas could not open its session. */
  | { state: 'failed'; message: string; retry: () => void }

const LinkContext = createContext<ClerkLink>({ state: 'ready' })
const SignOutContext = createContext<() => Promise<void>>(async () => {
  await authClient.signOut()
})

/** Where joining Clerk's sign-in to Canvas's session stands. Always ready without Clerk. */
export function useClerkLink(): ClerkLink {
  return useContext(LinkContext)
}

/** Signs out of Canvas, and of Syntax's Clerk too when Canvas signs in with it. */
export function useSignOut(): () => Promise<void> {
  return useContext(SignOutContext)
}

function readLinked(): string | null {
  try {
    return localStorage.getItem(LINKED_KEY)
  } catch {
    return null
  }
}

function writeLinked(clerkUserId: string | null): void {
  try {
    if (clerkUserId) localStorage.setItem(LINKED_KEY, clerkUserId)
    else localStorage.removeItem(LINKED_KEY)
  } catch {
    // Without storage the next load links again, which is harmless.
  }
}

/** Opens Canvas's session for the Clerk person signed in. Throws with a message a person can read. */
async function openCanvasSession(token: string, name: string | null): Promise<void> {
  let res: Response
  try {
    res = await fetch(SESSION_PATH, {
      method: 'POST',
      credentials: 'include',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token, name }),
    })
  } catch {
    throw new Error('Canvas could not reach its server. Check your connection and try again.')
  }
  if (res.ok) return
  const body = (await res.json().catch(() => null)) as { error?: unknown } | null
  throw new Error(typeof body?.error === 'string' ? body.error : `Canvas could not sign you in (error ${res.status}).`)
}

function ClerkSessionBridge({ children }: { children: ReactNode }) {
  const clerk = useClerk()
  const { isLoaded, isSignedIn, userId, getToken } = useAuth()
  const { user } = useUser()
  const { data: session, isPending, refetch } = authClient.useSession()
  const [failure, setFailure] = useState<{ for: string; message: string } | null>(null)
  const [attempt, setAttempt] = useState(0)
  const working = useRef(false)

  const hasSession = !!session?.user
  const linked = readLinked()
  const needsLink = isLoaded && !!isSignedIn && !!userId && (!hasSession || linked !== userId)
  const needsClose = isLoaded && !isSignedIn && hasSession && !isPending

  useEffect(() => {
    if (!needsLink || isPending || working.current || failure?.for === userId) return
    working.current = true
    const name = user?.fullName || user?.username || null
    const startedAt = performance.now()
    void (async () => {
      try {
        const token = await getToken()
        if (!token) throw new Error('Syntax did not hand over your sign-in. Sign in again.')
        await openCanvasSession(token, name)
        writeLinked(userId)
        console.info(`[clerk-sign-in] Canvas session opened in ${Math.round(performance.now() - startedAt)} ms`)
        await refetch()
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        console.warn(`[clerk-sign-in] could not open a Canvas session: ${message}`)
        setFailure({ for: userId!, message })
      } finally {
        working.current = false
      }
    })()
  }, [needsLink, isPending, userId, user, getToken, refetch, failure, attempt])

  useEffect(() => {
    if (!needsClose) return
    console.info('[clerk-sign-in] signed out of Syntax, closing the Canvas session')
    writeLinked(null)
    void authClient.signOut().then(() => refetch())
  }, [needsClose, refetch])

  const retry = useCallback(() => {
    setFailure(null)
    setAttempt((n) => n + 1)
  }, [])

  const link: ClerkLink = useMemo(() => {
    if (failure && failure.for === userId) return { state: 'failed', message: failure.message, retry }
    if (!isLoaded || needsLink || needsClose) return { state: 'busy' }
    return { state: 'ready' }
  }, [failure, userId, isLoaded, needsLink, needsClose, retry])

  const signOut = useCallback(async () => {
    writeLinked(null)
    await authClient.signOut().catch((error: unknown) => console.warn('[clerk-sign-in] Canvas sign-out failed', error))
    await clerk.signOut()
  }, [clerk])

  return (
    <SignOutContext.Provider value={signOut}>
      <LinkContext.Provider value={link}>{children}</LinkContext.Provider>
    </SignOutContext.Provider>
  )
}

/** Wraps Canvas in Syntax's Clerk application when this build has its key. */
export function SyntaxClerkProvider({ children }: { children: ReactNode }) {
  if (!syntaxSignIn) return <>{children}</>
  return (
    <ClerkProvider
      publishableKey={CLERK_KEY}
      appearance={clerkAppearance}
      localization={clerkLocalization}
      afterSignOutUrl="/"
    >
      <ClerkSessionBridge>{children}</ClerkSessionBridge>
    </ClerkProvider>
  )
}
