'use client'

import { RichText } from '@payloadcms/richtext-lexical/react'
import { useEffect, useRef } from 'react'

import { useI18n } from '@/components/I18n'
import { SPONSORED } from '@/lib/exercises/segments'
import type { ResultItem } from '@/lib/exercises/types'

import { Button } from './Button'

const STYLES: Record<ResultItem['kind'], string> = { good: 'text-good', bad: 'text-bad', missed: 'text-miss' }

export function Results({ items, explanation: lesson = null, heading: title, continueLabel, onContinue }: {
  items: ResultItem[]
  explanation?: unknown
  heading?: string
  continueLabel?: string
  onContinue: () => void
}) {
  const { t } = useI18n()
  // Words the game writes itself come in English from the server.
  const own: Record<string, string> = { [SPONSORED]: t.views.sponsored, 'This is real': t.results.isReal, 'This is fake': t.results.isFake }
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    heading.current?.focus()
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    heading.current?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' })
  }, [])

  const explanation = lesson as Parameters<typeof RichText>[0]['data'] | null

  return (
    <section className="on-paper mt-6 rounded-2xl bg-paper p-5 text-ink sm:p-7">
      <h2 ref={heading} tabIndex={-1} className="font-display text-3xl font-extrabold">
        {title ?? t.results.title}
      </h2>
      {items.length > 0 && <ul className="mt-4 divide-y divide-mist">
        {items.map((item, i) => (
          <li key={i} className="py-3">
            <strong className={`block ${STYLES[item.kind]}`}>{t.results[item.kind]}</strong>
            <strong className="block break-words">{own[item.label] ?? item.label}</strong>
            {item.reason ? <p className="mt-1">{item.reason}</p> : item.kind === 'bad' ? <p className="mt-1">{t.results.notAFlag}</p> : null}
          </li>
        ))}
      </ul>}
      {explanation?.root && <RichText data={explanation} className="mt-4 border-t-2 border-mist pt-4" />}
      <Button className="mt-5 w-full sm:w-auto" onClick={onContinue}>
        {continueLabel ?? t.common.continue}
      </Button>
    </section>
  )
}
