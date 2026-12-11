import { useEffect, useRef, useState } from 'react'
import { SignIn, SignUp } from '@clerk/react'
import { RefreshCw } from 'lucide-react'
import { useClerkLink } from '../lib/clerkSignIn'
import { clerkEmbedAppearance } from './clerkTheme'
import './syntaxSignIn.css'

/* The Sign In window from Syntax (syntax-platform/syntax
   src/site/account/SignInWindow.tsx), as Canvas's signed-out screen: the same
   2px window, the Sign In / Sign Up capsule and Clerk's own form mounted flat
   inside it, styled by the same appearance classes. Canvas has nothing behind
   it to dim and fewer animations (the owner, 2026-12-11), so the window simply
   fades in; there is no CRT opening and no Close. */

type Tab = 'sign-in' | 'sign-up'

/** How long Clerk's form may take before the window says it is not loading. */
const MOUNT_TIMEOUT_MS = 12_000

function isCoarsePointer(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches
}

export function SyntaxSignIn({
  initialMode,
  inSheet = false,
}: {
  initialMode?: 'signin' | 'signup'
  inSheet?: boolean
}) {
  const [tab, setTab] = useState<Tab>(initialMode === 'signup' ? 'sign-up' : 'sign-in')
  const [timedOut, setTimedOut] = useState(false)
  const link = useClerkLink()
  const title = tab === 'sign-up' ? 'Sign Up for Syntax Canvas' : 'Sign In to Syntax Canvas'

  return (
    <div className={inSheet ? 'sx-csi sx-csi-sheet' : 'sx-csi'}>
      <section className="sx-csi-window" aria-label={title} data-tab={tab} data-testid="syntax-sign-in">
        <div className="sx-csi-bar">
          <div className="sx-capsule sx-csi-tabs" role="tablist" aria-label="Sign In or Sign Up">
            {(['sign-in', 'sign-up'] as const).map((choice) => (
              <button
                key={choice}
                type="button"
                role="tab"
                aria-selected={tab === choice}
                className="sx-capsule-item"
                data-choice={choice}
                onClick={() => setTab(choice)}
              >
                {tab === choice && <span className="sx-capsule-pill" aria-hidden="true" />}
                <span className="sx-capsule-label">{choice === 'sign-up' ? 'Sign Up' : 'Sign In'}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="sx-csi-main">
          {link.state === 'failed' ? (
            <Problem
              title="Signed in, but Canvas could not open"
              body={link.message}
              action="Try Again"
              onPress={link.retry}
              kind="link"
            />
          ) : timedOut ? (
            <Problem
              title="Sign-in is not loading"
              body="Syntax's sign-in did not appear. Check your connection, then try again."
              action="Try Again"
              onPress={() => location.reload()}
              kind="timeout"
            />
          ) : (
            <ClerkForm key={tab} tab={tab} onTimeout={() => setTimedOut(true)} />
          )}
        </div>
      </section>
    </div>
  )
}

function Problem(props: { title: string; body: string; action: string; onPress: () => void; kind: string }) {
  useEffect(() => {
    console.warn(`[clerk-sign-in] shown: ${props.kind}: ${props.body}`)
  }, [props.kind, props.body])
  return (
    <div className="sx-csi-problem" role="status" data-kind={props.kind} data-testid="syntax-sign-in-problem">
      <p className="sx-csi-problem-title">{props.title}</p>
      <p className="sx-csi-problem-body">{props.body}</p>
      <button type="button" className="sx-csi-pill" onClick={props.onPress}>
        <RefreshCw size={16} strokeWidth={2} aria-hidden="true" />
        <span>{props.action}</span>
      </button>
    </div>
  )
}

function ClerkForm({ tab, onTimeout }: { tab: Tab; onTimeout: () => void }) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(false)
  const [appearance] = useState(() => clerkEmbedAppearance({ autoFocus: !isCoarsePointer() }))
  const onTimeoutRef = useRef(onTimeout)
  useEffect(() => {
    onTimeoutRef.current = onTimeout
  }, [onTimeout])

  /* the form shows once Clerk has drawn it; until then a placeholder holds its place */
  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    let done = false
    const check = () => {
      if (done || !host.querySelector('.sx-ck-root')) return
      done = true
      setMounted(true)
    }
    const observer = new MutationObserver(check)
    observer.observe(host, { childList: true, subtree: true })
    check()
    const timer = window.setTimeout(() => {
      if (!done) onTimeoutRef.current()
    }, MOUNT_TIMEOUT_MS)
    return () => {
      done = true
      observer.disconnect()
      window.clearTimeout(timer)
    }
  }, [tab])

  const fallback = (
    <div className="sx-csi-placeholder" role="status" aria-label="Loading sign-in">
      <span className="is-title" />
      <span className="is-sub" />
      <span className="is-block" />
      <span className="is-block" />
      <span className="is-block is-accent" />
    </div>
  )
  const here = location.pathname + location.search

  return (
    <div ref={hostRef} className="sx-csi-clerk" data-mounted={mounted || undefined}>
      {tab === 'sign-up' ? (
        <SignUp
          routing="hash"
          fallbackRedirectUrl={here}
          signInFallbackRedirectUrl={here}
          appearance={appearance}
          fallback={fallback}
        />
      ) : (
        <SignIn
          routing="hash"
          withSignUp={false}
          fallbackRedirectUrl={here}
          signUpFallbackRedirectUrl={here}
          appearance={appearance}
          fallback={fallback}
        />
      )}
    </div>
  )
}
