import { describe, expect, it } from 'vitest'

import { piecesOf } from './pieces'

const cut = (text: string, flags: string[] = [], segment = 'email.body.0') =>
  piecesOf(segment, text, flags).filter((p) => p.index !== null).map((p) => p.text)

describe('piecesOf', () => {
  it('makes the red flag its own piece, with the rest of the sentence around it', () => {
    expect(cut('Your account will be closed within 24 hours unless you confirm your details.', ['within 24 hours'])).toEqual([
      'Your account will be closed',
      'within 24 hours',
      'unless you confirm your details.',
    ])
  })

  it('cuts harmless sentences too, so a cut does not give a flag away', () => {
    expect(cut('We noticed unusual activity on your account.')).toEqual(['We noticed unusual activity', 'on your account.'])
    expect(cut('Dear customer,')).toEqual(['Dear customer,'])
  })

  it('cuts long text without commas or joining words into even parts', () => {
    expect(cut('üks kaks kolm neli viis kuus seitse')).toEqual(['üks kaks kolm neli', 'viis kuus seitse'])
  })

  it('takes whole words when a flag covers part of one, and keeps signs with their number', () => {
    expect(cut('Dear customer, hello', ['Dear custom'])).toEqual(['Dear customer,', 'hello'])
    expect(cut('Can you send me 280 € today', ['280'])).toEqual(['Can you send me', '280 €', 'today'])
  })

  it('never cuts addresses or buttons', () => {
    expect(cut('Go to http://lumobank-veilig.com/verify now', ['lumobank-veilig.com'])).toEqual(['Go to', 'http://lumobank-veilig.com/verify', 'now'])
    expect(cut('Verify my account right now for free', ['right now'], 'email.button.1')).toEqual(['Verify my account right now for free'])
  })

  it('keeps every character', () => {
    const text = 'Hi  Anna,\n\nPay 1.99 € now – or lose it! (Really.)\n'
    expect(piecesOf('email.body.0', text, ['1.99 €']).map((p) => p.text).join('')).toBe(text)
  })
})
