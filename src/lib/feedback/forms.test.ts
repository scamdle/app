import { describe, expect, it } from 'vitest'

import { REGIONS } from '@/lib/regions'

import { cleanAnswers, dailyQuestions, FINAL_QUESTIONS, finalFormDue, isValidSender, visibleQuestions, type Answers, type FeedbackInput } from './forms'

const daily = dailyQuestions('email')
const answers: Answers = { ease: 'very-easy', bothered: ['small', 'link'], worked: ['none'], 'hardest-step': 'none' }

describe('daily questions', () => {
  it('accepts a complete set, with or without the open answer', () => {
    expect(cleanAnswers(daily, answers)).toEqual(answers)
    expect(cleanAnswers(daily, { ...answers, improve: ' Bigger ' })).toEqual({ ...answers, improve: 'Bigger' })
    expect(cleanAnswers(daily, { ...answers, improve: '  ' })).toEqual(answers)
  })

  it('only offers options that fit the kind of scenario', () => {
    expect(cleanAnswers(dailyQuestions('ad'), answers)).toBeNull()
    expect(cleanAnswers(dailyQuestions('ad'), { ...answers, bothered: ['ad-jump'] })).not.toBeNull()
  })

  it('does not combine "nothing" with something', () => {
    expect(cleanAnswers(daily, { ...answers, bothered: ['nothing', 'small'] })).toBeNull()
    expect(cleanAnswers(daily, { ...answers, bothered: [] })).toBeNull()
  })

  it('asks why only when a step was difficult, with reasons for that step', () => {
    const keys = (a: Answers) => visibleQuestions(daily, a).map((q) => q.key)
    expect(keys(answers)).not.toContain('why-hard')
    const flags = { ...answers, 'hardest-step': 'flags' }
    expect(keys(flags)).toContain('why-hard')
    expect(cleanAnswers(daily, flags)).toEqual(flags)
    expect(cleanAnswers(daily, { ...flags, 'why-hard': ['accident'] })).not.toBeNull()
    expect(cleanAnswers(daily, { ...flags, 'why-hard': ['alike'] })).toBeNull()
  })

  it('lets players skip any question', () => {
    expect(cleanAnswers(daily, {})).toEqual({})
    expect(cleanAnswers(daily, { ease: 'very-easy' })).toEqual({ ease: 'very-easy' })
    expect(visibleQuestions(FINAL_QUESTIONS, {}).map((q) => q.key)).not.toContain('hardest-type-why')
    expect(visibleQuestions(FINAL_QUESTIONS, { 'hardest-type': 'ad' }).map((q) => q.key)).toContain('hardest-type-why')
  })

  it('drops the answer to a question that got hidden again', () => {
    expect(cleanAnswers(daily, { ...answers, 'why-hard': ['accident'] })).toEqual(answers)
  })

  it('rejects unknown questions, wrong values and long comments', () => {
    expect(cleanAnswers(daily, { ...answers, hacked: 'x' })).toBeNull()
    expect(cleanAnswers(daily, { ...answers, ease: 'Very easy' })).toBeNull()
    expect(cleanAnswers(daily, { ...answers, improve: 'x'.repeat(1001) })).toBeNull()
    expect(cleanAnswers(daily, null)).toBeNull()
  })
})

describe('final form', () => {
  it('accepts the first option everywhere, and a scale from 1 to 5', () => {
    const full: Answers = { 'ease-week': 5 }
    for (const q of FINAL_QUESTIONS) {
      if (q.type === 'choice') full[q.key] = q.options![0]
      if (q.type === 'multi') full[q.key] = [q.options![0]]
    }
    expect(cleanAnswers(FINAL_QUESTIONS, full)).toEqual(full)
    expect(cleanAnswers(FINAL_QUESTIONS, { ...full, 'ease-week': 6 })).toBeNull()
  })
})

describe('who sends it', () => {
  const regions = REGIONS.map((r) => r.value)
  const input: FeedbackInput = { consent: true, deviceId: '0f8fad5b-d9cb-469f-a165-70867728950e', day: '2026-12-20', region: 'ee', ageGroup: '61-70', answers }

  it('needs consent, a known country and a known age group', () => {
    expect(isValidSender(input, regions)).toBe(true)
    expect(isValidSender({ ...input, consent: false }, regions)).toBe(false)
    expect(isValidSender({ ...input, region: 'xx' as never }, regions)).toBe(false)
    expect(isValidSender({ ...input, ageGroup: '120+' }, regions)).toBe(false)
    expect(isValidSender({ ...input, deviceId: 'me' }, regions)).toBe(false)
  })
})

describe('finalFormDue', () => {
  const round = { start: '2026-12-20', finalFrom: '2026-12-29' }
  const days = (n: number) => Array.from({ length: n }, (_, i) => `2026-12-${20 + i}`)

  it('is due after 7 different days in this round', () => {
    expect(finalFormDue(round, days(6), '2026-12-26')).toBe(false)
    expect(finalFormDue(round, days(7), '2026-12-26')).toBe(true)
    expect(finalFormDue(round, ['2026-12-04', ...days(6)], '2026-12-26')).toBe(false)
  })

  it('is due from the set date for anyone who played at least once', () => {
    expect(finalFormDue(round, days(2), '2026-12-29')).toBe(true)
    expect(finalFormDue(round, ['2026-12-04'], '2026-12-29')).toBe(false)
    expect(finalFormDue({ ...round, finalFrom: null }, days(2), '2027-01-05')).toBe(false)
    expect(finalFormDue(null, days(7), '2026-12-29')).toBe(false)
  })
})
