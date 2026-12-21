import { useState, useCallback } from 'react'
import { submitOTP } from '../api/auth.js'
import QRScannerView from '../Components/QRScannerView.jsx'
import OTPEntryView from '../Components/OTPEntryView.jsx'

function OTP() {
  const [mode, setMode] = useState('scanner') // 'scanner' | 'otp'
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [loading, setLoading] = useState(false)
  const [resultStatus, setResultStatus] = useState(null) // QR scanner modal only: null | 'loading' | 'approved' | 'error'
  const [otpMessage, setOtpMessage] = useState(null) // Manual OTP inline feedback: { type, text }

  const otpString = otp.join('')

  // QR scan: keep user on scanner page and show result modal
  const handleQRScan = useCallback(async ({ submitValue }) => {
    if (!submitValue) return
    setResultStatus('loading')
    try {
      const response = await submitOTP(submitValue)
      if (response && response.success === false) {
        console.warn('[QRScan] rejected by API:', response.message || response.error || response)
        setResultStatus('error')
        return
      }
      setResultStatus('approved')
      setOtp(['', '', '', '', '', ''])
    } catch (err) {
      console.warn('[QRScan] submitOTP failed:', err?.message || err)
      setResultStatus('error')
    }
  }, [])

  // Manual OTP entry: show inline feedback only (no modal)
  const handleSubmit = useCallback(async () => {
    if (otpString.length < 6) return
    setLoading(true)
    setOtpMessage(null)
    try {
      const response = await submitOTP(otpString)
      setOtpMessage({ type: 'success', text: response.message || 'OTP verified successfully.' })
      setOtp(['', '', '', '', '', ''])
    } catch (err) {
      setOtpMessage({ type: 'error', text: err.message || 'Verification failed.' })
    } finally {
      setLoading(false)
    }
  }, [otpString])

  const handleDismissResult = useCallback(() => {
    setResultStatus(null)
  }, [])

  const handleSwitchToOTP = useCallback(() => {
    setResultStatus(null)
    setOtpMessage(null)
    setMode('otp')
  }, [])

  const handleOpenScanner = useCallback(() => {
    setResultStatus(null)
    setOtpMessage(null)
    setMode('scanner')
  }, [])

  if (mode === 'scanner') {
    return (
      <QRScannerView
        onScan={handleQRScan}
        onSwitchToOTP={handleSwitchToOTP}
        allowNavigation
        resultStatus={resultStatus}
        onDismissResult={handleDismissResult}
      />
    )
  }

  return (
    <OTPEntryView
      title="OTP Entry"
      heading="Enter Verification Code"
      subtitle="We've sent a 6-digit code to verify your identity"
      digits={otp}
      onChangeDigits={setOtp}
      onSubmit={handleSubmit}
      onBack={handleOpenScanner}
      loading={loading}
      message={otpMessage}
    />
  )
}

export default OTP
