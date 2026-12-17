import { describe, expect, it } from 'vitest'

import { SCENARIO_MEDIA, SCENARIO_WANTS } from '@/lib/exercises/options'
import { dailyQuestions, FINAL_QUESTIONS, type Question } from '@/lib/feedback/forms'
import { langFromHeader } from '@/lib/i18n/languages'

import { MESSAGES } from '.'

const flatten = (value: unknown, path = ''): [string, string][] =>
  typeof value === 'string' ? [[path, value]] : Object.entries(value as object).flatMap(([key, v]) => flatten(v, `${path}/${key}`))
const gaps = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(String).sort()

const english = new Map(flatten(MESSAGES.en))
const questions: Question[] = [...SCENARIO_MEDIA.flatMap(({ value }) => dailyQuestions(value)), ...FINAL_QUESTIONS]

describe.each(Object.entries(MESSAGES))('%s texts', (_, messages) => {
  const texts = new Map(flatten(messages))

  // TypeScript can't check the question and answer texts, because they are looked up by code.
  it('have exactly the same keys as English, none empty', () => {
    expect([...texts.keys()].sort()).toEqual([...english.keys()].sort())
    expect([...texts].filter(([, text]) => !text.trim())).toEqual([])
  })

  it('keep every {gap}', () => {
    for (const [key, text] of texts) expect([key, gaps(text)]).toEqual([key, gaps(english.get(key)!)])
  })

  it('cover every feedback question and answer', () => {
    for (const question of questions) {
      expect(messages.feedback.questions[question.text ?? question.key], question.key).toBeTruthy()
      const options = [...(question.options ?? []), ...Object.values(question.optionsBy?.options ?? {}).flat()]
      for (const option of options) expect(messages.feedback.options[question.key][option], `${question.key}/${option}`).toBeTruthy()
    }
    for (const want of SCENARIO_WANTS) expect(messages.scenario.wantOptions[want.value]).toBeTruthy()
  })
})

describe('langFromHeader', () => {
  it('takes the first language we have', () => {
    expect(langFromHeader('sv-SE,et;q=0.8,en;q=0.5')).toBe('et')
    expect(langFromHeader('nl-BE')).toBe('nl')
    expect(langFromHeader('sv')).toBe('en')
    expect(langFromHeader(null)).toBe('en')
  })
})
