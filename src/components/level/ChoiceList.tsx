'use client'

import { useEffect, useRef, useState } from 'react'

import { Button } from './Button'

export type ChoiceCheck = { correct: boolean[]; reasons: (string | null)[] }

// Only the border gets a colour; the word says the same for players who can't tell the colours apart.
const OUTCOMES = {
  right: { word: 'Correct', mark: '✓', border: 'border-[#1f9d5b]' },
  wrong: { word: 'Incorrect', mark: '✗', border: 'border-[#e5484d]' },
  missed: { word: 'You missed this one', mark: '✗', border: 'border-[#e5484d]' },
}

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
        <legend className="mb-4 font-bold">Tick every right answer:</legend>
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
                      {after.word}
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
        <p ref={summary} tabIndex={-1} className="mt-4 text-xl font-bold">
          You found {rightTicks} of {total} right {total === 1 ? 'answer' : 'answers'}
          {wrongTicks > 0 && `, with ${wrongTicks} wrong ${wrongTicks === 1 ? 'tick' : 'ticks'}`}.
        </p>
      )}
      {checked === null && (
        <>
          <Button className="mt-4 w-full" disabled={ticked.length === 0 || busy} onClick={() => void check()}>
            Check
          </Button>
          {ticked.length === 0 && <p className="mt-2 text-center">Tick at least one answer</p>}
        </>
      )}
      {error && <p role="alert" className="mt-3 font-bold text-sun">Something went wrong. Please press Check again.</p>}
    </section>
  )
}
