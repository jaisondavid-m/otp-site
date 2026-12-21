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
	const [minsLeft, setMinsLeft] = useState(null)
	const [mode, setMode] = useState('scanner')   // 'scanner' | 'otp'

	const [digits, setDigits] = useState(['', '', '', '', '', ''])

	const [submitting, setSubmitting] = useState(false)
	const [message, setMessage] = useState(null)   // { type: 'success'|'error', text }
	const [batchResults, setBatchResults] = useState(null)

	const hasSession = useMemo(() => Boolean(localStorage.getItem('session_token')), [])

	const formattedTargetNames = useMemo(() => {
		if (!info) return ''
		const names = (info.target_names || []).filter(Boolean)
		if (names.length === 0 && info.targets) {
			names.push(...info.targets.map((t) => t.name || t.device_id).filter(Boolean))
		}
		if (names.length === 0) {
			if (info.name || info.device_id) names.push(info.name || info.device_id)
		}
		if (names.length === 0) return ''
		if (names.length === 1) return names[0]
		if (names.length === 2) return `${names[0]} and ${names[1]}`
		return `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`
	}, [info])

	// Validate the token on mount
	useEffect(() => {
		if (!token) return
		let active = true
		getShareTokenInfo(token)
			.then((res) => {
				if (!active) return
				if (res.valid) {
					setInfo(res)
					if (res.expires_at) {
						setMinsLeft(Math.max(0, Math.round((new Date(res.expires_at) - Date.now()) / 60000)))
					}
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
		if (!otpValue) {
			setMessage({ type: 'error', text: 'Please enter all 6 digits.' })
			return
		}
		setSubmitting(true)
		setMessage(null)
		setBatchResults(null)
		try {
			const res = await submitShareOTP(token, otpValue)
			if (res && Array.isArray(res.results)) {
				setBatchResults(res.results)
				const successCount = res.results.filter((r) => r.success).length
				setMessage({
					type: successCount > 0 ? 'success' : 'error',
					text: `Broadcast OTP processed: ${successCount}/${res.results.length} target(s) succeeded.`,
				})
			} else {
				const item = {
					device_id: info?.device_id || '',
					name: info?.name || '',
					success: true,
					status: 200,
					data: res,
				}
				setBatchResults([item])
				const textMsg = res?.message || res?.data?.message || (typeof res === 'string' ? res : 'OTP submitted successfully!')
				setMessage({ type: 'success', text: textMsg })
			}
			setDigits(['', '', '', '', '', ''])
		} catch (err) {
			const item = {
				device_id: info?.device_id || '',
				name: info?.name || '',
				success: false,
				status: err.status || 500,
				error: err.message || 'Failed to submit OTP.',
			}
			setBatchResults([item])
			setMessage({ type: 'error', text: err.message || 'Failed to submit OTP.' })
		} finally {
			setSubmitting(false)
		}
	}, [token, info])

	const handleQRScan = useCallback(({ digits: scannedDigits, submitValue }) => {
		if (!submitValue) return
		if (scannedDigits && scannedDigits.length === 6) {
			setDigits(scannedDigits)
		}
		setMode('otp')
		executeSubmit(submitValue)
	}, [executeSubmit])

	const handleSwitchToOTP = useCallback(() => {
		setMessage(null)
		setBatchResults(null)
		setMode('otp')
	}, [])

	const handleOpenScanner = useCallback(() => {
		setMessage(null)
		setBatchResults(null)
		setMode('scanner')
	}, [])

	const handleSubmit = useCallback(() => {
		const otp = digits.join('')
		if (otp.length < 6) {
			setMessage({ type: 'error', text: 'Please enter all 6 digits.' })
			return
		}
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
			/>
		)
	}

	const subtitleText = formattedTargetNames
		? `Enter the 6-digit code to submit for ${formattedTargetNames}${!info.permanent && minsLeft !== null ? ` · ${minsLeft}m left` : ''}`
		: "We've sent a 6-digit code to verify your identity"

	return (
		<OTPEntryView
			title="OTP Entry"
			heading="Enter Verification Code"
			subtitle={subtitleText}
			digits={digits}
			onChangeDigits={setDigits}
			onSubmit={handleSubmit}
			onBack={handleOpenScanner}
			loading={submitting}
			message={message}
		>
			{batchResults && (
				<div className="otpe-results">
					<div className="otpe-results-title">
						Target Response Breakdown ({batchResults.length} Account{batchResults.length === 1 ? '' : 's'})
					</div>
					{batchResults.map((item, i) => {
						let respMsg
						if (item.error) {
							respMsg = item.error
						} else if (item.data) {
							if (typeof item.data === 'string') respMsg = item.data
							else if (item.data.message) respMsg = item.data.message
							else if (item.data.error) respMsg = item.data.error
							else respMsg = JSON.stringify(item.data)
						} else {
							respMsg = item.success ? 'Success' : 'Failed'
						}

						const displayName = item.name || item.device_id

						return (
							<div
								key={i}
								className={`otpe-result-card${item.success ? ' is-success' : ' is-error'}`}
							>
								<div className="otpe-result-head">
									<div className="otpe-result-id-wrap">
										<span className="otpe-result-name">👤 {displayName}</span>
										{item.name && item.device_id && (
											<span className="otpe-result-id">ID: {item.device_id}</span>
										)}
									</div>
									<span className={`otpe-result-badge${item.success ? ' is-success' : ' is-error'}`}>
										{item.success ? '✓ Success' : `✕ Failed (${item.status || 'Err'})`}
									</span>
								</div>
								<div className="otpe-result-body">
									<strong>Response:</strong> {respMsg}
								</div>
							</div>
						)
					})}
				</div>
			)}
		</OTPEntryView>
	)
}

export default ShareOTP
