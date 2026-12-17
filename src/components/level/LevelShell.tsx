'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useId, useState } from 'react'

import { checkWords } from '@/app/(frontend)/level/[id]/actions'
import { useI18n } from '@/components/I18n'
import type { LevelResult, Playable } from '@/lib/exercises/types'
import { count, fmt } from '@/lib/i18n/format'
import { MAX_CHECKS, type Guess } from '@/lib/scoring/textFlags'
import { saveBestStars } from '@/lib/progress'

import { Button } from './Button'
import { Modal } from './Modal'
import { Results } from './Results'
import { RealOrFake } from './RealOrFake'
import { SpotText } from './SpotText'
import { Stars } from './Stars'
import { ChatView, EmailView, LinkView } from './views'
import { WhatNext } from './WhatNext'

export function LevelShell({ exercise, day }: { exercise: Playable; day: string | null }) {
  const { t } = useI18n()
  const router = useRouter()
  const howTo =
    exercise.format === 'spot-text'
      ? `${count(t.spot.find, exercise.flagCount)} ${fmt(t.spot.how, { n: MAX_CHECKS })}`
      : exercise.format === 'real-or-fake'
        ? t.level.realOrFake
        : t.level.whatNext
  const introId = useId()
  const starsId = useId()
  const [phase, setPhase] = useState<'intro' | 'play' | 'stars'>('intro')
  const [result, setResult] = useState<LevelResult | null>(null)

  const finish = useCallback(
    (levelResult: LevelResult) => {
      setResult(levelResult)
      if (day) saveBestStars(day, exercise.id, levelResult.stars)
    },
    [day, exercise.id],
  )

  const check = useCallback(
    (checks: Guess[][], giveUp: boolean) =>
      checkWords(exercise.id, checks, giveUp).then((response) => ({ ...response, done: Boolean(response.result) })),
    [exercise.id],
  )

  const praise = t.level.praise[result?.stars ?? 0]

  return (
    <main className="mx-auto max-w-5xl px-4 pt-4 pb-10">
      <header className="mb-2 flex items-center gap-4">
        <Link href="/" className="inline-flex min-h-12 shrink-0 items-center rounded-lg pr-1 font-bold whitespace-nowrap underline underline-offset-4">
          ← {t.common.home}
        </Link>
        <h1 className="font-display text-2xl font-extrabold text-sun">{exercise.title}</h1>
      </header>
      <p className="mb-5">{howTo}</p>

      {exercise.format === 'spot-text' && (
        <SpotText flagCount={exercise.flagCount} pieces={exercise.pieces} check={check} onDone={(response) => finish(response.result!)}>
          {(text) => {
            const { content } = exercise
            if (content.kind === 'email') return <EmailView email={content} text={text} />
            if (content.kind === 'message') return <ChatView message={content} text={text} />
            return <LinkView link={content} text={text} />
          }}
        </SpotText>
      )}
      {exercise.format === 'real-or-fake' && <RealOrFake exercise={exercise} onFinish={finish} />}
      {exercise.format === 'what-next' && <WhatNext exercise={exercise} onFinish={finish} />}

      {result && <Results items={result.items} explanation={result.explanation} onContinue={() => setPhase('stars')} />}

      <Modal open={phase === 'intro'} labelledBy={introId} onClose={() => setPhase('play')}>
        <h2 id={introId} className="font-display text-3xl font-extrabold">
          {exercise.title}
        </h2>
        {exercise.description && <p className="mt-3">{exercise.description}</p>}
        <p className="mt-3 border-l-4 border-sun pl-3 font-bold">{howTo}</p>
        <Button className="mt-6 w-full" autoFocus onClick={() => setPhase('play')}>
          {t.common.start}
        </Button>
      </Modal>

      <Modal open={phase === 'stars'} labelledBy={starsId} onClose={() => router.push('/')}>
        <div className="text-center">
          <h2 id={starsId} className="font-display text-4xl font-extrabold">
            {praise.title}
          </h2>
          <div className="my-5">
            <Stars count={result?.stars ?? 0} size={64} emptyClass="text-navy-soft" edged />
          </div>
          <p>{praise.text}</p>
          <Button className="mt-6 w-full" autoFocus onClick={() => router.push('/')}>
            {t.common.backHome}
          </Button>
        </div>
      </Modal>
    </main>
  )
}
