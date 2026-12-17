import type { Metadata } from 'next'
import { Atkinson_Hyperlegible, Schibsted_Grotesk } from 'next/font/google'
import React from 'react'

import { I18nProvider } from '@/components/I18n'
import { MESSAGES } from '@/lib/i18n/messages'
import { getPrefs } from '@/lib/i18n/server'

import './globals.css'

// Atkinson Hyperlegible was designed for low-vision readers, which suits our players.
const body = Atkinson_Hyperlegible({ subsets: ['latin', 'latin-ext'], weight: ['400', '700'], variable: '--font-atkinson' })
const display = Schibsted_Grotesk({ subsets: ['latin', 'latin-ext'], variable: '--font-schibsted' })

export const metadata: Metadata = {
  title: 'Scamdle',
  description: 'A few minutes a day to practise spotting scams.',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { lang, region } = await getPrefs()
  return (
    <html lang={lang} className={`${body.variable} ${display.variable}`}>
      <body className="min-h-screen bg-navy text-paper antialiased">
        <I18nProvider t={MESSAGES[lang]} lang={lang} region={region}>
          {children}
        </I18nProvider>
      </body>
    </html>
  )
}
