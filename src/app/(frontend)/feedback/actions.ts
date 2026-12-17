'use server'

import { FINAL_QUESTIONS, type FeedbackInput } from '@/lib/feedback/forms'
import { saveFeedback, type FeedbackResult } from '@/lib/feedback/save'

export async function submitFinalFeedback(input: FeedbackInput): Promise<FeedbackResult> {
  return saveFeedback('final', FINAL_QUESTIONS, input)
}
