'use client'

import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

import { useI18n } from '@/components/I18n'
import { Button } from '@/components/level/Button'
import { AGE_GROUPS, ageLabel, COMMENT_MAX, isAnswered, visibleQuestions, type Answer, type Answers, type FeedbackInput, type Question } from '@/lib/feedback/forms'
import type { FeedbackResult } from '@/lib/feedback/save'
import { fmt } from '@/lib/i18n/format'
import { COUNTRIES } from '@/lib/i18n/languages'
import { deviceId, savedAgeGroup } from '@/lib/progress'
import type { Region } from '@/lib/regions'

import { PrivacyNotice } from './PrivacyNotice'

const OPTION =
  'flex min-h-16 cursor-pointer items-center gap-3 rounded-xl border-4 px-4 py-2 text-xl font-bold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-navy'
const PICKED = 'border-navy bg-sun text-ink'
const IDLE = 'border-mist bg-paper text-ink hover:border-navy'

// Asked before both forms: permission, country, age. Then one question per screen.
const START = ['consent', 'country', 'age'] as const

// Used for the daily questions and the final form. One question per screen with big buttons:
// quick to answer on a phone, and easy to follow.
export function FeedbackForm({ questions, day, submit, onDone, onSkip }: {
  questions: Question[]
  day: string
  submit: (input: FeedbackInput) => Promise<FeedbackResult>
  onDone: (ageGroup: string) => void
  onSkip: () => void
}) {
  const { t, region } = useI18n()
  const f = t.feedback
  const [screen, setScreen] = useState(0)
  // Never ticked in advance: people have to agree themselves, every time.
  const [consent, setConsent] = useState(false)
  const [notice, setNotice] = useState(false)
  // Filled in from the game and from earlier days, so it takes one tap. The form only appears
  // after playing or in the browser, so reading the device here is safe.
  const [country, setCountry] = useState<Region | null>(region)
  const [age, setAge] = useState<string | null>(null)
  const [answers, setAnswers] = useState<Answers>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const commentId = useId()

  useEffect(() => {
    const saved = savedAgeGroup()
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage only exists in the browser
    if (saved && (AGE_GROUPS as readonly string[]).includes(saved)) setAge(saved)
  }, [])

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0 })
  }, [screen])

  const visible = visibleQuestions(questions, answers)
  const total = START.length + visible.length
  const start = START[screen]
  const question = start ? null : visible[screen - START.length]
  const answer = question ? answers[question.key] : undefined
  const isLast = screen === total - 1
  const ready = start === 'consent' ? consent : start === 'country' ? country !== null : start === 'age' ? age !== null : isAnswered(question!, answer)

  const set = (value: Answer) => setAnswers((all) => ({ ...all, [question!.key]: value }))

  const toggle = (option: string) => {
    const now = Array.isArray(answer) ? answer : []
    if (now.includes(option)) set(now.filter((o) => o !== option))
    else if (option === question!.alone) set([option])
    else set([...now.filter((o) => o !== question!.alone), option])
  }

  const send = async (given: Answers) => {
    if (!consent || !country || !age) return
    setBusy(true)
    try {
      // The device id is only made here, after they agreed.
      const result = await submit({ consent, deviceId: deviceId(), day, region: country, ageGroup: age, answers: given })
      setError(result === 'failed')
      if (result !== 'failed') onDone(age)
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }

  const next = (given: Answers) => (isLast ? void send(given) : setScreen((s) => s + 1))

  // Skips this question only, and forgets an answer already picked.
  const skip = () => {
    const given = { ...answers }
    delete given[question!.key]
    setAnswers(given)
    next(given)
  }

  const title = (text: ReactNode) => (
    <h2 ref={heading} tabIndex={-1} className="font-display text-3xl leading-tight font-extrabold outline-none">
      {text}
    </h2>
  )

  const radios = (name: string, options: { value: string; label: string }[], picked: string | null | undefined, pick: (value: string) => void) => (
    <div className="mt-4 grid grid-cols-1 gap-3">
      {options.map((option) => (
        <label key={option.value} className={`${OPTION} ${picked === option.value ? PICKED : IDLE}`}>
          <input type="radio" name={name} value={option.value} checked={picked === option.value} onChange={() => pick(option.value)} className="sr-only" />
          {option.label}
        </label>
      ))}
    </div>
  )

  const text = question && f.questions[question.text ?? question.key]
  const labels = question ? f.options[question.key] : {}
  const [beforeLink, afterLink] = f.consent.split('{link}')

  return (
    <section className="on-paper rounded-2xl bg-paper p-5 text-ink sm:p-7">
      <p className="text-lg">{fmt(f.progress, { n: screen + 1, total })}</p>

      <div className="mt-4">
        {start === 'consent' && (
          <>
            {title(f.consentTitle)}
            <p className="mt-2">{f.consentText}</p>
            <div className={`mt-4 flex items-start gap-3 rounded-xl border-4 p-4 ${consent ? 'border-navy' : 'border-mist'}`}>
              <input id={`${commentId}-consent`} type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-8 shrink-0 accent-navy" />
              {/* The link is a button next to the label texts, so opening the notice never ticks the box. */}
              <span className="text-xl">
                <label htmlFor={`${commentId}-consent`} className="cursor-pointer">{beforeLink}</label>
                <button type="button" onClick={() => setNotice(true)} className="cursor-pointer font-bold underline underline-offset-4">{f.consentLink}</button>
                <label htmlFor={`${commentId}-consent`} className="cursor-pointer">{afterLink}</label>
              </span>
            </div>
            <PrivacyNotice open={notice} onClose={() => setNotice(false)} />
          </>
        )}

        {start === 'country' && (
          <fieldset>
            <legend>{title(f.country)}</legend>
            {radios('country', [...COUNTRIES.map((c) => ({ value: c.region as string, label: c.name })), { value: 'all', label: t.prefs.other }], country, (value) => setCountry(value as Region))}
          </fieldset>
        )}

        {start === 'age' && (
          <fieldset>
            <legend>{title(f.age)}</legend>
            {radios('age', AGE_GROUPS.map((value) => ({ value, label: ageLabel(value) })), age, setAge)}
          </fieldset>
        )}

        {question?.type === 'choice' && (
          <fieldset key={question.key}>
            <legend>{title(text)}</legend>
            {radios(question.key, (question.options ?? []).map((value) => ({ value, label: labels[value] })), answer as string | undefined, set)}
          </fieldset>
        )}

        {question?.type === 'multi' && (
          <fieldset key={question.key}>
            <legend>{title(text)}</legend>
            <p className="mt-1">{f.pickMany}</p>
            <div className="mt-4 grid grid-cols-1 gap-3">
              {(question.options ?? []).map((option) => {
                const ticked = Array.isArray(answer) && answer.includes(option)
                return (
                  <label key={option} className={`${OPTION} ${ticked ? PICKED : IDLE}`}>
                    <input type="checkbox" checked={ticked} onChange={() => toggle(option)} className="size-7 shrink-0 accent-navy" />
                    {labels[option]}
                  </label>
                )
              })}
            </div>
          </fieldset>
        )}

        {question?.type === 'scale' && (
          <fieldset key={question.key}>
            <legend>{title(text)}</legend>
            <div className="mt-4 grid grid-cols-5 gap-2 sm:gap-3">
              {[1, 2, 3, 4, 5].map((n) => {
                const end = n === 1 ? labels.low : n === 5 ? labels.high : null
                return (
                  <label key={n} className={`${OPTION} justify-center ${answer === n ? PICKED : IDLE}`}>
                    <input type="radio" name={question.key} value={n} checked={answer === n} onChange={() => set(n)} className="sr-only" />
                    <span className="text-3xl">{n}</span>
                    {end && <span className="sr-only">: {end}</span>}
                  </label>
                )
              })}
            </div>
            <div aria-hidden="true" className="mt-2 flex justify-between gap-4 text-lg">
              <span>1: {labels.low}</span>
              <span className="text-right">5: {labels.high}</span>
            </div>
          </fieldset>
        )}

        {question?.type === 'comment' && (
          <div key={question.key}>
            {title(<label htmlFor={commentId}>{text}</label>)}
            <p className="mt-1">{f.optional} {f.noNames}</p>
            <textarea
              id={commentId}
              value={typeof answer === 'string' ? answer : ''}
              maxLength={COMMENT_MAX}
              rows={5}
              onChange={(e) => set(e.target.value)}
              className="mt-3 w-full rounded-xl border-4 border-mist p-3 text-xl focus:border-navy"
            />
          </div>
        )}
      </div>

      {error && <p role="alert" className="mt-3 font-bold text-bad">{f.failed}</p>}

      {/* Back on the left, going forward on the right. On a phone Skip sits under Next. */}
      <div className="mt-6 flex items-start justify-between gap-3">
        {screen > 0 ? (
          <Button className="max-sm:px-4" look="plain" disabled={busy} onClick={() => setScreen((s) => s - 1)}>
            {t.common.back}
          </Button>
        ) : (
          <span />
        )}
        <div className="flex flex-col gap-3 sm:flex-row-reverse">
          <Button className="max-sm:px-4" disabled={!ready || busy} onClick={() => next(answers)}>
            {isLast ? (busy ? f.sending : f.send) : start === 'consent' ? t.common.continue : t.common.next}
          </Button>
          {/* Without permission there is nothing to ask, so here it skips the whole form. */}
          {start === 'consent' && (
            <Button className="max-sm:px-4" look="plain" onClick={onSkip}>
              {f.skip}
            </Button>
          )}
          {question && (
            <Button className="max-sm:px-4" look="plain" disabled={busy} onClick={skip}>
              {f.skipOne}
            </Button>
          )}
        </div>
      </div>
      {!ready && start !== 'consent' && <p className="mt-3 text-right">{question ? f.pickOrSkip : f.pickOne}</p>}
    </section>
  )
}
