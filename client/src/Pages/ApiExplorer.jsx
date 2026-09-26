import { useState, useEffect, useMemo, useRef } from 'react'
import { runApiTest, getTesterAuthInfo } from '../api/auth.js'

const PRESET_ENDPOINTS = [
  {
    category: 'Attendance',
    items: [
      { name: 'Attendance Timings', method: 'GET', url: '/attendance/timing', desc: 'Get college attendance timing & slot schedule' },
      { name: 'My Attendance Status', method: 'GET', url: '/my-attendance', desc: 'Summary of attendance, percentage, and hours' },
    ]
  },
  {
    category: 'Profile & Notifications',
    items: [
      { name: 'Virtual ID / Profile', method: 'GET', url: '/profile/virtual-id', desc: 'User profile, student details, and virtual ID card' },
      { name: 'Notifications Feed', method: 'GET', url: '/notification', desc: 'Recent push notifications and system messages' },
    ]
  },
  {
    category: 'Pending Actions',
    items: [
      { name: 'Pending Actions (Today)', method: 'GET', url: '/activity/pending-action?today=yes', desc: 'Today pending approvals and action tasks' },
      { name: 'Pending Actions (V2)', method: 'GET', url: '/activity/pending-action/v2', desc: 'Full pending actions with category list' },
    ]
  },
  {
    category: 'Activities & Points',
    items: [
      { name: 'Activities (Today)', method: 'GET', url: '/activity?date=today', desc: 'Scheduled activities and classes for today' },
      { name: 'Rewards Leaderboard', method: 'GET', url: '/points/leaderboard?id=6', desc: 'Leaderboard points ranking list' },
      { name: 'Opportunities History', method: 'GET', url: '/points/opportunities/history?id=6', desc: 'Student reward point transaction history' },
    ]
  },
  {
    category: 'Security & OTP',
    items: [
      { name: 'QR / OTP Endpoint', method: 'POST', url: '/qr/otp', body: '{\n  "otp": "123456"\n}', desc: 'Submit OTP code for attendance verification' },
    ]
  }
]

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD']

