import type { ScenarioMedium } from './options'
import { flagPart } from './segments'
import {
  choiceProblems,
  emailProblems,
  flagProblems,
  messageProblems,
  filled,
  problemList,
  rows,
  type ExerciseProblem,
  type Row,
} from './validate'

// Runs when a scenario is set to Published, so a broken one can never reach a player.
export function scenarioProblems(data: Row): ExerciseProblem[] {
  const list = problemList()
  const { problems, need, add } = list
  const group = (name: string) => (data[name] ?? {}) as Row
  const medium = data.medium as ScenarioMedium

  need('description', data.description, 'Describe the situation for the player.')

  if (medium === 'email') emailProblems(group('email'), list)
  if (medium === 'message') messageProblems(group('message'), list)
  if (medium === 'ad') {
    for (const [field, label] of [
      ['pageName', 'page name'],
      ['text', 'post text'],
      ['displayUrl', 'address'],
      ['buttonText', 'button text'],
    ]) {
      need(`ad.${field}`, group('ad')[field], `Add the ad's ${label}.`)
    }
  }
  if (medium === 'search') {
    for (const [field, label] of [
      ['query', 'search words'],
      ['title', 'title'],
      ['displayUrl', 'address'],
      ['snippet', 'snippet'],
    ]) {
      need(`search.${field}`, group('search')[field], `Add the result's ${label}.`)
    }
  }
  if (medium === 'ad' || medium === 'search') {
    need('landing.url', group('landing').url, 'Add the landing page address.')
    need('landing.headline', group('landing').headline, 'Add the landing page headline.')
  }

  const wants = Array.isArray(data.wants) ? data.wants : []
  if (wants.length === 0) add('wants', 'Pick what this scam wants Anna to do.')
  need('wantsExplanation', data.wantsExplanation, 'Explain what on the first screen shows it.')
  need('verdictReason', data.verdictReason, 'Explain why it is a scam.')
  flagProblems(data, list)
  // Reviews or a rating get their own step, so it needs a red flag to find. Only a site or
  // search words is an unfinished check: players don't see it, so it doesn't block saving.
  const reviewFlag = rows(data.flags).some((flag) => filled(flag.text) && flagPart(data, String(flag.text)) === 'check')
  const check = group('check')
  const hasReviews = filled(check.rating) || rows(check.reviews).some((review) => filled(review.text))
  if (hasReviews && !reviewFlag) {
    add('check.reviews', 'The reviews need their own red flag. Copy a suspicious phrase from them into Red flags, or empty the rating and reviews.')
  }

  need('nextPrompt', data.nextPrompt, 'Add the "what next" question.')
  choiceProblems('nextOptions', data.nextOptions, list)

  return problems
}
