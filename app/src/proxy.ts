import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { buildCsp, createNonce } from '@/lib/csp'

const APP_PRODUCTION_HOST = 'cridevispa-app.vercel.app'
const PUBLIC_ADMIN_PATHS = ['/admin/login', '/admin/lupa-password', '/admin/reset-password', '/admin/auth']

function hasSessionCookie(request: NextRequest): boolean {
  return request.cookies.getAll().some(c => c.name.startsWith('sb-') && c.name.includes('-auth-token'))
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  // After the domain cutover, send the production vercel.app host to www (previews stay reachable).
  if (process.env.REDIRECT_APP_HOST_TO_WWW === '1' && request.headers.get('host') === APP_PRODUCTION_HOST) {
    const target = new URL(request.nextUrl.pathname + request.nextUrl.search, 'https://www.cridevispa.com')
    return NextResponse.redirect(target, 308)
  }

  // Per-request nonce: Next.js reads it from the request's CSP header and stamps it on its scripts.
  const csp = buildCsp(createNonce(), { isDev: process.env.NODE_ENV === 'development', supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? '' })
  const next = () => {
    const headers = new Headers(request.headers) // read after any cookie refresh below, so updated cookies are forwarded
    headers.set('Content-Security-Policy', csp)
    return NextResponse.next({ request: { headers } })
  }

  let response = next()
  const { pathname } = request.nextUrl
  const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/')
  const isPublicAdmin = PUBLIC_ADMIN_PATHS.some(p => pathname === p || pathname.startsWith(p + '/'))

  if (isAdmin && !isPublicAdmin) {
    // Optimistic check only; the panel layout, every admin page and every server action also call requireAdmin().
    if (!hasSessionCookie(request)) {
      response = NextResponse.redirect(new URL('/admin/login', request.url))
    } else {
      const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll: (list) => {
            list.forEach(({ name, value }) => request.cookies.set(name, value))
            response = next()
            list.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
          },
        },
      })
      const { data } = await supabase.auth.getUser()
      if (!data.user) response = NextResponse.redirect(new URL('/admin/login', request.url))
    }
  }

  response.headers.set('Content-Security-Policy', csp)
  // Public pages stay indexable: www proxies to this app's *.vercel.app host, and canonical tags point to www.
  if (isAdmin) response.headers.set('X-Robots-Tag', 'noindex')
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api/).*)'],
}
