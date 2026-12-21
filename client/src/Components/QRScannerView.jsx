import { useEffect, useRef, useState, useCallback } from 'react'
import jsQR from 'jsqr'
import ScannerBottomNav from './ScannerBottomNav.jsx'
import ScanResultModal from './ScanResultModal.jsx'

function parseQRPayload(raw) {
  const trimmed = String(raw || '').trim()
  if (!trimmed) return { raw: '', digits: null, submitValue: '' }

  try {
    const parsed = JSON.parse(trimmed)
    if (parsed && typeof parsed === 'object') {
      const candidate = String(parsed.otp ?? parsed.code ?? '').trim()
      if (/^\d{6}$/.test(candidate)) {
        return { raw: trimmed, digits: candidate.split(''), submitValue: candidate }
      }
      if (candidate) {
        return { raw: trimmed, digits: null, submitValue: candidate }
      }
    }
  } catch {
    // Not JSON
  }

  try {
    const url = new URL(trimmed)
    const param = (url.searchParams.get('otp') || url.searchParams.get('code') || '').trim()
    if (/^\d{6}$/.test(param)) {
      return { raw: trimmed, digits: param.split(''), submitValue: param }
    }
  } catch {
    // Not a URL
  }

  if (/^\d{6}$/.test(trimmed)) {
    return { raw: trimmed, digits: trimmed.split(''), submitValue: trimmed }
  }

  const sixMatch = trimmed.match(/\b(\d{6})\b/)
  if (sixMatch) {
    return { raw: trimmed, digits: sixMatch[1].split(''), submitValue: sixMatch[1] }
  }

  return { raw: trimmed, digits: null, submitValue: trimmed }
}

function requestFullscreenSafely() {
  if (typeof document === 'undefined') return
  const el = document.documentElement
  if (!document.fullscreenEnabled || !el.requestFullscreen || document.fullscreenElement) return
  try {
    const promise = el.requestFullscreen({ navigationUI: 'hide' })
    if (promise && typeof promise.catch === 'function') {
      promise.catch(() => {})
    }
  } catch {
    // Ignore fullscreen request errors on unsupported browsers
  }
}

