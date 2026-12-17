import type { Lang } from '../languages'
import { de } from './de'
import { en, type Messages } from './en'
import { et } from './et'
import { fr } from './fr'
import { nl } from './nl'
import { pt } from './pt'

// Import this on the server only, so the browser doesn't download all six languages.
export const MESSAGES: Record<Lang, Messages> = { en, et, nl, de, pt, fr }
