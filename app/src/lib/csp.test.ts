import { describe, it, expect } from 'vitest'
import { buildCsp, createNonce } from './csp'

describe('CSP', () => {
  it('allows scripts only by nonce in production (no unsafe-inline / unsafe-eval)', () => {
    const script = buildCsp('abc').split('; ').find(d => d.startsWith('script-src'))!
    expect(script).toContain("'nonce-abc'")
    expect(script).not.toContain('unsafe-inline')
    expect(script).not.toContain('unsafe-eval')
  })
  it('adds unsafe-eval only in development', () => expect(buildCsp('x', { isDev: true })).toContain("'unsafe-eval'"))
  it('fresh nonce every time', () => expect(createNonce()).not.toBe(createNonce()))
})
