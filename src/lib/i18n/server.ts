import { cookies, headers } from 'next/headers'

import { isLang, isRegion, LANG_COOKIE, langFromHeader, REGION_COOKIE, type Lang } from './languages'
import { DEFAULT_REGION, type Region } from '@/lib/regions'

// Server only. `region` is null until the player has chosen a country.
export async function getPrefs(): Promise<{ lang: Lang; region: Region | null }> {
  const store = await cookies()
  const lang = store.get(LANG_COOKIE)?.value
  const region = store.get(REGION_COOKIE)?.value
  return {
    lang: isLang(lang) ? lang : langFromHeader((await headers()).get('accept-language')),
    region: isRegion(region) ? region : null,
  }
}

export const getRegion = async (): Promise<Region> => (await getPrefs()).region ?? DEFAULT_REGION
