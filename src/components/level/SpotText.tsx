'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

import { useI18n } from '@/components/I18n'
import { count } from '@/lib/i18n/format'
import { MAX_CHECKS, type Guess, type TokenMark } from '@/lib/scoring/textFlags'
import { isButton, type Pieces } from '@/lib/scoring/pieces'

import { Button } from './Button'
import type { RenderText } from './views'

const WORD_STYLES: Record<TokenMark['state'] | 'idle' | 'picked', string> = {
  idle: 'cursor-pointer hover:bg-sun/35',
  // Like a highlighter pen. No bold anywhere: it would make the text jump on every tap.
  picked: 'cursor-pointer bg-sun text-ink',
  found: 'bg-good-soft text-good underline decoration-2 underline-offset-4',
  // Found in an earlier step: shown, not asked again.
  known: 'bg-good-soft text-good',
  wrong: 'bg-bad-soft text-bad line-through decoration-2',
  missed: 'bg-miss-soft text-miss underline decoration-dashed decoration-2 underline-offset-4',
}

const same = (a: Guess, b: Guess) => a.segment === b.segment && a.token === b.token

// A second tap takes a pick back. Shaky hands often tap twice by accident, so a tap on the
// same piece within this time counts as one.
const DOUBLE_TAP_MS = 400

// What the server says after each check. `done` is true once the step is over.
export type SpotResponse = { found: number; checks: number; marks: TokenMark[]; done: boolean }

// Pick the suspicious pieces, then press Check answers, up to MAX_CHECKS times. Shared by
// 3-task levels and the scenario's red-flag steps. The caller draws the content with the
// `text` renderer and decides what to send to the server.
export function SpotText<R extends SpotResponse>({ flagCount, pieces, check, onDone, children, checkOnStart = false }: {
  flagCount: number
  // The text cut into tappable pieces, per segment.
  pieces: Pieces
  check: (checks: Guess[][], giveUp: boolean) => Promise<R>
  onDone: (response: R, checks: Guess[][]) => void
  children: (text: RenderText) => ReactNode
  // Ask the server for marks before the first check, e.g. flags found in an earlier step.
  checkOnStart?: boolean
}) {
  const { t } = useI18n()
  // The colours in words, for screen readers.
  const stateLabels: Partial<Record<keyof typeof WORD_STYLES, string>> = {
    found: t.spot.stateFound,
    known: t.spot.stateKnown,
    wrong: t.spot.stateWrong,
    missed: t.spot.stateMissed,
  }
  const checks = useRef<Guess[][]>([])
  const lastTap = useRef<{ guess: Guess; time: number } | null>(null)
  const [latest, setLatest] = useState<R | null>(null)
  // Picked but not checked yet, in order, so Undo can take back the newest.
  const [picked, setPicked] = useState<Guess[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const finished = Boolean(latest?.done)

  const send = async (next: Guess[][], giveUp: boolean) => {
    setBusy(true)
    try {
      const response = await check(next, giveUp)
      // Only now: a check that failed to send isn't used up, and the picks stay.
      checks.current = next
      setLatest(response)
      setPicked([])
      setError(false)
      if (response.done) onDone(response, next)
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (!checkOnStart) return
    let open = true
    // Only marks, so taps made while this loads are kept.
    check([], false).then(
      (response) => {
        if (!open) return
        setLatest((current) => current ?? response)
        setPicked((list) => list.filter((g) => !response.marks.some((mark) => same(mark, g))))
      },
      () => open && setError(true),
    )
    return () => {
      open = false
    }
    // Once, when the step opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const markOf = (guess: Guess) => latest?.marks.find((mark) => same(mark, guess))?.state

  const tap = (guess: Guess, time: number) => {
    if (finished || busy || markOf(guess)) return
    const last = lastTap.current
    lastTap.current = { guess, time }
    if (last && same(last.guess, guess) && time - last.time < DOUBLE_TAP_MS) return
    setPicked((list) => (list.some((g) => same(g, guess)) ? list.filter((g) => !same(g, guess)) : [...list, guess]))
  }

  // The message reads like a real one; each piece is an inline span that wraps like text.
  // The see-through border makes a piece as tall as its line (48px) without a taller highlight.
  const render: RenderText = (segment, value) =>
    (pieces[segment] ?? [{ text: value, start: 0, end: value.length, index: null }]).map((token) => {
      if (token.index === null) return token.text
      const guess = { segment, token: token.index }
      const state = markOf(guess) ?? (picked.some((g) => same(g, guess)) ? 'picked' : 'idle')
      const locked = finished || (state !== 'idle' && state !== 'picked')
      const label = stateLabels[state]
      return (
        <span
          key={token.start}
          role="button"
          tabIndex={finished && state === 'idle' ? -1 : 0}
          aria-pressed={state !== 'idle'}
          aria-disabled={locked || undefined}
          onClick={(event) => tap(guess, event.timeStamp)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              if (!event.repeat) tap(guess, event.timeStamp)
            }
          }}
          className={`touch-manipulation select-none [overflow-wrap:anywhere] ${
            isButton(segment)
              ? 'inline-block px-6 py-3 leading-snug'
              : '-mx-0.5 rounded-[0.875rem] border-y-8 border-transparent bg-clip-padding px-0.5 py-1 [box-decoration-break:clone] [-webkit-box-decoration-break:clone]'
          } ${finished && state === 'idle' ? '' : WORD_STYLES[state]}`}
        >
          {segment.endsWith('.label') ? t.views.sponsored : token.text}
          {label && <span className="sr-only"> ({label})</span>}
        </span>
      )
    })

  const found = latest?.found ?? 0
  const used = latest?.checks ?? 0
  const toFind = flagCount - found

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xl font-bold">
        <span>
          {t.spot.found} <span className="text-sun">{found}/{flagCount}</span>
        </span>
        <span>
          {t.spot.checksLeft} <span className="text-sun">{MAX_CHECKS - used}/{MAX_CHECKS}</span>
        </span>
      </div>

      {children(render)}

      {/* Next to the buttons, because the counts above are off screen on a phone. */}
      <p aria-live="polite" className="mt-5 text-xl font-bold empty:hidden">
        {used > 0 && !finished && `${t.spot.colours} ${count(t.spot.toFind, toFind)} ${t.spot.checksLeft} ${MAX_CHECKS - used}`}
      </p>

      {!finished && (
        <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:flex-wrap">
          <Button disabled={picked.length === 0 || busy} onClick={() => void send([...checks.current, picked], false)}>
            {busy ? t.common.wait : t.spot.check}
          </Button>
          <Button look="plain" disabled={picked.length === 0 || busy} onClick={() => setPicked((list) => list.slice(0, -1))}>
            {t.spot.undo}
          </Button>
          {/* Hidden while something is picked, so picks are never thrown away by accident. */}
          {picked.length === 0 && (
            <Button look="plain" disabled={busy} onClick={() => void send(checks.current, true)}>
              {t.spot.giveUp}
            </Button>
          )}
        </div>
      )}

      {error && <p role="alert" className="mt-3 font-bold text-sun">{t.common.error}</p>}
    </>
  )
}
