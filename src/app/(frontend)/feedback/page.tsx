import { notFound } from 'next/navigation'

import { FinalFeedback } from '@/components/feedback/FinalFeedback'
import { getGameSettings } from '@/lib/settings'

// The final form. The home screen offers it after 7 days, but the link also works directly,
// e.g. for someone who switched to another phone.
export default async function FeedbackPage() {
  const { round } = await getGameSettings()
  if (!round) notFound()
  return <FinalFeedback roundStart={round.start} />
}
