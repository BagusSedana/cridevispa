'use client'
import { Analytics, type BeforeSendEvent } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'

/** Visitor stats only: the owner's own visits to /admin are left out. */
const skipAdmin = <T extends { url: string }>(event: T): T | null =>
  new URL(event.url).pathname.startsWith('/admin') ? null : event

export function VercelInsights() {
  return (
    <>
      <Analytics beforeSend={(e: BeforeSendEvent) => skipAdmin(e)} />
      <SpeedInsights beforeSend={skipAdmin} />
    </>
  )
}
