'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const icon = (d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
)

export const ADMIN_LINKS = [
  { href: '/admin', label: 'Booking', match: ['/admin', '/admin/bookings'], icon: icon('M7 3v3M17 3v3M4 9h16M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Zm4 8 2 2 4-4') },
  { href: '/admin/treatments', label: 'Treatment & Harga', short: 'Treatment', match: ['/admin/treatments'], icon: icon('M12 21c-4-3-7-6.5-7-10a7 7 0 0 1 14 0c0 3.5-3 7-7 10Zm0-13v6M9 11h6') },
  { href: '/admin/articles', label: 'Artikel', match: ['/admin/articles'], icon: icon('M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5') },
  { href: '/admin/reviews', label: 'Ulasan Tamu', short: 'Ulasan', match: ['/admin/reviews'], icon: icon('m12 4 2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 16.4 7.2 18.9l.9-5.4-3.9-3.8 5.4-.8z') },
]

function isActive(pathname: string, match: string[]): boolean {
  return match.some(m => (m === '/admin' ? pathname === '/admin' : pathname === m || pathname.startsWith(m + '/')))
}

/** Sidebar links (desktop) or bottom tab bar (mobile); the current section gets aria-current. */
export function AdminNav({ variant }: { variant: 'side' | 'bottom' }) {
  const pathname = usePathname()
  return (
    <nav className={variant === 'side' ? 'adm-nav' : 'adm-mnav'} aria-label="Menu admin">
      {ADMIN_LINKS.map(l => (
        <Link key={l.href} href={l.href} aria-current={isActive(pathname, l.match) ? 'page' : undefined}>
          {l.icon}
          <span>{variant === 'bottom' ? (l.short ?? l.label) : l.label}</span>
        </Link>
      ))}
    </nav>
  )
}
