// The starter feedback form. Editors can change all of this in Game settings; these
// values are the defaults there and the fallback when the lists are left empty.
export type FeedbackQuestion = {
  key: string
  text: string
  // scale: 1 to 5. choice: pick one of `options`. comment: optional free text.
  type: 'scale' | 'choice' | 'comment'
  lowLabel?: string | null
  highLabel?: string | null
  options?: string[] | null
}
export type AgeGroup = { label: string; value: string }

export const DEFAULT_AGE_GROUPS: AgeGroup[] = [
  { label: '18–30', value: '18-30' },
  { label: '31–50', value: '31-50' },
  { label: '51–60', value: '51-60' },
  { label: '61–70', value: '61-70' },
  { label: '70+', value: '70-plus' },
]

const choice = (key: string, text: string, options: string[]): FeedbackQuestion => ({ key, text, type: 'choice', options })
const comment = (key: string, text: string): FeedbackQuestion => ({ key, text, type: 'comment' })

// The team's question list ("Feedback Question – End of scenarios"). Age is asked first, separately.
export const DEFAULT_QUESTIONS: FeedbackQuestion[] = [
  comment('navigation', 'Was it easy to move through the exercises? If not, where did you get stuck?'),
  choice('wrong-tap', 'Did you accidentally tap a wrong button at any point today?', ['Yes, once or twice', 'Yes, several times', 'No']),
  choice('reading', 'Was the text in the exercise hard to read?', [
    'No, it was easy to read',
    'The letters were too small',
    'Too much text on one screen',
    'The colours made it hard to read',
  ]),
  choice('scrolling', 'If you had to scroll to see the whole exercise, did that bother you?', [
    'I didn’t need to scroll',
    'I scrolled and it was fine',
    'Yes, scrolling made me lose track of the question',
  ]),
  choice('help', 'Did you need someone’s help to finish today’s exercise?', [
    'No, I did it myself',
    'Yes, with how to use the app',
    'Yes, with understanding the scam',
  ]),
  choice('difficulty', 'How easy was today’s scenario?', [
    'Too easy (I spotted it immediately)',
    'Just right (I had to think a little)',
    'Too hard (it tricked me)',
  ]),
  choice('seen-before', 'Is this a scam you see in real life?', ['Yes, I get these regularly', 'I’ve seen it once or twice', 'Never seen this before']),
  choice('realism', 'Did anything feel unrealistic in the exercise?', [
    'No, it looked like a real message',
    'The wording sounded fake',
    'The design didn’t look like a real email or text',
  ]),
  choice('tactic', 'Which trick is hardest for you to ignore?', [
    'Urgency (“within 24 hours”)',
    'Authority (“from your bank or the government”)',
    'Fear (“your account will be locked”)',
    'Reward (“you won a prize”)',
  ]),
  choice('instructions', 'Were the instructions clear?', [
    'Yes, completely clear',
    'Mostly clear, I had to read them twice',
    'No, I wasn’t sure what to do',
  ]),
  choice('explanation', 'When you read the explanation at the end, what did you think?', [
    'That makes sense',
    'I still don’t get why it’s a scam',
    'I already knew this',
  ]),
  choice('verify', 'A message gives you a link or phone number. How would you check if it’s real?', [
    'Tap the link or call the number to ask them',
    'Look up the company’s official number or website myself',
    'Reply to the message to check',
    'Ignore or delete it straight away',
  ]),
  comment('confusing', 'Did anything in the exercise confuse you? If so, what?'),
  comment('other', 'Any other comments?'),
]

export const SCALE = [1, 2, 3, 4, 5] as const
export const COMMENT_MAX = 1000

export type FeedbackForm = { required: boolean; ageGroups: AgeGroup[]; questions: FeedbackQuestion[] }

export type FeedbackAnswer = number | string

export type FeedbackInput = {
  deviceId: string
  day: string
  scenarioId: number
  ageGroup: string
  // Question key → 1–5 for scales, the option text for choices, free text for comments.
  answers: Record<string, FeedbackAnswer>
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Checks a submission against the current form. Returns an error message, or null if it's fine.
export function feedbackProblem(input: FeedbackInput, form: FeedbackForm): string | null {
  if (!input || typeof input !== 'object') return 'Invalid feedback'
  if (typeof input.deviceId !== 'string' || !UUID.test(input.deviceId)) return 'Invalid device'
  if (typeof input.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(input.day)) return 'Invalid day'
  if (!Number.isSafeInteger(input.scenarioId) || input.scenarioId <= 0) return 'Invalid scenario'
  if (!form.ageGroups.some((group) => group.value === input.ageGroup)) return 'Choose an age group'
  const answers = input.answers
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) return 'Invalid answers'
  for (const key of Object.keys(answers)) {
    if (!form.questions.some((q) => q.key === key)) return `Unknown question: ${key}`
  }
  for (const question of form.questions) {
    const answer = answers[question.key]
    if (question.type === 'scale' && !SCALE.includes(answer as (typeof SCALE)[number])) return `Answer every question (${question.key})`
    if (question.type === 'choice' && !(question.options ?? []).includes(answer as string)) return `Answer every question (${question.key})`
    // Comments are optional.
    if (question.type === 'comment' && answer !== undefined && (typeof answer !== 'string' || answer.length > COMMENT_MAX)) {
      return 'Comment is too long'
    }
  }
  return null
}
