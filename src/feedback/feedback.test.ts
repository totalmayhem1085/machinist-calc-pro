import { describe, expect, it } from 'vitest'
import {
  APP_VERSION,
  FEEDBACK_EMAIL,
  buildFeedbackBody,
  buildFeedbackMailto,
  buildFeedbackSubject,
  feedbackEmailLine,
} from './feedback'

describe('feedback mailto', () => {
  it('uses the public feedback address and a typed subject', () => {
    expect(FEEDBACK_EMAIL).toBe('totalmayhem1085@gmail.com')
    expect(feedbackEmailLine()).toBe('Feedback or bugs? Email totalmayhem1085@gmail.com')
    expect(buildFeedbackSubject('Feature idea')).toBe('Machinist Calc Pro feedback: Feature idea')
  })

  it('puts version, tier, reply email, and device info in the body', () => {
    const body = buildFeedbackBody(
      { type: 'Bug', message: 'MOW is blank on 1/4-20.', replyEmail: 'shop@example.com' },
      { version: APP_VERSION, tier: 'Free', deviceInfo: 'TestBrowser\nPlatform: Test' },
    )
    expect(body).toContain('MOW is blank on 1/4-20.')
    expect(body).toContain('Type: Bug')
    expect(body).toContain(`App version: ${APP_VERSION}`)
    expect(body).toContain('Tier: Free')
    expect(body).toContain('Reply email: shop@example.com')
    expect(body).toContain('TestBrowser')
  })

  it('builds an encoded mailto URL', () => {
    const url = buildFeedbackMailto(
      { type: 'Other', message: 'Love the inch/mm toggle.', replyEmail: '' },
      { version: '1.0.0', tier: 'Pro', deviceInfo: 'UA' },
    )
    expect(url.startsWith(`mailto:${FEEDBACK_EMAIL}?`)).toBe(true)
    expect(url).toContain(encodeURIComponent('Machinist Calc Pro feedback: Other'))
    expect(decodeURIComponent(url)).toContain('Tier: Pro')
    expect(decodeURIComponent(url)).toContain('Love the inch/mm toggle.')
  })
})
