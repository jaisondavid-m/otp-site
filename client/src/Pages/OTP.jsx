import { useState, useCallback } from 'react'
import { submitOTP } from '../api/auth.js'
import QRScannerView from '../Components/QRScannerView.jsx'
import OTPEntryView from '../Components/OTPEntryView.jsx'

function OTP() {
  const [mode, setMode] = useState('scanner') // 'scanner' | 'otp'
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [loading, setLoading] = useState(false)
  const [resultStatus, setResultStatus] = useState(null) // null | 'loading' | 'approved' | 'error'

  const otpString = otp.join('')

  const executeSubmit = useCallback(async (value) => {
    if (!value) return
    setLoading(true)
    setResultStatus('loading')
    try {
      await submitOTP(value)
      setResultStatus('approved')
      setOtp(['', '', '', '', '', ''])
    } catch {
      setResultStatus('error')
    } finally {
      setLoading(false)
    }
  }, [])

  // Keep user on the QR scanner page and display the result modal right on top of it
  const handleQRScan = useCallback(({ submitValue }) => {
    if (!submitValue) return
    executeSubmit(submitValue)
  }, [executeSubmit])

  const handleDismissResult = useCallback(() => {
    setResultStatus(null)
  }, [])

  const handleSwitchToOTP = useCallback(() => {
    setResultStatus(null)
    setMode('otp')
  }, [])

  const handleOpenScanner = useCallback(() => {
    setResultStatus(null)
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
      resultStatus={resultStatus}
      onDismissResult={handleDismissResult}
    />
  )
}

export default OTP
