import { describe, expect, it } from 'vitest'

import { emailParts, hasBrokenLink } from './emailBody'
import { textSegments } from './segments'

describe('emailParts', () => {
  it('leaves a body without links as one piece', () => {
    expect(emailParts('Dear customer,\n\nPay now (today).')).toEqual([{ kind: 'text', text: 'Dear customer,\n\nPay now (today).' }])
  })

  it('draws a link on its own line as a button', () => {
    expect(emailParts('Hi\n\n[Verify now](http://bad.example/a)\n\nBye')).toEqual([
      { kind: 'text', text: 'Hi\n\n' },
      { kind: 'button', text: 'Verify now', url: 'http://bad.example/a' },
      { kind: 'text', text: '\n\nBye' },
    ])
    expect(emailParts('[Verify]()')).toEqual([{ kind: 'button', text: 'Verify', url: '' }])
  })

  it('draws a link inside a sentence as a link', () => {
    expect(emailParts('Please [click here](http://bad.example) today.').map((p) => p.kind)).toEqual(['text', 'link', 'text'])
  })

  it('spots a link with a typing mistake', () => {
    expect(hasBrokenLink('[Verify] (http://bad.example)')).toBe(true)
    expect(hasBrokenLink('[Verify](http://bad.example)')).toBe(false)
  })

  it('makes the words and the address of a link tappable, without the brackets', () => {
    const email = { fromName: 'Bank', body: 'Hi\n[Verify now](http://bad.example)' }
    expect(textSegments({ medium: 'email', email })).toEqual({
      'email.fromName': 'Bank',
      'email.body.0': 'Hi\n',
      'email.button.1': 'Verify now',
      'email.url.1': 'http://bad.example',
    })
  })
})
