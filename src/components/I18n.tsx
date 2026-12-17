'use client'

import { createContext, useContext, type ReactNode } from 'react'

import type { Lang } from '@/lib/i18n/languages'
import type { Messages } from '@/lib/i18n/messages/en'
import type { Region } from '@/lib/regions'

type I18n = { t: Messages; lang: Lang; region: Region | null }

const Context = createContext<I18n | null>(null)

// The layout picks the language on the server, so only that one's texts reach the browser.
export function I18nProvider({ children, ...value }: I18n & { children: ReactNode }) {
  return <Context value={value}>{children}</Context>
}

export function useI18n(): I18n {
  const value = useContext(Context)
  if (!value) throw new Error('useI18n needs an I18nProvider')
  return value
}
