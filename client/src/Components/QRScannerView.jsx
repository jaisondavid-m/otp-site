import { useEffect, useRef, useState, useCallback } from 'react'
import jsQR from 'jsqr'
import ScannerBottomNav from './ScannerBottomNav.jsx'
import ScanResultModal from './ScanResultModal.jsx'

function parseQRPayload(raw) {
  const trimmed = String(raw || '').trim()
  if (!trimmed) return { raw: '', digits: null, submitValue: '' }

  // 1. JSON payload: check explicit OTP / QR fields in priority order
  try {
    const parsed = JSON.parse(trimmed)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const candidate = String(
        parsed.otp ?? parsed.code ?? parsed.qr_value ?? parsed.qr ?? parsed.value ?? ''
      ).trim()
      if (candidate) {
        return {
          raw: trimmed,
          digits: /^\d{6}$/.test(candidate) ? candidate.split('') : null,
          submitValue: candidate,
        }
      }
    }
  } catch {
    // Not JSON
  }

  // 2. URL payload: check explicit query params
  try {
    const url = new URL(trimmed)
    const param = (
      url.searchParams.get('otp') ||
      url.searchParams.get('code') ||
      url.searchParams.get('qr_value') ||
      url.searchParams.get('qr') ||
      ''
    ).trim()
    if (param) {
      return {
        raw: trimmed,
        digits: /^\d{6}$/.test(param) ? param.split('') : null,
        submitValue: param,
      }
    }
  } catch {
    // Not a URL
  }

  // 3. Plain 6-digit OTP
  if (/^\d{6}$/.test(trimmed)) {
    return { raw: trimmed, digits: trimmed.split(''), submitValue: trimmed }
  }

  // 4. Preserve raw QR value intact (never strip arbitrary 6-digit substrings)
  return { raw: trimmed, digits: null, submitValue: trimmed }
}

function pickCenteredBarcode(barcodes, videoWidth, videoHeight) {
  if (!barcodes || barcodes.length === 0) return null
  const valid = barcodes.filter((b) => b && typeof b.rawValue === 'string' && b.rawValue.trim())
  if (valid.length === 0) return null
  if (valid.length === 1) return valid[0]

  const cx = videoWidth / 2
  const cy = videoHeight / 2
  valid.sort((a, b) => {
    const ab = a.boundingBox
    const bb = b.boundingBox
    const ad = ab ? (ab.x + ab.width / 2 - cx) ** 2 + (ab.y + ab.height / 2 - cy) ** 2 : Infinity
    const bd = bb ? (bb.x + bb.width / 2 - cx) ** 2 + (bb.y + bb.height / 2 - cy) ** 2 : Infinity
    return ad - bd
  })
  return valid[0]
}

function decodeWithJsQR(video, canvas, useCenterCrop) {
  const vw = video.videoWidth
  const vh = video.videoHeight
  if (!vw || !vh) return null

  let sx = 0
  let sy = 0
  let sw = vw
  let sh = vh

  if (useCenterCrop) {
    const cropSize = Math.floor(Math.min(vw, vh) * 0.82)
    sx = Math.floor((vw - cropSize) / 2)
    sy = Math.floor((vh - cropSize) / 2)
    sw = cropSize
    sh = cropSize
  }

  const maxDim = useCenterCrop ? 900 : 720
  const scale = Math.min(1, maxDim / Math.max(sw, sh))
  const width = Math.max(1, Math.floor(sw * scale))
  const height = Math.max(1, Math.floor(sh * scale))

  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height

  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null

  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, width, height)
  const imageData = ctx.getImageData(0, 0, width, height)
  const code = jsQR(imageData.data, imageData.width, imageData.height, {
    inversionAttempts: 'attemptBoth',
  })
  return code?.data || null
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
    let scanTick = 0

    const handleDecoded = (rawValue) => {
      if (!rawValue || hasScannedRef.current || isPausedRef.current || !isMountedRef.current) return
      const payload = parseQRPayload(rawValue)
      if (!payload.submitValue) return
      hasScannedRef.current = true
      isPausedRef.current = true
      try {
        navigator.vibrate?.(60)
      } catch {
        // Ignore vibration failures
      }
      console.info('[QRScan] decoded:', { rawLength: payload.raw.length, isSixDigit: Boolean(payload.digits) })
      // Keep camera running behind the modal scrim; decoding stays paused until dismissed
      onScanRef.current?.(payload)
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
        timestamp - lastScanTime >= 140 &&
        !isDetecting
      ) {
        lastScanTime = timestamp
        isDetecting = true
        scanTick += 1

        try {
          let decoded = null

          if (detector) {
            try {
              const barcodes = await detector.detect(video)
              const match = pickCenteredBarcode(barcodes, video.videoWidth, video.videoHeight)
              if (match?.rawValue) {
                decoded = match.rawValue
              }
            } catch {
              // Native BarcodeDetector failed — permanently fall back to jsQR
              detector = null
            }
          }

          // Always use jsQR when BarcodeDetector is unavailable, or every other frame
          // as a safety fallback for devices where hardware BarcodeDetector returns []
          if (!decoded && canvasRef.current && (!detector || scanTick % 2 === 0)) {
            decoded = decodeWithJsQR(video, canvasRef.current, scanTick % 4 !== 0)
          }

          if (decoded) {
            handleDecoded(decoded)
          }
        } catch {
          // Ignore single-frame decode errors and keep scanning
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

        // Enable continuous autofocus where supported so dense QR codes stay sharp
        const videoTrack = stream.getVideoTracks()[0]
        if (videoTrack?.getCapabilities && videoTrack?.applyConstraints) {
          try {
            const caps = videoTrack.getCapabilities()
            if (Array.isArray(caps.focusMode) && caps.focusMode.includes('continuous')) {
              videoTrack.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {})
            }
          } catch {
            // Ignore unsupported constraints
          }
        }

        streamRef.current = stream
        const video = videoRef.current
        if (video) {
          const beginPlayback = () => {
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

          video.srcObject = stream
          if (video.readyState >= 1) {
            beginPlayback()
          } else {
            video.addEventListener('loadedmetadata', beginPlayback, { once: true })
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
