import React, { useState } from 'react';
import { 
  Code2, 
  Terminal, 
  Info, 
  Folder, 
  RotateCw, 
  Plus, 
  Edit2, 
  Trash2, 
  RotateCcw, 
  Check, 
  Key, 
  Cpu, 
  Layers, 
  Activity, 
  Copy, 
  FileText, 
  AlertTriangle 
} from 'lucide-react';

export default function SettingsDeveloper() {
  const [subTab, setSubTab] = useState('settings');

  // Developer Mode & Debugging states
  const [developerMode, setDeveloperMode] = useState(true);
  const [logLevel, setLogLevel] = useState('Info');
  const [logToFile, setLogToFile] = useState(true);
  const [includeSystemLogs, setIncludeSystemLogs] = useState(false);

  // Experimental Features states
  const [newUiRenderer, setNewUiRenderer] = useState(true);
  const [parallelProcessing, setParallelProcessing] = useState(true);
  const [advancedMemoryManager, setAdvancedMemoryManager] = useState(false);

  // Environment Variables state
  const [envVars, setEnvVars] = useState([
    { id: 1, key: 'RETEH_DEBUG_MODE', value: 'true' },
    { id: 2, key: 'RETEH_MAX_PARALLEL_TASKS', value: '4' },
  ]);

  const [isAddVarOpen, setIsAddVarOpen] = useState(false);
  const [newVarKey, setNewVarKey] = useState('');
  const [newVarVal, setNewVarVal] = useState('');
  const [savedMessage, setSavedMessage] = useState(false);

  // API Access states
  const [apiKey, setApiKey] = useState('reteh_sk_live_99f823a81290bcda45');
  const [copiedKey, setCopiedKey] = useState(false);

  const handleReset = () => {
    setDeveloperMode(true);
    setLogLevel('Info');
    setLogToFile(true);
    setIncludeSystemLogs(false);
    setNewUiRenderer(true);
    setParallelProcessing(true);
    setAdvancedMemoryManager(false);
  };

  const handleSave = () => {
    setSavedMessage(true);
    setTimeout(() => setSavedMessage(false), 3000);
  };

  const handleAddVariable = (e) => {
    e.preventDefault();
    if (!newVarKey.trim()) return;
    setEnvVars([
      ...envVars,
      { id: Date.now(), key: newVarKey.trim(), value: newVarVal.trim() }
    ]);
    setNewVarKey('');
    setNewVarVal('');
    setIsAddVarOpen(false);
  };

  const handleDeleteVariable = (id) => {
    setEnvVars(envVars.filter(v => v.id !== id));
  };

  const handleCopyApiKey = () => {
    navigator.clipboard.writeText(apiKey);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  const ToggleSwitch = ({ checked, onChange }) => (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      style={{
        width: '44px',
        height: '24px',
        borderRadius: '12px',
        background: checked ? 'var(--accent-gradient, #6366f1)' : 'rgba(255, 255, 255, 0.12)',
        border: '1px solid var(--border-color)',
        position: 'relative',
        cursor: 'pointer',
        transition: 'all 0.25s ease',
        outline: 'none',
        padding: '2px'
      }}
    >
      <div
        style={{
          width: '18px',
          height: '18px',
          borderRadius: '50%',
          background: '#ffffff',
          position: 'absolute',
          top: '2px',
          left: checked ? '22px' : '2px',
          transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
          boxShadow: '0 2px 4px rgba(0, 0, 0, 0.3)'
        }}
      />
    </button>
  );

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {savedMessage && (
        <div className="glass-card" style={{ padding: '12px 16px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', color: '#34d399', borderRadius: 'var(--radius-md)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Check size={16} /> Developer settings saved successfully!
        </div>
      )}

      {/* Header section */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{ padding: '10px', borderRadius: '10px', background: 'var(--badge-bg)', color: 'var(--accent-primary)' }}>
          <Code2 size={22} />
        </div>
        <div>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)' }}>Developer</h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>
            Advanced settings and tools for developers.
          </p>
        </div>
      </div>

      {/* Sub-tabs bar */}
      <div className="glass-card" style={{ padding: '10px 16px', display: 'flex', gap: '20px' }}>
        {[
          { id: 'settings', label: 'Developer Settings' },
          { id: 'api', label: 'API Access' },
          { id: 'logs', label: 'Logs & Diagnostics' },
        ].map(t => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id)}
            style={{
              background: 'none',
              border: 'none',
              color: subTab === t.id ? 'var(--text-primary)' : 'var(--text-muted)',
              fontWeight: subTab === t.id ? 600 : 400,
              fontSize: '0.85rem',
              cursor: 'pointer',
              paddingBottom: '4px',
              borderBottom: subTab === t.id ? '2px solid var(--accent-primary)' : '2px solid transparent'
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'settings' && (
        <>
          {/* Top Grid: Developer Mode & Debug Logging */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
            {/* Developer Mode */}
            <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Developer Mode</h3>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Enable advanced developer features and experimental tools.</p>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ padding: '8px', borderRadius: '8px', background: 'var(--badge-bg)', color: 'var(--accent-primary)' }}>
                    <Code2 size={16} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-primary)' }}>Developer Mode</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>Unlock developer-only features.</div>
                  </div>
                </div>
                <ToggleSwitch checked={developerMode} onChange={setDeveloperMode} />
              </div>

              {/* Warning Box */}
              <div style={{
                padding: '12px 14px',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(99, 102, 241, 0.08)',
                border: '1px solid rgba(99, 102, 241, 0.2)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px'
              }}>
                <Info size={16} color="var(--accent-primary)" style={{ flexShrink: 0, marginTop: '2px' }} />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                  Enabling developer mode may expose experimental features. Use with caution.
                </span>
              </div>
            </div>

            {/* Debug Logging */}
            <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Debug Logging</h3>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Control the level of logging for debugging.</p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>Log Level</span>
                  <select
                    value={logLevel}
                    onChange={e => setLogLevel(e.target.value)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                      fontSize: '0.85rem',
                      outline: 'none',
                      cursor: 'pointer',
                      width: '160px'
                    }}
                  >
                    <option value="Debug">Debug</option>
                    <option value="Info">Info</option>
                    <option value="Warning">Warning</option>
                    <option value="Error">Error</option>
                    <option value="Verbose">Verbose</option>
                  </select>
                </div>

                <label style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', cursor: 'pointer', marginTop: '4px' }}>
                  <input
                    type="checkbox"
                    checked={logToFile}
                    onChange={e => setLogToFile(e.target.checked)}
                    style={{ marginTop: '3px', cursor: 'pointer' }}
                  />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.82rem', color: 'var(--text-primary)' }}>Log to File</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Save logs to a file on disk.</div>
                  </div>
                </label>

                <label style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={includeSystemLogs}
                    onChange={e => setIncludeSystemLogs(e.target.checked)}
                    style={{ marginTop: '3px', cursor: 'pointer' }}
                  />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.82rem', color: 'var(--text-primary)' }}>Include System Logs</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Include system-level logs in output.</div>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Middle Grid: Plugin Development & Experimental Features */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
            {/* Plugin Development */}
            <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Plugin Development</h3>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Build, test, and manage custom plugins for RETEH.</p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Folder size={16} color="var(--text-muted)" />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>Plugin Folder</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>Open the plugins directory.</div>
                    </div>
                  </div>
                  <button className="btn" style={{ fontSize: '0.78rem', padding: '5px 12px' }}>Open Folder</button>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <RotateCw size={16} color="var(--text-muted)" />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>Reload Plugins</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>Reload all installed plugins.</div>
                    </div>
                  </div>
                  <button className="btn" style={{ fontSize: '0.78rem', padding: '5px 12px' }}>Reload</button>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Plus size={16} color="var(--text-muted)" />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>Create New Plugin</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>Start building a new plugin.</div>
                    </div>
                  </div>
                  <button className="btn" style={{ fontSize: '0.78rem', padding: '5px 12px' }}>New Plugin</button>
                </div>
              </div>
            </div>

            {/* Experimental Features */}
            <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Experimental Features</h3>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Access and manage experimental features.</p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      New UI Renderer
                      <span className="badge" style={{ background: 'rgba(139, 92, 246, 0.15)', color: 'var(--accent-purple)', fontSize: '0.65rem' }}>Experimental</span>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>Try the next-generation UI renderer.</div>
                  </div>
                  <ToggleSwitch checked={newUiRenderer} onChange={setNewUiRenderer} />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      Parallel Processing
                      <span className="badge" style={{ background: 'rgba(139, 92, 246, 0.15)', color: 'var(--accent-purple)', fontSize: '0.65rem' }}>Experimental</span>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>Enable parallel task processing.</div>
                  </div>
                  <ToggleSwitch checked={parallelProcessing} onChange={setParallelProcessing} />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      Advanced Memory Manager
                      <span className="badge" style={{ background: 'rgba(139, 92, 246, 0.15)', color: 'var(--accent-purple)', fontSize: '0.65rem' }}>Experimental</span>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>Use the new memory management system.</div>
                  </div>
                  <ToggleSwitch checked={advancedMemoryManager} onChange={setAdvancedMemoryManager} />
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Card: Environment Variables */}
          <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Environment Variables</h3>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Manage environment variables for advanced configuration.</p>
              </div>
              <span onClick={() => setIsAddVarOpen(true)} style={{ fontSize: '0.78rem', color: 'var(--accent-primary)', cursor: 'pointer', fontWeight: 500 }}>
                + Add Variable
              </span>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.83rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '10px 12px', fontWeight: 500 }}>Variable</th>
                  <th style={{ padding: '10px 12px', fontWeight: 500 }}>Value</th>
                  <th style={{ padding: '10px 12px', fontWeight: 500, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {envVars.map((v) => (
                  <tr key={v.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '12px', fontFamily: 'var(--font-mono, monospace)', fontWeight: 600, color: 'var(--text-primary)' }}>{v.key}</td>
                    <td style={{ padding: '12px', fontFamily: 'var(--font-mono, monospace)', color: 'var(--text-secondary)' }}>{v.value}</td>
                    <td style={{ padding: '12px', textAlign: 'right' }}>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                        <button className="btn-icon" title="Edit Variable"><Edit2 size={14} /></button>
                        <button className="btn-icon" title="Delete Variable" onClick={() => handleDeleteVariable(v.id)}><Trash2 size={14} color="var(--accent-rose)" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {subTab === 'api' && (
        <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Local API Access</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Connect external tools and scripts to RETEH's local REST API.</p>
          </div>

          <div>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>API Secret Key</label>
            <div style={{ display: 'flex', gap: '10px' }}>
              <input
                type="password"
                value={apiKey}
                readOnly
                style={{ flex: 1, padding: '10px 14px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}
              />
              <button className="btn" onClick={handleCopyApiKey} style={{ fontSize: '0.85rem' }}>
                <Copy size={15} /> {copiedKey ? 'Copied!' : 'Copy Key'}
              </button>
            </div>
          </div>
        </div>
      )}

      {subTab === 'logs' && (
        <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>System Log Console</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Live output stream from core daemon and IPC bridge.</p>
            </div>
            <button className="btn" style={{ fontSize: '0.78rem' }}><FileText size={14} /> Export Logs</button>
          </div>

          <div style={{
            height: '240px',
            padding: '14px',
            borderRadius: 'var(--radius-md)',
            background: '#090a0f',
            border: '1px solid var(--border-color)',
            fontFamily: 'var(--font-mono, monospace)',
            fontSize: '0.78rem',
            color: '#a1a1aa',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}>
            <div>[10:42:15] <span style={{ color: '#34d399' }}>[INFO]</span> CoreService initialized IPC socket listener on port 5173</div>
            <div>[10:42:18] <span style={{ color: '#60a5fa' }}>[DEBUG]</span> PluginManager loaded 16 plugin manifests in 42ms</div>
            <div>[10:43:02] <span style={{ color: '#34d399' }}>[INFO]</span> OllamaBridge health ping ok: http://localhost:11434 (v0.1.32)</div>
            <div>[10:44:10] <span style={{ color: '#fbbf24' }}>[WARN]</span> VectorDB high memory usage (68%), running garbage collection</div>
          </div>
        </div>
      )}

      {/* Add Variable Modal */}
      {isAddVarOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0, 0, 0, 0.75)', backdropFilter: 'blur(8px)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => setIsAddVarOpen(false)}>
          <div className="glass-card" style={{ width: '420px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }} onClick={e => e.stopPropagation()}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Add Environment Variable</h3>
            <form onSubmit={handleAddVariable} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px', display: 'block' }}>Variable Key</label>
                <input
                  type="text"
                  placeholder="e.g. RETEH_CUSTOM_KEY"
                  value={newVarKey}
                  onChange={e => setNewVarKey(e.target.value)}
                  required
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none', fontFamily: 'var(--font-mono)' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px', display: 'block' }}>Variable Value</label>
                <input
                  type="text"
                  placeholder="e.g. true"
                  value={newVarVal}
                  onChange={e => setNewVarVal(e.target.value)}
                  required
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none', fontFamily: 'var(--font-mono)' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
                <button type="button" className="btn" onClick={() => setIsAddVarOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Add Variable</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bottom Actions Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '12px' }}>
        <button 
          className="btn" 
          onClick={handleReset}
          style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem' }}
        >
          <RotateCcw size={15} />
          Reset to Defaults
        </button>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn" onClick={handleReset} style={{ fontSize: '0.85rem' }}>
            Discard Changes
          </button>
          <button className="btn btn-primary" onClick={handleSave} style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Check size={16} />
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
