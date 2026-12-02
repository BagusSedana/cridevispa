import { formatRupiah } from '@/lib/price'
import type { DayPoint } from '@/lib/admin/dashboard'

const shortDate = (d: string) => new Date(`${d}T00:00:00+08:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'Asia/Makassar' })

/** 30-day bar chart of revenue per service date; hover a bar for bookings and revenue. Plain HTML/CSS (no chart library). */
export function BookingChart({ series }: { series: DayPoint[] }) {
  const max = Math.max(...series.map(p => p.total), 1)
  const totalCount = series.reduce((s, p) => s + p.count, 0)
  const totalIdr = series.reduce((s, p) => s + p.total, 0)
  return (
    <section className="panel">
      <div className="adm-panel-head">
        <h2>Booking &amp; omzet 30 hari terakhir</h2>
        <span className="muted">{totalCount} booking · {formatRupiah(totalIdr)}</span>
      </div>
      <div className="adm-chart" role="img" aria-label={`Grafik omzet 30 hari: total ${totalCount} booking, ${formatRupiah(totalIdr)}`}>
        {series.map(p => (
          <div key={p.date} className="adm-bar" title={`${shortDate(p.date)}: ${p.count} booking · ${formatRupiah(p.total)}`}>
            <span style={{ height: `${p.total ? Math.max((p.total / max) * 100, 4) : 0}%` }} />
          </div>
        ))}
      </div>
      <div className="adm-chart-axis muted">
        <span>{shortDate(series[0].date)}</span>
        <span>{shortDate(series[Math.floor(series.length / 2)].date)}</span>
        <span>Hari ini</span>
      </div>
    </section>
  )
}
