import React, { useState, useEffect } from 'react';
import { Terminal, Cpu, Database, Boxes, Link as LinkIcon, ShieldCheck, Activity, Trash2, HardDrive, Download, RefreshCw, ArrowRight } from 'lucide-react';
import { fetchSystemStatus } from '../../../services/api';

export default function ControlOverview({ onSelectSubTab }) {
  const [sysStatus, setSysStatus] = useState(null);

  useEffect(() => {
    async function loadData() {
      const res = await fetchSystemStatus();
      if (res) setSysStatus(res);
    }
    loadData();
  }, []);

  const overviewStats = [
    { label: 'Runtime Server', val: sysStatus?.status || 'Online', sub: 'FastAPI Gateway' },
    { label: 'Active Providers', val: `${sysStatus?.providers_count || '11'}`, sub: 'Model Router' },
    { label: 'Workflows Engine', val: `${sysStatus?.workflows_count || '0'}`, sub: 'Event Bus' },
    { label: 'SQLite Memory', val: sysStatus?.memory_status || 'Connected', sub: 'mj_memory.db' },
    { label: 'System Health', val: 'Optimal', sub: 'All services active' },
  ];

  const modules = [
    { id: 'runtime', title: 'Runtime', desc: 'Manage execution environments and sandboxes.', icon: Terminal },
    { id: 'models', title: 'Models', desc: 'View, update and configure AI models.', icon: Cpu },
    { id: 'memory', title: 'Memory', desc: 'Manage memories and knowledge bases.', icon: Database },
    { id: 'inventory', title: 'Inventory', desc: 'Manage agent skills and capabilities.', icon: Boxes },
    { id: 'integrations', title: 'Integrations', desc: 'Connect and manage external services.', icon: LinkIcon },
  ];

  const activity = [
    { id: 1, title: 'Runtime Server initialized', sub: 'FastAPI server listening on 8000', status: 'Completed', time: 'Just now', cat: 'System' },
    { id: 2, title: 'Model Router initialized', sub: '11 Model providers registered', status: 'Completed', time: 'Just now', cat: 'Model Router' },
    { id: 3, title: 'SQLite persistence initialized', sub: 'Database tables verified', status: 'Completed', time: 'Just now', cat: 'Memory Service' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* 6 Overview Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '14px' }}>
        {overviewStats.map((s, idx) => (
          <div key={idx} className="glass-card" style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{s.label}</span>
            <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>{s.val}</div>
            <span style={{ fontSize: '0.7rem', color: 'var(--accent-primary)' }}>• {s.sub}</span>
          </div>
        ))}
      </div>

      {/* System Modules Grid & Health Panel */}
      <div className="responsive-grid-2col">
        {/* Left Modules */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>System Modules</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
            {modules.map(mod => {
              const Icon = mod.icon;
              return (
                <div 
                  key={mod.id} 
                  className="glass-card"
                  onClick={() => onSelectSubTab(mod.id)}
                  style={{
                    padding: '18px',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '12px',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'var(--accent-primary)';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'var(--border-color)';
                    e.currentTarget.style.transform = 'none';
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ padding: '10px', borderRadius: '10px', background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>
                      <Icon size={20} />
                    </div>
                    <ArrowRight size={16} color="var(--text-muted)" />
                  </div>
                  <div>
                    <h4 style={{ fontSize: '0.95rem', fontWeight: 600 }}>{mod.title}</h4>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px', lineHeight: 1.3 }}>{mod.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Activity Monitor */}
          <div className="glass-card" style={{ padding: '20px', marginTop: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Activity Monitor</h4>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Real-time system activity and performance.</p>
              </div>
              <button style={{ background: 'none', border: 'none', color: 'var(--accent-primary)', fontSize: '0.8rem', cursor: 'pointer' }}>View All Activity →</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {activity.map(act => (
                <div key={act.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderRadius: 'var(--radius-md)', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-color)' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{act.title}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{act.sub}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <span className="badge" style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>{act.status}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{act.time}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{act.cat}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Health & Actions Column */}
        <div className="responsive-sidebar-column">
          {/* System Health */}
          <div className="glass-card" style={{ padding: '20px' }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '16px' }}>System Health</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {[
                { label: 'CPU Usage', val: '24%' },
                { label: 'Memory Usage', val: '61%' },
                { label: 'Disk Usage', val: '68%' },
                { label: 'Network', val: '42 Mbps' }
              ].map(h => (
                <div key={h.label}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>{h.label}</span>
                    <span style={{ fontWeight: 600 }}>{h.val}</span>
                  </div>
                  <div style={{ height: '4px', borderRadius: '2px', background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                    <div style={{ width: h.val.includes('%') ? h.val : '45%', height: '100%', background: 'var(--accent-gradient)' }} />
                  </div>
                </div>
              ))}
            </div>
            <button style={{ width: '100%', marginTop: '16px', background: 'none', border: 'none', color: 'var(--accent-primary)', fontSize: '0.8rem', cursor: 'pointer', textAlign: 'center' }}>
              View Full Metrics →
            </button>
          </div>

          {/* Quick Actions */}
          <div className="glass-card" style={{ padding: '20px', flex: 1 }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '14px' }}>Quick Actions</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {[
                { title: 'Clear Cache', sub: 'Free up system cache', icon: Trash2 },
                { title: 'Backup Data', sub: 'Create system backup', icon: HardDrive },
                { title: 'Export Logs', sub: 'Download system logs', icon: Download },
                { title: 'Reset Sandbox', sub: 'Reset all sandboxes', icon: RefreshCw },
              ].map((qa, idx) => {
                const Icon = qa.icon;
                return (
                  <div key={idx} style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid var(--border-color)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ padding: '6px', borderRadius: '6px', background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>
                        <Icon size={16} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.8rem' }}>{qa.title}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{qa.sub}</div>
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
    </div>
  );
}
