'use server'

import { dailyQuestions, type FeedbackInput } from '@/lib/feedback/forms'
import { saveFeedback, type FeedbackResult } from '@/lib/feedback/save'
import { loadScenario } from '@/lib/exercises/load'
import { SCENARIO_WANTS } from '@/lib/exercises/options'
import { flagPart, knownFlags, partSegments, SCENARIO_PARTS, type ScenarioPart } from '@/lib/exercises/segments'
import { scenarioFlagSteps } from '@/lib/exercises/toPlayableScenario'
import type {
  ResultItem,
  ScenarioAnswers,
  ScenarioChoiceResponse,
  ScenarioGuessResponse,
  ScenarioStepResult,
  ScenarioSummary,
  StepName,
} from '@/lib/exercises/types'
import { choicePoints, flagPoints, scenarioPercent } from '@/lib/scoring/scenario'
import { isChecks, scoreTextFlags, type Guess } from '@/lib/scoring/textFlags'
import type { Scenario } from '@/payload-types'

// These run on the server and anyone can call them, so inputs are checked and answers only
// leave once the step they belong to is answered. Nothing is saved: the client resends its inputs.

const LIMIT = 500

const isTicks = (t: unknown): t is number[] => Array.isArray(t) && t.length <= LIMIT && t.every(Number.isInteger)

async function load(id: unknown): Promise<Scenario> {
  const scenario = await loadScenario(id)
  if (!scenario) throw new Error('Scenario not found')
  return scenario
}

const isPart = (p: unknown): p is ScenarioPart => SCENARIO_PARTS.includes(p as ScenarioPart)

// Red flags of one part: the message, ad or result itself, the page, or the reviews.
const partFlags = (s: Scenario, part: ScenarioPart) => (s.flags ?? []).filter((f) => flagPart(s, f.text) === part)

function flagStep(s: Scenario, part: ScenarioPart, checks: Guess[][], giveUp: boolean) {
  const flags = partFlags(s, part)
  const all = (s.flags ?? []).map((f) => f.text)
  const known = knownFlags(s, all, part)
  const score = scoreTextFlags({ segments: partSegments(s, part), flags: flags.map((f) => f.text), known, cutAround: all, checks, giveUp })
  const step: ScenarioStepResult = {
    points: flagPoints(score.found.length, flags.length, score.wrong.length, score.checks),
    items: [
      ...score.found.map((i): ResultItem => ({ kind: 'good', label: flags[i].text, reason: flags[i].reason })),
      ...score.missed.map((i): ResultItem => ({ kind: 'missed', label: flags[i].text, reason: flags[i].reason })),
      ...score.wrong.map((word): ResultItem => ({ kind: 'bad', label: word, reason: null })),
    ],
  }
  return { score, step, flags }
}

type Option = { text: string; isCorrect?: boolean | null; explanation?: string | null }

// Step 1's fixed answers. The scenario says which ones fit, with one explanation for those.
// The explanation is shown once, under the first right answer.
const wantOptions = (s: Scenario): Option[] => {
  const first = SCENARIO_WANTS.findIndex((want) => (s.wants ?? []).includes(want.value))
  return SCENARIO_WANTS.map((want, i) => ({
    text: want.label,
    isCorrect: (s.wants ?? []).includes(want.value),
    explanation: i === first ? (s.wantsExplanation ?? null) : null,
  }))
}

function choiceStep(options: Option[], ticked: number[]) {
  const correct = options.map((option) => option.isCorrect === true)
  const step: ScenarioStepResult = {
    points: choicePoints(correct, ticked),
    items: options.map((option, i): ResultItem => {
      const wasTicked = ticked.includes(i)
      const label = option.text
      const reason = option.explanation ?? null
      if (correct[i]) return wasTicked ? { kind: 'good', word: 'Right to tick', label, reason } : { kind: 'missed', word: 'Should be ticked', label, reason }
      return wasTicked ? { kind: 'bad', word: 'Should not be ticked', label, reason } : { kind: 'good', word: 'Right to skip', label, reason }
    }),
  }
  return { correct, step }
}

// Red flags, one part at a time.
export async function checkScenarioFlags(id: number, part: ScenarioPart, checks: Guess[][], giveUp = false): Promise<ScenarioGuessResponse> {
  if (!isPart(part) || !isChecks(checks)) throw new Error('Invalid picks')
  const s = await load(id)
  const { score, step, flags } = flagStep(s, part, checks, giveUp === true)
  if (flags.length === 0) throw new Error('This part has no red flags')
  return {
    found: score.found.length,
    total: flags.length,
    checks: score.checks,
    marks: score.marks,
    step: score.finished ? step : null,
  }
}

// Step 1 ("what does it want?") and the last step ("what next?").
export async function answerScenarioChoices(id: number, which: 'wants' | 'next', ticked: number[]): Promise<ScenarioChoiceResponse> {
  if ((which !== 'wants' && which !== 'next') || !isTicks(ticked)) throw new Error('Invalid answer')
  const s = await load(id)
  return choiceStep(which === 'wants' ? wantOptions(s) : (s.nextOptions ?? []), ticked)
}

// Replays every answer, so the score is the server's own. A future "you beat X% of
// players today" feature can save this number and trust it.
async function score(s: Scenario, answers: ScenarioAnswers): Promise<ScenarioSummary> {
  const first: StepName = s.medium === 'search' || s.medium === 'ad' ? s.medium : 'content'
  const steps: ScenarioSummary['steps'] = [
    ...(s.wants?.length ? [{ name: 'wants' as const, points: choiceStep(wantOptions(s), answers.wantsTicked).step.points }] : []),
    ...scenarioFlagSteps(s).map(({ part }) => ({
      name: part === 'content' ? first : part,
      points: flagStep(s, part, answers.checks[part], true).step.points,
    })),
    { name: 'next', points: choiceStep(s.nextOptions ?? [], answers.nextTicked).step.points },
  ]
  return {
    percent: scenarioPercent(steps.map((step) => step.points)),
    steps,
    verdictReason: s.verdictReason ?? null,
    explanation: s.explanation ?? null,
  }
}

const isAnswers = (a: unknown): a is ScenarioAnswers => {
  const x = a as ScenarioAnswers
  return (
    typeof x === 'object' &&
    x !== null &&
    isTicks(x.wantsTicked) &&
    typeof x.checks === 'object' &&
    x.checks !== null &&
    SCENARIO_PARTS.every((part) => isChecks(x.checks[part])) &&
    isTicks(x.nextTicked)
  )
}

export async function finishScenario(id: number, answers: ScenarioAnswers): Promise<ScenarioSummary> {
  if (!isAnswers(answers)) throw new Error('Invalid answers')
  return score(await load(id), answers)
}

// Daily questions after the scenario. One set per device per day; the score is recomputed here.
export async function submitDailyFeedback(scenarioId: number, input: FeedbackInput, answers: ScenarioAnswers): Promise<FeedbackResult> {
  if (!isAnswers(answers)) return 'failed'
  const s = await loadScenario(scenarioId)
  if (!s || s.status !== 'published') return 'failed'
  const { percent } = await score(s, answers)
  return saveFeedback('daily', dailyQuestions(s.medium), input, { scenario: s.id, percent })
}
