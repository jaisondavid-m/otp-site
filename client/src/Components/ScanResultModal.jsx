import { useEffect, useRef } from 'react'

function ScanResultModal({ status, onClose }) {
  const okButtonRef = useRef(null)

  useEffect(() => {
    if (!status) return
    if (status !== 'loading') {
      okButtonRef.current?.focus()
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && status !== 'loading') {
        onClose?.()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [status, onClose])

  if (!status) return null

  const isError = status === 'error'
  const isApproved = status === 'approved'
  const isLoading = status === 'loading'

  const title = isLoading
    ? 'Verifying...'
    : isApproved
      ? 'QR Scan Approved'
      : 'QR Scan Error'

  const subtitle = isLoading
    ? 'Please wait'
    : isApproved
      ? 'Valid QR Code'
      : 'Invalid QR Code'

  return (
    <div
      className="srm-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="srm-title"
      aria-describedby="srm-subtitle"
    >
      <div className="srm-card">
        {!isLoading && (
          <button
            type="button"
            className="srm-close"
            onClick={onClose}
            aria-label="Close"
          >
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        )}

        <div className="srm-icon-wrap" aria-hidden="true">
          {isLoading ? (
            <div className="srm-spinner" />
          ) : isApproved ? (
            <svg
              viewBox="0 0 64 64"
              width="66"
              height="66"
              fill="none"
              className="srm-icon-svg is-approved"
            >
              <circle cx="32" cy="32" r="28" stroke="currentColor" strokeWidth="3.5" />
              <polyline
                points="20 33 28.5 41.5 44.5 24"
                stroke="currentColor"
                strokeWidth="3.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ) : (
            <svg
              viewBox="0 0 64 64"
              width="66"
              height="66"
              fill="none"
              className={`srm-icon-svg${isError ? ' is-error' : ''}`}
            >
              <circle cx="32" cy="32" r="28" stroke="currentColor" strokeWidth="3.5" />
              <line x1="32" y1="18.5" x2="32" y2="36.5" stroke="currentColor" strokeWidth="3.8" strokeLinecap="round" />
              <circle cx="32" cy="45" r="2.6" fill="currentColor" />
            </svg>
          )}
        </div>

        <h2 id="srm-title" className="srm-title">{title}</h2>
        <p id="srm-subtitle" className="srm-subtitle">{subtitle}</p>

        {!isLoading && (
          <button
            ref={okButtonRef}
            type="button"
            className="srm-ok-btn"
            onClick={onClose}
          >
            OK
          </button>
        )}
      </div>
    </div>
  )
}

export default ScanResultModal
