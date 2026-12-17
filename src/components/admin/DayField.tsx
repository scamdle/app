'use client'

import { DatePicker, FieldDescription, FieldError, FieldLabel, useField } from '@payloadcms/ui'
import { useSearchParams } from 'next/navigation'
import type { TextFieldClientProps } from 'payload'
import { useEffect } from 'react'

import { fromIsoDay, ISO_DAY, toIsoDay } from '@/lib/dates'

// A calendar picker shown as DD.MM.YYYY. It still saves YYYY-MM-DD text, so nothing else changes.
export function DayField({ field, path }: TextFieldClientProps) {
  const { value, setValue, showError } = useField<string>({ path })
  const params = useSearchParams()

  // "+ Add" in the calendar opens a new set with its day filled in.
  const fromLink = params.get('date')
  useEffect(() => {
    if (!value && fromLink && ISO_DAY.test(fromLink)) setValue(fromLink)
  }, [value, fromLink, setValue])

  return (
    <div className="field-type" style={{ marginBottom: 'var(--base)' }}>
      <FieldLabel label={field.label ?? 'Date'} path={path} required={field.required} />
      <div className={showError ? 'error' : undefined}>
        <FieldError path={path} showError={showError} />
        <DatePicker
          value={value && ISO_DAY.test(value) ? fromIsoDay(value) : undefined}
          onChange={(date) => setValue(date ? toIsoDay(date) : '')}
          pickerAppearance="dayOnly"
          displayFormat="dd.MM.yyyy"
          placeholder="Pick a day"
          overrides={{ calendarStartDay: 1 }}
        />
      </div>
      <FieldDescription description={typeof field.admin?.description === 'string' ? field.admin.description : 'Pick the day players get this set.'} path={path} />
    </div>
  )
}
