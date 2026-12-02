import { describe, it, expect } from 'vitest'
import { addDays, dailySeries, todayWita, topTreatments, upcomingByDay, type DashBooking } from './dashboard'

const b = (o: Partial<DashBooking>): DashBooking => ({
  id: Math.random().toString(36), name: 'Tamu', phone: '62811', booking_date: '2026-12-02', booking_time: '10:00:00',
  status: 'new', total_idr: 250000, items: [{ name: 'Balinese Massage' }], ...o,
})

describe('addDays / todayWita', () => {
  it('crosses month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })
  it('uses WITA (UTC+8): 17:00 UTC is already the next day', () => expect(todayWita(new Date('2026-12-02T17:00:00Z'))).toBe('2026-12-03'))
})

describe('dailySeries', () => {
  it('returns one point per day, summing count and total, skipping cancelled', () => {
    const s = dailySeries([b({ booking_date: '2026-12-02' }), b({ booking_date: '2026-12-02', total_idr: 100000 }), b({ booking_date: '2026-12-01', status: 'cancelled' })], '2026-12-02', 3)
    expect(s.map(p => p.date)).toEqual(['2026-11-30', '2026-12-01', '2026-12-02'])
    expect(s[2]).toEqual({ date: '2026-12-02', count: 2, total: 350000 })
    expect(s[1].count).toBe(0)
  })
  it('ignores bookings outside the window', () => expect(dailySeries([b({ booking_date: '2026-10-01' })], '2026-12-02', 7).every(p => p.count === 0)).toBe(true))
})

describe('upcomingByDay', () => {
  it('groups open bookings by day in time order within the window', () => {
    const g = upcomingByDay([
      b({ booking_date: '2026-12-03', booking_time: '14:00:00', name: 'B' }),
      b({ booking_date: '2026-12-03', booking_time: '09:00:00', name: 'A' }),
      b({ booking_date: '2026-12-02', status: 'done' }),
      b({ booking_date: '2026-12-09' }),
      b({ booking_date: '2026-12-01' }),
    ], '2026-12-02', 7)
    expect(g).toHaveLength(1)
    expect(g[0].bookings.map(x => x.name)).toEqual(['A', 'B'])
  })
})

describe('topTreatments', () => {
  it('counts line items and ranks them', () => {
    const t = topTreatments([b({}), b({ items: [{ name: 'Facial' }, { name: 'Balinese Massage' }] }), b({ status: 'cancelled', items: [{ name: 'Facial' }] })])
    expect(t).toEqual([{ name: 'Balinese Massage', count: 2 }, { name: 'Facial', count: 1 }])
  })
  it('handles missing items', () => expect(topTreatments([b({ items: null })])).toEqual([]))
})
