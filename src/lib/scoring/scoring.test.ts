import { describe, expect, it } from 'vitest'

import { optionStars, verdictStars } from './choices'
import { piecesOf } from './pieces'
import { scoreTextFlags, textFlagStars } from './textFlags'
import { tokenize } from './tokenize'

const tappable = (text: string) => tokenize(text).filter((t) => t.index !== null).map((t) => t.text)

describe('tokenize', () => {
  it('splits text into sentences and keeps every character', () => {
    const text = 'Your parcel is held. Pay 1.99 € now!\nThanks'
    expect(tappable(text)).toEqual(['Your parcel is held.', 'Pay 1.99 € now!', 'Thanks'])
    expect(tokenize(text).map((t) => t.text).join('')).toBe(text)
  })

  it('keeps web and email addresses as their own piece, without trailing punctuation', () => {
    expect(tappable('Pay the fee today: http://parcel-fee.example/pay.')).toEqual([
      'Pay the fee today:',
      'http://parcel-fee.example/pay',
    ])
    expect(tappable('Write to security@lumobank-veilig.com or visit lumobank.com.secure-login.net/verify now')).toEqual([
      'Write to',
      'security@lumobank-veilig.com',
      'or visit',
      'lumobank.com.secure-login.net/verify',
      'now',
    ])
  })

  it('does not treat numbers, times or abbreviations as addresses', () => {
    expect(tappable('Boots 19,99 € or 1.99 €. Offer ends in 09:59')).toEqual(['Boots 19,99 € or 1.99 €.', 'Offer ends in 09:59'])
  })
})

describe('text flag stars', () => {
  it.each([
    [4, 4, 0, 1, 3],
    [4, 4, 0, 2, 2],
    [4, 4, 2, 1, 2],
    [2, 4, 0, 1, 1],
    [2, 4, 3, 3, 1],
    [0, 4, 3, 3, 0],
  ])('%i of %i flags with %i wrong in %i checks gives %i stars', (found, total, wrong, checks, stars) => {
    expect(textFlagStars(found, total, wrong, checks)).toBe(stars)
  })
})

