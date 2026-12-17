'use client'

import { useRouter } from 'next/navigation'
import { useId, useState } from 'react'

import { useI18n } from '@/components/I18n'
import { Button } from '@/components/level/Button'
import { COUNTRIES, LANG_COOKIE, LANG_OF_REGION, LANGUAGES, REGION_COOKIE, type Lang } from '@/lib/i18n/languages'
import type { Region } from '@/lib/regions'

const YEAR = 60 * 60 * 24 * 365
const setCookie = (name: string, value: string) => {
  document.cookie = `${name}=${value}; path=/; max-age=${YEAR}; samesite=lax`
}

// Country decides the exercises, language decides the words. Choosing a country also picks
// its language, which can then be changed.
export function PrefsForm({ onSaved }: { onSaved: () => void }) {
  const { t, lang, region } = useI18n()
  const router = useRouter()
  const languageId = useId()
  const [country, setCountry] = useState<Region | null>(region)
  const [language, setLanguage] = useState<Lang>(lang)

  const pick = (value: Region) => {
    setCountry(value)
    setLanguage(LANG_OF_REGION[value])
  }

  const save = () => {
    if (!country) return
    setCookie(REGION_COOKIE, country)
    setCookie(LANG_COOKIE, language)
    // The server picks the texts, so ask it for the page again.
    router.refresh()
    onSaved()
  }

  return (
    <>
      <fieldset>
        <legend className="font-display text-3xl font-extrabold">{t.prefs.country}</legend>
        <p className="mt-2">{t.prefs.countryHint}</p>
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3">
          {[...COUNTRIES, { region: 'all' as const, name: t.prefs.other }].map((option) => (
            <label
              key={option.region}
              className={`flex min-h-14 cursor-pointer items-center rounded-xl border-4 px-4 py-2 font-bold has-focus-visible:outline-3 has-focus-visible:outline-navy ${
                country === option.region ? 'border-navy bg-sun' : 'border-mist hover:border-navy'
              }`}
            >
              <input type="radio" name="country" value={option.region} checked={country === option.region} onChange={() => pick(option.region)} className="sr-only" />
              {option.name}
            </label>
          ))}
        </div>
      </fieldset>
      <label htmlFor={languageId} className="mt-5 block font-bold">
        {t.prefs.language}
      </label>
      <select
        id={languageId}
        value={language}
        onChange={(event) => setLanguage(event.target.value as Lang)}
        className="mt-2 min-h-14 w-full rounded-xl border-4 border-mist bg-paper px-4 text-xl focus:border-navy"
      >
        {LANGUAGES.map(({ code, name }) => (
          <option key={code} value={code}>
            {name}
          </option>
        ))}
      </select>
      <Button className="mt-6 w-full" disabled={!country} onClick={save}>
        {t.prefs.save}
      </Button>
    </>
  )
}
