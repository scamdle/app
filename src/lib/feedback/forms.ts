import type { ScenarioMedium } from '@/lib/exercises/options'
import type { Region } from '@/lib/regions'

// The two feedback forms of test round 2 (docs: "Feedback Questions - Round 2"). Only codes
// live here and get saved, so answers in every language add up. The texts are in
// src/lib/i18n/messages, under feedback.questions and feedback.options.

export const AGE_GROUPS = ['18-30', '31-50', '51-60', '61-70', '70-plus'] as const
export const ageLabel = (group: string) => (group === '70-plus' ? '70+' : group.replace('-', '–'))

// Saved with every answer, so we know which privacy notice someone agreed to.
export const PRIVACY_VERSION = '2026-12-17'
export const PRIVACY_EMAIL = 's2600238081@fhooe.at'

export const FORMS = [
  { label: 'Round 1', value: 'round-1' },
  { label: 'Daily questions', value: 'daily' },
  { label: 'Final form', value: 'final' },
] as const

export type Answer = number | string | string[]
export type Answers = Record<string, Answer>

export type Question = {
  key: string
  // Which text to show when it isn't the key itself.
  text?: string
  // choice: one answer. multi: one or more. scale: 1 to 5. comment: optional free text.
  type: 'choice' | 'multi' | 'scale' | 'comment'
  options?: string[]
  // In a multi question: the answer that can't be combined, e.g. "Nothing bothered me".
  alone?: string
  // Options that depend on an earlier answer. Without a match the question is left out.
  optionsBy?: { key: string; options: Record<string, string[]> }
  // Left out when the earlier question has this answer, or was skipped.
  hideIf?: { key: string; is: string }
}

const choice = (key: string, options: string[]): Question => ({ key, type: 'choice', options })
const multi = (key: string, options: string[], alone?: string): Question => ({ key, type: 'multi', options, alone })
const comment = (key: string): Question => ({ key, type: 'comment' })

// What can bother people, or work well, in one kind of scenario only.
const BY_MEDIUM: Record<ScenarioMedium, string[]> = {
  email: ['sender', 'link'],
  message: ['sender', 'app'],
  ad: ['ad-label', 'ad-jump'],
  search: ['address', 'search-jump'],
}

const TICK_PROBLEMS = ['unclear', 'more-than-one', 'alike', 'colours', 'other']
const FLAG_PROBLEMS = ['what-to-tap', 'accident', 'buttons', 'few-checks', 'why-wrong', 'other']

// After each day's scenario.
export function dailyQuestions(medium: ScenarioMedium): Question[] {
  const extra = BY_MEDIUM[medium]
  return [
    choice('ease', ['very-easy', 'mostly-easy', 'bit-difficult', 'very-difficult']),
    {
      ...multi('bothered', ['nothing', 'small', 'much-text', 'scrolling', 'hard-tap', 'not-real', ...extra], 'nothing'),
      text: `bothered-${medium}`,
    },
    multi('worked', ['read', 'tap', 'real', ...extra, 'none'], 'none'),
    choice('hardest-step', ['none', 'wants', 'flags', 'next']),
    { key: 'why-hard', type: 'multi', optionsBy: { key: 'hardest-step', options: { wants: TICK_PROBLEMS, flags: FLAG_PROBLEMS, next: TICK_PROBLEMS } } },
    comment('improve'),
  ]
}

const TYPES = ['email', 'message', 'ad', 'search']

