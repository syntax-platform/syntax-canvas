/* Clerk on both (the owner, 2026-12-11): Canvas signs in with Syntax's Clerk
   application. The page signs in with Clerk (src/lib/clerkSignIn.tsx) and
   sends its Clerk session token here; this route checks the token against
   Clerk's public keys and opens Canvas's own session record for that person,
   which the rest of Canvas reads as before. Blueprint: syntax-platform/syntax,
   plan/design/canvas-sign-in.md.

   Only public keys: the Clerk issuer comes from the publishable key and its
   keys from <issuer>/.well-known/jwks.json. The person is the token's `sub`,
   never an email: an email the page sends is not proven by the token, so
   linking by it would let anyone take over a Canvas account by naming its
   address. */
import type { Express, Request, Response } from 'express'
import { serializeSignedCookie } from 'better-call'
import { and, eq } from 'drizzle-orm'
import { createRemoteJWKSet, type JWTVerifyGetKey } from 'jose'
import { clerkIssuerFromPublishableKey, verifyClerkToken, type ClerkTokenCheck } from './clerkToken.ts'
import { auth, isBanned } from './auth.ts'
import { db } from './db/index.ts'
import * as authSchema from './db/auth-schema.ts'
import { env } from './env.ts'

export const CLERK_SESSION_PATH = '/api/clerk/session'
/** The account rows that say "this Canvas user is that Clerk user". */
export const CLERK_PROVIDER_ID = 'clerk'
const SESSION_AGENT = 'clerk'

/** The email a Clerk person gets until a proven one is known: unique, and never a real address anyone could claim. */
export function placeholderEmail(sub: string): string {
  return `clerk-${sub.toLowerCase().replace(/[^a-z0-9_-]/g, '')}@users.syntax.invalid`
}

/** The Canvas user for a Clerk person: found by `sub`, or made with the name the page sent. */
export async function clerkUserFor(sub: string, name: unknown): Promise<string> {
  const [linked] = await db
    .select({ userId: authSchema.account.userId })
    .from(authSchema.account)
    .where(and(eq(authSchema.account.providerId, CLERK_PROVIDER_ID), eq(authSchema.account.accountId, sub)))
  if (linked) return linked.userId
  const ctx = await auth.$context
  const shown = typeof name === 'string' && name.trim() ? name.trim().slice(0, 80) : 'Syntax learner'
  const made = await ctx.internalAdapter.createOAuthUser(
    { name: shown, email: placeholderEmail(sub), emailVerified: false, image: null },
    { providerId: CLERK_PROVIDER_ID, accountId: sub },
  )
  console.info(`[clerk-session] made Canvas user ${made.user.id} for a Clerk person`)
  return made.user.id
}

async function sessionCookie(userId: string): Promise<string> {
  const ctx = await auth.$context
  const session = await ctx.internalAdapter.createSession(userId, false, { userAgent: SESSION_AGENT, ipAddress: null })
  const maxAge = Math.max(60, Math.floor((new Date(session.expiresAt).getTime() - Date.now()) / 1000))
  return serializeSignedCookie(ctx.authCookies.sessionToken.name, session.token, ctx.secret, {
    path: '/',
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    maxAge,
  })
}

let keysFor: { issuer: string; keys: JWTVerifyGetKey } | null = null
let warnedUnset = false

/** The check this server runs, or null when Syntax sign-in is not set up here. */
function currentCheck(): ClerkTokenCheck | null {
  const issuer = clerkIssuerFromPublishableKey(env.CLERK_PUBLISHABLE_KEY)
  if (!issuer) {
    if (!warnedUnset) {
      warnedUnset = true
      console.warn(
        '[clerk-session] CLERK_PUBLISHABLE_KEY is not set (or not a Clerk key): Canvas keeps its own sign-in.',
      )
    }
    return null
  }
  if (keysFor?.issuer !== issuer)
    keysFor = { issuer, keys: createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`)) }
  return {
    issuer,
    origins: [env.BETTER_AUTH_URL, ...env.TRUSTED_ORIGINS].map((o) => o.replace(/\/+$/, '')),
    keys: keysFor.keys,
  }
}

/** Mounted after express.json and before the session gate. */
export function mountClerkSessionRoute(app: Express): void {
  app.post(CLERK_SESSION_PATH, async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store')
    const check = currentCheck()
    if (!check) return res.status(503).json({ error: 'Clerk sign-in is not set up on this Canvas.' })
    const result = await verifyClerkToken(req.body?.token, check)
    if (!result.ok) {
      console.warn(`[clerk-session] refused: ${result.reason}`)
      return res.status(401).json({ error: `Could not sign in: ${result.reason}.` })
    }
    try {
      const userId = await clerkUserFor(result.sub, req.body?.name)
      if (await isBanned(userId)) return res.status(403).json({ error: 'This Canvas account is suspended.' })
      res.setHeader('Set-Cookie', await sessionCookie(userId))
      res.json({ ok: true })
    } catch (error) {
      console.error('[clerk-session] could not open a session', error)
      res.status(500).json({ error: 'Canvas could not open a session. Try again in a moment.' })
    }
  })
}
