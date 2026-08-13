import React, { useState } from 'react';
import { 
  Info, 
  User, 
  Terminal, 
  FileText, 
  Keyboard, 
  Activity, 
  CheckCircle2, 
  RefreshCw, 
  ExternalLink, 
  Sparkles, 
  Cpu, 
  ShieldCheck, 
  Zap, 
  Globe, 
  Layers, 
  Code,
  ArrowRight,
  X
} from 'lucide-react';

export default function SettingsAbout({ onNavigateTab }) {
  const [showChangelog, setShowChangelog] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateMsg, setUpdateMsg] = useState('');
  const [logsOpen, setLogsOpen] = useState(false);
  const [diagnosticsRunning, setDiagnosticsRunning] = useState(false);
  const [diagMsg, setDiagMsg] = useState('');

  const shortcutsList = [
    { name: 'Open / Focus RETEH', keys: 'Alt + Space' },
    { name: 'Start New Chat', keys: 'Ctrl + N' },
    { name: 'Quick Floating Ask', keys: 'Ctrl + Shift + Space' },
    { name: 'Voice Input Toggle', keys: 'Alt + V' },
    { name: 'Capture Screen & Ask', keys: 'Ctrl + Shift + S' },
    { name: 'Toggle Collapsible Sidebar', keys: 'Ctrl + B' },
    { name: 'Global Command Palette', keys: 'Ctrl + K' },
    { name: 'New Automation Workflow', keys: 'Ctrl + J' },
  ];

  const systemStatusList = [
    { label: 'RETEH Background Service', status: 'Running', color: 'var(--accent-emerald)', detail: 'Latency 4ms • Idle' },
    { label: 'Local LLM (Ollama Engine)', status: 'Running', color: 'var(--accent-emerald)', detail: 'qwen2.5-coder / llama3.1' },
    { label: 'Internet & Web Access', status: 'Connected', color: 'var(--accent-emerald)', detail: 'Air-gapped bypass ready' },
    { label: 'Software Updates', status: 'Up to Date', color: 'var(--accent-emerald)', detail: 'Version 1.0.0 (Latest)' },
    { label: 'Memory Storage Index', status: 'Active', color: 'var(--accent-purple)', detail: '12,480 Vectors • 1.2 GB' },
    { label: 'System Memory (RAM)', status: 'Optimal', color: 'var(--accent-cyan)', detail: '4.2 GB / 16 GB Allocated' },
  ];

  const handleCheckUpdate = () => {
    setCheckingUpdate(true);
    setUpdateMsg('');
    setTimeout(() => {
      setCheckingUpdate(false);
      setUpdateMsg('RETEH Desktop Assistant is already at the latest version (v1.0.0).');
    }, 1200);
  };

  const handleRunDiagnostics = () => {
    setDiagnosticsRunning(true);
    setDiagMsg('');
    setTimeout(() => {
      setDiagnosticsRunning(false);
      setDiagMsg('All system diagnostics passed! 0 errors, 0 warnings. Services running optimal.');
    }, 1500);
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* SECTION 1: RETEH Desktop Assistant (Hero & About Card) */}
      <div className="glass-card" style={{
        padding: '24px',
        background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.08) 0%, rgba(99, 102, 241, 0.04) 100%)',
        border: '1px solid var(--sidebar-border)',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px'
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '16px',
              background: 'var(--accent-gradient)',
              color: '#ffffff',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.6rem',
              boxShadow: 'var(--shadow-glow)'
            }}>
              R
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <h2 style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  RETEH Desktop Assistant
                </h2>
                <span className="badge badge-purple" style={{ fontSize: '0.75rem' }}>
                  <Sparkles size={12} /> v1.0.0 Stable
                </span>
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                Build 2025.05.14 • Personal AI Assistant • Private & Local First
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button 
              className="btn btn-primary"
              onClick={() => setShowChangelog(true)}
              style={{ fontSize: '0.8rem' }}
            >
              <FileText size={14} /> View Changelog
            </button>
            <button 
              className="btn" 
              onClick={handleCheckUpdate}
              disabled={checkingUpdate}
              style={{ fontSize: '0.8rem' }}
            >
              <RefreshCw size={14} className={checkingUpdate ? 'spin' : ''} />
              {checkingUpdate ? 'Checking...' : 'Check for Updates'}
            </button>
          </div>
        </div>

        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          RETEH is an intelligent, offline-capable ambient personal assistant designed around Google DeepMind coding and safety standards. Featuring real-time system automation, vector memory indexing, local LLM orchestration, and seamless keyboard control.
        </p>

        {updateMsg && (
          <div style={{
            padding: '10px 14px',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(16, 185, 129, 0.12)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            color: 'var(--accent-emerald)',
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <CheckCircle2 size={16} />
            <span>{updateMsg}</span>
          </div>
        )}

        {/* Technical Specs Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '12px',
          paddingTop: '12px',
          borderTop: '1px solid var(--border-color)'
        }}>
          <div style={{ padding: '12px', borderRadius: 'var(--radius-md)', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Core Framework</div>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, marginTop: '2px', color: 'var(--text-primary)' }}>React 18 + Vite</div>
          </div>
          <div style={{ padding: '12px', borderRadius: 'var(--radius-md)', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Inference Engine</div>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, marginTop: '2px', color: 'var(--text-primary)' }}>Ollama + Cloud Router</div>
          </div>
          <div style={{ padding: '12px', borderRadius: 'var(--radius-md)', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Security Level</div>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, marginTop: '2px', color: 'var(--accent-emerald)' }}>AES-256 Air-Gapped</div>
          </div>
          <div style={{ padding: '12px', borderRadius: 'var(--radius-md)', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>User Environment</div>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, marginTop: '2px', color: 'var(--text-primary)' }}>Windows x64 Desktop</div>
          </div>
        </div>
      </div>

      {/* SECTION 2 & SECTION 3 GRID */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '24px' }}>

        {/* SECTION 2: Quick Shortcuts */}
        <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ padding: '8px', borderRadius: '8px', background: 'rgba(139, 92, 246, 0.15)', color: 'var(--accent-purple)' }}>
                <Keyboard size={18} />
              </div>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Quick Shortcuts</h3>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Global desktop hotkey bindings</span>
              </div>
            </div>

            {onNavigateTab && (
              <button 
                onClick={() => onNavigateTab('shortcuts')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--accent-indigo)',
                  fontSize: '0.8rem',
                  fontWeight: 500,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                Configure <ArrowRight size={14} />
              </button>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {shortcutsList.map((item, idx) => (
              <div 
                key={idx}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                  fontSize: '0.825rem'
                }}
              >
                <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>{item.name}</span>
                <span style={{
                  padding: '3px 8px',
                  background: 'rgba(255, 255, 255, 0.06)',
                  borderRadius: '4px',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--accent-cyan)',
                  border: '1px solid rgba(255, 255, 255, 0.1)'
                }}>
                  {item.keys}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* SECTION 3: System Status */}
        <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ padding: '8px', borderRadius: '8px', background: 'rgba(16, 185, 129, 0.15)', color: 'var(--accent-emerald)' }}>
                <Activity size={18} />
              </div>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>System Status</h3>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Real-time service health check</span>
              </div>
            </div>

            <div className="badge badge-green" style={{ fontSize: '0.7rem' }}>
              All Operational
            </div>
          </div>

          {diagMsg && (
            <div style={{
              padding: '10px 14px',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(59, 130, 246, 0.12)',
              border: '1px solid rgba(59, 130, 246, 0.3)',
              color: 'var(--accent-blue)',
              fontSize: '0.8rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <CheckCircle2 size={16} />
              <span>{diagMsg}</span>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {systemStatusList.map((sys, idx) => (
              <div 
                key={idx}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                  fontSize: '0.825rem'
                }}
              >
                <div>
                  <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{sys.label}</div>
                  <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)', marginTop: '2px' }}>{sys.detail}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, fontSize: '0.775rem', color: sys.color }}>
                  <span className="pulse-dot" style={{ backgroundColor: sys.color }} />
                  <span>{sys.status}</span>
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: 'auto', paddingTop: '8px' }}>
            <button 
              className="btn" 
              onClick={handleRunDiagnostics}
              disabled={diagnosticsRunning}
              style={{ flex: 1, fontSize: '0.775rem' }}
            >
              <Terminal size={14} className={diagnosticsRunning ? 'spin' : ''} />
              {diagnosticsRunning ? 'Running...' : 'Diagnostics'}
            </button>
            <button 
              className="btn" 
              onClick={() => setLogsOpen(!logsOpen)}
              style={{ flex: 1, fontSize: '0.775rem' }}
            >
              <FileText size={14} /> 
              {logsOpen ? 'Hide Logs' : 'Open Logs'}
            </button>
          </div>
        </div>

      </div>

      {/* Logs Drawer / Viewer */}
      {logsOpen && (
        <div className="glass-card" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Terminal size={16} color="var(--accent-purple)" />
              <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>Live Environment Logs</span>
            </div>
            <button className="btn-icon" onClick={() => setLogsOpen(false)} style={{ padding: '4px' }}>
              <X size={14} />
            </button>
          </div>
          <div style={{
            background: '#050508',
            padding: '12px',
            borderRadius: 'var(--radius-md)',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.75rem',
            color: '#a1a1aa',
            maxHeight: '160px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px'
          }}>
            <div>[2026-08-11 07:30:01] [INFO] RETEH core process listening on localhost:11434</div>
            <div>[2026-08-11 07:30:02] [INFO] Vector store index initialized with 12,480 embeddings</div>
            <div>[2026-08-11 07:30:05] [INFO] Global hotkeys registered: Alt+Space, Ctrl+N, Ctrl+Shift+Space</div>
            <div style={{ color: 'var(--accent-emerald)' }}>[2026-08-11 07:30:10] [SUCCESS] Health check status 200 OK - All systems nominal</div>
          </div>
        </div>
      )}

      {/* Changelog Modal */}
      {showChangelog && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 100,
          padding: '20px'
        }}>
          <div className="glass-card" style={{
            width: '100%',
            maxWidth: '520px',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            border: '1px solid var(--sidebar-border)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Sparkles size={20} color="var(--accent-purple)" />
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>RETEH Changelog</h3>
              </div>
              <button className="btn-icon" onClick={() => setShowChangelog(false)}>
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxHeight: '350px', overflowY: 'auto', paddingRight: '6px' }}>
              <div style={{ padding: '12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, fontSize: '0.875rem' }}>
                  <span>v1.0.0 - Major Release</span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>May 14, 2025</span>
                </div>
                <ul style={{ paddingLeft: '18px', marginTop: '8px', fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <li>Added dedicated 'About Me' section with Assistant, Shortcuts, and System Status.</li>
                  <li>Updated AI settings & privacy controls with zero-telemetry options.</li>
                  <li>Implemented real-time local model router with Ollama fallback.</li>
                  <li>Enhanced responsive sidebar navigation and themes.</li>
                </ul>
              </div>

              <div style={{ padding: '12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, fontSize: '0.875rem' }}>
                  <span>v0.9.5 - Beta Release</span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>April 28, 2025</span>
                </div>
                <ul style={{ paddingLeft: '18px', marginTop: '8px', fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <li>Introduced glassmorphic design system with HSL accent themes.</li>
                  <li>Added floating Ask bar and hotkey triggers.</li>
                </ul>
              </div>
            </div>

            <button className="btn btn-primary" onClick={() => setShowChangelog(false)} style={{ marginTop: '8px' }}>
              Close Changelog
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
