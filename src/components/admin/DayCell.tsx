'use client'

import { DefaultCell } from '@payloadcms/ui'
import type { DefaultCellComponentProps } from 'payload'

import { formatDay } from '@/lib/dates'

// The list column shows DD.MM.YYYY and still links to the set.
export function DayCell(props: DefaultCellComponentProps) {
  return <DefaultCell {...props} cellData={typeof props.cellData === 'string' ? formatDay(props.cellData) : props.cellData} />
}
