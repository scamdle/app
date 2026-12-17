'use client'

import { RichText } from '@payloadcms/richtext-lexical/react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useId, useRef, useState } from 'react'

import {
  answerScenarioChoices,
  checkScenarioFlags,
  finishScenario,
  submitDailyFeedback,
} from '@/app/(frontend)/scenario/[id]/actions'
import { useI18n } from '@/components/I18n'
import type {
  PlayableScenario,
  ScenarioAnswers,
  ScenarioFlagStep,
  ScenarioPart,
  ScenarioStepResult,
  ScenarioSummary,
} from '@/lib/exercises/types'
import { dayKey } from '@/lib/dayKey'
import { dailyQuestions, finalFormDue, type TestRound } from '@/lib/feedback/forms'
import { count, fmt } from '@/lib/i18n/format'
import { feedbackGiven, finalFormGiven, playedDays, rememberFeedback, saveBestScore } from '@/lib/progress'
import { MAX_CHECKS, type Guess } from '@/lib/scoring/textFlags'

import { FeedbackForm } from '../feedback/FeedbackForm'
import { Button } from '../level/Button'
import { ChoiceList } from '../level/ChoiceList'
import { Modal } from '../level/Modal'
import { Results } from '../level/Results'
import { SpotText } from '../level/SpotText'
import { ScenarioContentView } from './views'

type Phase = 'play' | 'summary' | 'feedback' | 'thanks'

// What does it want? → one red-flag step per part that has flags → what next?
type Step = { kind: 'wants' } | { kind: 'flags'; flags: ScenarioFlagStep } | { kind: 'next' }

// Moves focus to the new step's heading, so screen readers and keyboards follow along.
function useFocusOnChange(key: unknown) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    // Back to the top, so "Step 2 of 4" stays in view above the instruction.
    ref.current?.focus({ preventScroll: true })
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' })
  }, [key])
  return ref
}

