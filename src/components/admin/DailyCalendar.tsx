import { Gutter } from '@payloadcms/ui'
import { DefaultTemplate } from '@payloadcms/next/templates'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import type { AdminViewServerProps } from 'payload'

import { formatDay, ISO_DAY, toIsoDay } from '@/lib/dates'
import { DEFAULT_REGION } from '@/lib/regions'
import type { DailySet } from '@/payload-types'

import styles from './DailyCalendar.module.css'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const MONTH = /^\d{4}-\d{2}$/

const title = (value: unknown) => (typeof value === 'object' && value && 'title' in value ? String(value.title) : null)

// Admin page: one month of daily sets, so editors see what runs when, spot gaps and
// reused scenarios, and add a set for any day with one click.
export async function DailyCalendar({ initPageResult, params, searchParams, user }: AdminViewServerProps) {
  if (!user) redirect('/admin/login?redirect=%2Fadmin%2Fdaily-calendar')
  const { payload } = initPageResult.req

  const today = toIsoDay(new Date())
  const asked = typeof searchParams?.month === 'string' && MONTH.test(searchParams.month) ? searchParams.month : today.slice(0, 7)
  const [year, month] = asked.split('-').map(Number)
  const first = new Date(year, month - 1, 1, 12)
  // Start the grid on the Monday before the 1st, and fill whole weeks.
  const start = new Date(first)
  start.setDate(1 - ((first.getDay() + 6) % 7))
  const days: string[] = []
  for (const d = new Date(start); days.length < 42; d.setDate(d.getDate() + 1)) days.push(toIsoDay(d))
  const lastOfMonth = days.reduce((last, day, i) => (day.startsWith(asked) ? i : last), 0)
  const shown = days.slice(0, Math.ceil((lastOfMonth + 1) / 7) * 7)

  const { docs: sets } = await payload.find({
    collection: 'daily-sets',
    where: { and: [{ date: { greater_than_equal: shown[0] } }, { date: { less_than_equal: shown.at(-1)! } }] },
    depth: 1,
    limit: 500,
    sort: 'date',
    user,
    overrideAccess: false,
  })
  // Every day each scenario is used on, to flag repeats.
  const { docs: all } = await payload.find({
    collection: 'daily-sets',
    depth: 0,
    limit: 5000,
    select: { date: true, scenario: true },
    user,
    overrideAccess: false,
  })
  const usedOn = new Map<number, string[]>()
  for (const set of all) {
    const id = typeof set.scenario === 'number' ? set.scenario : set.scenario?.id
    if (id) usedOn.set(id, [...(usedOn.get(id) ?? []), set.date])
  }

  const byDay = new Map<string, DailySet[]>()
  for (const set of sets) byDay.set(set.date, [...(byDay.get(set.date) ?? []), set])

  const shift = (by: number) => toIsoDay(new Date(year, month - 1 + by, 1, 12)).slice(0, 7)
  const monthName = first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
  const lastSetBefore = (day: string) => all.map((s) => s.date).filter((d) => ISO_DAY.test(d) && d < day).sort().at(-1)

  return (
    <DefaultTemplate
      i18n={initPageResult.req.i18n}
      locale={initPageResult.locale}
      params={params}
      payload={payload}
      permissions={initPageResult.permissions}
      searchParams={searchParams}
      user={user}
      visibleEntities={initPageResult.visibleEntities}
    >
      <Gutter>
        <div className={styles.head}>
          <h1>Daily calendar</h1>
          <div className={styles.nav}>
            <Link className="btn btn--style-secondary btn--size-small" style={{ margin: 0 }} href={`?month=${shift(-1)}`}>
              ← Previous
            </Link>
            <Link className="btn btn--style-secondary btn--size-small" style={{ margin: 0 }} href={`?month=${today.slice(0, 7)}`}>
              Today
            </Link>
            <Link className="btn btn--style-secondary btn--size-small" style={{ margin: 0 }} href={`?month=${shift(1)}`}>
              Next →
            </Link>
          </div>
          <h2 style={{ margin: 0 }}>{monthName}</h2>
          <Link href="/admin/collections/daily-sets" style={{ marginLeft: 'auto' }}>
            List view
          </Link>
        </div>

        <div className={styles.grid}>
          {WEEKDAYS.map((name) => (
            <div key={name} className={styles.weekday}>
              {name}
            </div>
          ))}
          {shown.map((day) => {
            const daySets = byDay.get(day) ?? []
            const classes = [styles.day, day.startsWith(asked) ? '' : styles.outside, day === today ? styles.today : ''].join(' ')
            return (
              <div key={day} className={classes}>
                <span className={styles.num}>
                  {formatDay(day)}
                  {day === today && ' · today'}
                </span>
                {daySets.map((set) => {
                  const scenarioId = typeof set.scenario === 'object' ? set.scenario?.id : set.scenario
                  const other = scenarioId ? (usedOn.get(scenarioId) ?? []).filter((d) => d !== day) : []
                  const tasks = (set.exercises ?? []).map(title).filter(Boolean)
                  return (
                    <Link key={set.id} href={`/admin/collections/daily-sets/${set.id}`} className={`${styles.set} ${scenarioId || tasks.length ? '' : styles.missing}`}>
                      {set.region !== DEFAULT_REGION && <span className={styles.region}>{set.region} · </span>}
                      {title(set.scenario) ?? (tasks.length ? null : 'No scenario')}
                      {tasks.length > 0 && <span style={{ display: 'block', fontSize: 12 }}>3 tasks: {tasks.join(', ')}</span>}
                      {other.length > 0 && <span className={styles.reused}>Also on {other.map(formatDay).join(', ')}</span>}
                    </Link>
                  )
                })}
                {daySets.length === 0 && day >= today && lastSetBefore(day) && (
                  <span className={styles.gap}>No set: players get {formatDay(lastSetBefore(day)!)}</span>
                )}
                {/* Always there: every country can have its own set on the same day. */}
                {day >= today || daySets.length === 0 ? (
                  <Link className={styles.add} href={`/admin/collections/daily-sets/create?date=${day}`}>
                    + Add
                  </Link>
                ) : null}
              </div>
            )
          })}
        </div>
        <p className={styles.legend}>
          Click a set to edit it, or “+ Add” to create one for that day. “Also on” means the same scenario is used on more than one day.
        </p>
      </Gutter>
    </DefaultTemplate>
  )
}
