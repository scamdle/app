import { REGIONS, type Region } from '@/lib/regions'

// Names in their own language, so everyone can find theirs.
export const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'et', name: 'Eesti' },
  { code: 'nl', name: 'Nederlands' },
  { code: 'de', name: 'Deutsch' },
  { code: 'pt', name: 'Português' },
  { code: 'fr', name: 'Français' },
] as const

export type Lang = (typeof LANGUAGES)[number]['code']
export const DEFAULT_LANG: Lang = 'en'

// 'all' is everyone who lives somewhere else. Its name is translated (prefs.other).
export const COUNTRIES: { region: Exclude<Region, 'all'>; name: string }[] = [
  { region: 'ee', name: 'Eesti' },
  { region: 'nl', name: 'Nederland' },
  { region: 'de', name: 'Deutschland' },
  { region: 'pt', name: 'Portugal' },
  { region: 'be', name: 'België (Nederlands)' },
  { region: 'be-fr', name: 'Belgique (français)' },
]

// The language a country starts with. Players can change it.
export const LANG_OF_REGION: Record<Region, Lang> = { all: 'en', ee: 'et', nl: 'nl', de: 'de', pt: 'pt', be: 'nl', 'be-fr': 'fr' }

// Chosen by the player and needed to show the right page, so cookies rather than localStorage:
// the server reads them too.
export const REGION_COOKIE = 'scamdle-region'
export const LANG_COOKIE = 'scamdle-lang'

export const isLang = (value: unknown): value is Lang => LANGUAGES.some((lang) => lang.code === value)
export const isRegion = (value: unknown): value is Region => REGIONS.some((region) => region.value === value)

// Before anything is chosen: the first language the browser asks for that we have.
export function langFromHeader(header: string | null): Lang {
  for (const part of (header ?? '').split(',')) {
    const code = part.trim().slice(0, 2).toLowerCase()
    if (isLang(code)) return code
  }
  return DEFAULT_LANG
}