export default function ApiExplorer() {
  const [method, setMethod] = useState('GET')
  const [url, setUrl] = useState('/attendance/timing')
  const [activeReqTab, setActiveReqTab] = useState('params') // 'params' | 'headers' | 'body' | 'auth' | 'curl'
  const [activeResTab, setActiveResTab] = useState('pretty') // 'pretty' | 'raw' | 'headers' | 'sent'
  
  // Params state
  const [paramsList, setParamsList] = useState([
    { key: '', value: '', enabled: true }
  ])

  // Headers state
  const [headersList, setHeadersList] = useState([
    { key: 'Accept', value: 'application/json, text/plain, */*', enabled: true },
    { key: 'User-Agent', value: 'ps_student/1 CFNetwork/3860.200.71 Darwin/25.1.0', enabled: true },
    { key: 'Content-Type', value: 'application/json', enabled: true }
  ])

  // Custom Cookies state
  const [cookiesList, setCookiesList] = useState([
    { key: '', value: '', enabled: true }
  ])

  // Body state
  const [bodyType, setBodyType] = useState('json') // 'json' | 'raw' | 'none'
  const [bodyContent, setBodyContent] = useState('')

  // Settings
  const [autoAuth, setAutoAuth] = useState(true)
  const [authInfo, setAuthInfo] = useState(null)
  const [loadingAuthInfo, setLoadingAuthInfo] = useState(false)

  // Execution state
  const [loading, setLoading] = useState(false)
  const [response, setResponse] = useState(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  
  // History & Saved Presets
  const [history, setHistory] = useState([])
  const [savedPresets, setSavedPresets] = useState([])
  const [showHistoryModal, setShowHistoryModal] = useState(false)
  const [showSavePresetModal, setShowSavePresetModal] = useState(false)
  const [presetNameInput, setPresetNameInput] = useState('')

  const responseJsonRef = useRef(null)

  // Load session auth metadata & local history
  useEffect(() => {
    fetchAuthInfo()
    try {
      const savedHist = localStorage.getItem('pcdp_api_history')
      if (savedHist) setHistory(JSON.parse(savedHist))

      const savedCustom = localStorage.getItem('pcdp_api_custom_presets')
      if (savedCustom) setSavedPresets(JSON.parse(savedCustom))
    } catch (e) {
      console.error('Failed to load history from localStorage', e)
    }
  }, [])

  const fetchAuthInfo = async () => {
    try {
      setLoadingAuthInfo(true)
      const data = await getTesterAuthInfo()
      setAuthInfo(data)
    } catch (err) {
      console.error('Failed to fetch tester auth info:', err)
    } finally {
      setLoadingAuthInfo(false)
    }
  }

  // Synchronize URL query parameters with paramsList
  const syncParamsToUrl = (newParams) => {
    try {
      const baseUrl = url.split('?')[0]
      const activeParams = newParams.filter(p => p.enabled && p.key.trim() !== '')
      if (activeParams.length === 0) {
        setUrl(baseUrl)
        return
      }
      const searchParams = new URLSearchParams()
      activeParams.forEach(p => searchParams.append(p.key.trim(), p.value))
      const qs = searchParams.toString()
      setUrl(qs ? `${baseUrl}?${qs}` : baseUrl)
    } catch (e) {
      // Ignore URL parsing errors
    }
  }

  // Parse URL query string into paramsList
  const handleUrlChange = (newUrl) => {
    setUrl(newUrl)
    try {
      if (newUrl.includes('?')) {
        const queryString = newUrl.split('?')[1] || ''
        const searchParams = new URLSearchParams(queryString)
        const parsed = []
        searchParams.forEach((val, key) => {
          parsed.push({ key, value: val, enabled: true })
        })
        if (parsed.length > 0) {
          setParamsList(parsed)
        }
      }
    } catch (e) {
      // Ignore
    }
  }

  // Execute Request
  const handleSend = async () => {
    if (!url.trim()) {
      setError('Please enter a target URL or endpoint path')
      return
    }

    setLoading(true)
    setError('')
    setResponse(null)

    // Build headers map
    const headersMap = {}
    headersList.forEach(h => {
      if (h.enabled && h.key.trim()) {
        headersMap[h.key.trim()] = h.value
      }
    })

    // Build custom cookies map
    const cookiesMap = {}
    cookiesList.forEach(c => {
      if (c.enabled && c.key.trim()) {
        cookiesMap[c.key.trim()] = c.value
      }
    })

    const payload = {
      method: method.toUpperCase(),
      url: url.trim(),
      headers: headersMap,
      body: bodyType !== 'none' ? bodyContent : '',
      auto_auth: autoAuth,
      custom_cookies: cookiesMap
    }

    try {
      const resData = await runApiTest(payload)
      setResponse(resData)

      // Save to History
      const histItem = {
        id: Date.now(),
        method: payload.method,
        url: payload.url,
        status: resData.status,
        status_text: resData.status_text,
        time_ms: resData.time_ms,
        timestamp: new Date().toLocaleTimeString(),
        headers: headersMap,
        body: payload.body,
        bodyType,
        autoAuth
      }
      const updatedHistory = [histItem, ...history.slice(0, 29)]
      setHistory(updatedHistory)
      localStorage.setItem('pcdp_api_history', JSON.stringify(updatedHistory))
    } catch (err) {
      setError(err.message || 'Failed to execute API request')
    } finally {
      setLoading(false)
    }
  }

  // Load a preset into current form
  const applyPreset = (preset) => {
    setMethod(preset.method || 'GET')
    handleUrlChange(preset.url)
    if (preset.body) {
      setBodyType('json')
      setBodyContent(preset.body)
    } else {
      setBodyType('none')
      setBodyContent('')
    }
    setActiveReqTab(preset.body ? 'body' : 'params')
  }

  // Save current request as custom preset
  const handleSaveCustomPreset = () => {
    if (!presetNameInput.trim()) return
    const newPreset = {
      id: Date.now(),
      name: presetNameInput.trim(),
      method,
      url,
      body: bodyContent,
      bodyType
    }
    const updated = [newPreset, ...savedPresets]
    setSavedPresets(updated)
    localStorage.setItem('pcdp_api_custom_presets', JSON.stringify(updated))
    setPresetNameInput('')
    setShowSavePresetModal(false)
  }

  const handleDeleteSavedPreset = (id) => {
    const updated = savedPresets.filter(p => p.id !== id)
    setSavedPresets(updated)
    localStorage.setItem('pcdp_api_custom_presets', JSON.stringify(updated))
  }

  const clearHistory = () => {
    setHistory([])
    localStorage.removeItem('pcdp_api_history')
  }

  // Beautify JSON body
  const beautifyJson = () => {
    try {
      const parsed = JSON.parse(bodyContent)
      setBodyContent(JSON.stringify(parsed, null, 2))
    } catch (e) {
      setError('Invalid JSON syntax: ' + e.message)
    }
  }

  // Generate cURL command
  const generatedCurl = useMemo(() => {
    const fullUrl = url.startsWith('http') 
      ? url 
      : `https://ps.bitsathy.ac.in/api/ps_app_v3${url.startsWith('/') ? '' : '/'}${url}`

    let parts = [`curl -X ${method} "${fullUrl}"`]

    // Headers
    headersList.forEach(h => {
      if (h.enabled && h.key.trim()) {
        parts.push(`  -H "${h.key.trim()}: ${h.value}"`)
      }
    })

    // Cookies
    const cookiePairs = []
    if (autoAuth && authInfo) {
      cookiePairs.push(`PS=${authInfo.ps_cookie_masked || 'YOUR_PS_COOKIE'}`)
      cookiePairs.push(`Device-Identifier=${authInfo.device_id || 'YOUR_DEVICE_ID'}`)
    }
    cookiesList.forEach(c => {
      if (c.enabled && c.key.trim()) {
        cookiePairs.push(`${c.key.trim()}=${c.value}`)
      }
    })
    if (cookiePairs.length > 0) {
      parts.push(`  -b "${cookiePairs.join('; ')}"`)
    }

    // Body
    if (bodyType !== 'none' && bodyContent.trim() && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      const escapedBody = bodyContent.replace(/"/g, '\\"')
      parts.push(`  -d "${escapedBody.replace(/\n/g, '')}"`)
    }

    return parts.join(' \\\n')
  }, [method, url, headersList, cookiesList, bodyType, bodyContent, autoAuth, authInfo])

  const copyToClipboard = (text, key) => {
    navigator.clipboard.writeText(text)
    setCopied(key)
    setTimeout(() => setCopied(''), 2000)
  }

  // Helper method badge color
  const getMethodClass = (m) => {
    switch (m.toUpperCase()) {
      case 'GET': return 'badge-method-get'
      case 'POST': return 'badge-method-post'
      case 'PUT': return 'badge-method-put'
      case 'PATCH': return 'badge-method-patch'
      case 'DELETE': return 'badge-method-delete'
      default: return 'badge-method-other'
    }
  }

  // Helper status color
  const getStatusClass = (status) => {
    if (!status) return 'status-muted'
    if (status >= 200 && status < 300) return 'status-success'
    if (status >= 300 && status < 400) return 'status-redirect'
    if (status >= 400 && status < 500) return 'status-client-error'
    return 'status-server-error'
  }

  // Format bytes
  const formatBytes = (bytes) => {
    if (!bytes || bytes === 0) return '0 B'
    if (bytes < 1024) return `${bytes} B`
    return `${(bytes / 1024).toFixed(2)} KB`
  }

  // Filtered response JSON string for search
  const displayedJsonString = useMemo(() => {
    if (!response || !response.json) return ''
    const str = JSON.stringify(response.json, null, 2)
    return str
  }, [response])

  return (
    <div className="api-explorer-page">
      {/* Top Header Banner */}
      <div className="explorer-header-card">
        <div className="explorer-header-left">
          <div className="explorer-title-row">
            <div className="explorer-icon-tag">API</div>
            <div>
              <h1 className="explorer-title">PS API Explorer & Tester</h1>
              <p className="explorer-subtitle">
                Inspect, debug, and test PS mobile app endpoints with automatic session cookie injection
              </p>
            </div>
          </div>
        </div>

        <div className="explorer-header-actions">
          {/* Active Auth Status Badge */}
          <div className={`session-auth-pill ${authInfo?.has_ps_cookie ? 'connected' : 'warning'}`}>
            <span className="pulse-dot"></span>
            <div className="session-auth-text">
              <div className="session-auth-label">
                {authInfo?.has_ps_cookie ? 'PS Session Active' : 'Session Not Detected'}
              </div>
              <div className="session-auth-sub">
                Device: <code>{authInfo?.device_id || 'Unknown'}</code>
              </div>
            </div>
          </div>

          <button 
            type="button" 
            className="btn-ghost-icon" 
            onClick={() => setShowHistoryModal(true)}
            title="Request History"
          >
            <span className="icon">📜</span>
            <span className="btn-label">History ({history.length})</span>
          </button>
        </div>
      </div>

      {/* Preset Endpoints Bar */}
      <div className="explorer-presets-bar">
        <div className="presets-label">
          <span className="icon">⚡</span> Quick Presets:
        </div>
        <div className="presets-chip-scroller">
          {PRESET_ENDPOINTS.flatMap(cat => cat.items).map((item, idx) => (
            <button
              key={idx}
              type="button"
              className={`preset-chip ${url === item.url && method === item.method ? 'active' : ''}`}
              onClick={() => applyPreset(item)}
              title={item.desc}
            >
              <span className={`method-tag ${item.method.toLowerCase()}`}>{item.method}</span>
              <span className="chip-name">{item.name}</span>
            </button>
          ))}
          {savedPresets.map((p) => (
            <button
              key={`saved-${p.id}`}
              type="button"
              className={`preset-chip custom ${url === p.url && method === p.method ? 'active' : ''}`}
              onClick={() => applyPreset(p)}
              title={p.name}
            >
              <span className="custom-star">★</span>
              <span className={`method-tag ${p.method.toLowerCase()}`}>{p.method}</span>
              <span className="chip-name">{p.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Request Control Bar */}
      <div className="request-bar-card">
        <div className="request-bar-top">
          {/* Method Selector */}
          <div className="method-dropdown-wrapper">
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className={`method-select ${getMethodClass(method)}`}
            >
              {HTTP_METHODS.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          {/* URL Input */}
          <div className="url-input-group">
            <span className="url-prefix-label" title="Base URL for relative paths">
              ps_app_v3
            </span>
            <input
              type="text"
              value={url}
              onChange={(e) => handleUrlChange(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  handleSend()
                }
              }}
              placeholder="/attendance/timing or https://ps.bitsathy.ac.in/api/ps_app_v3/..."
              className="url-input"
            />
            {url && (
              <button 
                type="button" 
                className="url-clear-btn" 
                onClick={() => handleUrlChange('')}
                title="Clear URL"
              >
                ✕
              </button>
            )}
          </div>

          {/* Action Buttons */}
          <div className="request-bar-actions">
            <button
              type="button"
              className="btn-save-preset"
              onClick={() => setShowSavePresetModal(true)}
              title="Save current request as preset"
            >
              Save
            </button>

            <button
              type="button"
              onClick={handleSend}
              disabled={loading || !url.trim()}
              className="btn-send-request"
            >
              {loading ? (
                <>
                  <span className="spinner-sm" />
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <span>Send</span>
                  <span className="send-shortcut">Ctrl+↵</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Auto Auth Switch & Info Bar */}
        <div className="auto-auth-banner">
          <label className="auto-auth-toggle">
            <input
              type="checkbox"
              checked={autoAuth}
              onChange={(e) => setAutoAuth(e.target.checked)}
            />
            <span className="toggle-slider"></span>
            <span className="toggle-label">
              <strong>Auto PS App Authentication</strong> (Injects session cookie <code>PS</code> & <code>Device-Identifier</code>)
            </span>
          </label>

          <div className="auto-auth-right">
            <span className="text-muted-sm">
              Base: <code>https://ps.bitsathy.ac.in/api/ps_app_v3</code>
            </span>
          </div>
        </div>
      </div>

      {/* Two Column Workbench Grid (Request vs Response) */}
      <div className="explorer-workbench-grid">
        {/* Left Column: Request Configuration */}
        <div className="workbench-card request-card">
          <div className="workbench-card-header">
            <div className="workbench-tabs">
              <button
                type="button"
                className={`tab-btn ${activeReqTab === 'params' ? 'active' : ''}`}
                onClick={() => setActiveReqTab('params')}
              >
                Params
                {paramsList.filter(p => p.enabled && p.key.trim()).length > 0 && (
                  <span className="tab-badge">{paramsList.filter(p => p.enabled && p.key.trim()).length}</span>
                )}
              </button>
              <button
                type="button"
                className={`tab-btn ${activeReqTab === 'headers' ? 'active' : ''}`}
                onClick={() => setActiveReqTab('headers')}
              >
                Headers
                <span className="tab-badge">{headersList.filter(h => h.enabled && h.key.trim()).length}</span>
              </button>
              <button
                type="button"
                className={`tab-btn ${activeReqTab === 'body' ? 'active' : ''}`}
                onClick={() => setActiveReqTab('body')}
              >
                Body
                {bodyType !== 'none' && bodyContent.trim() && (
                  <span className="tab-badge dot"></span>
                )}
              </button>
              <button
                type="button"
                className={`tab-btn ${activeReqTab === 'auth' ? 'active' : ''}`}
                onClick={() => setActiveReqTab('auth')}
              >
                Auth & Cookies
              </button>
              <button
                type="button"
                className={`tab-btn ${activeReqTab === 'curl' ? 'active' : ''}`}
                onClick={() => setActiveReqTab('curl')}
              >
                cURL
              </button>
            </div>
          </div>

          <div className="workbench-card-body">
            {/* PARAMS TAB */}
            {activeReqTab === 'params' && (
              <div className="tab-content params-content">
                <div className="kv-table-header">
                  <span className="col-enable"></span>
                  <span className="col-key">Key</span>
                  <span className="col-val">Value</span>
                  <span className="col-action"></span>
                </div>
                <div className="kv-table-rows">
                  {paramsList.map((param, index) => (
                    <div key={index} className="kv-row">
                      <div className="col-enable">
                        <input
                          type="checkbox"
                          checked={param.enabled}
                          onChange={(e) => {
                            const updated = [...paramsList]
                            updated[index].enabled = e.target.checked
                            setParamsList(updated)
                            syncParamsToUrl(updated)
                          }}
                        />
                      </div>
                      <div className="col-key">
                        <input
                          type="text"
                          placeholder="Query parameter key"
                          value={param.key}
                          onChange={(e) => {
                            const updated = [...paramsList]
                            updated[index].key = e.target.value
                            setParamsList(updated)
                            syncParamsToUrl(updated)
                          }}
                        />
                      </div>
                      <div className="col-val">
                        <input
                          type="text"
                          placeholder="Value"
                          value={param.value}
                          onChange={(e) => {
                            const updated = [...paramsList]
                            updated[index].value = e.target.value
                            setParamsList(updated)
                            syncParamsToUrl(updated)
                          }}
                        />
                      </div>
                      <div className="col-action">
                        <button
                          type="button"
                          className="btn-icon-del"
                          onClick={() => {
                            const updated = paramsList.filter((_, i) => i !== index)
                            setParamsList(updated.length ? updated : [{ key: '', value: '', enabled: true }])
                            syncParamsToUrl(updated)
                          }}
                          title="Delete parameter"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="kv-table-footer">
                  <button
                    type="button"
                    className="btn-add-row"
                    onClick={() => setParamsList([...paramsList, { key: '', value: '', enabled: true }])}
                  >
                    + Add Parameter
                  </button>
                </div>
              </div>
            )}

            {/* HEADERS TAB */}
            {activeReqTab === 'headers' && (
              <div className="tab-content headers-content">
                <div className="kv-table-header">
                  <span className="col-enable"></span>
                  <span className="col-key">Header Key</span>
                  <span className="col-val">Header Value</span>
                  <span className="col-action"></span>
                </div>
                <div className="kv-table-rows">
                  {headersList.map((header, index) => (
                    <div key={index} className="kv-row">
                      <div className="col-enable">
                        <input
                          type="checkbox"
                          checked={header.enabled}
                          onChange={(e) => {
                            const updated = [...headersList]
                            updated[index].enabled = e.target.checked
                            setHeadersList(updated)
                          }}
                        />
                      </div>
                      <div className="col-key">
                        <input
                          type="text"
                          placeholder="Header Name"
                          value={header.key}
                          onChange={(e) => {
                            const updated = [...headersList]
                            updated[index].key = e.target.value
                            setHeadersList(updated)
                          }}
                        />
                      </div>
                      <div className="col-val">
                        <input
                          type="text"
                          placeholder="Header Value"
                          value={header.value}
                          onChange={(e) => {
                            const updated = [...headersList]
                            updated[index].value = e.target.value
                            setHeadersList(updated)
                          }}
                        />
                      </div>
                      <div className="col-action">
                        <button
                          type="button"
                          className="btn-icon-del"
                          onClick={() => {
                            const updated = headersList.filter((_, i) => i !== index)
                            setHeadersList(updated.length ? updated : [{ key: '', value: '', enabled: true }])
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="kv-table-footer">
                  <button
                    type="button"
                    className="btn-add-row"
                    onClick={() => setHeadersList([...headersList, { key: '', value: '', enabled: true }])}
                  >
                    + Add Header
                  </button>
                  <button
                    type="button"
                    className="btn-text-action"
                    onClick={() => {
                      setHeadersList([
                        { key: 'Accept', value: 'application/json, text/plain, */*', enabled: true },
                        { key: 'User-Agent', value: 'ps_student/1 CFNetwork/3860.200.71 Darwin/25.1.0', enabled: true },
                        { key: 'Accept-Language', value: 'en-IN,en;q=0.9', enabled: true },
                        { key: 'Priority', value: 'u=3, i', enabled: true },
                        { key: 'Accept-Encoding', value: 'identity', enabled: true },
                        { key: 'Content-Type', value: 'application/json', enabled: true }
                      ])
                    }}
                  >
                    Reset PS Mobile App Headers
                  </button>
                </div>
              </div>
            )}

            {/* BODY TAB */}
            {activeReqTab === 'body' && (
              <div className="tab-content body-content">
                <div className="body-mode-bar">
                  <div className="body-type-radios">
                    <label className="radio-label">
                      <input
                        type="radio"
                        name="bodyType"
                        value="none"
                        checked={bodyType === 'none'}
                        onChange={(e) => setBodyType(e.target.value)}
                      />
                      None
                    </label>
                    <label className="radio-label">
                      <input
                        type="radio"
                        name="bodyType"
                        value="json"
                        checked={bodyType === 'json'}
                        onChange={(e) => setBodyType(e.target.value)}
                      />
                      JSON (application/json)
                    </label>
                    <label className="radio-label">
                      <input
                        type="radio"
                        name="bodyType"
                        value="raw"
                        checked={bodyType === 'raw'}
                        onChange={(e) => setBodyType(e.target.value)}
                      />
                      Raw Text
                    </label>
                  </div>

                  {bodyType === 'json' && (
                    <button
                      type="button"
                      className="btn-beautify"
                      onClick={beautifyJson}
                      title="Format JSON"
                    >
                      Prettify JSON
                    </button>
                  )}
                </div>

                {bodyType !== 'none' ? (
                  <textarea
                    rows={12}
                    className="body-editor-textarea"
                    placeholder={bodyType === 'json' ? '{\n  "key": "value"\n}' : 'Raw request payload...'}
                    value={bodyContent}
                    onChange={(e) => setBodyContent(e.target.value)}
                    spellCheck={false}
                  />
                ) : (
                  <div className="empty-body-placeholder">
                    <p>This request does not have a body.</p>
                  </div>
                )}
              </div>
            )}

            {/* AUTH & COOKIES TAB */}
            {activeReqTab === 'auth' && (
              <div className="tab-content auth-content">
                <div className="auth-info-card">
                  <div className="auth-info-header">
                    <h4>PS Mobile App Auth Context</h4>
                    <button type="button" className="btn-refresh-auth" onClick={fetchAuthInfo} disabled={loadingAuthInfo}>
                      {loadingAuthInfo ? 'Refreshing...' : '🔄 Refresh Auth'}
                    </button>
                  </div>
                  <div className="auth-info-grid">
                    <div className="auth-info-item">
                      <span className="label">Device Identifier:</span>
                      <code className="val">{authInfo?.device_id || 'Not found'}</code>
                    </div>
                    <div className="auth-info-item">
                      <span className="label">PS Cookie:</span>
                      <code className="val">{authInfo?.ps_cookie_masked || 'Not found'}</code>
                    </div>
                    <div className="auth-info-item full">
                      <span className="label">Validation Mechanism:</span>
                      <span className="desc">
                        Upstream API validates requests using the <code>Cookie: PS=...; Device-Identifier=...</code> headers paired with standard iOS client User-Agent.
                      </span>
                    </div>
                  </div>
                </div>

                <div className="custom-cookies-section">
                  <div className="section-title-sm">Custom Extra Cookies</div>
                  <div className="kv-table-rows">
                    {cookiesList.map((c, index) => (
                      <div key={index} className="kv-row">
                        <div className="col-enable">
                          <input
                            type="checkbox"
                            checked={c.enabled}
                            onChange={(e) => {
                              const updated = [...cookiesList]
                              updated[index].enabled = e.target.checked
                              setCookiesList(updated)
                            }}
                          />
                        </div>
                        <div className="col-key">
                          <input
                            type="text"
                            placeholder="Cookie Name"
                            value={c.key}
                            onChange={(e) => {
                              const updated = [...cookiesList]
                              updated[index].key = e.target.value
                              setCookiesList(updated)
                            }}
                          />
                        </div>
                        <div className="col-val">
                          <input
                            type="text"
                            placeholder="Cookie Value"
                            value={c.value}
                            onChange={(e) => {
                              const updated = [...cookiesList]
                              updated[index].value = e.target.value
                              setCookiesList(updated)
                            }}
                          />
                        </div>
                        <div className="col-action">
                          <button
                            type="button"
                            className="btn-icon-del"
                            onClick={() => {
                              const updated = cookiesList.filter((_, i) => i !== index)
                              setCookiesList(updated.length ? updated : [{ key: '', value: '', enabled: true }])
                            }}
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="btn-add-row"
                    onClick={() => setCookiesList([...cookiesList, { key: '', value: '', enabled: true }])}
                  >
                    + Add Custom Cookie
                  </button>
                </div>
              </div>
            )}

            {/* CURL TAB */}
            {activeReqTab === 'curl' && (
              <div className="tab-content curl-content">
                <div className="curl-header">
                  <span className="curl-desc">Equivalent cURL command to run in terminal:</span>
                  <button
                    type="button"
                    className="btn-copy-curl"
                    onClick={() => copyToClipboard(generatedCurl, 'curl')}
                  >
                    {copied === 'curl' ? '✓ Copied' : '📋 Copy cURL'}
                  </button>
                </div>
                <pre className="curl-code-box">
                  <code>{generatedCurl}</code>
                </pre>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Response Viewer */}
        <div className="workbench-card response-card">
          <div className="workbench-card-header response-header">
            <div className="workbench-tabs">
              <button
                type="button"
                className={`tab-btn ${activeResTab === 'pretty' ? 'active' : ''}`}
                onClick={() => setActiveResTab('pretty')}
              >
                Pretty JSON
              </button>
              <button
                type="button"
                className={`tab-btn ${activeResTab === 'raw' ? 'active' : ''}`}
                onClick={() => setActiveResTab('raw')}
              >
                Raw Body
              </button>
              <button
                type="button"
                className={`tab-btn ${activeResTab === 'headers' ? 'active' : ''}`}
                onClick={() => setActiveResTab('headers')}
              >
                Headers
                {response?.headers && (
                  <span className="tab-badge">{Object.keys(response.headers).length}</span>
                )}
              </button>
              <button
                type="button"
                className={`tab-btn ${activeResTab === 'sent' ? 'active' : ''}`}
                onClick={() => setActiveResTab('sent')}
              >
                Request Sent
              </button>
            </div>

            {/* Response Meta Chips */}
            {response && (
              <div className="response-meta-chips">
                <span className={`status-badge ${getStatusClass(response.status)}`}>
                  {response.status} {response.status_text || ''}
                </span>
                <span className="meta-chip">
                  ⏱ {response.time_ms} ms
                </span>
                <span className="meta-chip">
                  📦 {formatBytes(response.size_bytes)}
                </span>
              </div>
            )}
          </div>

          <div className="workbench-card-body response-body-area">
            {error && (
              <div className="response-error-banner">
                <div className="error-title">Request Execution Error</div>
                <div className="error-desc">{error}</div>
              </div>
            )}

            {!response && !error && !loading && (
              <div className="response-empty-state">
                <div className="empty-icon">🚀</div>
                <h3>Ready to Send Request</h3>
                <p>Select a preset or enter an endpoint URL and click <strong>Send</strong> (or press Ctrl+Enter).</p>
                <div className="quick-start-tips">
                  <span className="tip-title">Example Endpoints to Try:</span>
                  <ul>
                    <li><code>GET /attendance/timing</code> - Current slot timings</li>
                    <li><code>GET /my-attendance</code> - Attendance percentage</li>
                    <li><code>GET /profile/virtual-id</code> - Student virtual ID details</li>
                    <li><code>GET /notification</code> - App notifications feed</li>
                  </ul>
                </div>
              </div>
            )}

            {loading && (
              <div className="response-loading-state">
                <div className="spinner-large" />
                <p>Sending request to PS App server...</p>
                <span className="text-muted-sm">Auto injecting session token & mobile headers</span>
              </div>
            )}

            {response && !loading && (
              <div className="response-content-wrapper">
                {/* Search & Action Bar */}
                <div className="response-toolbar">
                  {activeResTab === 'pretty' && response.is_json && (
                    <div className="json-search-input-wrap">
                      <input
                        type="text"
                        placeholder="Search inside response JSON..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="json-search-input"
                      />
                      {searchTerm && (
                        <button type="button" className="clear-search-btn" onClick={() => setSearchTerm('')}>
                          ✕
                        </button>
                      )}
                    </div>
                  )}

                  <div className="response-actions-right">
                    <button
                      type="button"
                      className="btn-toolbar"
                      onClick={() => copyToClipboard(response.body || JSON.stringify(response.json, null, 2), 'body')}
                    >
                      {copied === 'body' ? '✓ Copied' : '📋 Copy Body'}
                    </button>
                  </div>
                </div>

                {/* PRETTY JSON */}
                {activeResTab === 'pretty' && (
                  <div className="response-tab-pane">
                    {response.is_json ? (
                      <pre className="json-viewer" ref={responseJsonRef}>
                        <code>{displayedJsonString}</code>
                      </pre>
                    ) : (
                      <div className="non-json-notice">
                        <p>Response is not JSON. Viewing raw body:</p>
                        <pre className="raw-viewer">
                          <code>{response.body || '(empty response)'}</code>
                        </pre>
                      </div>
                    )}
                  </div>
                )}

                {/* RAW BODY */}
                {activeResTab === 'raw' && (
                  <div className="response-tab-pane">
                    <pre className="raw-viewer">
                      <code>{response.body || '(empty response)'}</code>
                    </pre>
                  </div>
                )}

                {/* RESPONSE HEADERS */}
                {activeResTab === 'headers' && (
                  <div className="response-tab-pane">
                    {response.headers && Object.keys(response.headers).length > 0 ? (
                      <table className="headers-table">
                        <thead>
                          <tr>
                            <th>Header</th>
                            <th>Value</th>
                          </tr>
                        </thead>
                        <tbody>
                          {Object.entries(response.headers).map(([k, v]) => (
                            <tr key={k}>
                              <td className="header-key-cell">{k}</td>
                              <td className="header-val-cell">{v}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <p className="text-muted">No response headers returned</p>
                    )}
                  </div>
                )}

                {/* SENT REQUEST DETAILS */}
                {activeResTab === 'sent' && (
                  <div className="response-tab-pane sent-details-pane">
                    <div className="sent-block">
                      <div className="sent-label">Target URL:</div>
                      <code className="sent-code">{response.request_info?.url}</code>
                    </div>
                    <div className="sent-block">
                      <div className="sent-label">HTTP Method:</div>
                      <span className={`method-tag ${response.request_info?.method?.toLowerCase()}`}>
                        {response.request_info?.method}
                      </span>
                    </div>
                    <div className="sent-block">
                      <div className="sent-label">Headers Forwarded:</div>
                      <table className="headers-table">
                        <tbody>
                          {response.request_info?.headers && Object.entries(response.request_info.headers).map(([k, v]) => (
                            <tr key={k}>
                              <td className="header-key-cell">{k}</td>
                              <td className="header-val-cell">{v}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="sent-block">
                      <div className="sent-label">Cookies Forwarded:</div>
                      <table className="headers-table">
                        <tbody>
                          {response.request_info?.cookies && Object.entries(response.request_info.cookies).map(([k, v]) => (
                            <tr key={k}>
                              <td className="header-key-cell">{k}</td>
                              <td className="header-val-cell">
                                {k === 'PS' && v.length > 8 ? `${v.slice(0, 4)}••••••••${v.slice(-4)}` : v}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* History Modal */}
      {showHistoryModal && (
        <div className="modal-overlay" onClick={() => setShowHistoryModal(false)}>
          <div className="modal-box modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-row">
              <h3>Request History</h3>
              <div className="modal-header-actions">
                {history.length > 0 && (
                  <button type="button" className="btn-text-danger" onClick={clearHistory}>
                    Clear All
                  </button>
                )}
                <button type="button" className="btn-modal-close" onClick={() => setShowHistoryModal(false)}>
                  ✕
                </button>
              </div>
            </div>

            <div className="history-modal-body">
              {history.length === 0 ? (
                <p className="empty-history-text">No requests executed yet.</p>
              ) : (
                <div className="history-list">
                  {history.map((item) => (
                    <div
                      key={item.id}
                      className="history-list-item"
                      onClick={() => {
                        applyPreset({
                          method: item.method,
                          url: item.url,
                          body: item.body
                        })
                        setShowHistoryModal(false)
                      }}
                    >
                      <div className="history-item-left">
                        <span className={`method-tag ${item.method.toLowerCase()}`}>{item.method}</span>
                        <span className="history-item-url">{item.url}</span>
                      </div>
                      <div className="history-item-right">
                        {item.status && (
                          <span className={`status-pill-sm ${getStatusClass(item.status)}`}>
                            {item.status}
                          </span>
                        )}
                        <span className="history-item-time">{item.timestamp}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Save Preset Modal */}
      {showSavePresetModal && (
        <div className="modal-overlay" onClick={() => setShowSavePresetModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3>Save Request as Preset</h3>
            <p className="modal-subtext">Save this endpoint and configuration for quick 1-click access:</p>
            <div className="form-group-preset">
              <label>Preset Name</label>
              <input
                type="text"
                placeholder="e.g. My Custom Timing Endpoint"
                value={presetNameInput}
                onChange={(e) => setPresetNameInput(e.target.value)}
                autoFocus
              />
            </div>
            <div className="modal-buttons">
              <button
                type="button"
                className="modal-btn cancel"
                onClick={() => setShowSavePresetModal(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="modal-btn confirm"
                onClick={handleSaveCustomPreset}
                disabled={!presetNameInput.trim()}
              >
                Save Preset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
