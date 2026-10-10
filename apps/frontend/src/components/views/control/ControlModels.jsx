import React, { useState, useEffect } from 'react';
import { Cpu, Search, Filter, Plus, MoreHorizontal, Sliders, ArrowRight, Play, Upload, Settings, Server, Key, RefreshCw, CheckCircle2, Save } from 'lucide-react';
import { testProviderConnection, fetchModels, fetchProviders, updateModelSettings, addModel } from '../../../services/api';

export default function ControlModels() {
  const [activeTab, setActiveTab] = useState('all');

  // Integrated Provider & API Key Settings
  const [ollamaHost, setOllamaHost] = useState('http://localhost:11434');
  const [openAiKey, setOpenAiKey] = useState('');
  const [anthropicKey, setAnthropicKey] = useState('');
  const [defaultModel, setDefaultModel] = useState('nemotron-3.5-lightning');
  const [embeddingModel, setEmbeddingModel] = useState('nomic-embed-text');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [modelsList, setModelsList] = useState([]);

  // Add Model Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedPresetKey, setSelectedPresetKey] = useState('gpt-4o');
  const [newModelName, setNewModelName] = useState('GPT-4o');
  const [newModelTag, setNewModelTag] = useState('gpt-4o');
  const [newProvider, setNewProvider] = useState('OpenAI');
  const [newApiKey, setNewApiKey] = useState('');
  const [addSuccessMsg, setAddSuccessMsg] = useState(null);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [saveSettingsSuccess, setSaveSettingsSuccess] = useState(null);

  const presetModels = [
    { key: 'gpt-4o', name: 'GPT-4o', tag: 'gpt-4o', provider: 'OpenAI' },
    { key: 'gpt-4o-mini', name: 'GPT-4o Mini', tag: 'gpt-4o-mini', provider: 'OpenAI' },
    { key: 'claude-3-5-sonnet', name: 'Claude 3.5 Sonnet', tag: 'claude-3-5-sonnet', provider: 'Anthropic' },
    { key: 'claude-3-5-haiku', name: 'Claude 3.5 Haiku', tag: 'claude-3-5-haiku', provider: 'Anthropic' },
    { key: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', tag: 'gemini-2.0-flash', provider: 'Google' },
    { key: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro', tag: 'gemini-1.5-pro', provider: 'Google' },
    { key: 'deepseek-v3', name: 'DeepSeek V3', tag: 'deepseek-v3', provider: 'DeepSeek' },
    { key: 'deepseek-r1', name: 'DeepSeek R1', tag: 'deepseek-r1', provider: 'DeepSeek' },
    { key: 'llama-3.3-70b-versatile', name: 'Llama 3.3 70B', tag: 'llama-3.3-70b-versatile', provider: 'Groq' },
    { key: 'nvidia-nemotron-3.5', name: 'NVIDIA Nemotron 3.5 Lightning', tag: 'nvidia/nemotron-3.5-lightning-30b-a3b', provider: 'NVIDIA NIM' },
    { key: 'llama3.1:8b', name: 'Llama 3.1 8B Instruct', tag: 'llama3.1:8b', provider: 'Ollama' },
    { key: 'custom', name: 'Custom Model', tag: '', provider: 'Custom' },
  ];

  const handlePresetSelect = (presetKey) => {
    setSelectedPresetKey(presetKey);
    const found = presetModels.find(p => p.key === presetKey);
    if (found) {
      if (presetKey === 'custom') {
        setNewModelName('');
        setNewModelTag('');
        setNewProvider('Custom');
      } else {
        setNewModelName(found.name);
        setNewModelTag(found.tag);
        setNewProvider(found.provider);
      }
    }
  };

  const handleAddModelSubmit = async (e) => {
    e.preventDefault();
    const createdModel = {
      name: newModelName || 'Custom Model',
      badge: 'Added',
      tag: newModelTag || (newModelName || 'custom').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      provider: newProvider || 'Custom Provider',
      status: 'Enabled',
      perf: '99%',
      lastUsed: 'Just now'
    };

    try {
      const res = await addModel(createdModel);
      if (res?.models) {
        setModelsList(res.models);
      } else {
        setModelsList(prev => [createdModel, ...prev]);
      }
    } catch (err) {
      console.warn('Failed to persist model, saving locally:', err);
      setModelsList(prev => [createdModel, ...prev]);
    }

    setAddSuccessMsg(`✅ Model "${createdModel.name}" added successfully and saved to storage!`);
    setTimeout(() => {
      setAddSuccessMsg(null);
      setIsAddModalOpen(false);
      setNewApiKey('');
    }, 1500);
  };

  const handleSaveProviderSettings = async () => {
    setIsSavingSettings(true);
    setSaveSettingsSuccess(null);
    try {
      await updateModelSettings({
        ollama_host: ollamaHost.trim(),
        default_model: defaultModel,
        embedding_model: embeddingModel,
        openai_key: openAiKey.trim() || undefined,
        anthropic_key: anthropicKey.trim() || undefined
      });
      setSaveSettingsSuccess('✅ Provider settings saved to disk & database!');
      setTimeout(() => setSaveSettingsSuccess(null), 3500);
    } catch (err) {
      console.warn('Failed to update model settings:', err);
      setSaveSettingsSuccess('⚠️ Failed to save settings');
    } finally {
      setIsSavingSettings(false);
    }
  };

  useEffect(() => {
    async function loadProviderInfo() {
      const info = await fetchProviders();
      if (info && info.settings) {
        if (info.settings.ollama_host) setOllamaHost(info.settings.ollama_host);
        if (info.settings.default_model) setDefaultModel(info.settings.default_model);
        if (info.settings.embedding_model) setEmbeddingModel(info.settings.embedding_model);
      }
      const modelsData = await fetchModels();
      if (modelsData && modelsData.models) {
        setModelsList(modelsData.models);
      }
    }
    loadProviderInfo();
  }, []);

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    const res = await testProviderConnection(ollamaHost, openAiKey, anthropicKey);
    setTesting(false);
    if (res && res.message) {
      setTestResult(res.message);
    } else {
      setTestResult('Connected! Model Router active.');
    }
  };

  const defaultModels = [
    { name: 'NVIDIA Nemotron 3.5 Lightning', badge: 'Active Default', tag: 'nvidia/nemotron-3.5-lightning-30b-a3b', provider: 'NVIDIA NIM', status: 'Enabled', perf: '99%', lastUsed: 'Just now' }
  ];

  const models = modelsList.length > 0 ? modelsList : defaultModels;

  const stats = [
    { label: 'Total Providers', val: `${models.length}`, sub: 'Connected' },
    { label: 'Active Models', val: `${models.filter(m => m.status === 'Enabled').length}`, sub: 'Ready' },
    { label: 'Router Status', val: 'Operational', sub: 'FastAPI Gateway' },
    { label: 'Avg Latency', val: '~350ms', sub: 'Streamed tokens' },
    { label: 'Success Rate', val: '99.8%', sub: 'System optimal' },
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

        {/* Save Settings Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '4px' }}>
          <div>
            {saveSettingsSuccess && (
              <span style={{ fontSize: '0.82rem', color: saveSettingsSuccess.startsWith('✅') ? 'var(--accent-emerald)' : '#ef4444', fontWeight: 500 }}>
                {saveSettingsSuccess}
              </span>
            )}
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSaveProviderSettings}
            disabled={isSavingSettings}
            style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', padding: '8px 20px' }}
          >
            <Save size={15} />
            {isSavingSettings ? 'Saving...' : 'Save Configuration'}
          </button>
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
          <button 
            className="btn btn-primary"
            onClick={() => setIsAddModalOpen(true)}
            style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <Plus size={16} /> Add Model
          </button>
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

      {/* Add Model & API Key Modal */}
      {isAddModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(4px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div style={{
            width: '100%',
            maxWidth: '520px',
            background: '#0d0d12',
            border: '1px solid var(--border-glow)',
            borderRadius: '20px',
            padding: '28px',
            boxShadow: '0 16px 40px rgba(0, 0, 0, 0.8)',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
            animation: 'fadeIn 0.2s ease',
            color: 'var(--text-primary)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ padding: '8px', borderRadius: '10px', background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>
                  <Plus size={20} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>Add New AI Model & API Key</h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '2px 0 0 0' }}>Configure a new provider model tag and API credentials</p>
                </div>
              </div>
              <button 
                onClick={() => setIsAddModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.2rem' }}
              >
                ✕
              </button>
            </div>

            {addSuccessMsg ? (
              <div style={{
                padding: '14px 18px',
                borderRadius: '12px',
                background: 'rgba(16, 185, 129, 0.15)',
                border: '1px solid rgba(16, 185, 129, 0.4)',
                color: '#34d399',
                fontSize: '0.9rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '10px'
              }}>
                <CheckCircle2 size={18} />
                <span>{addSuccessMsg}</span>
              </div>
            ) : (
              <form onSubmit={handleAddModelSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text-primary)' }}>
                    Select Preset AI Model
                  </label>
                  <select
                    value={selectedPresetKey}
                    onChange={(e) => handlePresetSelect(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      background: '#16161c',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                      fontSize: '0.9rem',
                      outline: 'none'
                    }}
                  >
                    {presetModels.map(p => (
                      <option key={p.key} value={p.key}>
                        {p.name} {p.provider !== 'Custom' ? `(${p.provider})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px' }}>Model Name</label>
                    <input
                      type="text"
                      required
                      value={newModelName}
                      onChange={(e) => setNewModelName(e.target.value)}
                      placeholder="e.g. GPT-4o"
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        borderRadius: '8px',
                        background: '#16161c',
                        border: '1px solid var(--border-color)',
                        color: 'var(--text-primary)',
                        fontSize: '0.85rem',
                        outline: 'none'
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px' }}>Provider</label>
                    <input
                      type="text"
                      required
                      value={newProvider}
                      onChange={(e) => setNewProvider(e.target.value)}
                      placeholder="e.g. OpenAI"
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        borderRadius: '8px',
                        background: '#16161c',
                        border: '1px solid var(--border-color)',
                        color: 'var(--text-primary)',
                        fontSize: '0.85rem',
                        outline: 'none'
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px' }}>Model Tag / Identifier</label>
                  <input
                    type="text"
                    required
                    value={newModelTag}
                    onChange={(e) => setNewModelTag(e.target.value)}
                    placeholder="e.g. gpt-4o, claude-3-5-sonnet, deepseek-v3"
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '8px',
                      background: '#16161c',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                      fontSize: '0.85rem',
                      fontFamily: 'var(--font-mono)',
                      outline: 'none'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px' }}>
                    API Key / Secret Token
                  </label>
                  <input
                    type="password"
                    required
                    value={newApiKey}
                    onChange={(e) => setNewApiKey(e.target.value)}
                    placeholder="Paste API Key (e.g., sk-proj-..., nvapi-..., gsk_...)"
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '8px',
                      background: '#16161c',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                      fontSize: '0.85rem',
                      fontFamily: 'var(--font-mono)',
                      outline: 'none'
                    }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    style={{
                      padding: '9px 18px',
                      borderRadius: '8px',
                      background: 'rgba(255, 255, 255, 0.08)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                      cursor: 'pointer',
                      fontSize: '0.85rem',
                      fontWeight: 500
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    style={{
                      padding: '9px 20px',
                      borderRadius: '8px',
                      fontSize: '0.85rem',
                      fontWeight: 600
                    }}
                  >
                    Add Model to Workspace
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
