/**
 * Content-Security-Policy with a per-request nonce (Next.js applies it to its own scripts during
 * dynamic rendering). No 'unsafe-inline' for scripts; styles keep it for React style attributes.
 */
export function buildCsp(nonce: string, { isDev = false, supabaseUrl = '' } = {}): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    `img-src 'self' data: blob: ${supabaseUrl}`.trim(),
    `connect-src 'self' ${supabaseUrl}`.trim(),
    "frame-src https://www.google.com https://maps.google.com",
    "frame-ancestors 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')
}

export function createNonce(): string {
  return btoa(crypto.randomUUID())
}
