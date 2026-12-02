import type { SearchStats } from '@/lib/admin/search-console'

const fmt = (n: number) => n.toLocaleString('id-ID')
const shortDate = (d: string) => new Date(`${d}T00:00:00+08:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'Asia/Makassar' })
const pagePath = (url: string) => url.replace(/^https?:\/\/(www\.)?cridevispa\.com/, '') || '/'

export function SearchConsoleCard({ stats }: { stats: SearchStats }) {
  return (
    <section className="panel">
      <div className="adm-panel-head">
        <h2>Pengunjung dari Google</h2>
        {stats.status === 'ok' && <span className="muted">{shortDate(stats.start)} – {shortDate(stats.end)} · Search Console</span>}
      </div>

      {stats.status === 'unconfigured' && (
        <div className="muted">
          <p style={{ marginTop: 0 }}>Belum terhubung ke Google Search Console. Cara menghubungkan (sekali saja):</p>
          <ol style={{ margin: 0 }}>
            <li>Di Google Cloud Console, buat <em>service account</em>, aktifkan <em>Google Search Console API</em>, lalu buat key JSON.</li>
            <li>Di Search Console (properti cridevispa.com) → Setelan → Pengguna dan izin → tambahkan email service account dengan akses <em>Terbatas</em>.</li>
            <li>Di Vercel (cridevispa-app) → Settings → Environment Variables, tambahkan <code>GSC_SERVICE_ACCOUNT_JSON</code> berisi seluruh isi file JSON, lalu redeploy.</li>
          </ol>
        </div>
      )}

      {stats.status === 'error' && <p className="msg msg-err" style={{ marginTop: 0 }}>{stats.message}</p>}

      {stats.status === 'ok' && (
        <>
          <div className="adm-mini-stats">
            <div><span className="muted">Klik</span><strong>{fmt(stats.clicks)}</strong></div>
            <div><span className="muted">Tayangan</span><strong>{fmt(stats.impressions)}</strong></div>
            <div><span className="muted">CTR</span><strong>{(stats.ctr * 100).toFixed(1)}%</strong></div>
            <div><span className="muted">Posisi rata-rata</span><strong>{stats.position ? stats.position.toFixed(1) : '–'}</strong></div>
          </div>
          <div className="grid2" style={{ marginTop: 16 }}>
            <div>
              <h3 className="adm-sub">Kata kunci teratas</h3>
              {stats.queries.length === 0 ? <p className="muted">Belum ada data.</p> : (
                <table className="adm-mini-table"><tbody>
                  {stats.queries.map(q => <tr key={q.key}><td>{q.key}</td><td className="muted">{fmt(q.clicks)} klik · #{q.position.toFixed(0)}</td></tr>)}
                </tbody></table>
              )}
            </div>
            <div>
              <h3 className="adm-sub">Halaman teratas</h3>
              {stats.pages.length === 0 ? <p className="muted">Belum ada data.</p> : (
                <table className="adm-mini-table"><tbody>
                  {stats.pages.map(p => <tr key={p.key}><td>{pagePath(p.key)}</td><td className="muted">{fmt(p.clicks)} klik · {fmt(p.impressions)} tayang</td></tr>)}
                </tbody></table>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  )
}
