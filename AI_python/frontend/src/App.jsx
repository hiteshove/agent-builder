import React, { useState, useEffect } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function App() {
  // Auth state
  const [apiKey, setApiKey] = useState(localStorage.getItem('apiKey') || '');
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  
  // UI state
  const [activeTab, setActiveTab] = useState('upload');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  
  // Registration form
  const [regForm, setRegForm] = useState({ name: '', email: '' });
  
  // Upload state
  const [uploads, setUploads] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  
  // Crawl state
  const [crawlForm, setCrawlForm] = useState({
    name: '',
    start_urls: '',
    max_pages: 50,
    max_depth: 3
  });
  
  // RAG state
  const [ragQuery, setRagQuery] = useState('');
  const [ragResponse, setRagResponse] = useState(null);
  const [ragLoading, setRagLoading] = useState(false);
  
  // Index state
  const [indexStats, setIndexStats] = useState(null);
  
  // Embed code state
  const [embedCode, setEmbedCode] = useState('');

  // Auth headers
  const authHeaders = {
    'Content-Type': 'application/json',
    'X-API-Key': apiKey
  };

  // Check authentication
  useEffect(() => {
    if (apiKey) {
      validateApiKey();
    }
  }, []);

  const validateApiKey = async () => {
    try {
      const res = await fetch(`${API_URL}/users/me`, {
        headers: { 'X-API-Key': apiKey }
      });
      
      if (res.ok) {
        const userData = await res.json();
        setUser(userData);
        setIsAuthenticated(true);
        fetchData();
      } else {
        setIsAuthenticated(false);
        localStorage.removeItem('apiKey');
      }
    } catch (err) {
      console.error('Auth error:', err);
      setIsAuthenticated(false);
    }
  };

  const fetchData = async () => {
    try {
      // Fetch uploads
      const uploadsRes = await fetch(`${API_URL}/uploads`, { headers: authHeaders });
      if (uploadsRes.ok) {
        const data = await uploadsRes.json();
        setUploads(data.uploads || []);
      }
      
      // Fetch index stats
      const statsRes = await fetch(`${API_URL}/index/stats`, { headers: authHeaders });
      if (statsRes.ok) {
        const data = await statsRes.json();
        setIndexStats(data);
      }
    } catch (err) {
      console.error('Fetch error:', err);
    }
  };

  // Register new user
  const registerUser = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    
    try {
      const res = await fetch(`${API_URL}/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(regForm)
      });
      
      if (res.ok) {
        const data = await res.json();
        setApiKey(data.api_key);
        localStorage.setItem('apiKey', data.api_key);
        setUser(data);
        setIsAuthenticated(true);
        setMessage(`Account created! Your API key: ${data.api_key}`);
        fetchData();
      } else {
        const err = await res.json();
        setMessage(`Error: ${err.detail}`);
      }
    } catch (err) {
      setMessage(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Login with API key
  const loginWithKey = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    
    try {
      const res = await fetch(`${API_URL}/users/me`, {
        headers: { 'X-API-Key': apiKey }
      });
      
      if (res.ok) {
        const userData = await res.json();
        localStorage.setItem('apiKey', apiKey);
        setUser(userData);
        setIsAuthenticated(true);
        fetchData();
      } else {
        setMessage('Invalid API key');
      }
    } catch (err) {
      setMessage(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Logout
  const logout = () => {
    setApiKey('');
    setUser(null);
    setIsAuthenticated(false);
    localStorage.removeItem('apiKey');
  };

  // Upload file
  const uploadFile = async (e) => {
    e.preventDefault();
    if (!selectedFile) return;
    
    setLoading(true);
    setMessage('');
    
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      
      const res = await fetch(`${API_URL}/upload`, {
        method: 'POST',
        headers: { 'X-API-Key': apiKey },
        body: formData
      });
      
      if (res.ok) {
        const data = await res.json();
        setMessage(`Upload started: ${data.upload_id}`);
        setSelectedFile(null);
        setTimeout(fetchData, 2000);
      } else {
        const err = await res.json();
        setMessage(`Error: ${err.detail}`);
      }
    } catch (err) {
      setMessage(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Start crawl
  const startCrawl = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    
    try {
      const urls = crawlForm.start_urls.split('\n').filter(u => u.trim());
      
      const res = await fetch(`${API_URL}/crawl`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          name: crawlForm.name,
          start_urls: urls,
          max_pages: parseInt(crawlForm.max_pages),
          max_depth: parseInt(crawlForm.max_depth)
        })
      });
      
      if (res.ok) {
        const data = await res.json();
        setMessage(`Crawl started: ${data.job_id}`);
        setCrawlForm({ name: '', start_urls: '', max_pages: 50, max_depth: 3 });
        setTimeout(fetchData, 2000);
      } else {
        const err = await res.json();
        setMessage(`Error: ${err.detail}`);
      }
    } catch (err) {
      setMessage(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // RAG query
  const submitQuery = async (e) => {
    e.preventDefault();
    if (!ragQuery.trim()) return;
    
    setRagLoading(true);
    setRagResponse(null);
    
    try {
      const res = await fetch(`${API_URL}/query`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ query: ragQuery })
      });
      
      if (res.ok) {
        const data = await res.json();
        setRagResponse(data);
      } else {
        const err = await res.json();
        setMessage(`Error: ${err.detail}`);
      }
    } catch (err) {
      setMessage(`Error: ${err.message}`);
    } finally {
      setRagLoading(false);
    }
  };

  // Get embed code
  const getEmbedCode = async () => {
    try {
      const res = await fetch(`${API_URL}/embed-code`, { headers: authHeaders });
      if (res.ok) {
        const data = await res.json();
        setEmbedCode(data.embed_code);
      }
    } catch (err) {
      console.error('Error getting embed code:', err);
    }
  };

  // Status color
  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return '#10b981';
      case 'processing': return '#3b82f6';
      case 'pending': return '#f59e0b';
      case 'failed': return '#ef4444';
      default: return '#6b7280';
    }
  };

  // Confidence color
  const getConfidenceColor = (confidence) => {
    if (confidence >= 70) return '#10b981';
    if (confidence >= 40) return '#f59e0b';
    return '#ef4444';
  };

  // Polling for updates
  useEffect(() => {
    if (isAuthenticated) {
      const interval = setInterval(fetchData, 5000);
      return () => clearInterval(interval);
    }
  }, [isAuthenticated, apiKey]);

  // ==================== RENDER ====================

  // Login/Register Screen
  if (!isAuthenticated) {
    return (
      <div className="app">
        <div className="auth-container">
          <div className="auth-box">
            <h1>🕷️ Crawler + RAG Portal</h1>
            <p>Create your account or login with API key</p>
            
            {message && <div className="message">{message}</div>}
            
            <div className="auth-tabs">
              <button 
                className={`auth-tab ${activeTab === 'register' ? 'active' : ''}`}
                onClick={() => setActiveTab('register')}
              >
                Register
              </button>
              <button 
                className={`auth-tab ${activeTab === 'login' ? 'active' : ''}`}
                onClick={() => setActiveTab('login')}
              >
                Login
              </button>
            </div>
            
            {activeTab === 'register' ? (
              <form onSubmit={registerUser} className="auth-form">
                <input
                  type="text"
                  placeholder="Your Name"
                  value={regForm.name}
                  onChange={(e) => setRegForm({...regForm, name: e.target.value})}
                  required
                />
                <input
                  type="email"
                  placeholder="Email Address"
                  value={regForm.email}
                  onChange={(e) => setRegForm({...regForm, email: e.target.value})}
                  required
                />
                <button type="submit" disabled={loading}>
                  {loading ? 'Creating...' : 'Create Account'}
                </button>
              </form>
            ) : (
              <form onSubmit={loginWithKey} className="auth-form">
                <input
                  type="text"
                  placeholder="API Key (sk-...)"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  required
                />
                <button type="submit" disabled={loading}>
                  {loading ? 'Logging in...' : 'Login'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Main Dashboard
  return (
    <div className="app">
      <header className="header">
        <div className="header-content">
          <h1>🕷️ Crawler + RAG Portal</h1>
          <p>Welcome, {user?.name || 'User'}</p>
        </div>
        <div className="header-stats">
          {indexStats && (
            <>
              <span className="stat"><strong>{indexStats.total_chunks || 0}</strong> Chunks</span>
              <span className="stat"><strong>{indexStats.unique_pages || 0}</strong> Pages</span>
            </>
          )}
          <button onClick={logout} className="btn-logout">Logout</button>
        </div>
      </header>

      <nav className="tabs">
        <button className={`tab ${activeTab === 'upload' ? 'active' : ''}`} onClick={() => setActiveTab('upload')}>
          📤 Upload
        </button>
        <button className={`tab ${activeTab === 'crawl' ? 'active' : ''}`} onClick={() => setActiveTab('crawl')}>
          🕷️ Crawl
        </button>
        <button className={`tab ${activeTab === 'query' ? 'active' : ''}`} onClick={() => setActiveTab('query')}>
          🤖 Query
        </button>
        <button className={`tab ${activeTab === 'embed' ? 'active' : ''}`} onClick={() => { setActiveTab('embed'); getEmbedCode(); }}>
          📱 Embed
        </button>
        <button className={`tab ${activeTab === 'settings' ? 'active' : ''}`} onClick={() => setActiveTab('settings')}>
          ⚙️ Settings
        </button>
      </nav>

      <main className="main-content">
        {message && <div className="message-bar">{message}</div>}

        {/* UPLOAD TAB */}
        {activeTab === 'upload' && (
          <div className="tab-content">
            <div className="panel">
              <h2>Upload CSV or PDF</h2>
              <form onSubmit={uploadFile} className="upload-form">
                <div className="file-input-wrapper">
                  <input
                    type="file"
                    accept=".csv,.pdf,.txt"
                    onChange={(e) => setSelectedFile(e.target.files[0])}
                  />
                  {selectedFile && <p className="file-name">{selectedFile.name}</p>}
                </div>
                <button type="submit" disabled={loading || !selectedFile}>
                  {loading ? 'Uploading...' : 'Upload & Index'}
                </button>
              </form>
              <p className="hint">Supported: CSV, PDF, TXT files</p>
            </div>

            <div className="panel">
              <h2>Your Uploads ({uploads.length})</h2>
              <div className="uploads-list">
                {uploads.length === 0 ? (
                  <p className="empty">No uploads yet</p>
                ) : (
                  uploads.map(upload => (
                    <div key={upload.upload_id} className="upload-item">
                      <div className="upload-info">
                        <strong>{upload.filename}</strong>
                        <span className="upload-type">{upload.file_type.toUpperCase()}</span>
                      </div>
                      <div className="upload-meta">
                        <span 
                          className="status-badge"
                          style={{ backgroundColor: getStatusColor(upload.status) }}
                        >
                          {upload.status}
                        </span>
                        <span>{upload.pages_indexed} chunks</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* CRAWL TAB */}
        {activeTab === 'crawl' && (
          <div className="tab-content">
            <div className="panel">
              <h2>Create Web Crawl</h2>
              <form onSubmit={startCrawl} className="crawl-form">
                <div className="form-group">
                  <label>Job Name</label>
                  <input
                    type="text"
                    value={crawlForm.name}
                    onChange={(e) => setCrawlForm({...crawlForm, name: e.target.value})}
                    placeholder="My Website Crawl"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Start URLs (one per line)</label>
                  <textarea
                    value={crawlForm.start_urls}
                    onChange={(e) => setCrawlForm({...crawlForm, start_urls: e.target.value})}
                    placeholder="https://example.com"
                    rows={4}
                    required
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Max Pages</label>
                    <input
                      type="number"
                      value={crawlForm.max_pages}
                      onChange={(e) => setCrawlForm({...crawlForm, max_pages: e.target.value})}
                      min={1}
                      max={500}
                    />
                  </div>
                  <div className="form-group">
                    <label>Max Depth</label>
                    <input
                      type="number"
                      value={crawlForm.max_depth}
                      onChange={(e) => setCrawlForm({...crawlForm, max_depth: e.target.value})}
                      min={1}
                      max={10}
                    />
                  </div>
                </div>
                <button type="submit" disabled={loading}>
                  {loading ? 'Starting...' : '🕷️ Start Crawl'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* QUERY TAB */}
        {activeTab === 'query' && (
          <div className="tab-content">
            <div className="panel">
              <h2>Ask a Question</h2>
              <form onSubmit={submitQuery} className="query-form">
                <textarea
                  value={ragQuery}
                  onChange={(e) => setRagQuery(e.target.value)}
                  placeholder="What would you like to know?"
                  rows={3}
                  required
                />
                <button type="submit" disabled={ragLoading}>
                  {ragLoading ? 'Thinking...' : '🤖 Ask'}
                </button>
              </form>
            </div>

            {ragResponse && (
              <div className="panel response-panel">
                <div className="response-header">
                  <h2>Answer</h2>
                  <div className="response-badges">
                    {ragResponse.cache_hit && (
                      <span className="cache-badge">
                        ⚡ CACHED ({ragResponse.cache_hit_type})
                      </span>
                    )}
                    {ragResponse.guardrail_triggered && (
                      <span className="guardrail-badge">
                        🛡️ Guardrail
                      </span>
                    )}
                    <span 
                      className="confidence-badge"
                      style={{ backgroundColor: getConfidenceColor(ragResponse.confidence) }}
                    >
                      {ragResponse.confidence}%
                    </span>
                  </div>
                </div>
                <div className="answer-content">
                  <p>{ragResponse.answer}</p>
                </div>
                {ragResponse.guardrail_triggered && ragResponse.guardrail_reason && (
                  <div className="guardrail-info">
                    <strong>⚠️ Guardrail:</strong> {ragResponse.guardrail_reason}
                  </div>
                )}
                {ragResponse.sources?.length > 0 && (
                  <div className="sources">
                    <h3>Sources ({ragResponse.sources.length})</h3>
                    {ragResponse.sources.map((src, i) => (
                      <div key={i} className="source-item">
                        <strong>{src.title}</strong>
                        <span className="relevance">{(src.relevance_score * 100).toFixed(0)}%</span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="response-meta">
                  <span>Tokens: {ragResponse.tokens_used}</span>
                  <span>Latency: {ragResponse.latency_ms}ms</span>
                  <span>Grounded: {ragResponse.grounded ? '✅' : '❌'}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* EMBED TAB */}
        {activeTab === 'embed' && (
          <div className="tab-content">
            <div className="panel">
              <h2>JavaScript Embed Code</h2>
              <p>Copy this code and paste it into your website to add the AI chat widget.</p>
              
              <div className="embed-preview">
                <h3>Your API Key</h3>
                <code className="api-key-display">{apiKey}</code>
                <p className="hint">Keep this key secret! Anyone with this key can query your data.</p>
              </div>
              
              {embedCode ? (
                <div className="embed-code-container">
                  <h3>Embed Code</h3>
                  <textarea
                    readOnly
                    value={embedCode}
                    className="embed-code"
                    rows={20}
                  />
                  <button onClick={() => { navigator.clipboard.writeText(embedCode); setMessage('Copied!'); }}>
                    📋 Copy Code
                  </button>
                </div>
              ) : (
                <button onClick={getEmbedCode}>Generate Embed Code</button>
              )}
            </div>
          </div>
        )}

        {/* SETTINGS TAB */}
        {activeTab === 'settings' && (
          <div className="tab-content">
            <div className="panel">
              <h2>Account Settings</h2>
              <div className="settings-info">
                <p><strong>User ID:</strong> {user?.user_id}</p>
                <p><strong>Name:</strong> {user?.name}</p>
                <p><strong>Email:</strong> {user?.email}</p>
                <p><strong>Plan:</strong> {user?.plan}</p>
                <p><strong>Total Uploads:</strong> {user?.total_uploads}</p>
                <p><strong>Total Queries:</strong> {user?.total_queries}</p>
                <p><strong>Pages Indexed:</strong> {user?.total_pages_indexed}</p>
              </div>
            </div>
            
            <div className="panel">
              <h2>API Key</h2>
              <code className="api-key-display">{apiKey}</code>
              <p className="hint">Use this key to authenticate API requests and in your embed code.</p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
