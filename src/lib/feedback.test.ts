import { describe, expect, it } from 'vitest'

import { DEFAULT_AGE_GROUPS, DEFAULT_QUESTIONS, feedbackProblem, type FeedbackInput, type FeedbackQuestion } from './feedback'

const scale: FeedbackQuestion = { key: 'confidence', text: 'How confident are you?', type: 'scale' }
const questions = [scale, ...DEFAULT_QUESTIONS]
const form = { required: true, ageGroups: DEFAULT_AGE_GROUPS, questions }
const answers: Record<string, number | string> = {}
for (const q of questions) {
  if (q.type === 'scale') answers[q.key] = 3
  if (q.type === 'choice') answers[q.key] = q.options![0]
}
const valid: FeedbackInput = {
  deviceId: '0f8fad5b-d9cb-469f-a165-70867728950e',
  day: '2026-11-21',
  scenarioId: 3,
  ageGroup: '61-70',
  answers,
}

describe('feedbackProblem', () => {
  it('accepts a complete answer set, with or without comments', () => {
    expect(feedbackProblem(valid, form)).toBeNull()
    expect(feedbackProblem({ ...valid, answers: { ...answers, other: 'Nice game' } }, form)).toBeNull()
  })

  it('rejects out-of-range, unknown and missing answers', () => {
    expect(feedbackProblem({ ...valid, answers: { ...answers, confidence: 9 } }, form)).toMatch(/confidence/)
    expect(feedbackProblem({ ...valid, answers: { ...answers, hacked: 1 } }, form)).toMatch(/Unknown question/)
    const { confidence: _, ...missing } = answers
    expect(feedbackProblem({ ...valid, answers: missing }, form)).toMatch(/confidence/)
  })

  it('only accepts a choice that is one of its options', () => {
    expect(feedbackProblem({ ...valid, answers: { ...answers, difficulty: 'Medium' } }, form)).toMatch(/difficulty/)
    const { difficulty: _, ...missing } = answers
    expect(feedbackProblem({ ...valid, answers: missing }, form)).toMatch(/difficulty/)
  })

  it('rejects an unknown age group, a bad device id and a long comment', () => {
    expect(feedbackProblem({ ...valid, ageGroup: '120+' }, form)).toMatch(/age group/)
    expect(feedbackProblem({ ...valid, deviceId: 'me' }, form)).toMatch(/device/)
    expect(feedbackProblem({ ...valid, answers: { ...answers, other: 'x'.repeat(1001) } }, form)).toMatch(/too long/)
  })
})
