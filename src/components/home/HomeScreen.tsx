'use client'

import Link from 'next/link'
import { useEffect, useId, useState } from 'react'

import { getDailySet } from '@/app/(frontend)/actions'
import { PrivacyNotice } from '@/components/feedback/PrivacyNotice'
import { useI18n } from '@/components/I18n'
import { Button } from '@/components/level/Button'
import { Modal } from '@/components/level/Modal'
import { Stars } from '@/components/level/Stars'
import type { DailySetView } from '@/lib/exercises/types'
import { finalFormDue, type TestRound } from '@/lib/feedback/forms'
import { fmt } from '@/lib/i18n/format'
import { finalFormGiven, playedDays, scoresForDay, starsForDay } from '@/lib/progress'
import type { Stars as StarCount } from '@/lib/scoring/types'
import { dayKey } from '@/lib/dayKey'

import { PrefsForm } from './PrefsForm'

const formatDate = (date: string) => date.split('-').reverse().join('.')

const ICON = 'size-14 sm:size-20 lg:size-24'

// A rounded cog with 8 lobes, as in the team's sketch.
const GEAR =
  Array.from({ length: 96 }, (_, i) => {
    const angle = (i / 96) * Math.PI * 2
    const radius = 9 + 1.7 * Math.cos(angle * 8)
    return `${i === 0 ? 'M' : 'L'}${(12 + radius * Math.cos(angle)).toFixed(2)} ${(12 + radius * Math.sin(angle)).toFixed(2)}`
  }).join(' ') + 'z'

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="cursor-pointer rounded-full p-1 hover:text-sun">
      {children}
    </button>
  )
}

