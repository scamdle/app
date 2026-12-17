import config from '@payload-config'
import { getPayload } from 'payload'

import { ISO_DAY } from './dates'
import type { GameMode } from './exercises/options'
import type { TestRound } from './feedback/forms'

export type GameSettingsView = {
  mode: GameMode
  showAllScenarios: boolean
  // `required`: no skip button before the questions. Players can always say no on the privacy step.
  feedback: { required: boolean } | null
  // The running test round, or null when the final form is off.
  round: TestRound | null
}

const day = (value: string | null | undefined) => (value && ISO_DAY.test(value) ? value : null)

// Server only.
export async function getGameSettings(): Promise<GameSettingsView> {
  const payload = await getPayload({ config })
  const settings = await payload.findGlobal({ slug: 'game-settings', depth: 0 })
  const start = day(settings.roundStart)
  return {
    mode: settings.mode === 'scenario' ? 'scenario' : 'three-tasks',
    showAllScenarios: settings.showAllScenarios === true,
    feedback: settings.feedbackEnabled === false ? null : { required: settings.feedbackRequired !== false },
    round: start ? { start, finalFrom: day(settings.finalFrom) } : null,
  }
}
