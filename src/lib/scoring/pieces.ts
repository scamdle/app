import { tokenize, type Token } from './tokenize'

// What the player can tap: sentences cut into short phrases, with every red flag as its own
// piece. "Your account will be closed | within 24 hours | unless you confirm your details."
// Harmless sentences are cut too, otherwise a cut sentence would give its flag away.

const MAX_WORDS = 5
// Cutting before these reads naturally. Other languages fall back on commas and length.
const JOINERS = new Set(
  'and or but if unless until because so that which who when while before after to for from with without by on in at into as'.split(' '),
)

type Span = { start: number; end: number }

const HAS_TEXT = /[\p{L}\p{N}]/u

// Words with their punctuation. A lone sign stays with the word before it: "280 €".
function wordsIn(text: string, { start, end }: Span): Span[] {
  const words: Span[] = []
  for (const match of text.slice(start, end).matchAll(/\S+/g)) {
    const word = { start: start + match.index, end: start + match.index + match[0].length }
    if (!HAS_TEXT.test(match[0]) && words.length > 0) words[words.length - 1].end = word.end
    else words.push(word)
  }
  return words
}

function phrases(text: string, words: Span[]): Span[] {
  if (words.length === 0) return []
  const groups: Span[][] = []
  let group: Span[] = []
  words.forEach((word, i) => {
    const left = words.length - i
    const afterComma = group.length >= 2 && /[,;:–—]$/.test(text.slice(word.start - 2, word.start).trim())
    const beforeJoiner = group.length >= 3 && left >= 2 && JOINERS.has(text.slice(word.start, word.end).toLowerCase())
    if (words.length > MAX_WORDS && (afterComma || beforeJoiner)) {
      groups.push(group)
      group = []
    }
    group.push(word)
  })
  groups.push(group)
  // Whatever is still long is cut into even parts.
  return groups.flatMap((g) => {
    const size = Math.ceil(g.length / Math.ceil(g.length / MAX_WORDS))
    const parts: Span[] = []
    for (let i = 0; i < g.length; i += size) {
      parts.push({ start: g[i].start, end: g[Math.min(i + size, g.length) - 1].end })
    }
    return parts
  })
}

function flagSpans(text: string, flags: string[]): Span[] {
  return flags.filter(Boolean).flatMap((flag) => {
    const spans: Span[] = []
    for (let at = text.indexOf(flag); at !== -1; at = text.indexOf(flag, at + 1)) spans.push({ start: at, end: at + flag.length })
    return spans
  })
}

// Buttons are tapped as a whole, like real ones. So are links inside a sentence.
export const isButton = (segment: string) => segment.endsWith('.buttonText') || segment.startsWith('email.button.')
const isWhole = (segment: string) => isButton(segment) || segment.startsWith('email.link.')

export function piecesOf(segment: string, text: string, flags: string[]): Token[] {
  if (isWhole(segment)) return [{ text, start: 0, end: text.length, index: 0 }]
  const spans = flagSpans(text, flags)
  const pieces = tokenize(text).flatMap((token): Span[] => {
    if (token.index === null) return []
    const words = wordsIn(text, token)
    // Addresses are one word already, so they always stay whole.
    const flagsOf = (word: Span) => spans.flatMap((s, i) => (s.start < word.end && s.end > word.start ? [i] : [])).join()
    // Neighbouring words that belong to the same flags (or to none) stay together.
    const runs: Span[][] = []
    words.forEach((word, i) => {
      if (i > 0 && flagsOf(word) === flagsOf(words[i - 1])) runs[runs.length - 1].push(word)
      else runs.push([word])
    })
    return runs.flatMap((run) => phrases(text, run))
  })

  const tokens: Token[] = []
  let at = 0
  let index = 0
  for (const piece of pieces) {
    const slice = text.slice(piece.start, piece.end)
    if (!HAS_TEXT.test(slice)) continue
    if (piece.start > at) tokens.push({ text: text.slice(at, piece.start), start: at, end: piece.start, index: null })
    tokens.push({ text: slice, start: piece.start, end: piece.end, index: index++ })
    at = piece.end
  }
  if (at < text.length) tokens.push({ text: text.slice(at), start: at, end: text.length, index: null })
  return tokens
}

// Built on the server, which knows the flags, and sent to the browser without saying which
// pieces they are. Scoring uses the same list, so piece numbers always match.
export type Pieces = Record<string, Token[]>

export const allPieces = (segments: Record<string, string>, flags: string[]): Pieces =>
  Object.fromEntries(Object.entries(segments).map(([id, text]) => [id, piecesOf(id, text, flags)]))
