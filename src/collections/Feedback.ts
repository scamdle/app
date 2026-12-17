import type { CollectionConfig } from 'payload'

import { FORMS } from '@/lib/feedback/forms'
import { LANGUAGES } from '@/lib/i18n/languages'
import { REGIONS } from '@/lib/regions'

// Answers to the daily questions and the final form. Only saveFeedback writes here (through
// the local API), so the public REST and GraphQL endpoints can't create or read.
export const Feedback: CollectionConfig = {
  slug: 'feedback',
  labels: { singular: 'Feedback', plural: 'Feedback' },
  admin: {
    useAsTitle: 'day',
    defaultColumns: ['day', 'form', 'region', 'ageGroup', 'percent', 'scenario', 'createdAt'],
    description: 'Answers from players who agreed to the privacy notice. No names, emails or IP addresses, but the device id links one person\'s answers, so treat this as personal data. Delete everything by 15 February 2027.',
  },
  access: {
    create: () => false,
    read: ({ req: { user } }) => Boolean(user),
    update: () => false,
    delete: ({ req: { user } }) => Boolean(user),
  },
  indexes: [{ fields: ['deviceId', 'day', 'form'], unique: true }],
  fields: [
    { name: 'form', type: 'select', required: true, defaultValue: 'daily', options: [...FORMS], index: true },
    { name: 'day', type: 'text', required: true, index: true },
    { name: 'region', type: 'select', options: [...REGIONS] },
    { name: 'language', type: 'select', options: LANGUAGES.map(({ code, name }) => ({ label: name, value: code })) },
    { name: 'scenario', type: 'relationship', relationTo: 'scenarios' },
    { name: 'percent', type: 'number', min: 0, max: 100, admin: { description: 'Score on the scenario, worked out by the server.' } },
    { name: 'ageGroup', type: 'text', required: true },
    { name: 'answers', type: 'json', required: true, admin: { description: 'Question → answer code (several for "tick all that fit"), 1 to 5 for scales, or the open answer. The codes are the same in every language.' } },
    { name: 'comment', type: 'textarea', admin: { description: 'The open answers together, in the language the player wrote them.' } },
    { name: 'privacyVersion', type: 'text', admin: { description: 'The version of the privacy notice the player agreed to.' } },
    {
      name: 'deviceId',
      type: 'text',
      required: true,
      admin: { description: 'A random id kept on the player’s device, so one person’s days can be linked without knowing who they are.' },
    },
  ],
}
