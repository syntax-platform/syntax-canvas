import { errors as joseErrors, jwtVerify, type JWTVerifyGetKey } from 'jose'

/** Clerk's issuer, from a publishable key: pk_test_<base64 of "frontend-api-host$">. Null when it is not one. */
export function clerkIssuerFromPublishableKey(key: string | undefined): string | null {
  const match = key?.trim().match(/^pk_(test|live)_([A-Za-z0-9+/=_-]+)$/)
  if (!match) return null
  let decoded: string
  try {
    decoded = Buffer.from(match[2]!, 'base64').toString('utf8')
  } catch {
    return null
  }
  const host = decoded.endsWith('$') ? decoded.slice(0, -1) : ''
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(host)) return null
  return `https://${host}`
}

export interface ClerkTokenCheck {
  issuer: string
  /** The sites a token may be made for (`azp`): Canvas's own address and its trusted origins. */
  origins: readonly string[]
  keys: JWTVerifyGetKey
}

export type ClerkTokenResult = { ok: true; sub: string } | { ok: false; reason: string }

/** Checks a Clerk session token: signature, issuer, time and the site it was made for. */
export async function verifyClerkToken(token: unknown, check: ClerkTokenCheck): Promise<ClerkTokenResult> {
  if (typeof token !== 'string' || token.split('.').length !== 3) {
    return { ok: false, reason: 'no Clerk session token was sent' }
  }
  try {
    const { payload } = await jwtVerify(token, check.keys, {
      issuer: check.issuer,
      algorithms: ['RS256'],
      typ: 'JWT',
      requiredClaims: ['exp', 'iat', 'sub', 'sid', 'azp'],
      clockTolerance: 5,
    })
    if (typeof payload.sub !== 'string' || !payload.sub) return { ok: false, reason: 'the token names nobody' }
    const azp = payload.azp
    if (typeof azp !== 'string' || !check.origins.includes(azp)) {
      return {
        ok: false,
        reason: `the token was made for ${typeof azp === 'string' ? azp : 'no site'}, which is not this Canvas`,
      }
    }
    if (typeof payload.sid !== 'string' || !payload.sid || payload.sts === 'pending')
      return { ok: false, reason: 'an active session is required' }
    return { ok: true, sub: payload.sub }
  } catch (error) {
    if (error instanceof joseErrors.JWTExpired) return { ok: false, reason: 'the token has expired' }
    if (error instanceof joseErrors.JWTClaimValidationFailed)
      return { ok: false, reason: `the token's ${error.claim} is not this Clerk application's` }
    if (error instanceof joseErrors.JWSSignatureVerificationFailed)
      return { ok: false, reason: 'the token is not signed by this Clerk application' }
    if (error instanceof joseErrors.JWKSNoMatchingKey)
      return { ok: false, reason: 'the token is not signed by this Clerk application' }
    return {
      ok: false,
      reason: `the token could not be checked (${error instanceof Error ? error.message : String(error)})`,
    }
  }
}
