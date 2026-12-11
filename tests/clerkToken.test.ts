import { generateKeyPair, SignJWT } from 'jose'
import { describe, expect, it } from 'vitest'
import { clerkIssuerFromPublishableKey, verifyClerkToken } from '../server/clerkToken'

const issuer = 'https://accounts.example.org'
const origin = 'https://canvas.example.org'
const keys = await generateKeyPair('RS256')
const check = { issuer, origins: [origin], keys: async () => keys.publicKey }
const now = Math.floor(Date.now() / 1000)
const claims = { iss: issuer, azp: origin, sub: 'user_1', sid: 'sess_1', exp: now + 60, iat: now }

describe('Canvas Clerk session identity', () => {
  it('derives the issuer from the configured publishable key', () => {
    expect(clerkIssuerFromPublishableKey('pk_test_' + Buffer.from('accounts.example.org$').toString('base64'))).toBe(
      issuer,
    )
    expect(clerkIssuerFromPublishableKey('invalid')).toBeNull()
  })
  it('accepts an active session from Canvas', async () => {
    const token = await new SignJWT(claims).setProtectedHeader({ alg: 'RS256', typ: 'JWT' }).sign(keys.privateKey)
    expect(await verifyClerkToken(token, check)).toEqual({ ok: true, sub: 'user_1' })
  })
  it.each([
    { exp: now - 60 },
    { iss: 'https://other.example.org' },
    { azp: undefined },
    { azp: 'https://other.example.org' },
    { sid: undefined },
    { sts: 'pending' },
  ])('rejects invalid session claims %o', async (change) => {
    const token = await new SignJWT({ ...claims, ...change })
      .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
      .sign(keys.privateKey)
    expect((await verifyClerkToken(token, check)).ok).toBe(false)
  })
})
