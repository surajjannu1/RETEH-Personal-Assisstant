import React, { useState, useEffect } from 'react';
import { Database, Plus, Search, Upload, Download, MoreHorizontal, ArrowRight, ShieldCheck, Layers } from 'lucide-react';
import { fetchMemory, clearMemoryCache } from '../../../services/api';

export default function ControlMemory() {
  const [stats, setStats] = useState([
    { label: 'Total Memories', val: '0', sub: 'Indexed entries' },
    { label: 'Database Engine', val: 'SQLite', sub: 'mj_memory.db' },
    { label: 'Active DB Tables', val: '6', sub: 'Sessions & Memory' },
    { label: 'Query Latency', val: '< 5ms', sub: 'Local DB speed' },
    { label: 'Memory Health', val: 'Optimal', sub: 'All systems ready' },
  ]);

  const [knowledgeBases, setKnowledgeBases] = useState([]);

  useEffect(() => {
    async function loadData() {
      const res = await fetchMemory();
      if (res) {
        if (res.stats) {
          setStats([
            { label: 'Total Memories', val: `${res.stats.vector_items || res.stats.total_memories || '0'}`, sub: 'Indexed entries' },
            { label: 'Database Engine', val: 'SQLite', sub: 'mj_memory.db' },
            { label: 'Active DB Tables', val: `${res.stats.active_tables || '6'}`, sub: 'Sessions & Memory' },
            { label: 'Query Latency', val: `${res.stats.query_latency_ms || '4.2'}ms`, sub: 'Local DB speed' },
            { label: 'Memory Health', val: 'Optimal', sub: 'Engine active' },
          ]);
        }
        if (res.knowledge_bases) {
          setKnowledgeBases(res.knowledge_bases);
        }
      }
    }
    loadData();
  }, []);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Synced':
        return <span className="badge" style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>• Synced</span>;
      case 'Syncing':
      default:
        return <span className="badge" style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)', border: '1px solid var(--border-glow)' }}>• Syncing</span>;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Memory</h2>
        </div>
        <button className="btn"><ShieldCheck size={16} /> Memory Settings</button>
      </div>

      {/* 5 Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '14px' }}>
        {stats.map((s, idx) => (
          <div key={idx} className="glass-card" style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{s.label}</span>
            <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>{s.val}</div>
            <span style={{ fontSize: '0.7rem', color: 'var(--accent-primary)' }}>• {s.sub}</span>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '24px' }}>
        {/* Main Column */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Memory Overview Donut Chart Card */}
          <div className="glass-card" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '16px' }}>Memory Overview</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '40px' }}>
              <div style={{ position: 'relative', width: '120px', height: '120px' }}>
                <svg width="120" height="120" viewBox="0 0 36 36">
                  <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="4" />
                  <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="var(--accent-primary)" strokeWidth="4" strokeDasharray="50, 100" />
                  <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="var(--text-secondary)" strokeWidth="4" strokeDasharray="25, 100" strokeDashoffset="-50" />
                  <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="var(--text-muted)" strokeWidth="4" strokeDasharray="15, 100" strokeDashoffset="-75" />
                </svg>
                <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ fontSize: '1rem', fontWeight: 700 }}>24.8K</span>
                  <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Memories</span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px', flex: 1, fontSize: '0.85rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'var(--accent-primary)' }} />
                  <span style={{ color: 'var(--text-secondary)' }}>Conversations</span>
                  <span style={{ fontWeight: 600, marginLeft: 'auto' }}>12.4K (50%)</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'var(--text-secondary)' }} />
                  <span style={{ color: 'var(--text-secondary)' }}>Documents</span>
                  <span style={{ fontWeight: 600, marginLeft: 'auto' }}>6.1K (25%)</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'var(--text-muted)' }} />
                  <span style={{ color: 'var(--text-secondary)' }}>Projects</span>
                  <span style={{ fontWeight: 600, marginLeft: 'auto' }}>3.7K (15%)</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'rgba(255, 255, 255, 0.2)' }} />
                  <span style={{ color: 'var(--text-secondary)' }}>Web & External</span>
                  <span style={{ fontWeight: 600, marginLeft: 'auto' }}>2.6K (10%)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Knowledge Bases Table */}
          <div className="glass-card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Knowledge Bases</h3>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Organize and manage your knowledge sources.</p>
              </div>
              <button className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
                <Plus size={14} /> New Knowledge Base
              </button>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Name</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Type</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Memories</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Last Updated</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Status</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {knowledgeBases.map((kb, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ padding: '8px', borderRadius: '8px', background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>
                          <Database size={18} />
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{kb.name}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{kb.desc}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-secondary)' }}>{kb.type}</span>
                    </td>
                    <td style={{ padding: '14px 16px', color: 'var(--text-secondary)' }}>{kb.memories}</td>
                    <td style={{ padding: '14px 16px', color: 'var(--text-muted)' }}>{kb.updated}</td>
                    <td style={{ padding: '14px 16px' }}>
                      {getStatusBadge(kb.status)}
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                      <button className="btn-icon"><MoreHorizontal size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column Usage & Actions */}
        <div style={{ width: '320px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="glass-card" style={{ padding: '20px' }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '12px' }}>Memory Usage</h4>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '4px' }}>62%</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '10px' }}>of total capacity used</div>
            <div style={{ height: '8px', borderRadius: '4px', background: 'rgba(255,255,255,0.08)', overflow: 'hidden', marginBottom: '14px' }}>
              <div style={{ width: '62%', height: '100%', background: 'var(--accent-gradient)' }} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Used</span>
                <span>124.3 GB</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Available</span>
                <span>75.7 GB</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Total</span>
                <span>200 GB</span>
              </div>
            </div>
          </div>

          <div className="glass-card" style={{ padding: '20px', flex: 1 }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '14px' }}>Quick Actions</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {[
                { title: 'Search Memories', icon: Search },
                { title: 'Add Memory', icon: Plus },
                { title: 'Import Data', icon: Upload },
                { title: 'Export Memories', icon: Download },
              ].map((qa, idx) => {
                const Icon = qa.icon;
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
                      <span>{qa.title}</span>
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
