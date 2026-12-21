import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getShareTokenInfo, submitShareOTP } from '../api/auth.js'
import QRScannerView from '../Components/QRScannerView.jsx'
import OTPEntryView from '../Components/OTPEntryView.jsx'

function ShareOTP() {
	const { token } = useParams()

	const [info, setInfo] = useState(null)        // { valid, device_id, expires_at, targets, target_names }
	const [checking, setChecking] = useState(Boolean(token))
	const [invalidReason, setInvalidReason] = useState(token ? '' : 'No share token in URL.')
	const [mode, setMode] = useState('scanner')   // 'scanner' | 'otp'

	const [digits, setDigits] = useState(['', '', '', '', '', ''])
	const [submitting, setSubmitting] = useState(false)
	const [resultStatus, setResultStatus] = useState(null) // QR scanner modal only: null | 'loading' | 'approved' | 'error'
	const [otpMessage, setOtpMessage] = useState(null)     // Manual OTP inline feedback: { type, text }

	const hasSession = useMemo(() => Boolean(localStorage.getItem('session_token')), [])

	// Validate the token on mount
	useEffect(() => {
		if (!token) return
		let active = true
		getShareTokenInfo(token)
			.then((res) => {
				if (!active) return
				if (res.valid) {
					setInfo(res)
				} else {
					setInvalidReason(res.error || 'This link is invalid or has expired.')
				}
			})
			.catch(() => {
				if (active) setInvalidReason('Failed to validate share link.')
			})
			.finally(() => {
				if (active) setChecking(false)
			})
		return () => { active = false }
	}, [token])

	// QR scan: keep user on scanner page and show result modal
	const handleQRScan = useCallback(async ({ submitValue }) => {
		if (!submitValue) return
		setResultStatus('loading')
		try {
			const res = await submitShareOTP(token, submitValue)
			if (res && Array.isArray(res.results)) {
				const successCount = res.results.filter((r) => r.success).length
				if (successCount === 0) {
					console.warn('[QRScan] share submit returned 0 successes:', res.results.map((r) => ({ status: r.status, error: r.error, data: r.data })))
				}
				setResultStatus(successCount > 0 ? 'approved' : 'error')
			} else if (res && res.success === false) {
				console.warn('[QRScan] share submit rejected:', res.message || res.error || res)
				setResultStatus('error')
			} else {
				setResultStatus('approved')
			}
			setDigits(['', '', '', '', '', ''])
		} catch (err) {
			console.warn('[QRScan] submitShareOTP failed:', err?.message || err)
			setResultStatus('error')
		}
	}, [token])

	// Manual OTP entry: show inline feedback only (no modal, no names/time left)
	const handleSubmit = useCallback(async () => {
		const otp = digits.join('')
		if (otp.length < 6) return
		setSubmitting(true)
		setOtpMessage(null)
		try {
			const res = await submitShareOTP(token, otp)
			if (res && Array.isArray(res.results)) {
				const successCount = res.results.filter((r) => r.success).length
				setOtpMessage({
					type: successCount > 0 ? 'success' : 'error',
					text: successCount > 0 ? 'OTP submitted successfully.' : 'Failed to submit OTP.',
				})
			} else {
				setOtpMessage({ type: 'success', text: 'OTP submitted successfully.' })
			}
			setDigits(['', '', '', '', '', ''])
		} catch (err) {
			setOtpMessage({ type: 'error', text: err.message || 'Failed to submit OTP.' })
		} finally {
			setSubmitting(false)
		}
	}, [digits, token])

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

	// ── Loading ──
	if (checking) {
		return (
			<main className="otp-shell otp-shell-immersive">
				<div className="otp-card">
					<div className="otp-panel">
						<div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, padding: '32px 0' }}>
							<div className="spinner" />
							<p style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--text-muted)' }}>
								Validating share link…
							</p>
						</div>
					</div>
				</div>
			</main>
		)
	}

	// ── Invalid / Expired ──
	if (!info) {
		return (
			<main className="otp-shell otp-shell-immersive">
				<div className="otp-card">
					<div className="otp-panel">
						<div className="otp-panel-header">
							<div>
								<div className="otp-panel-eyebrow">Share Link</div>
								<h2>Link unavailable</h2>
							</div>
						</div>
						<div className="otp-message error" role="alert">
							<span className="msg-icon">✕</span>
							{invalidReason}
						</div>
						<p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6 }}>
							Ask the person who sent you this link to generate a new one.
						</p>
					</div>
				</div>
			</main>
		)
	}

	// ── Valid — default to full-screen QR scanner matching app UI ──
	if (mode === 'scanner') {
		return (
			<QRScannerView
				onScan={handleQRScan}
				onSwitchToOTP={handleSwitchToOTP}
				allowNavigation={hasSession}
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
			digits={digits}
			onChangeDigits={setDigits}
			onSubmit={handleSubmit}
			onBack={handleOpenScanner}
			loading={submitting}
			message={otpMessage}
		/>
	)
}

export default ShareOTP
