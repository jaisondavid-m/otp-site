import { useState, useRef, useCallback } from 'react'
import { submitOTP } from '../api/auth.js'
import QRScannerView from '../Components/QRScannerView.jsx'
import ScannerBottomNav from '../Components/ScannerBottomNav.jsx'

function OTP() {
  const [mode, setMode] = useState('scanner') // 'scanner' | 'otp'
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const inputRefs = useRef([])

  const otpString = otp.join('')

  const executeSubmit = useCallback(async (value) => {
    if (!value) return
    setLoading(true)
    setError('')
    setMessage('')
    try {
      const response = await submitOTP(value)
      setMessage(response.message || 'OTP verified successfully.')
      setOtp(['', '', '', '', '', ''])
      setTimeout(() => inputRefs.current[0]?.focus(), 50)
    } catch (err) {
      setError(err.message || 'Verification failed.')
    } finally {
      setLoading(false)
    }
  }, [])

  const handleQRScan = useCallback(({ digits, submitValue }) => {
    if (!submitValue) return
    if (digits && digits.length === 6) {
      setOtp(digits)
    }
    setMode('otp')
    executeSubmit(submitValue)
  }, [executeSubmit])

  const handleSwitchToOTP = useCallback(() => {
    setMode('otp')
    setTimeout(() => inputRefs.current[0]?.focus(), 50)
  }, [])

  const handleOpenScanner = useCallback(() => {
    setError('')
    setMessage('')
    setMode('scanner')
  }, [])

  const handleChange = (index, e) => {
    const cleaned = e.target.value.replace(/\D/g, '')
    if (cleaned.length > 1) {
      const next = cleaned.slice(0, 6).split('').concat(Array(6).fill('')).slice(0, 6)
      setOtp(next)
      const focus = Math.min(cleaned.length, 5)
      inputRefs.current[focus]?.focus()
      return
    }
    const next = [...otp]
    next[index] = cleaned
    setOtp(next)
    if (cleaned && index < 5) inputRefs.current[index + 1]?.focus()
  }

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    }
  }

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (pasted.length) {
      const next = pasted.split('').concat(Array(6).fill('')).slice(0, 6)
      setOtp(next)
      const focus = Math.min(pasted.length, 5)
      inputRefs.current[focus]?.focus()
      e.preventDefault()
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (otpString.length < 6) return
    executeSubmit(otpString)
  }

  if (mode === 'scanner') {
    return (
      <QRScannerView
        onScan={handleQRScan}
        onSwitchToOTP={handleSwitchToOTP}
        allowNavigation
      />
    )
  }

  return (
    <main className="otp-shell otp-shell-immersive">
      <section className="otp-card">
        <div className="otp-content">
          <div className="otp-panel">
            <div className="otp-panel-header">
              <div>
                <div className="otp-panel-eyebrow">Authenticator</div>
                <h2>Verification code</h2>
              </div>
              <div className="otp-char-count">{otpString.length}/6</div>
            </div>

            <form className="otp-form" onSubmit={handleSubmit}>
              <div className="otp-inputs-container" onPaste={handlePaste}>
                {otp.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => (inputRefs.current[index] = el)}
                    type="text"
                    inputMode="numeric"
                    value={digit}
                    onChange={(e) => handleChange(index, e)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    onFocus={(e) => e.target.select()}
                    placeholder="·"
                    maxLength="1"
                    autoComplete={index === 0 ? 'one-time-code' : 'off'}
                    aria-label={`OTP digit ${index + 1}`}
                    className="otp-digit-input"
                  />
                ))}
              </div>

              <div className="otp-actions">
                <button
                  type="submit"
                  className="otp-submit-btn"
                  disabled={loading || otpString.length < 6}
                >
                  {loading && <span className="btn-spinner">⟳</span>}
                  {loading ? 'Verifying…' : 'Verify code'}
                </button>

                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ width: '100%', justifyContent: 'center' }}
                  onClick={handleOpenScanner}
                  disabled={loading}
                >
                  Scan QR code instead
                </button>
              </div>
            </form>

            {message && (
              <div className="otp-message success" role="status">
                <span className="msg-icon">✓</span>
                <span>{message}</span>
              </div>
            )}
            {error && (
              <div className="otp-message error" role="alert">
                <span className="msg-icon">✕</span>
                <span>{error}</span>
              </div>
            )}
          </div>
        </div>
      </section>

      <ScannerBottomNav
        isScannerActive={false}
        onScanClick={handleOpenScanner}
        allowNavigation
      />
    </main>
  )
}

export default OTP
