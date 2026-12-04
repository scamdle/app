import Link from 'next/link'

// Above the daily-sets table: the month view is usually the easier way in.
export function CalendarLink() {
  return (
    <p style={{ marginBottom: 'var(--base)' }}>
      <Link href="/admin/daily-calendar" className="btn btn--style-secondary btn--size-medium" style={{ margin: 0 }}>
        📅 Open the calendar
      </Link>
    </p>
  )
}

export function CalendarNavLink() {
  return (
    <Link href="/admin/daily-calendar" className="nav__link" style={{ display: 'block', padding: 'calc(var(--base) / 4) 0' }}>
      Daily calendar
    </Link>
  )
}
