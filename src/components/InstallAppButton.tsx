import { useEffect, useState } from 'react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function installHint(): string {
  const ua = navigator.userAgent
  if (/iphone|ipad|ipod/i.test(ua)) return 'On iPhone or iPad, tap Share, then Add to Home Screen.'
  if (/android/i.test(ua)) return 'On Android Chrome, open the browser menu and tap Install app or Add to Home screen.'
  return 'In Chrome or Edge, open the browser menu and choose Install Machinist Calc Pro. On a phone, use Add to Home Screen.'
}

export function InstallAppButton() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [hint, setHint] = useState<string | null>(null)
  const [installed, setInstalled] = useState(false)

  useEffect(() => {
    const standalone =
      (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches) ||
      ('standalone' in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone))
    if (standalone) setInstalled(true)

    const onPrompt = (event: Event) => {
      event.preventDefault()
      setPromptEvent(event as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setPromptEvent(null)
      setHint(null)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (installed) return null

  return (
    <div className="install-app">
      <button
        type="button"
        className="ghost"
        onClick={() => {
          if (promptEvent) {
            void promptEvent.prompt()
            return
          }
          setHint(installHint())
        }}
      >
        Install App
      </button>
      {hint ? <p className="note install-hint">{hint}</p> : null}
    </div>
  )
}
