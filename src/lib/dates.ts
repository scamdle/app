// Daily sets store their date as text, YYYY-MM-DD, so sorting and comparing stay simple.
// Editors see it as DD.MM.YYYY.

export const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/

const pad = (n: number) => String(n).padStart(2, '0')

export const toIsoDay = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

// Noon, so a timezone shift can never move it to another day.
export const fromIsoDay = (day: string) => new Date(`${day}T12:00:00`)

export const formatDay = (day: string) => (ISO_DAY.test(day) ? day.split('-').reverse().join('.') : day)
