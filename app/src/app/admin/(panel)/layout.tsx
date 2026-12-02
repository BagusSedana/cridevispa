import Link from 'next/link'
import '../admin.css'
import { requireAdmin } from '@/lib/auth'
import { AdminNav } from '@/components/admin/AdminNav'
import { signOut } from '../(auth)/actions'

export const metadata = { title: 'Admin CrideviSPA', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

function Brand() {
  return (
    <Link href="/admin" className="adm-brand">
      <span className="adm-mono" aria-hidden="true">C</span>
      <span><span className="adm-brand-name">CrideviSPA</span><span className="adm-brand-sub">Admin</span></span>
    </Link>
  )
}

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin()
  return (
    <div className="adm">
      <div className="adm-shell">
        <aside className="adm-side">
          <Brand />
          <AdminNav variant="side" />
          <div className="adm-side-foot">
            <a href="/" target="_blank" rel="noopener noreferrer">Lihat website ↗</a>
            <form action={signOut}><button type="submit">Keluar</button></form>
          </div>
        </aside>

        <div className="adm-content">
          <header className="adm-mtop">
            <Brand />
            <form action={signOut}><button type="submit">Keluar</button></form>
          </header>
          <main className="adm-main">{children}</main>
          <AdminNav variant="bottom" />
        </div>
      </div>
    </div>
  )
}
