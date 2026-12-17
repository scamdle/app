'use client'

import { useEffect, useRef, useState } from 'react'

import { useI18n } from '@/components/I18n'
import { count } from '@/lib/i18n/format'

import { Button } from './Button'

export type ChoiceCheck = { correct: boolean[]; reasons: (string | null)[] }

// Only the border gets a colour; the word says the same for players who can't tell the colours apart.
const OUTCOMES = {
  right: { word: 'correct', mark: '✓', border: 'border-[#1f9d5b]' },
  wrong: { word: 'incorrect', mark: '✗', border: 'border-[#e5484d]' },
  missed: { word: 'missed', mark: '✗', border: 'border-[#e5484d]' },
} as const

// A wrong answer that was rightly left empty has no outcome and stays as it was: testers took
// green there to mean they should have ticked it.
const outcome = (correct: boolean, ticked: boolean) =>
  ticked ? OUTCOMES[correct ? 'right' : 'wrong'] : correct ? OUTCOMES.missed : null

// Tick every right answer, then one Check. `submit` asks the server which options were
// correct and why; the answers then open up inside each option.
// `heading` is optional: scenario steps show the question as the page's main instruction instead.
export function ChoiceList({ heading, options, submit }: {
  heading?: string
  options: string[]
  submit: (ticked: number[]) => Promise<ChoiceCheck>
}) {
  const { t } = useI18n()
  const [ticked, setTicked] = useState<number[]>([])
  const [checked, setChecked] = useState<ChoiceCheck | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const summary = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    // No scroll: the player reads the answers first, the total sits under them.
    if (checked) summary.current?.focus({ preventScroll: true })
  }, [checked])

  const check = async () => {
    setBusy(true)
    try {
      setChecked(await submit(ticked))
      setError(false)
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }

  const total = checked ? checked.correct.filter(Boolean).length : 0
  const rightTicks = checked ? ticked.filter((i) => checked.correct[i]).length : 0
  const wrongTicks = ticked.length - rightTicks

  return (
    <section>
      {heading && <h2 className="mb-4 font-display text-2xl leading-snug font-extrabold">{heading}</h2>}
      <fieldset>
        <legend className="mb-4 font-bold">{t.choices.tickAll}</legend>
        <div className="flex flex-col gap-3">
          {options.map((option, i) => {
            const isTicked = ticked.includes(i)
            const after = checked && outcome(checked.correct[i], isTicked)
            const reason = checked?.reasons[i]
            return (
              <label key={i} className={`on-paper flex flex-col overflow-hidden rounded-xl border-4 bg-paper text-ink ${after ? after.border : 'border-mist'} ${checked ? '' : 'cursor-pointer'}`}>
                <span className="flex min-h-14 items-start gap-3 p-3">
                  <input
                    type="checkbox"
                    checked={isTicked}
                    // Not `disabled`: browsers fade those until players can't see what they chose.
                    aria-disabled={checked !== null}
                    onChange={() => {
                      if (checked === null) setTicked((list) => (isTicked ? list.filter((n) => n !== i) : [...list, i]))
                    }}
                    className="mt-1 size-7 shrink-0 accent-navy"
                  />
                  <span>{option}</span>
                </span>
                {after && (
                  <span className="block border-t-2 border-mist p-3">
                    <strong className="block text-lg">
                      <span aria-hidden="true">{after.mark} </span>
                      {t.choices[after.word]}
                    </strong>
                    {reason && <span className="mt-1 block">{reason}</span>}
                  </span>
                )}
              </label>
            )
          })}
        </div>
      </fieldset>
      {checked && (
        <p ref={summary} tabIndex={-1} className="mt-4 text-xl font-bold outline-none">
          {count(t.choices.found, total, { right: rightTicks })}
          {wrongTicks > 0 && `, ${count(t.choices.wrongTicks, wrongTicks)}`}.
        </p>
      )}
      {checked === null && (
        <>
          <Button className="mt-4 w-full" disabled={ticked.length === 0 || busy} onClick={() => void check()}>
            {t.choices.check}
          </Button>
          {ticked.length === 0 && <p className="mt-2 text-center">{t.choices.atLeastOne}</p>}
        </>
      )}
      {error && <p role="alert" className="mt-3 font-bold text-sun">{t.common.error}</p>}
    </section>
  )
}
