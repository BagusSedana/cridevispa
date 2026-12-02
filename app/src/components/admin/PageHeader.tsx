import Link from 'next/link'
import type { ReactNode } from 'react'

/** Shared admin page title block: optional back link, title, description and actions. */
export function PageHeader({ title, description, actions, back }: {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  back?: { href: string; label: string }
}) {
  return (
    <>
      {back && <Link className="adm-back" href={back.href}>← {back.label}</Link>}
      <div className="adm-head">
        <div>
          <h1>{title}</h1>
          {description && <p className="muted">{description}</p>}
        </div>
        {actions && <div className="row" style={{ margin: 0 }}>{actions}</div>}
      </div>
    </>
  )
}
