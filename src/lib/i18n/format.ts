// Fills "{n}" style gaps in a message.
export const fmt = (message: string, values: Record<string, string | number>) =>
  message.replace(/\{(\w+)\}/g, (gap, key: string) => String(values[key] ?? gap))

// Messages with a count come in two forms. That's enough for all our languages.
export type Plural = { one: string; many: string }
export const count = (message: Plural, n: number, values: Record<string, string | number> = {}) =>
  fmt(n === 1 ? message.one : message.many, { n, ...values })
