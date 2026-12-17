import type { GlobalConfig } from 'payload'

import { ISO_DAY } from '@/lib/dates'
import { GAME_MODES } from '@/lib/exercises/options'

// Optional, unlike the day of a daily set.
const optionalDay = (value: unknown) => (!value || ISO_DAY.test(String(value)) ? true : 'Pick a day, or leave it empty.')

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
          description:
            'Daily questions after each scenario, and a final form after the test week. The questions and their translations are in the code (src/lib/feedback and src/lib/i18n). Answers are saved in Feedback.',
          fields: [
            { name: 'feedbackEnabled', type: 'checkbox', defaultValue: true, label: 'Show the daily questions after the scenario' },
            {
              name: 'feedbackRequired',
              type: 'checkbox',
              defaultValue: true,
              label: 'Go straight to the questions after the scenario',
              admin: { description: 'On for user testing: no skip button on the score page. Players can still say no on the privacy step, which the law requires.' },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'roundStart',
                  type: 'text',
                  label: 'Test round starts on',
                  validate: optionalDay,
                  admin: {
                    components: { Field: '/components/admin/DayField#DayField' },
                    description: 'Only days from here on count towards the 7 days. Empty: no final form.',
                  },
                },
                {
                  name: 'finalFrom',
                  type: 'text',
                  label: 'Final form for everyone from',
                  validate: optionalDay,
                  admin: {
                    components: { Field: '/components/admin/DayField#DayField' },
                    description: 'Players get the final form after 7 played days. From this day, players who missed some days get it too.',
                  },
                },
              ],
            },
            // The questions of round 1. Not used any more, kept so the old answers can still be read.
            {
              name: 'ageGroups',
              type: 'array',
              labels: { singular: 'Age group', plural: 'Age groups' },
              admin: { hidden: true },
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
              admin: { hidden: true },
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
