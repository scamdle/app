import type { GlobalConfig } from 'payload'

import { DEFAULT_AGE_GROUPS, DEFAULT_QUESTIONS } from '@/lib/feedback'

// Payload stores choice options as rows; the code works with plain strings.
const DEFAULT_QUESTION_ROWS = DEFAULT_QUESTIONS.map(({ options, ...question }) => ({
  ...question,
  options: (options ?? []).map((label) => ({ label })),
}))
import { GAME_MODES } from '@/lib/exercises/options'

export const GameSettings: GlobalConfig = {
  slug: 'game-settings',
  admin: { description: 'Switches that change the game for every player.' },
  access: {
    // Nothing here is secret: the mode and the feedback questions are shown to players anyway.
    read: () => true,
    update: ({ req: { user } }) => Boolean(user),
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Game',
          fields: [
            {
              name: 'mode',
              type: 'select',
              required: true,
              defaultValue: 'three-tasks',
              options: [...GAME_MODES],
              admin: {
                description:
                  '3 separate tasks: each daily set uses its 3 Exercises. 1 scenario in steps: each daily set uses its Scenario (what does it want, red flags, what next).',
              },
            },
            {
              name: 'showAllScenarios',
              type: 'checkbox',
              defaultValue: false,
              label: 'Testing: list every published scenario on the home screen',
              admin: {
                condition: (data) => data?.mode === 'scenario',
                description: 'So testers can play any scenario without changing the daily set. Turn it off before real players arrive.',
              },
            },
          ],
        },
        {
          label: 'Feedback form',
          description: 'Asked after the daily scenario (scenario mode only). Answers are anonymous and saved in Feedback.',
          fields: [
            { name: 'feedbackEnabled', type: 'checkbox', defaultValue: true, label: 'Show the feedback form' },
            {
              name: 'feedbackRequired',
              type: 'checkbox',
              defaultValue: true,
              label: 'Players must answer before going back home',
              admin: { description: 'On for user testing. Turn it off later and players get a Skip button.' },
            },
            {
              name: 'ageGroups',
              type: 'array',
              labels: { singular: 'Age group', plural: 'Age groups' },
              defaultValue: DEFAULT_AGE_GROUPS,
              admin: { description: 'Asked first. Changing a value later splits old and new answers apart, so prefer editing labels.' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'label', type: 'text', required: true },
                    { name: 'value', type: 'text', required: true, admin: { description: 'Saved with each answer, e.g. 65-74.' } },
                  ],
                },
              ],
            },
            {
              name: 'questions',
              type: 'array',
              labels: { singular: 'Question', plural: 'Questions' },
              defaultValue: DEFAULT_QUESTION_ROWS,
              admin: {
                description:
                  'One question per screen, after the age group. Scale: 1 to 5. Multiple choice: players pick one option. Open question: optional free text.',
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'key', type: 'text', required: true, admin: { description: 'Short id saved with answers, e.g. confidence. Keep it when rewording.' } },
                    {
                      name: 'type',
                      type: 'select',
                      required: true,
                      defaultValue: 'scale',
                      options: [
                        { label: 'Multiple choice', value: 'choice' },
                        { label: 'Scale 1–5', value: 'scale' },
                        { label: 'Open question (optional)', value: 'comment' },
                      ],
                    },
                  ],
                },
                { name: 'text', type: 'text', required: true },
                {
                  name: 'options',
                  type: 'array',
                  labels: { singular: 'Option', plural: 'Options' },
                  admin: { condition: (_, sibling) => sibling?.type === 'choice', description: 'Saved with each answer as written, so reword sparingly.' },
                  fields: [{ name: 'label', type: 'text', required: true }],
                },
                {
                  type: 'row',
                  admin: { condition: (_, sibling) => sibling?.type === 'scale' },
                  fields: [
                    { name: 'lowLabel', type: 'text', admin: { description: 'Shown under 1' } },
                    { name: 'highLabel', type: 'text', admin: { description: 'Shown under 5' } },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
}
