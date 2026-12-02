/** Pure helpers for the admin dashboard. Dates are 'YYYY-MM-DD' strings in WITA. */

export type DashBooking = {
  id: string
  name: string
  phone: string
  booking_date: string
  booking_time: string
  status: string
  total_idr: number
  items: { name: string }[] | null
}

export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

export function todayWita(now: Date = new Date()): string {
  return now.toLocaleDateString('en-CA', { timeZone: 'Asia/Makassar' })
}

export type DayPoint = { date: string; count: number; total: number }

/** One point per day for the `days` days ending on `end` (inclusive), cancelled bookings excluded. */
export function dailySeries(rows: DashBooking[], end: string, days: number): DayPoint[] {
  const start = addDays(end, -(days - 1))
  const byDate = new Map<string, DayPoint>()
  for (let i = 0; i < days; i++) {
    const date = addDays(start, i)
    byDate.set(date, { date, count: 0, total: 0 })
  }
  for (const r of rows) {
    if (r.status === 'cancelled') continue
    const p = byDate.get(r.booking_date)
    if (p) { p.count += 1; p.total += r.total_idr ?? 0 }
  }
  return [...byDate.values()]
}

export type UpcomingDay = { date: string; bookings: DashBooking[] }

/** Open bookings (new/confirmed) from `today` for `days` days, grouped by date and sorted by time. Empty days are skipped. */
export function upcomingByDay(rows: DashBooking[], today: string, days: number): UpcomingDay[] {
  const last = addDays(today, days - 1)
  const open = rows
    .filter(r => (r.status === 'new' || r.status === 'confirmed') && r.booking_date >= today && r.booking_date <= last)
    .sort((a, b) => a.booking_date.localeCompare(b.booking_date) || a.booking_time.localeCompare(b.booking_time))
  const groups: UpcomingDay[] = []
  for (const r of open) {
    const g = groups.at(-1)
    if (g && g.date === r.booking_date) g.bookings.push(r)
    else groups.push({ date: r.booking_date, bookings: [r] })
  }
  return groups
}

/** Most-booked treatment names (by line items), cancelled bookings excluded. */
export function topTreatments(rows: DashBooking[], limit = 5): { name: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const r of rows) {
    if (r.status === 'cancelled') continue
    for (const it of r.items ?? []) if (it?.name) counts.set(it.name, (counts.get(it.name) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, limit)
}
