import type { CollectionConfig } from 'payload'

import { ISO_DAY } from '@/lib/dates'
import { DEFAULT_REGION, REGIONS } from '@/lib/regions'

export const DailySets: CollectionConfig = {
  slug: 'daily-sets',
  admin: {
    useAsTitle: 'date',
    defaultColumns: ['date', 'scenario', 'region', 'exercises'],
    components: { beforeListTable: ['/components/admin/CalendarLink#CalendarLink'] },
    description:
      'Choose what players get on a date: 3 Exercises for 3-task mode, a Scenario for scenario mode, or both so either mode works. If a date has no set, players get the most recent earlier one. The calendar view shows the month at a glance.',
  },
  access: {
    // Players get today's set through the home screen, so upcoming sets stay private.
    read: ({ req: { user } }) => Boolean(user),
  },
  indexes: [{ fields: ['date', 'region'], unique: true }],
  fields: [
    {
      name: 'date',
      type: 'text',
      required: true,
      admin: { components: { Field: '/components/admin/DayField#DayField', Cell: '/components/admin/DayCell#DayCell' } },
      validate: (value: unknown) => (ISO_DAY.test(String(value)) ? true : 'Pick a day.'),
    },
    { name: 'region', type: 'select', required: true, defaultValue: DEFAULT_REGION, options: [...REGIONS] },
    {
      name: 'exercises',
      type: 'relationship',
      relationTo: 'exercises',
      hasMany: true,
      filterOptions: { status: { equals: 'published' } },
      admin: { description: 'For 3-task mode: exactly 3.' },
      validate: (value: unknown) => {
        const count = Array.isArray(value) ? value.length : 0
        return count === 0 || count === 3 ? true : 'Choose exactly 3 exercises, or none.'
      },
    },
    {
      name: 'scenario',
      type: 'relationship',
      relationTo: 'scenarios',
      filterOptions: { status: { equals: 'published' } },
      admin: { description: 'For scenario mode.' },
      validate: (value: unknown, { siblingData }: { siblingData: Record<string, unknown> }) => {
        const exercises = Array.isArray(siblingData?.exercises) ? siblingData.exercises.length : 0
        return value || exercises > 0 ? true : 'Choose a scenario or 3 exercises.'
      },
    },
  ],
}
