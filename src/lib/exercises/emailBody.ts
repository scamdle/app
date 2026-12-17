// Scam emails usually want a click. Editors write a link in the email body as
// [Verify my account](http://lumobank-veilig.com). On a line of its own it is drawn as a
// button, inside a sentence as an underlined link. It is never a real link.

export type EmailPart = { kind: 'text'; text: string } | { kind: 'button' | 'link'; text: string; url: string }

// The address may be left empty: [Verify my account]()
const LINK = /\[([^[\]\n]+)\]\(([^()\s]*)\)/g

export function emailParts(body: string): EmailPart[] {
  const parts: EmailPart[] = []
  let cursor = 0
  for (const match of body.matchAll(LINK)) {
    const end = match.index + match[0].length
    if (match.index > cursor) parts.push({ kind: 'text', text: body.slice(cursor, match.index) })
    const alone = /(?:^|\n)[^\S\n]*$/.test(body.slice(0, match.index)) && /^[^\S\n]*(?:\r?\n|$)/.test(body.slice(end))
    parts.push({ kind: alone ? 'button' : 'link', text: match[1].trim(), url: match[2] })
    cursor = end
  }
  if (cursor < body.length) parts.push({ kind: 'text', text: body.slice(cursor) })
  return parts
}

// Something that looks like a link but isn't written quite right, so players would see the brackets.
export const hasBrokenLink = (body: string) => emailParts(body).some((part) => part.kind === 'text' && /\]\s*\(/.test(part.text))

// The tappable pieces of the body: each stretch of text, each link's words, and its address.
const PART_IDS = { text: 'body', button: 'button', link: 'link' }
export const emailTextId = (part: EmailPart, i: number) => `email.${PART_IDS[part.kind]}.${i}`
export const emailUrlId = (part: number) => `email.url.${part}`

// A button and the address behind it belong together: distrusting either one is right.
export const linksOfUrl = (segment: string) =>
  segment.startsWith('email.url.') ? ['button', 'link'].map((kind) => segment.replace('.url.', `.${kind}.`)) : []
