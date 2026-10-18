import React, { useState, useEffect } from 'react';
import { 
  Terminal, Play, Square, MoreHorizontal, Plus, ArrowRight, ShieldCheck, 
  CheckCircle2, X, RefreshCw, Trash2, Cpu, HardDrive, Filter, Search, AlertCircle 
} from 'lucide-react';
import { 
  fetchSystemStatus, fetchEnvironments, fetchSandboxes, createSandbox, 
  stopSandbox, deleteSandbox, createEnvironment, fetchSystemLogs, clearSystemLogs 
} from '../../../services/api';

export default function ControlRuntime() {
  const [stats, setStats] = useState([
    { label: 'Active Environments', val: '3', sub: 'connected' },
    { label: 'Total Sandboxes', val: '3', sub: 'running' },
    { label: 'CPU Usage', val: '18%', sub: 'Active threads' },
    { label: 'Memory Usage', val: '45%', sub: '7.2 / 16 GB' },
  ]);

  const [environments, setEnvironments] = useState([]);
  const [sandboxes, setSandboxes] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  // Modals state
  const [isEnvModalOpen, setIsEnvModalOpen] = useState(false);
  const [isSandboxModalOpen, setIsSandboxModalOpen] = useState(false);
  const [isLogsModalOpen, setIsLogsModalOpen] = useState(false);

  // New Environment form
  const [envName, setEnvName] = useState('');
  const [envTag, setEnvTag] = useState('');
  const [envVersion, setEnvVersion] = useState('v1.0.0');

  // New Sandbox form
  const [sbDesc, setSbDesc] = useState('');
  const [sbEnv, setSbEnv] = useState('Production');

  // Logs viewer state
  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logSearch, setLogSearch] = useState('');
  const [logLevel, setLogLevel] = useState('ALL');

  async function loadData() {
    setIsLoading(true);
    try {
      const statusRes = await fetchSystemStatus();
      const envRes = await fetchEnvironments();
      const sbRes = await fetchSandboxes();

      if (statusRes && statusRes.system_resources) {
        const cpu = Math.round(statusRes.system_resources.cpu_usage_percent);
        const ramPct = Math.round(statusRes.system_resources.memory_percent);
        const ramUsed = statusRes.system_resources.memory_used_gb;
        const ramTotal = statusRes.system_resources.memory_total_gb;
        setStats([
          { label: 'Active Environments', val: statusRes.stats?.active_environments ? String(statusRes.stats.active_environments) : '0', sub: 'connected' },
          { label: 'Total Sandboxes', val: statusRes.stats?.total_sandboxes ? String(statusRes.stats.total_sandboxes) : '0', sub: `${statusRes.stats?.active_sandboxes || 0} active` },
          { label: 'CPU Usage', val: `${cpu}%`, sub: 'Active host load' },
          { label: 'Memory Usage', val: `${ramPct}%`, sub: `${ramUsed} / ${ramTotal} GB` },
        ]);
      }
      if (envRes && Array.isArray(envRes.environments)) setEnvironments(envRes.environments);
      if (sbRes && Array.isArray(sbRes.sandboxes)) setSandboxes(sbRes.sandboxes);
    } catch (err) {
      console.error('Failed to load runtime data', err);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateEnvironment = async (e) => {
    e.preventDefault();
    if (!envName.trim()) return;
    await createEnvironment(envName.trim(), envTag.trim(), envVersion.trim() || 'v1.0.0');
    setEnvName('');
    setEnvTag('');
    setIsEnvModalOpen(false);
    await loadData();
  };

  const handleCreateSandbox = async (e) => {
    e.preventDefault();
    if (!sbDesc.trim()) return;
    await createSandbox(sbDesc.trim(), sbEnv);
    setSbDesc('');
    setIsSandboxModalOpen(false);
    await loadData();
  };

  const handleStopSandbox = async (id) => {
    await stopSandbox(id);
    await loadData();
  };

  const handleDeleteSandbox = async (id) => {
    await deleteSandbox(id);
    await loadData();
  };

  const openLogsViewer = async () => {
    setIsLogsModalOpen(true);
    await refreshLogs();
  };

  const refreshLogs = async () => {
    setLogsLoading(true);
    try {
      const filterLvl = logLevel === 'ALL' ? null : logLevel;
      const res = await fetchSystemLogs(100, filterLvl, logSearch || null);
      if (res && Array.isArray(res.logs)) {
        setLogs(res.logs);
      }
    } catch (err) {
      console.error('Failed to fetch logs', err);
    } finally {
      setLogsLoading(false);
    }
  };

  const handleClearLogs = async () => {
    await clearSystemLogs();
    await refreshLogs();
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Running':
      case 'Healthy':
        return <span className="badge" style={{ background: 'rgba(34, 197, 94, 0.15)', color: '#4ade80' }}>• {status}</span>;
      case 'Idle':
        return <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-secondary)' }}>• {status}</span>;
      case 'Stopped':
      default:
        return <span className="badge" style={{ background: 'rgba(239, 68, 68, 0.15)', color: '#f87171' }}>• {status}</span>;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Subheader */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Runtime Environment & Sandboxes</h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Live host resources, isolated container execution, and system logging</p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn" onClick={loadData} disabled={isLoading}>
            <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} /> Refresh
          </button>
          <button className="btn btn-primary" onClick={() => setIsSandboxModalOpen(true)}>
            <Plus size={14} /> New Sandbox
          </button>
        </div>
      </div>

      {/* 4 Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
        {stats.map((s, idx) => (
          <div key={idx} className="glass-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{s.label}</span>
            <div style={{ fontSize: '1.6rem', fontWeight: 700 }}>{s.val}</div>
            <span style={{ fontSize: '0.75rem', color: 'var(--accent-primary)' }}>• {s.sub}</span>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '24px' }}>
        {/* Main Left Tables */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Active Environments */}
          <div className="glass-card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Active Environments</h3>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Configured deployment targets and host runtimes</p>
              </div>
              <button 
                className="btn btn-primary" 
                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                onClick={() => setIsEnvModalOpen(true)}
              >
                <Plus size={14} /> New Environment
              </button>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '10px 14px', fontWeight: 500 }}>Environment</th>
                  <th style={{ padding: '10px 14px', fontWeight: 500 }}>Status</th>
                  <th style={{ padding: '10px 14px', fontWeight: 500 }}>Resource Usage</th>
                  <th style={{ padding: '10px 14px', fontWeight: 500 }}>Last Activity</th>
                  <th style={{ padding: '10px 14px', fontWeight: 500, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {environments.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>
                      No active runtime environments connected.
                    </td>
                  </tr>
                ) : (
                  environments.map((e, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{ padding: '8px', borderRadius: '8px', background: 'rgba(99, 102, 241, 0.1)', color: '#818cf8' }}>
                            <Terminal size={18} />
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                              {e.name}
                              {e.tag && <span className="badge" style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>{e.tag}</span>}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{e.version}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '14px' }}>
                        {getStatusBadge(e.status)}
                      </td>
                      <td style={{ padding: '14px', width: '220px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.75rem' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>CPU {e.cpu}</span>
                            <span>RAM {e.ram}</span>
                          </div>
                          <div style={{ height: '4px', borderRadius: '2px', background: 'rgba(255,255,255,0.08)', overflow: 'hidden', display: 'flex' }}>
                            <div style={{ width: e.cpu || '20%', height: '100%', background: 'var(--accent-gradient)' }} />
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '14px', color: 'var(--text-muted)' }}>{e.last}</td>
                      <td style={{ padding: '14px', textAlign: 'right' }}>
                        <button className="btn-icon" title="Test Environment"><Play size={15} color="var(--accent-primary)" /></button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Sandboxes Table */}
          <div className="glass-card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Isolated Sandboxes</h3>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Sandboxed workspace directories for executing scripts and agents securely.</p>
              </div>
              <button 
                className="btn btn-primary" 
                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                onClick={() => setIsSandboxModalOpen(true)}
              >
                <Plus size={14} /> New Sandbox
              </button>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '10px 14px', fontWeight: 500 }}>Sandbox ID & Name</th>
                  <th style={{ padding: '10px 14px', fontWeight: 500 }}>Environment</th>
                  <th style={{ padding: '10px 14px', fontWeight: 500 }}>Status</th>
                  <th style={{ padding: '10px 14px', fontWeight: 500 }}>Created</th>
                  <th style={{ padding: '10px 14px', fontWeight: 500 }}>Expires</th>
                  <th style={{ padding: '10px 14px', fontWeight: 500, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {sandboxes.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>
                      No isolated sandboxes running. Click "New Sandbox" to provision one.
                    </td>
                  </tr>
                ) : (
                  sandboxes.map((sb, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '14px' }}>
                        <div style={{ fontWeight: 600, fontFamily: 'monospace' }}>{sb.id}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{sb.desc}</div>
                      </td>
                      <td style={{ padding: '14px' }}>
                        <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-secondary)' }}>{sb.env}</span>
                      </td>
                      <td style={{ padding: '14px' }}>
                        {getStatusBadge(sb.status)}
                      </td>
                      <td style={{ padding: '14px', color: 'var(--text-muted)' }}>{sb.created}</td>
                      <td style={{ padding: '14px', color: 'var(--text-secondary)' }}>{sb.expires}</td>
                      <td style={{ padding: '14px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                          {sb.status === 'Running' && (
                            <button 
                              className="btn-icon" 
                              title="Stop Sandbox"
                              onClick={() => handleStopSandbox(sb.id)}
                            >
                              <Square size={14} color="#f87171" />
                            </button>
                          )}
                          <button 
                            className="btn-icon" 
                            title="Delete Sandbox"
                            onClick={() => handleDeleteSandbox(sb.id)}
                          >
                            <Trash2 size={14} color="var(--text-muted)" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column Health & Allocations */}
        <div style={{ width: '320px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="glass-card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Runtime Health</h4>
              <span className="badge" style={{ background: 'rgba(34, 197, 94, 0.15)', color: '#4ade80' }}>Healthy</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.8rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary)' }}>System Status</span>
                <CheckCircle2 size={16} color="var(--accent-primary)" />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary)' }}>API Gateway</span>
                <span style={{ color: 'var(--accent-primary)' }}>12ms (Localhost)</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Sandbox Root</span>
                <span style={{ color: 'var(--accent-primary)' }}>workspace/sandboxes</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Logging Stream</span>
                <span style={{ color: '#4ade80' }}>Online (Active)</span>
              </div>
            </div>
          </div>

          <div className="glass-card" style={{ padding: '20px', flex: 1 }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '14px' }}>Quick Actions</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div 
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.8rem',
                  cursor: 'pointer'
                }}
                onClick={() => setIsEnvModalOpen(true)}
              >
                <span>Create New Environment</span>
                <ArrowRight size={14} color="var(--text-muted)" />
              </div>

              <div 
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.8rem',
                  cursor: 'pointer'
                }}
                onClick={() => setIsSandboxModalOpen(true)}
              >
                <span>Configure Sandbox</span>
                <ArrowRight size={14} color="var(--text-muted)" />
              </div>

              <div 
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.8rem',
                  cursor: 'pointer'
                }}
                onClick={openLogsViewer}
              >
                <span>View Runtime Logs</span>
                <ArrowRight size={14} color="var(--text-muted)" />
              </div>

              <div 
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.8rem',
                  cursor: 'pointer'
                }}
                onClick={loadData}
              >
                <span>Performance Monitor</span>
                <ArrowRight size={14} color="var(--text-muted)" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL: New Environment */}
      {isEnvModalOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999
        }}>
          <div className="glass-card" style={{ width: '420px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Create Runtime Environment</h3>
              <button className="btn-icon" onClick={() => setIsEnvModalOpen(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleCreateEnvironment} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Environment Name</label>
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="e.g. QA Cluster 01, Staging West"
                  value={envName}
                  onChange={(e) => setEnvName(e.target.value)}
                  required
                  style={{ width: '100%', marginTop: '4px' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Badge / Tag (Optional)</label>
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="e.g. Primary, Canary, Testing"
                  value={envTag}
                  onChange={(e) => setEnvTag(e.target.value)}
                  style={{ width: '100%', marginTop: '4px' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Version String</label>
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="v1.0.0"
                  value={envVersion}
                  onChange={(e) => setEnvVersion(e.target.value)}
                  style={{ width: '100%', marginTop: '4px' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
                <button type="button" className="btn" onClick={() => setIsEnvModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Environment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: New Sandbox */}
      {isSandboxModalOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999
        }}>
          <div className="glass-card" style={{ width: '440px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Provision Isolated Sandbox</h3>
              <button className="btn-icon" onClick={() => setIsSandboxModalOpen(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleCreateSandbox} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Description & Purpose</label>
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="e.g. Test NumPy script execution in isolation"
                  value={sbDesc}
                  onChange={(e) => setSbDesc(e.target.value)}
                  required
                  style={{ width: '100%', marginTop: '4px' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Target Environment</label>
                <select 
                  className="input-field"
                  value={sbEnv}
                  onChange={(e) => setSbEnv(e.target.value)}
                  style={{ width: '100%', marginTop: '4px' }}
                >
                  <option value="Production">Production</option>
                  <option value="Staging">Staging</option>
                  <option value="Development">Development</option>
                  {environments.filter(e => !['Production', 'Staging', 'Development'].includes(e.name)).map((e, idx) => (
                    <option key={idx} value={e.name}>{e.name}</option>
                  ))}
                </select>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                This creates an isolated workspace directory under <code>workspace/sandboxes/</code> with strict bounds checking.
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
                <button type="button" className="btn" onClick={() => setIsSandboxModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Provision Sandbox</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: View Runtime Logs */}
      {isLogsModalOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999
        }}>
          <div className="glass-card" style={{ width: '780px', maxHeight: '80vh', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Terminal size={20} color="var(--accent-primary)" />
                <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Runtime Logs Stream</h3>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="btn" onClick={refreshLogs} disabled={logsLoading}>
                  <RefreshCw size={14} className={logsLoading ? 'animate-spin' : ''} /> Refresh
                </button>
                <button className="btn" onClick={handleClearLogs}>
                  <Trash2 size={14} /> Clear
                </button>
                <button className="btn-icon" onClick={() => setIsLogsModalOpen(false)}><X size={16} /></button>
              </div>
            </div>

            {/* Filter toolbar */}
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="Filter logs by keyword..." 
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') refreshLogs(); }}
                  style={{ width: '100%', paddingLeft: '32px', fontSize: '0.8rem' }}
                />
              </div>
              <select 
                className="input-field" 
                value={logLevel}
                onChange={(e) => { setLogLevel(e.target.value); }}
                style={{ fontSize: '0.8rem', padding: '6px 10px' }}
              >
                <option value="ALL">All Levels</option>
                <option value="INFO">INFO</option>
                <option value="WARNING">WARNING</option>
                <option value="ERROR">ERROR</option>
              </select>
            </div>

            {/* Terminal Console View */}
            <div style={{
              background: '#0a0d14',
              borderRadius: '8px',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              padding: '14px',
              height: '380px',
              overflowY: 'auto',
              fontFamily: 'monospace',
              fontSize: '0.78rem',
              lineHeight: '1.6',
              color: '#cbd5e1',
              whiteSpace: 'pre-wrap',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px'
            }}>
              {logs.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', textAlign: 'center', marginTop: '40px' }}>
                  No log entries matched your filter.
                </div>
              ) : (
                logs.map((line, idx) => {
                  let color = '#cbd5e1';
                  if (line.includes('[ERROR]')) color = '#f87171';
                  else if (line.includes('[WARNING]')) color = '#fbbf24';
                  else if (line.includes('[SYSTEM]') || line.includes('[HTTP]')) color = '#60a5fa';
                  else if (line.includes('[SANDBOX]')) color = '#a78bfa';

                  return (
                    <div key={idx} style={{ color }}>
                      {line}
                    </div>
                  );
                })
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              <span>Displaying last {logs.length} entries</span>
              <button className="btn" onClick={() => setIsLogsModalOpen(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
