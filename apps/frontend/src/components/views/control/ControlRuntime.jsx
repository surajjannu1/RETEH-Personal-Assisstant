import React, { useState, useEffect } from 'react';
import { Terminal, Play, Square, MoreHorizontal, Plus, ArrowRight, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { fetchSystemStatus, fetchEnvironments, fetchSandboxes, createSandbox } from '../../../services/api';

export default function ControlRuntime() {
  const [stats, setStats] = useState([
    { label: 'Active Environments', val: '3', sub: 'of 8' },
    { label: 'Total Sandboxes', val: '24', sub: '12 running' },
    { label: 'CPU Usage', val: '24%', sub: '2.4 / 10 cores' },
    { label: 'Memory Usage', val: '61%', sub: '9.8 / 16 GB' },
  ]);

  const [environments, setEnvironments] = useState([]);
  const [sandboxes, setSandboxes] = useState([]);

  useEffect(() => {
    async function loadData() {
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
          { label: 'Total Sandboxes', val: statusRes.stats?.total_sandboxes ? String(statusRes.stats.total_sandboxes) : '0', sub: 'all active' },
          { label: 'CPU Usage', val: `${cpu}%`, sub: 'Active threads' },
          { label: 'Memory Usage', val: `${ramPct}%`, sub: `${ramUsed} / ${ramTotal} GB` },
        ]);
      }
      if (envRes && Array.isArray(envRes.environments)) setEnvironments(envRes.environments);
      if (sbRes && Array.isArray(sbRes.sandboxes)) setSandboxes(sbRes.sandboxes);
    }
    loadData();
  }, []);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Running':
      case 'Healthy':
        return <span className="badge" style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>• {status}</span>;
      case 'Idle':
        return <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-secondary)' }}>• {status}</span>;
      case 'Stopped':
      default:
        return <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.03)', color: 'var(--text-muted)' }}>• {status}</span>;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Subheader */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Runtime</h2>
        </div>
        <button className="btn"><ShieldCheck size={16} /> Runtime Settings</button>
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
              <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Active Environments</h3>
              <button className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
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
                          <div style={{ padding: '8px', borderRadius: '8px', background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>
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
                            <div style={{ width: e.cpu, height: '100%', background: 'var(--accent-gradient)' }} />
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '14px', color: 'var(--text-muted)' }}>{e.last}</td>
                      <td style={{ padding: '14px', textAlign: 'right' }}>
                        <button className="btn-icon"><Play size={15} color="var(--accent-primary)" /></button>
                        <button className="btn-icon"><MoreHorizontal size={15} /></button>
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
                <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Sandboxes</h3>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Isolated environments for testing and executing code safely.</p>
              </div>
              <button style={{ background: 'none', border: 'none', color: 'var(--accent-primary)', fontSize: '0.8rem', cursor: 'pointer' }}>View All Sandboxes →</button>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '10px 14px', fontWeight: 500 }}>Sandbox Name</th>
                  <th style={{ padding: '10px 14px', fontWeight: 500 }}>Environment</th>
                  <th style={{ padding: '10px 14px', fontWeight: 500 }}>Status</th>
                  <th style={{ padding: '10px 14px', fontWeight: 500 }}>Created</th>
                  <th style={{ padding: '10px 14px', fontWeight: 500 }}>Expires In</th>
                  <th style={{ padding: '10px 14px', fontWeight: 500, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {sandboxes.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>
                      No isolated sandboxes running.
                    </td>
                  </tr>
                ) : (
                  sandboxes.map((sb, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '14px' }}>
                        <div style={{ fontWeight: 600 }}>{sb.id}</div>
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
                        <button className="btn-icon"><Square size={14} /></button>
                        <button className="btn-icon"><MoreHorizontal size={14} /></button>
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
              <span className="badge" style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>Healthy</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.8rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary)' }}>System Status</span>
                <CheckCircle2 size={16} color="var(--accent-primary)" />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary)' }}>API Gateway</span>
                <span style={{ color: 'var(--accent-primary)' }}>142ms</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Sandbox Service</span>
                <span style={{ color: 'var(--accent-primary)' }}>24/24 healthy</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Execution Queue</span>
                <span>3 tasks in queue</span>
              </div>
            </div>
          </div>

          <div className="glass-card" style={{ padding: '20px', flex: 1 }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '14px' }}>Quick Actions</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {[
                'Create New Environment',
                'Configure Sandbox',
                'View Runtime Logs',
                'Performance Monitor'
              ].map((act, idx) => (
                <div key={idx} style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  justify: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.8rem',
                  cursor: 'pointer'
                }}>
                  <span>{act}</span>
                  <ArrowRight size={14} color="var(--text-muted)" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
