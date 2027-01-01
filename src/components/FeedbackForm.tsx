import { useState, type FormEvent } from 'react'
import {
  APP_VERSION,
  FEEDBACK_EMAIL,
  FEEDBACK_TYPES,
  buildFeedbackMailto,
  collectDeviceInfo,
  feedbackEmailLine,
  openFeedbackMailto,
  type FeedbackTier,
  type FeedbackType,
} from '../feedback/feedback'

interface FeedbackFormProps {
  tier: FeedbackTier
  onClose: () => void
}

export function FeedbackEmailNote() {
  const [copied, setCopied] = useState(false)

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(FEEDBACK_EMAIL)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="feedback-email">
      <p className="feedback-email-line">{feedbackEmailLine()}</p>
      <p className="feedback-email-plain">
        <span className="feedback-email-address">{FEEDBACK_EMAIL}</span>
      </p>
      <button type="button" className="ghost" onClick={() => void copyEmail()}>
        {copied ? 'Copied email' : 'Copy email'}
      </button>
    </div>
  )
}

export function FeedbackForm({ tier, onClose }: FeedbackFormProps) {
  const [type, setType] = useState<FeedbackType>('Bug')
  const [message, setMessage] = useState('')
  const [replyEmail, setReplyEmail] = useState('')
  const [error, setError] = useState('')
  const [opened, setOpened] = useState(false)

  function submit(event: FormEvent) {
    event.preventDefault()
    const trimmed = message.trim()
    if (!trimmed) {
      setError('Please enter a message.')
      return
    }
    const email = replyEmail.trim()
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter a valid reply email, or leave it blank.')
      return
    }
    setError('')
    const mailto = buildFeedbackMailto(
      { type, message: trimmed, replyEmail: email },
      { version: APP_VERSION, tier, deviceInfo: collectDeviceInfo() },
    )
    openFeedbackMailto(mailto)
    setOpened(true)
  }

  return (
    <div className="modal" role="dialog" aria-label="Send Feedback">
      <div className="modal-card">
        <h2>Send Feedback</h2>
        <p className="note">
          Report a bug, request a feature, or send a note. Submitting opens your email app with the details filled in.
          This works on Free and Pro.
        </p>
        <form className="feedback-form" onSubmit={submit}>
          <label>
            Type
            <select value={type} onChange={(event) => setType(event.target.value as FeedbackType)}>
              {FEEDBACK_TYPES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label>
            Message
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={4}
              required
              placeholder="What happened, or what would you like added?"
            />
          </label>
          <label>
            Reply email (optional)
            <input
              type="email"
              inputMode="email"
              autoComplete="email"
              value={replyEmail}
              onChange={(event) => setReplyEmail(event.target.value)}
              placeholder="If you want a reply"
            />
          </label>
          {error ? <p className="warn">{error}</p> : null}
          {opened ? (
            <p className="note">
              If your email app did not open, copy the address below and send the same details from any mail program.
            </p>
          ) : null}
          <div className="row">
            <button type="submit" className="primary">
              Open email
            </button>
            <button type="button" onClick={onClose}>
              Close
            </button>
          </div>
        </form>
        <FeedbackEmailNote />
      </div>
    </div>
  )
}
