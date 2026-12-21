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
	const [resultStatus, setResultStatus] = useState(null) // null | 'loading' | 'approved' | 'error'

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

	const executeSubmit = useCallback(async (otpValue) => {
		if (!otpValue) return
		setSubmitting(true)
		setResultStatus('loading')
		try {
			const res = await submitShareOTP(token, otpValue)
			if (res && Array.isArray(res.results)) {
				const successCount = res.results.filter((r) => r.success).length
				setResultStatus(successCount > 0 ? 'approved' : 'error')
			} else {
				setResultStatus('approved')
			}
			setDigits(['', '', '', '', '', ''])
		} catch {
			setResultStatus('error')
		} finally {
			setSubmitting(false)
		}
	}, [token])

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
		const otp = digits.join('')
		if (otp.length < 6) return
		executeSubmit(otp)
	}, [digits, executeSubmit])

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
			resultStatus={resultStatus}
			onDismissResult={handleDismissResult}
		/>
	)
}

export default ShareOTP
