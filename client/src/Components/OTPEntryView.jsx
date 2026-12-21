import { useEffect, useRef, useState, useCallback } from 'react'

function OTPEntryView({
  title = 'OTP Entry',
  heading = 'Enter Verification Code',
  subtitle = "We've sent a 6-digit code to verify your identity",
  digits,
  onChangeDigits,
  onSubmit,
  onBack,
  loading = false,
  message = null, // { type: 'success' | 'error', text: string }
  children,
}) {
  const [activeIndex, setActiveIndex] = useState(() => {
    const firstEmpty = digits.findIndex((d) => !d)
    return firstEmpty === -1 ? 5 : firstEmpty
  })
  const enteredFullscreenRef = useRef(false)
  const userExitedFullscreenRef = useRef(false)

  const enteredCount = digits.filter(Boolean).length
  const isComplete = enteredCount === 6
  const progressPercent = (enteredCount / 6) * 100

  const requestFullscreen = useCallback(() => {
    if (typeof document === 'undefined' || userExitedFullscreenRef.current) return
    const el = document.documentElement
    if (!document.fullscreenEnabled || !el.requestFullscreen || document.fullscreenElement) return
    try {
      const promise = el.requestFullscreen({ navigationUI: 'hide' })
      if (promise && typeof promise.then === 'function') {
        promise
          .then(() => {
            enteredFullscreenRef.current = true
          })
          .catch(() => {})
      }
    } catch {
      // Ignore fullscreen request errors on unsupported browsers
    }
  }, [])

  // Match browser top bar color, allow scroll-to-collapse, and track fullscreen state
  useEffect(() => {
    const root = document.documentElement
    root.classList.add('otpe-immersive-active')

    const themeMeta = document.querySelector('meta[name="theme-color"]')
    const previousTheme = themeMeta?.getAttribute('content') || ''
    if (themeMeta) {
      themeMeta.setAttribute('content', '#7c4dff')
    }

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && enteredFullscreenRef.current) {
        enteredFullscreenRef.current = false
        userExitedFullscreenRef.current = true
      }
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange)

    return () => {
      root.classList.remove('otpe-immersive-active')
      if (themeMeta) {
        themeMeta.setAttribute('content', previousTheme || '#f5f4fa')
      }
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
      window.scrollTo(0, 0)
    }
  }, [])

  // Support physical keyboard typing, backspace, arrow navigation, Enter, and Escape
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (loading) return

      if (/^\d$/.test(e.key)) {
        e.preventDefault()
        const next = [...digits]
        const target = next.findIndex((d) => !d)
        const idx = target !== -1 ? target : activeIndex
        next[idx] = e.key
        onChangeDigits(next)
        setActiveIndex(Math.min(idx + 1, 5))
      } else if (e.key === 'Backspace') {
        e.preventDefault()
        const next = [...digits]
        let lastFilled = -1
        for (let i = 5; i >= 0; i--) {
          if (next[i]) {
            lastFilled = i
            break
          }
        }
        if (lastFilled !== -1) {
          next[lastFilled] = ''
          onChangeDigits(next)
          setActiveIndex(lastFilled)
        }
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) => Math.max(0, prev - 1))
      } else if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => Math.min(5, prev + 1))
      } else if (e.key === 'Enter' && isComplete) {
        e.preventDefault()
        onSubmit?.()
      }
    }

    const handlePaste = (e) => {
      if (loading) return
      const pasted = e.clipboardData?.getData('text')?.replace(/\D/g, '').slice(0, 6)
      if (!pasted) return
      e.preventDefault()
      const next = pasted.split('').concat(Array(6).fill('')).slice(0, 6)
      onChangeDigits(next)
      setActiveIndex(Math.min(pasted.length, 5))
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('paste', handlePaste)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('paste', handlePaste)
    }
  }, [digits, activeIndex, isComplete, loading, onChangeDigits, onSubmit])

  const handleDigitPress = (num) => {
    if (loading) return
    const next = [...digits]
    const firstEmpty = next.findIndex((d) => !d)
    const idx = firstEmpty !== -1 ? firstEmpty : activeIndex
    if (firstEmpty === -1 && enteredCount === 6) return
    next[idx] = String(num)
    onChangeDigits(next)
    setActiveIndex(Math.min(idx + 1, 5))
  }

  const handleClear = () => {
    if (loading) return
    onChangeDigits(['', '', '', '', '', ''])
    setActiveIndex(0)
  }

  const handleBoxClick = (index) => {
    setActiveIndex(index)
  }

  const handleSubmitPress = () => {
    if (!isComplete || loading) return
    onSubmit?.()
  }

  const handleBackPress = () => {
    requestFullscreen()
    onBack?.()
  }

  return (
    <div
      className="otpe-screen"
      role="main"
      aria-label={title}
      onClick={requestFullscreen}
    >
      <header className="otpe-header">
        <button
          type="button"
          className="otpe-back-btn"
          onClick={handleBackPress}
          aria-label="Back to QR scanner"
        >
          <svg
            viewBox="0 0 24 24"
            width="24"
            height="24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>

        <h1 className="otpe-header-title">{title}</h1>

        <span className="otpe-header-spacer" aria-hidden="true" />
      </header>

      <div className="otpe-body">
        <div className="otpe-content">
          <div className="otpe-headings">
            <h2 className="otpe-heading">{heading}</h2>
            <p className="otpe-subtitle">{subtitle}</p>
          </div>

          <div
            className="otpe-boxes"
            role="group"
            aria-label="6-digit verification code"
          >
            {digits.map((digit, index) => {
              const isFocused = index === activeIndex && !digit
              const hasValue = Boolean(digit)
              return (
                <button
                  key={index}
                  type="button"
                  className={`otpe-box${hasValue ? ' is-filled' : ''}${isFocused ? ' is-active' : ''}`}
                  onClick={() => handleBoxClick(index)}
                  aria-label={`Digit ${index + 1}${digit ? `: ${digit}` : ', empty'}`}
                >
                  {digit}
                </button>
              )
            })}
          </div>

          <div className="otpe-progress-wrap" aria-live="polite">
            <span className="otpe-progress-label">{enteredCount}/6 digits entered</span>
            <div className="otpe-progress-track" aria-hidden="true">
              <div
                className="otpe-progress-fill"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {message && (
            <div
              className={`otpe-message ${message.type}`}
              role={message.type === 'error' ? 'alert' : 'status'}
            >
              <span className="msg-icon">{message.type === 'success' ? '✓' : '✕'}</span>
              <span>{message.text}</span>
            </div>
          )}

          <div className="otpe-keypad" role="group" aria-label="Numeric keypad">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
              <button
                key={num}
                type="button"
                className="otpe-key"
                onClick={() => handleDigitPress(num)}
                disabled={loading}
              >
                {num}
              </button>
            ))}

            <button
              type="button"
              className="otpe-key otpe-key-clear"
              onClick={handleClear}
              disabled={loading}
              aria-label="Clear OTP"
            >
              <svg
                viewBox="0 0 24 24"
                width="22"
                height="22"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                <path d="M10 11v6" />
                <path d="M14 11v6" />
                <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
              </svg>
            </button>

            <button
              type="button"
              className="otpe-key"
              onClick={() => handleDigitPress(0)}
              disabled={loading}
            >
              0
            </button>

            <button
              type="button"
              className={`otpe-key otpe-key-submit${isComplete ? ' is-ready' : ''}`}
              onClick={handleSubmitPress}
              disabled={!isComplete || loading}
              aria-label={loading ? 'Submitting OTP' : 'Submit OTP'}
            >
              {loading ? (
                <span className="otpe-spinner" aria-hidden="true" />
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  width="24"
                  height="24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              )}
            </button>
          </div>

          {children && <div className="otpe-extra">{children}</div>}
        </div>
      </div>
    </div>
  )
}

export default OTPEntryView
