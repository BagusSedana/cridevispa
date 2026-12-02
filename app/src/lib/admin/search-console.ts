import 'server-only'

/**
 * Google Search Console stats for the admin dashboard, via a service account
 * (env GSC_SERVICE_ACCOUNT_JSON = the downloaded key file; the account must be added as a user on the property).
 * No Google SDK: a signed JWT is exchanged for an access token, then searchAnalytics.query is called.
 * Results are cached in memory per server instance for a few hours (Search Console data lags ~2 days anyway).
 */

const SITE = 'sc-domain:cridevispa.com'
const SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly'
const CACHE_MS = 3 * 60 * 60 * 1000

export type SearchRow = { key: string; clicks: number; impressions: number; position: number }
export type SearchStats =
  | { status: 'unconfigured' }
  | { status: 'error'; message: string }
  | { status: 'ok'; start: string; end: string; clicks: number; impressions: number; ctr: number; position: number; queries: SearchRow[]; pages: SearchRow[] }

type Key = { client_email: string; private_key: string }

let cached: { at: number; value: SearchStats } | null = null
let token: { value: string; exp: number } | null = null

const b64url = (data: ArrayBuffer | string) =>
  Buffer.from(typeof data === 'string' ? data : new Uint8Array(data)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')

function readKey(): Key | null {
  const raw = process.env.GSC_SERVICE_ACCOUNT_JSON
  if (!raw) return null
  try {
    const k = JSON.parse(raw) as Partial<Key>
    return k.client_email && k.private_key ? { client_email: k.client_email, private_key: k.private_key.replace(/\\n/g, '\n') } : null
  } catch {
    return null
  }
}

async function accessToken(key: Key): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  if (token && token.exp - 60 > now) return token.value
  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const claims = b64url(JSON.stringify({ iss: key.client_email, scope: SCOPE, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }))
  const pem = key.private_key.replace(/-----(BEGIN|END) PRIVATE KEY-----|\s/g, '')
  const cryptoKey = await crypto.subtle.importKey('pkcs8', Buffer.from(pem, 'base64'), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', cryptoKey, new TextEncoder().encode(`${header}.${claims}`))
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${header}.${claims}.${b64url(sig)}` }),
    cache: 'no-store',
  })
  if (!res.ok) throw new Error('token')
  const json = (await res.json()) as { access_token: string; expires_in: number }
  token = { value: json.access_token, exp: now + json.expires_in }
  return json.access_token
}

type ApiRow = { keys?: string[]; clicks: number; impressions: number; ctr: number; position: number }

async function query(tok: string, body: object): Promise<ApiRow[]> {
  const res = await fetch(`https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE)}/searchAnalytics/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
  })
  if (res.status === 403) throw new Error('forbidden')
  if (!res.ok) throw new Error('query')
  return ((await res.json()) as { rows?: ApiRow[] }).rows ?? []
}

const day = (offset: number) => new Date(Date.now() + offset * 86400000).toLocaleDateString('en-CA', { timeZone: 'Asia/Makassar' })
const toRow = (r: ApiRow): SearchRow => ({ key: r.keys?.[0] ?? '', clicks: r.clicks, impressions: r.impressions, position: r.position })

/** Last 28 days of Search Console data (ending 2 days ago, when data is complete). Never throws. */
export async function getSearchStats(): Promise<SearchStats> {
  const key = readKey()
  if (!key) return { status: 'unconfigured' }
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.value
  const start = day(-29), end = day(-2)
  try {
    const tok = await accessToken(key)
    const range = { startDate: start, endDate: end }
    const [totals, queries, pages] = await Promise.all([
      query(tok, range),
      query(tok, { ...range, dimensions: ['query'], rowLimit: 5 }),
      query(tok, { ...range, dimensions: ['page'], rowLimit: 5 }),
    ])
    const t = totals[0]
    const value: SearchStats = {
      status: 'ok', start, end,
      clicks: t?.clicks ?? 0, impressions: t?.impressions ?? 0, ctr: t?.ctr ?? 0, position: t?.position ?? 0,
      queries: queries.map(toRow), pages: pages.map(toRow),
    }
    cached = { at: Date.now(), value }
    return value
  } catch (e) {
    const forbidden = e instanceof Error && e.message === 'forbidden'
    return { status: 'error', message: forbidden ? 'Service account belum ditambahkan sebagai pengguna di Search Console.' : 'Gagal mengambil data Search Console.' }
  }
}
