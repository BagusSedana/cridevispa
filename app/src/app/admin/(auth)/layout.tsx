import '../admin.css'

export const metadata = { robots: { index: false, follow: false } }

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="adm adm-auth">
      <div className="adm-auth-wrap">
        <div className="adm-auth-brand">
          <span className="adm-mono" aria-hidden="true">C</span>
          <span className="adm-brand-name">CrideviSPA</span>
          <span className="adm-brand-sub">Admin</span>
        </div>
        <div className="adm-card">{children}</div>
        <p className="adm-auth-foot">Home Service Massage · Bali</p>
      </div>
    </div>
  )
}
export const dynamic = "force-dynamic" // pages must render per request so the CSP nonce reaches their scripts
