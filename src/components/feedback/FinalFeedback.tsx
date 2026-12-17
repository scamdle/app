'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { submitFinalFeedback } from '@/app/(frontend)/feedback/actions'
import { useI18n } from '@/components/I18n'
import { Button } from '@/components/level/Button'
import { dayKey } from '@/lib/dayKey'
import { FINAL_QUESTIONS } from '@/lib/feedback/forms'
import { rememberFinalForm } from '@/lib/progress'

import { FeedbackForm } from './FeedbackForm'

export function FinalFeedback({ roundStart }: { roundStart: string }) {
  const { t } = useI18n()
  const router = useRouter()
  const [started, setStarted] = useState(false)
  const [done, setDone] = useState(false)
  const home = () => router.push('/')

  if (started && !done) {
    return (
      <main className="mx-auto max-w-3xl px-4 pt-4 pb-10">
        <Link href="/" className="mb-3 inline-flex min-h-12 items-center rounded-lg pr-1 font-bold underline underline-offset-4">
          ← {t.common.home}
        </Link>
        <FeedbackForm
          questions={FINAL_QUESTIONS}
          day={dayKey(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone)}
          submit={submitFinalFeedback}
          onSkip={home}
          onDone={() => {
            rememberFinalForm(roundStart)
            setDone(true)
          }}
        />
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-3xl px-4 pt-4 pb-10">
      <section className="on-paper rounded-2xl bg-paper p-5 text-center text-ink sm:p-7">
        <h1 className="font-display text-4xl font-extrabold">{done ? t.feedback.thanks : t.feedback.finalTitle}</h1>
        <p className="mt-3">{done ? t.feedback.thanksFinal : t.feedback.finalText}</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          {!done && <Button onClick={() => setStarted(true)}>{t.common.start}</Button>}
          <Button look={done ? 'primary' : 'plain'} onClick={home}>{t.common.backHome}</Button>
        </div>
      </section>
    </main>
  )
}
