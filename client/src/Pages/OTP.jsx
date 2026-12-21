import { useState, useCallback } from 'react'
import { submitOTP } from '../api/auth.js'
import QRScannerView from '../Components/QRScannerView.jsx'
import OTPEntryView from '../Components/OTPEntryView.jsx'

function OTP() {
  const [mode, setMode] = useState('scanner') // 'scanner' | 'otp'
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [loading, setLoading] = useState(false)
  const [feedback, setFeedback] = useState(null) // { type: 'success' | 'error', text: string }

  const otpString = otp.join('')

  const executeSubmit = useCallback(async (value) => {
    if (!value) return
    setLoading(true)
    setFeedback(null)
    try {
      const response = await submitOTP(value)
      setFeedback({ type: 'success', text: response.message || 'OTP verified successfully.' })
      setOtp(['', '', '', '', '', ''])
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Verification failed.' })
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
    setFeedback(null)
    setMode('otp')
  }, [])

  const handleOpenScanner = useCallback(() => {
    setFeedback(null)
    setMode('scanner')
  }, [])

  const handleSubmit = useCallback(() => {
    if (otpString.length < 6) return
    executeSubmit(otpString)
  }, [otpString, executeSubmit])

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
    <OTPEntryView
      title="OTP Entry"
      heading="Enter Verification Code"
      subtitle="We've sent a 6-digit code to verify your identity"
      digits={otp}
      onChangeDigits={setOtp}
      onSubmit={handleSubmit}
      onBack={handleOpenScanner}
      loading={loading}
      message={feedback}
    />
  )
}

export default OTP
