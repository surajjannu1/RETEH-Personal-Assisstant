import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Lock, 
  Trash2, 
  Eye, 
  FileText, 
  CheckCircle2, 
  Clock, 
  Key, 
  ArrowRight,
  Globe,
  HardDrive,
  Cpu
} from 'lucide-react';

export default function SettingsPrivacy() {
  // Security & Data Isolation
  const [offlineOnly, setOfflineOnly] = useState(true);
  const [telemetry, setTelemetry] = useState(false);
  const [encryptDatabase, setEncryptDatabase] = useState(true);
  const [privacyMode, setPrivacyMode] = useState(false);
  const [cleared, setCleared] = useState(false);

  // Permission Matrices
  const [systemPermissions, setSystemPermissions] = useState({
    fileSystem: true,
    desktop: true,
    camera: false,
    microphone: false,
    clipboard: true
  });

  const [workspacePermissions, setWorkspacePermissions] = useState({
    gmail: true,
    github: true,
    linkedin: true,
    gcalendar: true,
    notion: true
  });

  const [pluginPermissions, setPluginPermissions] = useState({
    webSearch: true,
    codeInterpreter: true,
    githubPlugin: true,
    figma: false,
    slack: false
  });

  const requests = [
    { app: 'Google Chrome', req: 'Requested access to current tab', sub: 'To summarize the webpage content', time: '2m ago', status: 'Approved', scope: 'While using RETEH' },
    { app: 'Gmail', req: 'Requested access to read emails', sub: 'To find recruiter emails', time: '15m ago', status: 'Approved', scope: 'Until session ends' },
    { app: 'Camera', req: 'Requested access to take a photo', sub: 'To take a photo', time: '1h ago', status: 'Denied', scope: 'Always denied' },
    { app: 'Downloads folder', req: 'Requested access', sub: 'To open the file you selected', time: '3h ago', status: 'Limited', scope: 'This time only' },
    { app: 'GitHub', req: 'Requested access to repositories', sub: 'To create issues and read code', time: 'Yesterday', status: 'Approved', scope: 'Until session ends' },
  ];

  const handleClearHistory = () => {
    setCleared(true);
    setTimeout(() => setCleared(false), 2000);
  };

  const togglePermission = (category, key) => {
    if (category === 'system') {
      setSystemPermissions(prev => ({ ...prev, [key]: !prev[key] }));
    } else if (category === 'workspace') {
      setWorkspacePermissions(prev => ({ ...prev, [key]: !prev[key] }));
    } else if (category === 'plugin') {
      setPluginPermissions(prev => ({ ...prev, [key]: !prev[key] }));
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Approved':
        return <span className="badge" style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>• Approved</span>;
      case 'Limited':
        return <span className="badge" style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)', border: '1px solid var(--border-glow)' }}>• Limited</span>;
      case 'Denied':
      default:
        return <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.04)', color: 'var(--text-muted)' }}>• Denied</span>;
    }
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header Banner */}
      <div className="glass-card" style={{
        padding: '20px 24px',
        background: 'var(--badge-bg)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderColor: 'var(--border-glow)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ padding: '12px', borderRadius: '12px', background: 'var(--accent-gradient)', color: '#ffffff' }}>
            <ShieldCheck size={24} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Privacy & Access Controls</h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              Manage app permissions, workspace access, air-gapped security, and data encryption.
            </p>
          </div>
        </div>
        <button className="btn btn-primary">Security Audit →</button>
      </div>

      {/* 1. Data Isolation & Encryption Settings */}
      <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Lock size={20} color="var(--accent-primary)" />
          <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Data Isolation & Security</h3>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>Air-Gapped Offline Mode</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Disable all outgoing external web requests. Rely strictly on local LLMs.</div>
            </div>
            <input type="checkbox" checked={offlineOnly} onChange={e => setOfflineOnly(e.target.checked)} style={{ width: '18px', height: '18px', cursor: 'pointer' }} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>Zero Telemetry Guarantee</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Never collect usage metrics, analytics, or diagnostic logs.</div>
            </div>
            <input type="checkbox" checked={!telemetry} onChange={e => setTelemetry(!e.target.checked)} style={{ width: '18px', height: '18px', cursor: 'pointer' }} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>AES-256 Database Encryption</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Encrypt local SQLite and vector database embeddings at rest.</div>
            </div>
            <input type="checkbox" checked={encryptDatabase} onChange={e => setEncryptDatabase(e.target.checked)} style={{ width: '18px', height: '18px', cursor: 'pointer' }} />
          </div>
        </div>
      </div>

      {/* 2. Permission Matrices Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
        {/* System Access Card */}
        <div className="glass-card" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>System Access</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.8rem' }}>
            {Object.entries({
              fileSystem: 'File System',
              desktop: 'Desktop',
              camera: 'Camera',
              microphone: 'Microphone',
              clipboard: 'Clipboard'
            }).map(([key, label]) => (
              <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>{label}</span>
                <button 
                  onClick={() => togglePermission('system', key)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: systemPermissions[key] ? 'var(--accent-primary)' : 'var(--text-muted)', fontWeight: 600 }}
                >
                  {systemPermissions[key] ? 'Allowed' : 'Blocked'}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Workspaces Card */}
        <div className="glass-card" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Workspaces</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.8rem' }}>
            {Object.entries({
              gmail: 'Gmail',
              github: 'GitHub',
              linkedin: 'LinkedIn',
              gcalendar: 'Google Calendar',
              notion: 'Notion'
            }).map(([key, label]) => (
              <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>{label}</span>
                <button 
                  onClick={() => togglePermission('workspace', key)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: workspacePermissions[key] ? 'var(--accent-primary)' : 'var(--text-muted)', fontWeight: 600 }}
                >
                  {workspacePermissions[key] ? 'Connected' : 'Revoked'}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Session Permissions Card */}
        <div className="glass-card" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Session Permissions</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.8rem' }}>
            <div style={{ padding: '8px', borderRadius: '6px', background: 'var(--badge-bg)' }}>
              <div style={{ fontWeight: 600, color: 'var(--badge-text)' }}>Screen Capture</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Until RETEH is closed</div>
            </div>
            <div style={{ padding: '8px', borderRadius: '6px', background: 'var(--badge-bg)' }}>
              <div style={{ fontWeight: 600, color: 'var(--badge-text)' }}>VS Code Window</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Until RETEH is closed</div>
            </div>
          </div>
        </div>

        {/* Plugin Permissions Card */}
        <div className="glass-card" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Plugin Permissions</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.8rem' }}>
            {Object.entries({
              webSearch: 'Web Search',
              codeInterpreter: 'Code Interpreter',
              githubPlugin: 'GitHub Plugin',
              figma: 'Figma',
              slack: 'Slack'
            }).map(([key, label]) => (
              <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>{label}</span>
                <button 
                  onClick={() => togglePermission('plugin', key)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: pluginPermissions[key] ? 'var(--accent-primary)' : 'var(--text-muted)', fontWeight: 600 }}
                >
                  {pluginPermissions[key] ? 'Allowed' : 'Denied'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Requests Table & Summary Controls */}
      <div style={{ display: 'flex', gap: '24px' }}>
        {/* Recent Requests Table */}
        <div className="glass-card" style={{ flex: 1, padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Recent Permission Requests</h3>
            <button style={{ background: 'none', border: 'none', color: 'var(--accent-primary)', fontSize: '0.8rem', cursor: 'pointer' }}>View All History →</button>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                <th style={{ padding: '12px 16px', fontWeight: 500 }}>Application / Feature</th>
                <th style={{ padding: '12px 16px', fontWeight: 500 }}>Requested Time</th>
                <th style={{ padding: '12px 16px', fontWeight: 500 }}>Decision</th>
                <th style={{ padding: '12px 16px', fontWeight: 500 }}>Duration / Scope</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ fontWeight: 600 }}>{r.app} {r.req}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{r.sub}</div>
                  </td>
                  <td style={{ padding: '14px 16px', color: 'var(--text-muted)' }}>{r.time}</td>
                  <td style={{ padding: '14px 16px' }}>
                    {getStatusBadge(r.status)}
                  </td>
                  <td style={{ padding: '14px 16px', color: 'var(--text-secondary)' }}>{r.scope}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Right Summary & Quick Controls Column */}
        <div style={{ width: '320px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="glass-card" style={{ padding: '20px' }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '14px' }}>Access Summary</h4>
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
              <div style={{ width: '80px', height: '80px', borderRadius: '50%', border: '6px solid var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
                <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>23</span>
                <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>Total</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.8rem' }}>
                <div style={{ color: 'var(--accent-primary)' }}>• Allowed: 15</div>
                <div style={{ color: 'var(--text-secondary)' }}>• Limited: 4</div>
                <div style={{ color: 'var(--text-muted)' }}>• Blocked: 4</div>
              </div>
            </div>
            <button className="btn" style={{ width: '100%', marginTop: '16px', color: 'var(--text-primary)', border: '1px solid var(--border-color)', background: 'rgba(255, 255, 255, 0.05)' }}>
              Revoke All Active Access
            </button>
          </div>

          <div className="glass-card" style={{ padding: '20px', flex: 1 }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '14px' }}>Quick Controls</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', borderRadius: 'var(--radius-md)', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Eye size={16} color="var(--accent-primary)" />
                  <div>
                    <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>Privacy Mode</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Minimize data collection</div>
                  </div>
                </div>
                <input type="checkbox" checked={privacyMode} onChange={(e) => setPrivacyMode(e.target.checked)} style={{ cursor: 'pointer' }} />
              </div>

              {[
                { title: 'Grant One-Time Access', sub: 'Allow access for a single action', icon: Clock },
                { title: 'Manage API Keys', sub: 'View and manage model API keys', icon: Key },
                { title: 'Clear Permission Cache', sub: 'Reset all temporary permissions', icon: Lock },
              ].map((ctrl, idx) => {
                const Icon = ctrl.icon;
                return (
                  <div key={idx} style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid var(--border-color)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '0.8rem',
                    cursor: 'pointer'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <Icon size={16} color="var(--accent-primary)" />
                      <div>
                        <div style={{ fontWeight: 600 }}>{ctrl.title}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{ctrl.sub}</div>
                      </div>
                    </div>
                    <ArrowRight size={14} color="var(--text-muted)" />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Danger Zone: Cache & Memory Purge */}
      <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px', border: '1px solid var(--border-color)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Trash2 size={20} color="var(--accent-primary)" />
          <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Data Purge & Audit Trail</h3>
        </div>

        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Wipe conversational memory, vector index caches, and temporary permission files permanently.
        </p>

        <div style={{ display: 'flex', gap: '14px' }}>
          <button className="btn" onClick={handleClearHistory} style={{ color: 'var(--text-primary)', border: '1px solid var(--border-color)', background: 'rgba(255, 255, 255, 0.04)' }}>
            {cleared ? <CheckCircle2 size={16} /> : <Trash2 size={16} />}
            {cleared ? 'Cleared!' : 'Purge All Chat Memory'}
          </button>
          <button className="btn">
            <FileText size={16} /> Export Audit Log
          </button>
        </div>
      </div>
    </div>
  );
}
