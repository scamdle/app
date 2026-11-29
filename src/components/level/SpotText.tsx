'use client'

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'

import type { Guess, TokenMark } from '@/lib/scoring/textFlags'
import { tokenize } from '@/lib/scoring/tokenize'

import { Button } from './Button'
import type { RenderText } from './views'

const WORD_STYLES: Record<TokenMark['state'] | 'idle' | 'checking', string> = {
  idle: 'cursor-pointer underline decoration-current/60 decoration-dotted decoration-2 underline-offset-4 hover:bg-sun/30 hover:decoration-current',
  checking: 'bg-mist',
  found: 'bg-good-soft font-bold text-good',
  // Found in an earlier step: shown, not asked again.
  known: 'bg-good-soft text-good',
  wrong: 'bg-bad-soft text-bad line-through decoration-2',
  missed: 'bg-miss-soft font-bold text-miss outline-2 outline-dashed outline-miss',
}

const ICON = 'size-9 shrink-0'

// Drawn rather than emoji, so it looks the same on every phone.
function MistakeIcon({ used }: { used: boolean }) {
  return used ? (
    <svg className={ICON} viewBox="0 0 32 32">
      <circle cx="16" cy="16" r="14" fill="#ff5a5f" />
      <path d="M10.5 10.5l11 11m0-11l-11 11" stroke="white" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  ) : (
    <svg className={ICON} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.5" opacity="0.55">
      <circle cx="16" cy="16" r="13.5" />
    </svg>
  )
}

const keyOf = (segment: string, token: number) => `${segment}:${token}`

// What the server says after each tap. `done` is true once the level is over.
export type SpotResponse = { found: number; wrong: number; marks: TokenMark[]; done: boolean }

// Tap-the-words game, shared by 3-task levels and scenario step 2. The caller draws the
// content with the `text` renderer and decides what to send to the server.
export function SpotText<R extends SpotResponse>({ flagCount, maxWrong, check, onDone, children, checkOnStart = false }: {
  flagCount: number
  maxWrong: number
  check: (guesses: Guess[], giveUp: boolean) => Promise<R>
  onDone: (response: R, guesses: Guess[]) => void
  children: (text: RenderText) => ReactNode
  // Ask the server for marks before the first tap, e.g. flags found in an earlier step.
  checkOnStart?: boolean
}) {
  const guesses = useRef<Guess[]>([])
  const [latest, setLatest] = useState<R | null>(null)
  const [checking, setChecking] = useState<string[]>([])
  const [error, setError] = useState(false)
  const finished = Boolean(latest?.done)

  const send = useCallback(
    async (giveUp: boolean) => {
      try {
        // Server Actions run one at a time and every call replays all guesses, so the newest answer is complete.
        const sent = [...guesses.current]
        const response = await check(sent, giveUp)
        setLatest((current) => (current?.done ? current : response))
        setChecking([])
        setError(false)
        if (response.done) onDone(response, sent)
      } catch {
        setChecking([])
        setError(true)
      }
    },
    [check, onDone],
  )

  useEffect(() => {
    if (checkOnStart) void send(false)
    // Once, when the step opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const marks = new Map((latest?.marks ?? []).map((mark) => [keyOf(mark.segment, mark.token), mark.state]))

  const tap = (segment: string, token: number) => {
    const key = keyOf(segment, token)
    if (finished || marks.has(key) || checking.includes(key)) return
    guesses.current.push({ segment, token })
    setChecking((list) => [...list, key])
    void send(false)
  }

  // Inline spans rather than buttons, so a long sentence wraps like normal text and its
  // highlight follows the lines. Role, tabIndex and keys give them button behaviour.
  const render: RenderText = (segment, value) =>
    tokenize(value).map((token) => {
      if (token.index === null) return token.text
      const key = keyOf(segment, token.index)
      const state = marks.get(key) ?? (checking.includes(key) ? 'checking' : 'idle')
      const settled = state !== 'idle'
      const inactive = finished && !settled
      return (
        <span
          key={token.start}
          role="button"
          tabIndex={inactive ? -1 : 0}
          aria-pressed={settled}
          aria-disabled={inactive || undefined}
          onClick={() => tap(segment, token.index!)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              tap(segment, token.index!)
            }
          }}
          className={`rounded-md px-1 py-1 [box-decoration-break:clone] [-webkit-box-decoration-break:clone] ${inactive ? '' : WORD_STYLES[state]}`}
        >
          {token.text}
        </span>
      )
    })

  const found = latest?.found ?? 0
  const wrong = latest?.wrong ?? 0

  return (
    <>
      {/* A circle turns into a cross for each wrong tap. */}
      <div aria-live="polite" className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xl font-bold">
        <span>
          Red flags found: <span className="text-sun">{found}/{flagCount}</span>
        </span>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            Wrong guesses<span className="sr-only">: {wrong} of {maxWrong}</span>
          </span>
          <span aria-hidden="true" className="flex gap-1">
            {Array.from({ length: maxWrong }, (_, i) => (
              <MistakeIcon key={i} used={i < wrong} />
            ))}
          </span>
        </span>
      </div>

      {children(render)}

      {error && <p role="alert" className="mt-3 font-bold text-sun">Something went wrong checking that. Please tap again.</p>}

      {!finished && (
        <Button look="plain" className="mt-5" onClick={() => void send(true)}>
          I can’t find more
        </Button>
      )}
    </>
  )
}
