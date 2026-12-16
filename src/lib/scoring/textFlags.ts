import { linksOfUrl } from '@/lib/exercises/emailBody'

import { allPieces } from './pieces'
import type { Stars } from './types'

export type Guess = { segment: string; token: number }

// The player picks pieces freely, then presses Check answers. This many times at most.
export const MAX_CHECKS = 3

// Server Actions can be called by anyone, so what comes in is checked first.
const LIMIT = 500
const isGuess = (g: unknown): g is Guess =>
  typeof g === 'object' && g !== null && typeof (g as Guess).segment === 'string' && Number.isInteger((g as Guess).token)
export const isChecks = (value: unknown): value is Guess[][] =>
  Array.isArray(value) &&
  value.length <= MAX_CHECKS &&
  value.every((picked) => Array.isArray(picked) && picked.length <= LIMIT && picked.every(isGuess))

// `known`: a flag already found in an earlier step of the same scenario, shown but not counted.
export type TokenMark = Guess & { state: 'found' | 'wrong' | 'missed' | 'known' }

export type TextFlagsScore = {
  found: number[]
  missed: number[]
  wrong: string[]
  marks: TokenMark[]
  checks: number
  finished: boolean
  stars: Stars
}

export function textFlagStars(found: number, total: number, wrong: number, checks: number): Stars {
  if (found === 0) return 0
  if (found < total) return 1
  return wrong === 0 && checks <= 1 ? 3 : 2
}

// Replays every check so the server needs no session: the client just resends them all.
// Each check is the list of pieces the player had picked when they pressed the button.
export function scoreTextFlags(args: {
  segments: Record<string, string>
  flags: string[]
  known?: string[]
  // Every flag of the exercise, also those of other steps: the text is cut around all of them.
  cutAround?: string[]
  checks: Guess[][]
  giveUp?: boolean
}): TextFlagsScore {
  const { segments, flags, known = [], cutAround = [...flags, ...known], checks, giveUp = false } = args
  const tokens = Object.fromEntries(
    Object.entries(allPieces(segments, cutAround)).map(([id, pieces]) => [id, pieces.filter((t) => t.index !== null)]),
  )

  const tokensOf = (flag: string) => {
    const hits: Guess[] = []
    if (!flag) return hits
    for (const [segment, text] of Object.entries(segments)) {
      let at = text.indexOf(flag)
      while (at !== -1) {
        const end = at + flag.length
        for (const token of tokens[segment]) {
          if (token.start < end && token.end > at) hits.push({ segment, token: token.index! })
        }
        at = text.indexOf(flag, at + 1)
      }
      // A red flag in a link's address can also be found by picking the button or link itself.
      if (text.includes(flag)) {
        for (const link of linksOfUrl(segment)) tokens[link]?.forEach((token) => hits.push({ segment: link, token: token.index! }))
      }
    }
    return hits
  }
  const flagTokens = flags.map(tokensOf)
  const knownTokens = known.flatMap(tokensOf)

  const same = (a: Guess, b: Guess) => a.segment === b.segment && a.token === b.token
  const found = new Set<number>()
  const wrong: Guess[] = []
  const seen: Guess[] = []
  let used = 0
  const isDone = () => found.size === flags.length || used >= MAX_CHECKS

  for (const picked of checks) {
    if (isDone()) break
    // A check with nothing picked isn't charged.
    if (picked.length === 0) continue
    used++
    for (const guess of picked) {
      const token = tokens[guess.segment]?.[guess.token]
      if (!token || seen.some((g) => same(g, guess))) continue
      seen.push(guess)
      // One pick can find several flags when they share a sentence.
      const hit = flagTokens.flatMap((hits, i) => (hits.some((h) => same(h, guess)) ? [i] : []))
      // Something already found in an earlier step is neither right nor wrong.
      if (hit.length === 0 && knownTokens.some((h) => same(h, guess))) continue
      if (hit.length === 0) wrong.push(guess)
      else hit.forEach((i) => found.add(i))
    }
  }

  const finished = giveUp || isDone()
  const missed = flags.map((_, i) => i).filter((i) => !found.has(i))
  // Each piece gets one mark. A piece holding a found and a missed flag shows as found.
  const marks: TokenMark[] = []
  const mark = (h: Guess, state: TokenMark['state']) => {
    if (!marks.some((m) => same(m, h))) marks.push({ ...h, state })
  }
  for (const i of found) flagTokens[i].forEach((h) => mark(h, 'found'))
  wrong.forEach((g) => mark(g, 'wrong'))
  if (finished) missed.forEach((i) => flagTokens[i].forEach((h) => mark(h, 'missed')))
  // Last, so a piece that also holds one of this step's flags still has to be found.
  const open = flagTokens.flat().filter((h) => !marks.some((m) => same(m, h)))
  knownTokens.filter((h) => !open.some((o) => same(o, h))).forEach((h) => mark(h, 'known'))

  return {
    found: [...found],
    missed,
    wrong: wrong.map((g) => tokens[g.segment][g.token].text),
    marks,
    checks: used,
    finished,
    stars: textFlagStars(found.size, flags.length, wrong.length, used),
  }
}
