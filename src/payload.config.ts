import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { vercelBlobStorage } from '@payloadcms/storage-vercel-blob'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Exercises } from './collections/Exercises'
import { DailySets } from './collections/DailySets'
import { Scenarios } from './collections/Scenarios'
import { Feedback } from './collections/Feedback'
import { GameSettings } from './globals/GameSettings'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    components: {
      afterNavLinks: ['/components/admin/CalendarLink#CalendarNavLink'],
      views: {
        dailyCalendar: { Component: '/components/admin/DailyCalendar#DailyCalendar', path: '/daily-calendar' },
      },
    },
  },
  collections: [Users, Media, Exercises, Scenarios, DailySets, Feedback],
  globals: [GameSettings],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    // Never change the schema automatically: everyone shares one database, so every
    // schema change goes through a migration (npm run payload migrate:create).
    push: false,
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
  }),
  sharp,
  plugins: [
    // Vercel's disk doesn't keep files. Without a token (local dev) uploads go to the /media folder.
    vercelBlobStorage({
      enabled: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
      collections: { media: true },
      token: process.env.BLOB_READ_WRITE_TOKEN,
    }),
  ],
})
