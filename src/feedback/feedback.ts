export const FEEDBACK_EMAIL = 'totalmayhem1085@gmail.com'
export const APP_VERSION = '1.0.0'
export const FEEDBACK_TYPES = ['Bug', 'Feature idea', 'Other'] as const

export type FeedbackType = (typeof FEEDBACK_TYPES)[number]
export type FeedbackTier = 'Free' | 'Pro'

export interface FeedbackDraft {
  type: FeedbackType
  message: string
  replyEmail: string
}

export interface FeedbackContext {
  version: string
  tier: FeedbackTier
  deviceInfo: string
}

export function feedbackEmailLine(): string {
  return `Feedback or bugs? Email ${FEEDBACK_EMAIL}`
}

export function collectDeviceInfo(): string {
  if (typeof navigator === 'undefined') return 'Unknown device'
  const parts = [
    navigator.userAgent || 'Unknown browser',
    navigator.platform ? `Platform: ${navigator.platform}` : '',
    navigator.language ? `Language: ${navigator.language}` : '',
  ]
  if (typeof window !== 'undefined') {
    parts.push(`Screen: ${window.screen?.width ?? '?'}×${window.screen?.height ?? '?'}`)
    const standalone =
      (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches) ||
      ('standalone' in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone))
    parts.push(standalone ? 'Display: installed app' : 'Display: browser')
    parts.push(navigator.onLine === false ? 'Network: offline' : 'Network: online')
  }
  return parts.filter(Boolean).join('\n')
}

export function buildFeedbackSubject(type: FeedbackType): string {
  return `Machinist Calc Pro feedback: ${type}`
}

export function buildFeedbackBody(draft: FeedbackDraft, context: FeedbackContext): string {
  const reply = draft.replyEmail.trim()
  return [
    draft.message.trim(),
    '',
    '---',
    `Type: ${draft.type}`,
    `App version: ${context.version}`,
    `Tier: ${context.tier}`,
    reply ? `Reply email: ${reply}` : 'Reply email: (not provided)',
    'Device / browser:',
    context.deviceInfo,
  ].join('\n')
}

export function buildFeedbackMailto(draft: FeedbackDraft, context: FeedbackContext): string {
  const subject = encodeURIComponent(buildFeedbackSubject(draft.type))
  const body = encodeURIComponent(buildFeedbackBody(draft, context))
  return `mailto:${FEEDBACK_EMAIL}?subject=${subject}&body=${body}`
}

export function openFeedbackMailto(url: string): void {
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.rel = 'noopener'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
}
