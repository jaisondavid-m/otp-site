import { useNavigate } from 'react-router-dom'

function ScannerBottomNav({ onScanClick, isScannerActive = false, allowNavigation = true }) {
  const navigate = useNavigate()

  const handleNav = (path) => {
    if (!allowNavigation) return
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {})
      }
    } catch {
      // Ignore fullscreen exit errors
    }
    navigate(path)
  }

  return (
    <nav className="qr-bottom-nav" aria-label="Bottom navigation">
      <div className="qr-bottom-nav-inner">
        <button
          type="button"
          className="qr-bottom-nav-item"
          onClick={() => handleNav('/')}
          aria-label="Home"
          aria-disabled={!allowNavigation}
        >
          <svg
            viewBox="0 0 24 24"
            width="24"
            height="24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12.71 2.29a1 1 0 0 0-1.42 0l-9 9a1 1 0 0 0 1.42 1.42L4 12.41V20a2 2 0 0 0 2 2h3.5a.5.5 0 0 0 .5-.5V16a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5.5a.5.5 0 0 0 .5.5H18a2 2 0 0 0 2-2v-7.59l.29.3a1 1 0 0 0 1.42-1.42l-9-9Z" />
          </svg>
        </button>

        <button
          type="button"
          className="qr-bottom-nav-item"
          onClick={() => handleNav('/activity')}
          aria-label="Activities"
          aria-disabled={!allowNavigation}
        >
          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="currentColor"
            aria-hidden="true"
          >
            <rect x="3" y="3" width="8" height="8" rx="1.6" />
            <rect x="13" y="3" width="8" height="8" rx="1.6" />
            <rect x="3" y="13" width="8" height="8" rx="1.6" />
            <rect x="13" y="13" width="8" height="8" rx="1.6" />
          </svg>
        </button>

        <div className="qr-bottom-nav-fab-slot">
          <button
            type="button"
            className={`qr-bottom-nav-fab${isScannerActive ? ' active' : ''}`}
            onClick={onScanClick}
            aria-label={isScannerActive ? 'QR scanner active' : 'Open QR scanner'}
            aria-pressed={isScannerActive}
          >
            <svg
              viewBox="0 0 24 24"
              width="26"
              height="26"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 7.5C3.9 8.9 3.5 10.4 3.5 12s.4 3.1 1.5 4.5" />
              <path d="M19 7.5c1.1 1.4 1.5 2.9 1.5 4.5s-.4 3.1-1.5 4.5" />
              <line x1="7.5" y1="8.5" x2="7.5" y2="15.5" />
              <line x1="10.5" y1="7.5" x2="10.5" y2="16.5" />
              <line x1="13.5" y1="9" x2="13.5" y2="15" />
              <line x1="16.5" y1="7.5" x2="16.5" y2="16.5" />
            </svg>
          </button>
        </div>

        <button
          type="button"
          className="qr-bottom-nav-item"
          onClick={() => handleNav('/attendance')}
          aria-label="Calendar and attendance"
          aria-disabled={!allowNavigation}
        >
          <svg
            viewBox="0 0 24 24"
            width="23"
            height="23"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3.5" y="4.5" width="17" height="16" rx="2.5" />
            <line x1="8" y1="2.5" x2="8" y2="6.5" />
            <line x1="16" y1="2.5" x2="16" y2="6.5" />
            <line x1="3.5" y1="9.5" x2="20.5" y2="9.5" />
            <circle cx="8" cy="13.2" r="0.9" fill="currentColor" stroke="none" />
            <circle cx="12" cy="13.2" r="0.9" fill="currentColor" stroke="none" />
            <circle cx="16" cy="13.2" r="0.9" fill="currentColor" stroke="none" />
            <circle cx="8" cy="16.8" r="0.9" fill="currentColor" stroke="none" />
            <circle cx="12" cy="16.8" r="0.9" fill="currentColor" stroke="none" />
          </svg>
        </button>

        <button
          type="button"
          className="qr-bottom-nav-item"
          onClick={() => handleNav('/notifications')}
          aria-label="Messages and notifications"
          aria-disabled={!allowNavigation}
        >
          <svg
            viewBox="0 0 24 24"
            width="23"
            height="23"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 3.5c-4.7 0-8.5 3.3-8.5 7.4 0 1.8.8 3.5 2.1 4.8L4.5 20l4.3-1.6c1 .3 2.1.4 3.2.4 4.7 0 8.5-3.3 8.5-7.4S16.7 3.5 12 3.5Z" />
            <circle cx="8.5" cy="11" r="1" fill="currentColor" stroke="none" />
            <circle cx="12" cy="11" r="1" fill="currentColor" stroke="none" />
            <circle cx="15.5" cy="11" r="1" fill="currentColor" stroke="none" />
          </svg>
        </button>
      </div>
    </nav>
  )
}

export default ScannerBottomNav
