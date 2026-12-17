'use client'

import { useId } from 'react'

import { useI18n } from '@/components/I18n'
import { Button } from '@/components/level/Button'
import { Modal } from '@/components/level/Modal'
import { PRIVACY_EMAIL } from '@/lib/feedback/forms'

// The full notice, opened from the privacy step and from the home screen.
export function PrivacyNotice({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n()
  const titleId = useId()
  const p = t.privacy
  const [beforeEmail, afterEmail] = p.rights.split('{email}')
  const heading = 'mt-5 font-display text-xl font-extrabold'
  const list = 'mt-1 list-disc pl-6'
  return (
    <Modal open={open} labelledBy={titleId} onClose={onClose}>
      <h2 id={titleId} data-start tabIndex={-1} className="font-display text-3xl font-extrabold">{p.title}</h2>
      <p className="mt-3">{p.intro}</p>
      <h3 className={heading}>{p.saveTitle}</h3>
      <ul className={list}>{p.save.map((line) => <li key={line}>{line}</li>)}</ul>
      <h3 className={heading}>{p.notTitle}</h3>
      <ul className={list}>{p.not.map((line) => <li key={line}>{line}</li>)}</ul>
      <p className="mt-3 font-bold">{p.noNames}</p>
      <h3 className={heading}>{p.deviceTitle}</h3>
      <p className="mt-1">{p.device}</p>
      <h3 className={heading}>{p.whoTitle}</h3>
      <p className="mt-1">{p.who}</p>
      <h3 className={heading}>{p.rightsTitle}</h3>
      <p className="mt-1">
        {beforeEmail}
        <a href={`mailto:${PRIVACY_EMAIL}`} className="font-bold underline underline-offset-4 [overflow-wrap:anywhere]">{PRIVACY_EMAIL}</a>
        {afterEmail}
      </p>
      <Button className="mt-6 w-full" onClick={onClose}>{t.common.close}</Button>
    </Modal>
  )
}