function QRScannerView({
  onScan,
  onSwitchToOTP,
  allowNavigation = true,
  caption = 'Position QR code within the frame to scan',
  resultStatus = null, // null | 'loading' | 'approved' | 'error'
  onDismissResult,
}) {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const rafRef = useRef(null)
  const hasScannedRef = useRef(false)
  const isPausedRef = useRef(false)
  const isMountedRef = useRef(true)
  const onScanRef = useRef(onScan)
  const enteredFullscreenRef = useRef(false)
  const userExitedFullscreenRef = useRef(false)

  const [scannerError, setScannerError] = useState('')
  const [cameraReady, setCameraReady] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    onScanRef.current = onScan
  }, [onScan])

  // Pause decoding while result modal is visible; resume cleanly when dismissed
  useEffect(() => {
    if (resultStatus) {
      isPausedRef.current = true
    } else {
      isPausedRef.current = false
      hasScannedRef.current = false
    }
  }, [resultStatus])

  const requestFullscreen = useCallback((force = false) => {
    if (typeof document === 'undefined') return
    if (!force && userExitedFullscreenRef.current) return
    const el = document.documentElement
    if (!document.fullscreenEnabled || !el.requestFullscreen || document.fullscreenElement) return
    try {
      const promise = el.requestFullscreen({ navigationUI: 'hide' })
      if (promise && typeof promise.then === 'function') {
        promise
          .then(() => {
            enteredFullscreenRef.current = true
            userExitedFullscreenRef.current = false
          })
          .catch(() => {})
      }
    } catch {
      // Ignore fullscreen request errors on unsupported browsers
    }
  }, [])

  // Blend browser top bar, allow clean scroll-to-collapse, and track fullscreen state
  useEffect(() => {
    const root = document.documentElement
    root.classList.add('scanner-immersive-active')

    const themeMeta = document.querySelector('meta[name="theme-color"]')
    const previousTheme = themeMeta?.getAttribute('content') || ''
    if (themeMeta) {
      themeMeta.setAttribute('content', '#2b2723')
    }

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && enteredFullscreenRef.current) {
        enteredFullscreenRef.current = false
        userExitedFullscreenRef.current = true
      }
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange)

    return () => {
      root.classList.remove('scanner-immersive-active')
      if (themeMeta) {
        themeMeta.setAttribute('content', previousTheme || '#f5f4fa')
      }
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
      window.scrollTo(0, 0)
    }
  }, [])

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
  }, [])

  useEffect(() => {
    isMountedRef.current = true
    hasScannedRef.current = false

    let detector = null
    if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
      try {
        detector = new window.BarcodeDetector({ formats: ['qr_code'] })
      } catch {
        detector = null
      }
    }

    let lastScanTime = 0
    let isDetecting = false

    const handleDecoded = (rawValue) => {
      if (!rawValue || hasScannedRef.current || isPausedRef.current || !isMountedRef.current) return
      hasScannedRef.current = true
      isPausedRef.current = true
      try {
        navigator.vibrate?.(60)
      } catch {
        // Ignore vibration failures
      }
      // Keep camera running behind the modal scrim; decoding stays paused until dismissed
      onScanRef.current?.(parseQRPayload(rawValue))
    }

    const scanLoop = async (timestamp) => {
      if (!isMountedRef.current) return

      const video = videoRef.current
      if (
        !isPausedRef.current &&
        !hasScannedRef.current &&
        video &&
        video.readyState >= video.HAVE_ENOUGH_DATA &&
        video.videoWidth > 0 &&
        timestamp - lastScanTime >= 160 &&
        !isDetecting
      ) {
        lastScanTime = timestamp
        isDetecting = true

        try {
          if (detector) {
            const barcodes = await detector.detect(video)
            if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
              handleDecoded(barcodes[0].rawValue)
            }
          } else if (canvasRef.current) {
            const canvas = canvasRef.current
            const maxDim = 640
            const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight))
            const width = Math.max(1, Math.floor(video.videoWidth * scale))
            const height = Math.max(1, Math.floor(video.videoHeight * scale))
            if (canvas.width !== width) canvas.width = width
            if (canvas.height !== height) canvas.height = height

            const ctx = canvas.getContext('2d', { willReadFrequently: true })
            if (ctx) {
              ctx.drawImage(video, 0, 0, width, height)
              const imageData = ctx.getImageData(0, 0, width, height)
              const code = jsQR(imageData.data, imageData.width, imageData.height, {
                inversionAttempts: 'dontInvert',
              })
              if (code?.data) {
                handleDecoded(code.data)
              }
            }
          }
        } catch {
          // If native BarcodeDetector fails unexpectedly, fall back to jsQR on next frame
          detector = null
        } finally {
          isDetecting = false
        }
      }

      if (isMountedRef.current) {
        rafRef.current = requestAnimationFrame(scanLoop)
      }
    }

    const startCamera = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (isMountedRef.current) {
          setScannerError('Camera is not supported in this browser.')
        }
        return
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        })

        if (!isMountedRef.current) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }

        streamRef.current = stream
        const video = videoRef.current
        if (video) {
          video.srcObject = stream
          video.onloadedmetadata = () => {
            if (!isMountedRef.current) return
            video.play()
              .then(() => {
                if (!isMountedRef.current) return
                setCameraReady(true)
                rafRef.current = requestAnimationFrame(scanLoop)
              })
              .catch(() => {
                if (isMountedRef.current) {
                  setScannerError('Tap Retry to start camera preview.')
                }
              })
          }
        }
      } catch (err) {
        if (!isMountedRef.current) return
        if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
          setScannerError('Camera permission denied. Allow camera access or use OTP.')
        } else if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
          setScannerError('No camera found on this device.')
        } else {
          setScannerError('Unable to access camera. Check permissions or use OTP.')
        }
      }
    }

    startCamera()

    return () => {
      isMountedRef.current = false
      stopCamera()
    }
  }, [attempt, stopCamera])

  const handleRetry = () => {
    requestFullscreen(true)
    stopCamera()
    setScannerError('')
    setCameraReady(false)
    setAttempt((n) => n + 1)
  }

  const handleScreenTap = (e) => {
    if (resultStatus) return
    if (e.target.closest('button, a, input, nav')) return
    requestFullscreen(false)
  }

  const handleSwitchToOTP = () => {
    stopCamera()
    if (!userExitedFullscreenRef.current) {
      requestFullscreenSafely()
    }
    onSwitchToOTP?.()
  }

  return (
    <div className="qr-scanner-scroll-host">
      <div
        className="qr-scanner-screen"
        role="main"
        aria-label="QR code scanner"
        onClick={handleScreenTap}
      >
        <video
          ref={videoRef}
          className={`qr-scanner-video${cameraReady ? ' is-ready' : ''}`}
          playsInline
          muted
          autoPlay
        />
        <canvas ref={canvasRef} className="qr-scanner-canvas" aria-hidden="true" />
        <div className="qr-scanner-tint" aria-hidden="true" />

        <div className="qr-scanner-content">
          <div className="qr-scanner-spacer-top" />

          <div className="qr-viewfinder-group">
            <div className="qr-viewfinder" aria-hidden="true">
              <span className="qr-corner qr-corner-tl" />
              <span className="qr-corner qr-corner-tr" />
              <span className="qr-corner qr-corner-bl" />
              <span className="qr-corner qr-corner-br" />
              {!resultStatus && <span className="qr-scan-line" />}
            </div>

            <p className="qr-caption">{caption}</p>

            {scannerError && (
              <div className="qr-scanner-error-box" role="alert">
                <span>{scannerError}</span>
                <button type="button" className="qr-scanner-retry-btn" onClick={handleRetry}>
                  Retry
                </button>
              </div>
            )}
          </div>

          <div className="qr-scanner-spacer-bottom" />

          <div className="qr-use-otp-wrap">
            <button
              type="button"
              className="qr-use-otp-btn"
              onClick={handleSwitchToOTP}
            >
              Use OTP
            </button>
          </div>
        </div>

        <ScannerBottomNav
          isScannerActive
          onScanClick={handleRetry}
          allowNavigation={allowNavigation}
        />

        <ScanResultModal status={resultStatus} onClose={onDismissResult} />
      </div>
    </div>
  )
}

export default QRScannerView