export function ScenarioShell({ scenario, day, feedback, round }: {
  scenario: PlayableScenario
  day: string | null
  feedback: { required: boolean } | null
  round: TestRound | null
}) {
  const { t } = useI18n()
  const router = useRouter()
  const introId = useId()
  const [intro, setIntro] = useState(true)
  const [phase, setPhase] = useState<Phase>('play')
  const [stepIndex, setStepIndex] = useState(0)
  const [error, setError] = useState(false)

  // The current step's result, once it's answered. Cleared when moving on.
  const [result, setResult] = useState<ScenarioStepResult | null>(null)
  const [summary, setSummary] = useState<ScenarioSummary | null>(null)
  const [busy, setBusy] = useState(false)
  const [finalDue, setFinalDue] = useState(false)
  const answers = useRef<ScenarioAnswers>({ wantsTicked: [], checks: { content: [], landing: [], check: [] }, nextTicked: [] })

  const hasPage = scenario.landing !== null
  const steps: Step[] = [
    ...(scenario.wantOptions ? [{ kind: 'wants' } as const] : []),
    ...scenario.flagSteps.map((flags): Step => ({ kind: 'flags', flags })),
    { kind: 'next' },
  ]
  const stepCount = steps.length
  const step = steps[stepIndex]
  const isLast = step.kind === 'next'

  const heading = useFocusOnChange(intro ? null : `${phase}-${stepIndex}`)
  const askFeedback = Boolean(feedback && day && !feedbackGiven(day))
  const howTo = fmt(t.scenario.howTo, { n: stepCount })
  const intros: Record<ScenarioPart, string | undefined> = {
    content: undefined,
    landing: t.scenario.landingIntro,
    check: t.scenario.checkIntro,
  }

  const part = step.kind === 'flags' ? step.flags.part : 'content'
  const checkWords = (checks: Guess[][], giveUp: boolean) =>
    checkScenarioFlags(scenario.id, part, checks, giveUp).then((response) => ({ ...response, done: Boolean(response.step) }))

  const goNext = () => {
    setResult(null)
    setStepIndex((i) => i + 1)
  }

  const finish = async () => {
    setBusy(true)
    try {
      const final = await finishScenario(scenario.id, answers.current)
      setSummary(final)
      if (day) saveBestScore(day, scenario.id, final.percent)
      setPhase('summary')
      setError(false)
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }

  // The one thing to do on this step, shown big. `detail` is the smaller how-to under it.
  const instruction =
    step.kind === 'wants'
      ? t.scenario.wants
      : step.kind === 'next'
        ? scenario.nextPrompt
        : count(t.spot.find, step.flags.flagCount)
  const detail = step.kind === 'flags' ? fmt(t.spot.how, { n: MAX_CHECKS }) : null

  // Right under the tick boxes, where Check just was, however long the message next to it is.
  const continueButton = (
    <Button className="mt-4 w-full" onClick={() => void (isLast ? busy || finish() : goNext())}>
      {isLast ? (busy ? t.common.wait : t.scenario.seeScore) : fmt(t.scenario.toStep, { n: stepIndex + 2 })}
    </Button>
  )

  const explanation = summary?.explanation as Parameters<typeof RichText>[0]['data'] | null

  return (
    <main className="mx-auto max-w-5xl px-4 pt-4 pb-10">
      {/* The page title only matters in the intro pop-up, so screen readers get it and the
          screen shows what to do instead: older players need the instruction to stand out. */}
      <h1 className="sr-only">{scenario.title}</h1>
      <header className="mb-3 flex min-h-12 items-center justify-between gap-4 text-base">
        {/* While the form is required, the score page leads to it. Inside the form people can
            always leave: the privacy notice promises they can stop at any time. */}
        {!(feedback?.required && askFeedback && phase === 'summary') ? (
          <Link href="/" className="inline-flex min-h-12 items-center rounded-lg pr-1 font-bold whitespace-nowrap underline underline-offset-4">
            ← {t.common.home}
          </Link>
        ) : (
          <span />
        )}
        {phase === 'play' && (
          <span aria-hidden="true" className="font-bold">
            {fmt(t.scenario.step, { n: stepIndex + 1, total: stepCount })}
          </span>
        )}
      </header>

      {phase === 'play' && (
        <div className="mb-5">
          <h2 ref={heading} tabIndex={-1} className="font-display text-3xl leading-tight font-extrabold text-sun sm:text-4xl">
            <span className="sr-only">
              {fmt(t.scenario.step, { n: stepIndex + 1, total: stepCount })}:{' '}
            </span>
            {instruction}
          </h2>
          {detail && <p className="mt-2 text-xl">{detail}</p>}
        </div>
      )}

      {phase === 'play' && step.kind === 'wants' && scenario.wantOptions && (
        <div key={stepIndex}>
          <div className="grid items-start gap-5 md:grid-cols-2">
            <ScenarioContentView scenario={scenario} />
            <div>
              <ChoiceList
                options={scenario.wantOptions.map((want) => t.scenario.wantOptions[want])}
                submit={async (ticked) => {
                  const response = await answerScenarioChoices(scenario.id, 'wants', ticked)
                  answers.current.wantsTicked = ticked
                  setResult(response.step)
                  return { correct: response.correct, reasons: response.step.items.map((item) => item.reason) }
                }}
              />
              {result && continueButton}
            </div>
          </div>
        </div>
      )}

      {phase === 'play' && step.kind === 'flags' && (
        <div key={stepIndex}>
          <SpotText
            flagCount={step.flags.flagCount}
            pieces={scenario.pieces}
            check={checkWords}
            checkOnStart
            onDone={(response, checks) => {
              answers.current.checks[part] = checks
              setResult(response.step)
            }}
          >
            {(text) => <ScenarioContentView scenario={scenario} text={text} part={part} intro={intros[part]} />}
          </SpotText>
          {result && (
            <Results
              items={result.items}
              heading={fmt(t.results.stepTitle, { n: stepIndex + 1 })}
              continueLabel={fmt(t.scenario.toStep, { n: stepIndex + 2 })}
              onContinue={goNext}
            />
          )}
        </div>
      )}

      {phase === 'play' && step.kind === 'next' && (
        <div key={stepIndex}>
          <div className="grid items-start gap-5 md:grid-cols-2">
            {/* Anna is on the page by now, so ads and results show only that. */}
            <ScenarioContentView scenario={scenario} part={hasPage ? 'landing' : 'content'} intro={hasPage ? t.scenario.onPage : undefined} />
            <div>
              <ChoiceList
                options={scenario.nextOptions}
                submit={async (ticked) => {
                  const response = await answerScenarioChoices(scenario.id, 'next', ticked)
                  answers.current.nextTicked = ticked
                  setResult(response.step)
                  return { correct: response.correct, reasons: response.step.items.map((item) => item.reason) }
                }}
              />
              {result && continueButton}
            </div>
          </div>
        </div>
      )}

      {phase === 'summary' && summary && (
        <section className="on-paper rounded-2xl bg-paper p-5 text-ink sm:p-7">
          <h2 ref={heading} tabIndex={-1} className="font-display text-3xl font-extrabold">
            {t.scenario.score}
          </h2>
          <p className="mt-2 font-display text-7xl leading-none font-black text-navy">{summary.percent}%</p>
          <p className="mt-3">{t.scenario.equalSteps}</p>
          <ul className="mt-3 divide-y divide-mist">
            {summary.steps.map((s, i) => (
              <li key={i} className="flex justify-between gap-4 py-2">
                <span>{i + 1}. {t.scenario.stepNames[s.name]}</span>
                <strong className="whitespace-nowrap">{Math.round(s.points * 100)}%</strong>
              </li>
            ))}
          </ul>
          <h3 className="mt-6 font-display text-2xl font-extrabold">{t.scenario.howItWorks}</h3>
          {summary.verdictReason && <p className="mt-2 whitespace-pre-wrap">{summary.verdictReason}</p>}
          {explanation?.root && <RichText data={explanation} className="mt-4 border-t-2 border-mist pt-4" />}
          {askFeedback ? (
            <div className="mt-6 flex flex-wrap gap-3">
              <Button autoFocus onClick={() => setPhase('feedback')}>
                {t.scenario.toFeedback}
              </Button>
              {!feedback?.required && (
                <Button look="plain" onClick={() => router.push('/')}>
                  {t.scenario.skipToHome}
                </Button>
              )}
            </div>
          ) : (
            <Button className="mt-6 w-full sm:w-auto" autoFocus onClick={() => router.push('/')}>
              {t.common.backHome}
            </Button>
          )}
        </section>
      )}

      {phase === 'feedback' && feedback && day && (
        <FeedbackForm
          questions={dailyQuestions(scenario.content.kind)}
          day={day}
          submit={(input) => submitDailyFeedback(scenario.id, input, answers.current)}
          onDone={(ageGroup) => {
            rememberFeedback(day, ageGroup)
            const today = dayKey(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone)
            setFinalDue(round !== null && finalFormDue(round, playedDays(), today) && !finalFormGiven(round.start))
            setPhase('thanks')
          }}
          onSkip={() => router.push('/')}
        />
      )}

      {phase === 'thanks' && (
        <section className="on-paper rounded-2xl bg-paper p-5 text-center text-ink sm:p-7">
          <h2 ref={heading} tabIndex={-1} className="font-display text-4xl font-extrabold">
            {t.feedback.thanks}
          </h2>
          <p className="mt-3">{finalDue ? `${t.feedback.finalTitle}. ${t.feedback.finalText}` : t.feedback.thanksDaily}</p>
          <Button className="mt-6 w-full sm:w-auto" autoFocus onClick={() => router.push(finalDue ? '/feedback' : '/')}>
            {finalDue ? t.feedback.finalButton : t.common.backHome}
          </Button>
        </section>
      )}

      {error && <p role="alert" className="mt-3 font-bold text-sun">{t.common.error}</p>}

      <Modal open={intro} labelledBy={introId} onClose={() => setIntro(false)}>
        <h2 id={introId} className="font-display text-3xl font-extrabold">
          {scenario.title}
        </h2>
        {scenario.description && <p className="mt-3">{scenario.description}</p>}
        <p className="mt-3 border-l-4 border-sun pl-3 font-bold">{howTo}</p>
        <Button className="mt-6 w-full" autoFocus onClick={() => setIntro(false)}>
          {t.common.start}
        </Button>
      </Modal>
    </main>
  )
}
