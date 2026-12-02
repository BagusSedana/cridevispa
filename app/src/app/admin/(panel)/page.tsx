import { requireAdmin } from '@/lib/auth'
import Link from 'next/link'
import { createServerClient } from '@/lib/supabase/server'
import { formatRupiah } from '@/lib/price'
import { BOOKING_STATUSES, type BookingStatus } from '@/lib/types'
import { STATUS_LABEL, formatDateId, formatDateTimeId } from '@/lib/booking/labels'
import { PageHeader } from '@/components/admin/PageHeader'
import { BookingChart } from '@/components/admin/BookingChart'
import { SearchConsoleCard } from '@/components/admin/SearchConsoleCard'
import { addDays, dailySeries, todayWita, topTreatments, upcomingByDay, type DashBooking } from '@/lib/admin/dashboard'
import { getSearchStats } from '@/lib/admin/search-console'

export const metadata = { title: 'Booking · Admin CrideviSPA' }

const CHART_DAYS = 30
const UPCOMING_DAYS = 7

type Search = { status?: string; from?: string; to?: string }

export default async function BookingsPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireAdmin()
  const { status, from, to } = await searchParams
  const db = await createServerClient()
  let query = db.from('bookings')
    .select('id,created_at,status,name,phone,booking_date,booking_time,total_idr')
    .order('created_at', { ascending: false })
    .limit(200)
  if (status && BOOKING_STATUSES.includes(status as BookingStatus)) query = query.eq('status', status)
  if (from) query = query.gte('booking_date', from)
  if (to) query = query.lte('booking_date', to)

  // Dashboard data, in WITA calendar terms: one query covers the last 30 days, this month and the next 7 days.
  const today = todayWita()
  const [y, m] = today.split('-').map(Number)
  const monthStart = `${y}-${String(m).padStart(2, '0')}-01`
  const nextMonth = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`
  const chartStart = addDays(today, -(CHART_DAYS - 1))
  const windowStart = chartStart < monthStart ? chartStart : monthStart
  const windowEnd = addDays(today, UPCOMING_DAYS - 1) > addDays(nextMonth, -1) ? addDays(today, UPCOMING_DAYS - 1) : addDays(nextMonth, -1)
  const [{ data: bookings, error }, { count: newCount }, { data: dashRows }, search] = await Promise.all([
    query,
    db.from('bookings').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    db.from('bookings').select('id,name,phone,booking_date,booking_time,status,total_idr,items').gte('booking_date', windowStart).lte('booking_date', windowEnd),
    getSearchStats(),
  ])
  const rows = (dashRows ?? []) as DashBooking[]
  const month = rows.filter(b => b.booking_date >= monthStart && b.booking_date < nextMonth && b.status !== 'cancelled')
  const todayCount = rows.filter(b => b.booking_date === today && (b.status === 'new' || b.status === 'confirmed')).length
  const monthTotal = month.reduce((sum, b) => sum + (b.total_idr ?? 0), 0)
  const monthName = new Date(`${monthStart}T00:00:00+08:00`).toLocaleDateString('id-ID', { month: 'long', year: 'numeric', timeZone: 'Asia/Makassar' })
  const series = dailySeries(rows, today, CHART_DAYS)
  const upcoming = upcomingByDay(rows, today, UPCOMING_DAYS)
  const top = topTreatments(month)

  return (
    <>
      <PageHeader
        title="Booking"
        description={new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Makassar' })}
      />

      <div className="adm-stats">
        <div className="adm-stat is-accent">
          <div className="adm-stat-label">Menunggu konfirmasi</div>
          <div className="adm-stat-value">{newCount ?? 0}</div>
          <div className="adm-stat-sub">booking berstatus Baru</div>
        </div>
        <div className="adm-stat">
          <div className="adm-stat-label">Jadwal hari ini</div>
          <div className="adm-stat-value">{todayCount}</div>
          <div className="adm-stat-sub">tamu terjadwal</div>
        </div>
        <div className="adm-stat">
          <div className="adm-stat-label">Bulan ini</div>
          <div className="adm-stat-value">{month.length}</div>
          <div className="adm-stat-sub">{formatRupiah(monthTotal)} · {monthName}</div>
        </div>
      </div>

      <div className="adm-dash">
        <section className="panel">
          <div className="adm-panel-head"><h2>Jadwal 7 hari ke depan</h2><span className="muted">Baru &amp; dikonfirmasi</span></div>
          {upcoming.length === 0 && <p className="empty" style={{ padding: '24px 0' }}>Belum ada jadwal minggu ini.</p>}
          {upcoming.map(day => (
            <div key={day.date} className="adm-day">
              <div className="adm-day-label">{day.date === today ? 'Hari ini' : day.date === addDays(today, 1) ? 'Besok' : formatDateId(day.date)}</div>
              {day.bookings.map(b => (
                <div key={b.id} className="adm-slot">
                  <span className="adm-slot-time">{b.booking_time.slice(0, 5)}</span>
                  <div className="adm-slot-main">
                    <Link href={`/admin/bookings/${b.id}`}><strong>{b.name}</strong></Link>
                    <div className="muted">{(b.items ?? []).map(i => i.name).join(', ') || '—'}</div>
                  </div>
                  <span className={`badge badge-${b.status}`}>{STATUS_LABEL[b.status as BookingStatus]}</span>
                  <a className="btn btn-light btn-sm" href={`https://wa.me/${b.phone}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                </div>
              ))}
            </div>
          ))}
        </section>

        <section className="panel">
          <div className="adm-panel-head"><h2>Treatment terlaris</h2><span className="muted">{monthName}</span></div>
          {top.length === 0 && <p className="empty" style={{ padding: '24px 0' }}>Belum ada data bulan ini.</p>}
          <ol className="adm-rank">
            {top.map(t => (
              <li key={t.name}>
                <span>{t.name}</span>
                <span className="adm-rank-bar"><span style={{ width: `${(t.count / top[0].count) * 100}%` }} /></span>
                <strong>{t.count}×</strong>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <BookingChart series={series} />

      <SearchConsoleCard stats={search} />

      <h2 className="adm-section-title">Semua booking</h2>
      <form className="row adm-filter" method="get">
        <div>
          <label htmlFor="status">Status</label>
          <select id="status" name="status" defaultValue={status ?? ''}>
            <option value="">Semua</option>
            {BOOKING_STATUSES.map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
        </div>
        <div><label htmlFor="from">Dari tanggal</label><input id="from" name="from" type="date" defaultValue={from} /></div>
        <div><label htmlFor="to">Sampai</label><input id="to" name="to" type="date" defaultValue={to} /></div>
        <button type="submit">Filter</button>
        <Link className="btn btn-light" href="/admin">Reset</Link>
      </form>

      {error && <p className="msg msg-err">Gagal memuat booking.</p>}
      {!error && bookings?.length === 0 && <div className="panel empty">Belum ada booking untuk filter ini.</div>}
      {!!bookings?.length && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Masuk</th><th>Nama</th><th>Jadwal</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>
              {bookings.map(b => (
                <tr key={b.id}>
                  <td className="muted">{formatDateTimeId(b.created_at)}</td>
                  <td><Link href={`/admin/bookings/${b.id}`}><strong>{b.name}</strong></Link><div className="muted">+{b.phone}</div></td>
                  <td>{formatDateId(b.booking_date)}<div className="muted">{b.booking_time.slice(0, 5)} WITA</div></td>
                  <td>{formatRupiah(b.total_idr)}</td>
                  <td><span className={`badge badge-${b.status}`}>{STATUS_LABEL[b.status as BookingStatus]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
