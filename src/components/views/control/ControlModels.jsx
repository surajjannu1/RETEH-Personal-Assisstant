import React, { useState } from 'react';
import { Cpu, Search, Filter, Plus, MoreHorizontal, Sliders, ArrowRight, Play, Upload, Settings, Server, Key, RefreshCw, CheckCircle2 } from 'lucide-react';

export default function ControlModels() {
  const [activeTab, setActiveTab] = useState('all');

  // Integrated Provider & API Key Settings
  const [ollamaHost, setOllamaHost] = useState('http://localhost:11434');
  const [openAiKey, setOpenAiKey] = useState('sk-proj-••••••••••••••••••••••••');
  const [anthropicKey, setAnthropicKey] = useState('sk-ant-api03-••••••••••••••••••••••••');
  const [defaultModel, setDefaultModel] = useState('llama3.1:8b');
  const [embeddingModel, setEmbeddingModel] = useState('nomic-embed-text');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  const handleTestConnection = () => {
    setTesting(true);
    setTestResult(null);
    setTimeout(() => {
      setTesting(false);
      setTestResult('Connected! Ollama v0.1.32 & API endpoints active.');
    }, 1200);
  };

  const stats = [
    { label: 'Total Models', val: '18', sub: '8 enabled' },
    { label: 'Active Models', val: '12', sub: '2 updating' },
    { label: 'Total Requests (24h)', val: '12.4K', sub: '+18% vs yesterday' },
    { label: 'Avg Response Time', val: '1.42s', sub: '-8% vs yesterday' },
    { label: 'Success Rate', val: '96.7%', sub: '+2.4% vs yesterday' },
  ];

  const models = [
    { name: 'GPT-4o', badge: 'Default', tag: 'gpt-4o-2024-05-13', provider: 'OpenAI', status: 'Enabled', perf: '98%', lastUsed: '2m ago' },
    { name: 'GPT-4 Turbo', badge: '', tag: 'gpt-4-turbo-2024-04-09', provider: 'OpenAI', status: 'Enabled', perf: '95%', lastUsed: '15m ago' },
    { name: 'Gemini 1.5 Pro', badge: '', tag: 'gemini-1.5-pro-001', provider: 'Google', status: 'Enabled', perf: '94%', lastUsed: '32m ago' },
    { name: 'Claude 3 Opus', badge: '', tag: 'claude-3-opus-20240229', provider: 'Anthropic', status: 'Enabled', perf: '96%', lastUsed: '1h ago' },
    { name: 'Llama 3 70B', badge: '', tag: 'meta-llama/Meta-Llama-3-70B', provider: 'Meta', status: 'Updating', perf: '0%', lastUsed: '-' },
    { name: 'Mistral Large 2', badge: '', tag: 'mistral-large-2402', provider: 'Mistral AI', status: 'Disabled', perf: '0%', lastUsed: '2d ago' },
    { name: 'Command R+', badge: '', tag: 'command-r-plus', provider: 'Cohere', status: 'Enabled', perf: '93%', lastUsed: '2h ago' },
    { name: 'Phi-3 Medium', badge: '', tag: 'phi-3-medium-4k-instruct', provider: 'Microsoft', status: 'Disabled', perf: '0%', lastUsed: '5d ago' },
  ];

  const filteredModels = models.filter(m => {
    if (activeTab === 'all' || activeTab === 'settings') return true;
    return m.status.toLowerCase() === activeTab;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Enabled':
        return <span className="badge" style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>• Enabled</span>;
      case 'Updating':
        return <span className="badge" style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)', border: '1px solid var(--border-glow)' }}>• Updating</span>;
      case 'Disabled':
      default:
        return <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.04)', color: 'var(--text-muted)' }}>• Disabled</span>;
    }
  };

  const renderProviderSettingsSection = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Local Provider Setup (Ollama) */}
      <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Server size={20} color="var(--accent-purple)" />
            <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Local Provider (Ollama / Llama.cpp)</h3>
          </div>
          <button className="btn" onClick={handleTestConnection} disabled={testing} style={{ fontSize: '0.8rem' }}>
            <RefreshCw size={14} className={testing ? 'spin' : ''} />
            {testing ? 'Ping Endpoint...' : 'Test Connection'}
          </button>
        </div>

        {testResult && (
          <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-md)', background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.3)', color: 'var(--accent-emerald)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle2 size={16} />
            <span>{testResult}</span>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <div style={{ fontWeight: 500, fontSize: '0.85rem', marginBottom: '6px' }}>Ollama Host Address</div>
            <input
              type="text"
              value={ollamaHost}
              onChange={e => setOllamaHost(e.target.value)}
              style={{ width: '100%', padding: '8px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <div style={{ fontWeight: 500, fontSize: '0.85rem', marginBottom: '6px' }}>Primary Chat Model</div>
              <select
                value={defaultModel}
                onChange={e => setDefaultModel(e.target.value)}
                style={{ width: '100%', padding: '8px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
              >
                <option value="llama3.1:8b">Llama 3.1 8B Instruct (Local)</option>
                <option value="mistral-nemo">Mistral Nemo 12B (Local)</option>
                <option value="qwen2.5-coder:14b">Qwen 2.5 Coder 14B (Local)</option>
                <option value="gpt-4o">GPT-4o (Cloud API)</option>
                <option value="claude-3-5-sonnet">Claude 3.5 Sonnet (Cloud API)</option>
              </select>
            </div>

            <div>
              <div style={{ fontWeight: 500, fontSize: '0.85rem', marginBottom: '6px' }}>Vector Embedding Model</div>
              <select
                value={embeddingModel}
                onChange={e => setEmbeddingModel(e.target.value)}
                style={{ width: '100%', padding: '8px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
              >
                <option value="nomic-embed-text">Nomic Embed Text v1.5 (768d)</option>
                <option value="mxbai-embed-large">MXBAI Embed Large (1024d)</option>
                <option value="bge-m3">BGE-M3 Multilingual</option>
                <option value="text-embedding-3-small">OpenAI Text-Embedding-3</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Cloud API Credentials */}
      <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Key size={20} color="var(--accent-purple)" />
          <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Cloud API Credentials</h3>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <div style={{ fontWeight: 500, fontSize: '0.85rem', marginBottom: '6px' }}>OpenAI API Key</div>
            <input
              type="password"
              value={openAiKey}
              onChange={e => setOpenAiKey(e.target.value)}
              style={{ width: '100%', padding: '8px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
            />
          </div>

          <div>
            <div style={{ fontWeight: 500, fontSize: '0.85rem', marginBottom: '6px' }}>Anthropic API Key</div>
            <input
              type="password"
              value={anthropicKey}
              onChange={e => setAnthropicKey(e.target.value)}
              style={{ width: '100%', padding: '8px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
            />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Models</h2>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button 
            className={`btn ${activeTab === 'settings' ? 'btn-primary' : ''}`}
            onClick={() => setActiveTab(prev => prev === 'settings' ? 'all' : 'settings')}
            style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <Settings size={16} />
            Provider Settings & API Keys
          </button>
          <button className="btn btn-primary"><Plus size={16} /> Add Model</button>
        </div>
      </div>

      {/* 5 Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '14px' }}>
        {stats.map((s, idx) => (
          <div key={idx} className="glass-card" style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{s.label}</span>
            <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>{s.val}</div>
            <span style={{ fontSize: '0.7rem', color: 'var(--accent-primary)' }}>{s.sub}</span>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '24px' }}>
        {/* Main Column */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Sub-tabs & Search */}
          <div className="glass-card" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '16px' }}>
              {[
                { id: 'all', label: 'All' },
                { id: 'enabled', label: 'Enabled' },
                { id: 'disabled', label: 'Disabled' },
                { id: 'updating', label: 'Updating' },
                { id: 'settings', label: 'Provider Settings' },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: activeTab === tab.id ? 'var(--text-primary)' : 'var(--text-muted)',
                    fontWeight: activeTab === tab.id ? 600 : 400,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    paddingBottom: '2px',
                    borderBottom: activeTab === tab.id ? '2px solid var(--accent-primary)' : '2px solid transparent'
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            {activeTab !== 'settings' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '220px' }}>
                <Search size={16} color="var(--text-muted)" />
                <input
                  type="text"
                  placeholder="Search models..."
                  style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: '0.85rem', width: '100%' }}
                />
              </div>
            )}
          </div>

          {/* Render Active View or Settings */}
          {activeTab === 'settings' ? (
            renderProviderSettingsSection()
          ) : (
            <>
              {/* Models Table */}
              <div className="glass-card" style={{ overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '12px 16px', fontWeight: 500 }}>Model Name</th>
                      <th style={{ padding: '12px 16px', fontWeight: 500 }}>Provider</th>
                      <th style={{ padding: '12px 16px', fontWeight: 500 }}>Status</th>
                      <th style={{ padding: '12px 16px', fontWeight: 500 }}>Performance</th>
                      <th style={{ padding: '12px 16px', fontWeight: 500 }}>Last Used</th>
                      <th style={{ padding: '12px 16px', fontWeight: 500, textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredModels.map((m, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '14px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{ padding: '8px', borderRadius: '8px', background: 'rgba(99, 102, 241, 0.15)', color: 'var(--accent-indigo)' }}>
                              <Cpu size={18} />
                            </div>
                            <div>
                              <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                                {m.name}
                                {m.badge && <span className="badge badge-purple">{m.badge}</span>}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{m.tag}</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: '14px 16px', color: 'var(--text-secondary)' }}>{m.provider}</td>
                        <td style={{ padding: '14px 16px' }}>{getStatusBadge(m.status)}</td>
                        <td style={{ padding: '14px 16px', width: '160px' }}>
                          {m.perf !== '0%' ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <div style={{ flex: 1, height: '6px', borderRadius: '3px', background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                                <div style={{ width: m.perf, height: '100%', background: 'var(--accent-emerald)' }} />
                              </div>
                              <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>{m.perf}</span>
                            </div>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>0%</span>
                          )}
                        </td>
                        <td style={{ padding: '14px 16px', color: 'var(--text-muted)' }}>{m.lastUsed}</td>
                        <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                          <button className="btn-icon"><MoreHorizontal size={16} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Inline Provider & API Settings Card */}
              {renderProviderSettingsSection()}
            </>
          )}
        </div>

        {/* Right Library & Actions */}
        <div style={{ width: '320px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Performance Chart */}
          <div className="glass-card" style={{ padding: '20px' }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '14px' }}>Model Performance (7 Days)</h4>
            <svg width="100%" height="100" viewBox="0 0 280 100" fill="none">
              <path d="M0 20 L 70 25 L 140 18 L 210 22 L 280 20" stroke="#8b5cf6" strokeWidth="2" fill="none" />
              <path d="M0 40 L 70 38 L 140 42 L 210 35 L 280 40" stroke="#3b82f6" strokeWidth="2" fill="none" />
              <path d="M0 65 L 70 60 L 140 68 L 210 62 L 280 65" stroke="#f59e0b" strokeWidth="2" fill="none" />
            </svg>
            <div style={{ display: 'flex', gap: '12px', fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '8px' }}>
              <span style={{ color: '#8b5cf6' }}>• GPT-4o</span>
              <span style={{ color: '#3b82f6' }}>• Claude 3</span>
              <span style={{ color: '#f59e0b' }}>• Gemini 1.5</span>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="glass-card" style={{ padding: '20px', flex: 1 }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '14px' }}>Quick Actions</h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
              {[
                { title: 'Compare Models', sub: 'Compare perf', icon: Sliders, action: () => {} },
                { title: 'Test Playground', sub: 'Test responses', icon: Play, action: () => {} },
                { title: 'Import Model', sub: 'Custom model', icon: Upload, action: () => {} },
                { title: 'Model Settings', sub: 'Global config', icon: Settings, action: () => setActiveTab('settings') },
              ].map((qa, idx) => {
                const Icon = qa.icon;
                return (
                  <div key={idx} onClick={qa.action} style={{
                    padding: '12px',
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid var(--border-color)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px'
                  }}>
                    <Icon size={16} color="var(--accent-indigo)" />
                    <div style={{ fontWeight: 600, fontSize: '0.8rem' }}>{qa.title}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{qa.sub}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