describe('scoreTextFlags', () => {
  const segments = { body: 'Dear customer. Act within 24 hours at evil.example now. Thanks!' }
  const flags = ['within 24 hours', 'evil.example', 'Dear customer']
  const pieces = piecesOf('body', segments.body, flags).filter((p) => p.index !== null).map((p) => p.text)
  const at = (text: string) => ({ segment: 'body', token: pieces.indexOf(text) })

  it('splits the sample as expected', () => {
    expect(pieces).toEqual(['Dear customer.', 'Act', 'within 24 hours', 'at', 'evil.example', 'now.', 'Thanks!'])
  })

  it('finds a flag by tapping exactly that phrase', () => {
    const score = scoreTextFlags({ segments, flags, checks: [[at('within 24 hours')]] })
    expect(score.found).toEqual([0])
    expect(score.finished).toBe(false)
    expect(score.marks).toEqual([{ ...at('within 24 hours'), state: 'found' }])
  })

  it('finds both flags when they overlap', () => {
    const shared = { body: 'Pay within 24 hours or lose access.' }
    const score = scoreTextFlags({ segments: shared, flags: ['Pay within 24 hours', 'within 24 hours'], checks: [[{ segment: 'body', token: 1 }]] })
    expect(score).toMatchObject({ found: [0, 1], finished: true, stars: 3 })
    expect(score.marks).toHaveLength(2)
  })

  it('does not count the words around a flag as the flag', () => {
    expect(scoreTextFlags({ segments, flags, checks: [[at('Act')]] })).toMatchObject({ found: [], wrong: ['Act'] })
  })

  it('does not reveal missed flags until finished', () => {
    const score = scoreTextFlags({ segments, flags, checks: [[at('Dear customer.')]] })
    expect(score.marks.some((m) => m.state === 'missed')).toBe(false)
  })

  it('finishes with 3 stars when every flag is found with no mistakes', () => {
    const guesses = [at('Dear customer.'), at('within 24 hours'), at('evil.example')]
    expect(scoreTextFlags({ segments, flags, checks: [guesses] })).toMatchObject({ finished: true, stars: 3 })
  })

  it('does not charge for tapping the same wrong sentence twice', () => {
    const score = scoreTextFlags({ segments, flags, checks: [[at('Thanks!'), at('Thanks!')]] })
    expect(score.wrong).toEqual(['Thanks!'])
  })

  it('keeps going after wrong picks, and marks them', () => {
    const score = scoreTextFlags({ segments, flags, checks: [[at('Thanks!'), at('now.'), at('evil.example')]] })
    expect(score).toMatchObject({ finished: false, checks: 1, found: [1], wrong: ['Thanks!', 'now.'] })
    expect(score.marks.some((m) => m.state === 'missed')).toBe(false)
  })

  it('ends after three checks, ignores later ones and shows what was missed', () => {
    const checks = [[at('Thanks!')], [at('now.')], [at('evil.example')], [at('Dear customer.')]]
    const score = scoreTextFlags({ segments, flags, checks })
    expect(score).toMatchObject({ finished: true, checks: 3, stars: 1, found: [1] })
    expect(score.marks.filter((m) => m.state === 'missed')).toHaveLength(2)
  })

  it('counts a button as found when its address is the red flag', () => {
    const email = { 'email.button.0': 'Verify now', 'email.url.0': 'http://evil.example' }
    const score = scoreTextFlags({ segments: email, flags: ['evil.example'], checks: [[{ segment: 'email.button.0', token: 0 }]] })
    expect(score).toMatchObject({ found: [0], wrong: [], finished: true })
  })

  it('does not charge for a check with nothing picked', () => {
    expect(scoreTextFlags({ segments, flags, checks: [[], [at('evil.example')]] }).checks).toBe(1)
  })

  it('gives 2 stars when finding every flag took more than one check', () => {
    const checks = [[at('Dear customer.')], [at('within 24 hours'), at('evil.example')]]
    expect(scoreTextFlags({ segments, flags, checks })).toMatchObject({ finished: true, checks: 2, stars: 2 })
  })

  it('finishes early when the player gives up', () => {
    const score = scoreTextFlags({ segments, flags, checks: [[at('evil.example')]], giveUp: true })
    expect(score).toMatchObject({ finished: true, stars: 1, missed: [0, 2] })
  })

  it('ignores piece numbers that do not exist', () => {
    const score = scoreTextFlags({ segments, flags, checks: [[{ segment: 'nope', token: 0 }, { segment: 'body', token: 99 }]] })
    expect(score.wrong).toEqual([])
  })
})

describe('option stars', () => {
  const correct = [true, true, false, false]
  it.each([
    [[0, 1], 3],
    [[0], 2],
    [[0, 1, 2], 2],
    [[0, 2], 1],
    [[0, 2, 3], 1],
    [[2, 3], 0],
    [[], 0],
  ])('ticking %j gives %i stars', (ticked, stars) => {
    expect(optionStars(correct, ticked)).toBe(stars)
  })

  it('gives 0 when the only correct option is left unticked', () => {
    expect(optionStars([true, false], [])).toBe(0)
  })

  it('ignores option numbers that do not exist', () => {
    expect(optionStars([true, false], [0, 7])).toBe(3)
  })
})

describe('verdict stars', () => {
  it('is all or nothing', () => {
    expect(verdictStars(true)).toBe(3)
    expect(verdictStars(false)).toBe(0)
  })
})

describe('flags found in an earlier step', () => {
  const segments = { 'landing.url': 'https://shoes-sale.shop/pay', 'landing.body': 'Pay by bank transfer only.' }
  const base = { segments, flags: ['bank transfer only'], known: ['shoes-sale.shop'] }

  it('are marked as known and never count as a wrong tap', () => {
    const score = scoreTextFlags({ ...base, checks: [[{ segment: 'landing.url', token: 0 }]] })
    expect(score.wrong).toEqual([])
    expect(score.marks).toContainEqual({ segment: 'landing.url', token: 0, state: 'known' })
  })

  it('still have to be found when the same piece holds a flag of this step', () => {
    const score = scoreTextFlags({ ...base, flags: ['shoes-sale.shop/pay'], checks: [] })
    expect(score.marks.some((m) => m.state === 'known')).toBe(false)
  })
})

