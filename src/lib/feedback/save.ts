import config from '@payload-config'
import { getPayload, type Where } from 'payload'

import { getPrefs } from '@/lib/i18n/server'
import { MESSAGES } from '@/lib/i18n/messages'
import { REGIONS } from '@/lib/regions'
import { getGameSettings } from '@/lib/settings'

import { cleanAnswers, isValidSender, PRIVACY_VERSION, type FeedbackInput, type Question } from './forms'

export type FeedbackResult = 'ok' | 'already' | 'failed'

// Server only. Both forms are saved here, so the checks (permission first) can't differ.
export async function saveFeedback(
  form: 'daily' | 'final',
  questions: Question[],
  input: FeedbackInput,
  extra: { scenario?: number; percent?: number } = {},
): Promise<FeedbackResult> {
  const { feedback, round } = await getGameSettings()
  if (form === 'daily' ? !feedback : !round) return 'failed'
  if (!isValidSender(input, REGIONS.map((region) => region.value))) return 'failed'
  const answers = cleanAnswers(questions, input.answers)
  if (!answers) return 'failed'

  const payload = await getPayload({ config })
  const sameDevice: Where = { deviceId: { equals: input.deviceId }, form: { equals: form } }
  // The daily questions once a day, the final form once a round.
  const when: Where = form === 'daily' ? { day: { equals: input.day } } : { day: { greater_than_equal: round!.start } }
  const { totalDocs } = await payload.count({ collection: 'feedback', where: { and: [sameDevice, when] } })
  if (totalDocs > 0) return 'already'

  // Open answers are also copied into one field, so they're easy to read in the admin.
  const comments = questions
    .filter((q) => q.type === 'comment' && answers[q.key])
    .map((q) => `${MESSAGES.en.feedback.questions[q.key]}\n${answers[q.key]}`)
  try {
    await payload.create({
      collection: 'feedback',
      data: {
        form,
        day: input.day,
        region: input.region,
        language: (await getPrefs()).lang,
        ageGroup: input.ageGroup,
        answers,
        comment: comments.join('\n\n') || null,
        deviceId: input.deviceId,
        privacyVersion: PRIVACY_VERSION,
        ...extra,
      },
    })
    return 'ok'
  } catch (error) {
    // Two taps at once: the unique index lets only one through. Anything else is a real error.
    const { totalDocs: saved } = await payload.count({ collection: 'feedback', where: { and: [sameDevice, when] } })
    if (saved > 0) return 'already'
    payload.logger.error({ err: error, msg: 'Could not save feedback' })
    return 'failed'
  }
}