export function HomeScreen({ round }: { round: TestRound | null }) {
  const { t, region } = useI18n()
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const [set, setSet] = useState<DailySetView | null>(null)
  const [stars, setStars] = useState<Record<string, StarCount>>({})
  const [scores, setScores] = useState<Record<string, number>>({})
  const [later, setLater] = useState<string | null>(null)
  const [notice, setNotice] = useState(false)
  // Asked on the first visit; the gear opens it again.
  const [prefs, setPrefs] = useState(region === null)
  const [finalDue, setFinalDue] = useState(false)
  const prefsId = useId()
  const laterId = useId()
  const allId = useId()

  useEffect(() => {
    let active = true
    const today = dayKey(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone)
    getDailySet(today)
      .then((daily) => {
        if (!active) return
        setSet(daily)
        if (daily) {
          setStars(starsForDay(daily.date))
          setScores(scoresForDay(daily.date))
        }
        setFinalDue(round !== null && finalFormDue(round, playedDays(), today) && !finalFormGiven(round.start))
        setFailed(false)
        setLoaded(true)
      })
      .catch(() => {
        if (!active) return
        setFailed(true)
        setLoaded(true)
      })
    return () => {
      active = false
    }
    // The server reads the country from a cookie, so a new country means a new set.
  }, [region, round])

  return (
    <main className="flex min-h-screen flex-col px-4 pt-4 pb-10 sm:px-6">
      <nav aria-label={t.home.menu} className="flex items-start justify-between">
        <IconButton label={t.home.profile} onClick={() => setLater(t.home.profile)}>
          <svg className={ICON} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.5" aria-hidden="true">
            <circle cx="24" cy="15" r="9" />
            <path d="M6 42v-5c0-2 1-3.5 3-4.500 4-2 9-3 15-3s11 1 15 3c2 1 3 2.500 3 4.500v5z" />
          </svg>
        </IconButton>
        <div className="flex gap-1 sm:gap-3">
          <IconButton label={t.home.settings} onClick={() => setPrefs(true)}>
            <svg className={ICON} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="3" />
              <path d={GEAR} />
            </svg>
          </IconButton>
          <IconButton label={t.home.info} onClick={() => setNotice(true)}>
            <svg className={ICON} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 11v6" />
              <path d="M12 7.500v.1" strokeWidth="1.600" />
            </svg>
          </IconButton>
        </div>
      </nav>

      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center py-8 text-center">
        <h1 className="font-display text-[clamp(3.5rem,18vw,4.5rem)] leading-none font-extrabold text-sun sm:text-8xl">Scamdle</h1>
        <p className="mt-3 min-h-9 text-2xl sm:text-4xl">{set && set.number > 0 && `${fmt(t.home.daily, { n: set.number })} · ${formatDate(set.date)}`}</p>

        {finalDue && (
          <section className="on-paper mt-8 w-full max-w-md rounded-2xl bg-paper p-5 text-ink lg:max-w-xl">
            <h2 className="font-display text-2xl font-extrabold">{t.feedback.finalTitle}</h2>
            <p className="mt-2">{t.feedback.finalText}</p>
            <Link href="/feedback" className="mt-4 flex min-h-14 items-center justify-center rounded-xl bg-sun px-6 py-2 text-xl font-bold">
              {t.feedback.finalButton}
            </Link>
          </section>
        )}
        {loaded && set?.mode === 'scenario' && set.scenario && (
          <div className="mt-10 flex w-full max-w-md flex-col items-center gap-3 sm:mt-14 lg:max-w-xl">
            <p className="min-h-10 text-3xl font-bold">
              {scores[set.scenario.id] !== undefined ? fmt(t.home.best, { n: scores[set.scenario.id] }) : ''}
            </p>
            <Link
              href={`/scenario/${set.scenario.id}?day=${set.date}`}
              className="flex min-h-24 w-full items-center justify-center rounded-2xl border-[6px] border-sun bg-paper px-4 py-2 text-center font-display text-4xl leading-tight font-black [word-spacing:0.12em] text-navy hover:bg-[#fff6d4] sm:text-5xl lg:min-h-32"
            >
              {scores[set.scenario.id] !== undefined ? t.home.again : t.home.today}
            </Link>
          </div>
        )}
        {loaded && set?.mode === 'scenario' && set.all && (
          <section aria-labelledby={allId} className="mt-12 w-full max-w-md text-left lg:max-w-xl">
            <h2 id={allId} className="font-display text-2xl font-extrabold">
              {t.home.all} <span className="font-normal">({t.home.testing})</span>
            </h2>
            {set.all.length === 0 && <p className="mt-3">{t.home.none}</p>}
            <ul className="mt-3 flex flex-col gap-3">
              {set.all.map((scenario) => (
                <li key={scenario.id}>
                  <Link
                    href={`/scenario/${scenario.id}?day=${set.date}`}
                    className="flex min-h-14 items-center justify-between gap-4 rounded-xl bg-paper px-4 py-3 text-lg font-bold text-navy hover:bg-[#fff6d4]"
                  >
                    <span>{scenario.title}</span>
                    {scores[scenario.id] !== undefined && <span className="shrink-0">{scores[scenario.id]}%</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {loaded && set?.mode === 'three-tasks' && set.tasks.length > 0 && (
          <ol className="mt-10 grid w-full max-w-sm grid-cols-1 gap-7 sm:mt-14 sm:max-w-none sm:grid-cols-3 sm:gap-8">
            {set.tasks.map((task, i) => (
              <li key={task.id} className="flex flex-col items-center gap-3">
                <Stars count={stars[task.id] ?? 0} size={60} gapClass="gap-3 lg:gap-6" />
                <Link
                  href={`/level/${task.id}?day=${set.date}`}
                  className="flex min-h-24 w-full items-center justify-center rounded-2xl border-[6px] border-sun bg-paper font-display text-4xl font-black [word-spacing:0.12em] text-navy hover:bg-[#fff6d4] lg:min-h-32 lg:text-5xl"
                >
                  {fmt(t.home.task, { n: i + 1 })}
                </Link>
              </li>
            ))}
          </ol>
        )}
        {loaded && !failed && (!set || (set.mode === 'three-tasks' ? set.tasks.length === 0 : !set.scenario && !set.all)) && <p className="mt-10 text-2xl">{t.home.empty}</p>}
        {failed && <p role="alert" className="mt-10 text-2xl">{t.home.failed}</p>}
      </div>

      <Modal open={later !== null} labelledBy={laterId} onClose={() => setLater(null)}>
        <h2 id={laterId} className="font-display text-3xl font-extrabold">{later}</h2>
        <p className="mt-3">{t.home.later}</p>
        <Button className="mt-6 w-full" onClick={() => setLater(null)}>{t.common.close}</Button>
      </Modal>

      <PrivacyNotice open={notice} onClose={() => setNotice(false)} />

      {/* No way around it on the first visit: without a country there's no right exercise. */}
      <Modal open={prefs} labelledBy={prefsId} onClose={region === null ? undefined : () => setPrefs(false)}>
        <h2 id={prefsId} className="sr-only">{t.home.settings}</h2>
        {prefs && <PrefsForm onSaved={() => setPrefs(false)} />}
      </Modal>
    </main>
  )
}