// Once, after the test week.
export const FINAL_QUESTIONS: Question[] = [
  choice('device', ['phone', 'tablet', 'computer']),
  { key: 'ease-week', type: 'scale' },
  choice('wrong-tap', ['no', 'few', 'many']),
  choice('reading', ['easy', 'small', 'much-text', 'colours']),
  choice('help', ['no', 'app', 'scam']),
  choice('instructions', ['clear', 'twice', 'unclear']),
  choice('easiest-type', [...TYPES, 'same']),
  choice('hardest-type', [...TYPES, 'same']),
  { ...comment('hardest-type-why'), hideIf: { key: 'hardest-type', is: 'same' } },
  choice('least-real', [...TYPES, 'none']),
  choice('checks', ['few', 'right', 'many', 'unnoticed']),
  choice('results-clear', ['always', 'sometimes', 'no']),
  choice('difficulty', ['easy', 'right', 'hard', 'varied']),
  multi('seen-before', [...TYPES, 'none'], 'none'),
  choice('tactic', ['urgency', 'authority', 'fear', 'reward']),
  choice('explanation', ['sense', 'unclear', 'knew']),
  choice('confidence', ['less', 'same', 'more', 'much-more']),
  choice('verify', ['contact', 'official', 'reply', 'ignore']),
  choice('language', ['clear', 'odd', 'hard']),
  choice('keep-playing', ['daily', 'less', 'no']),
  comment('liked'),
  comment('annoyed'),
  comment('other'),
]

// The questions to ask given the answers so far, with their options filled in.
export function visibleQuestions(questions: Question[], answers: Answers): Question[] {
  return questions.flatMap((question) => {
    if (question.hideIf && [undefined, question.hideIf.is].includes(answers[question.hideIf.key] as string | undefined)) return []
    if (!question.optionsBy) return [question]
    const options = question.optionsBy.options[String(answers[question.optionsBy.key])]
    return options ? [{ ...question, options }] : []
  })
}

export const COMMENT_MAX = 1000

export function isAnswered(question: Question, answer: Answer | undefined): boolean {
  const options = question.options ?? []
  switch (question.type) {
    case 'choice':
      return typeof answer === 'string' && options.includes(answer)
    case 'scale':
      return Number.isInteger(answer) && (answer as number) >= 1 && (answer as number) <= 5
    case 'multi':
      return (
        Array.isArray(answer) &&
        answer.length > 0 &&
        new Set(answer).size === answer.length &&
        answer.every((value) => options.includes(value)) &&
        (answer.length === 1 || !question.alone || !answer.includes(question.alone))
      )
    case 'comment':
      return answer === undefined || (typeof answer === 'string' && answer.length <= COMMENT_MAX)
  }
}

export type FeedbackInput = {
  // Must be true: nothing is saved without it.
  consent: boolean
  deviceId: string
  day: string
  region: Region
  ageGroup: string
  answers: Answers
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Returns the answers to save, or null when something doesn't add up. Players can skip any
// question, so missing answers are fine and simply aren't saved. Answers to questions that
// ended up hidden (changed their mind on an earlier one) are dropped.
export function cleanAnswers(questions: Question[], answers: unknown): Answers | null {
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) return null
  const given = answers as Answers
  if (Object.keys(given).some((key) => !questions.some((q) => q.key === key))) return null
  const clean: Answers = {}
  for (const question of visibleQuestions(questions, given)) {
    const answer = given[question.key]
    if (answer === undefined) continue
    if (!isAnswered(question, answer)) return null
    if (question.type !== 'comment') clean[question.key] = answer
    else if (typeof answer === 'string' && answer.trim()) clean[question.key] = answer.trim()
  }
  return clean
}

export const isValidSender = (input: FeedbackInput, regions: readonly string[]): boolean =>
  Boolean(input) &&
  typeof input === 'object' &&
  input.consent === true &&
  typeof input.deviceId === 'string' &&
  UUID.test(input.deviceId) &&
  typeof input.day === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(input.day) &&
  regions.includes(input.region) &&
  (AGE_GROUPS as readonly string[]).includes(input.ageGroup)

// When the final form is offered: after 7 played days in this round, or from a set date for
// people who missed days but did play.
export type TestRound = { start: string; finalFrom: string | null }
export const ROUND_DAYS = 7

export function finalFormDue(round: TestRound | null, playedDays: string[], today: string): boolean {
  if (!round) return false
  const days = new Set(playedDays.filter((day) => day >= round.start)).size
  return days >= ROUND_DAYS || (days > 0 && round.finalFrom !== null && today >= round.finalFrom)
}
