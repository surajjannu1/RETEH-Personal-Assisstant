import React, { useState, useEffect } from 'react';
import { fetchWorkflows, runWorkflow } from '../../services/api';
import { 
  Zap, 
  Play, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  XCircle, 
  Plus, 
  Search, 
  Filter, 
  MoreHorizontal,
  ArrowRight,
  RotateCw
} from 'lucide-react';

export default function WorkflowsView({ onOpenModal }) {
  const [activeSubTab, setActiveSubTab] = useState('all');
  const [workflows, setWorkflows] = useState([]);
  const [stats, setStats] = useState([
    { label: 'Total Workflows', val: '0', sub: 'Active' },
    { label: 'Running Now', val: '0', sub: 'Scheduled' },
    { label: 'Executions (Today)', val: '0', sub: 'Today' },
    { label: 'Success Rate', val: '100%', sub: 'System Optimal' },
  ]);

  useEffect(() => {
    async function loadData() {
      const res = await fetchWorkflows();
      if (res) {
        if (res.workflows) setWorkflows(res.workflows);
        if (res.stats) setStats(res.stats);
      }
    }
    loadData();
  }, []);

  useEffect(() => {
    setStats([
      { label: 'Total Workflows', val: `${workflows.length}`, sub: 'Active' },
      { label: 'Active Tasks', val: `${workflows.filter(w => w.status === 'Active').length}`, sub: 'Running' },
      { label: 'Executions (Today)', val: `${workflows.reduce((acc, w) => acc + (typeof w.executions === 'number' ? w.executions : 0), 0)}`, sub: 'Today' },
      { label: 'Success Rate', val: '100%', sub: 'System Optimal' },
    ]);
  }, [workflows]);

  const handleRunNow = async (id) => {
    const res = await runWorkflow(id);
    if (res && res.workflow) {
      setWorkflows(prev => prev.map(w => w.id === id ? res.workflow : w));
    } else {
      setWorkflows(prev => prev.map(w => w.id === id ? { ...w, lastRun: 'Just now', executions: (typeof w.executions === 'number' ? w.executions + 1 : 1) } : w));
    }
  };

  const templates = [
    { name: 'Daily Standup Summary', desc: 'Summarize updates from Gmail and post to Slack' },
    { name: 'New Lead Onboarding', desc: 'Add lead to CRM and send welcome email' },
    { name: 'Invoice Generator', desc: 'Generate and send invoices from Google Sheets' },
    { name: 'Blog to Social Media', desc: 'Repurpose blog posts into social media content' },
    { name: 'Data Backup Workflow', desc: 'Backup important data to Drive daily' },
  ];

  const executionHistory = [
    { name: 'Daily Standup Summary', time: '10:20 AM', status: 'Success', duration: '2.4s' },
    { name: 'Recruiter Email Alerts', time: '10:15 AM', status: 'Success', duration: '1.8s' },
    { name: 'Lead Enrichment Pipeline', time: '10:05 AM', status: 'Partial', duration: '3.6s' },
    { name: 'Resume Screen & Match', time: '9:55 AM', status: 'Success', duration: '2.1s' },
    { name: 'Error Monitor & Notifier', time: '9:45 AM', status: 'Failed', duration: '0.9s' },
  ];

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Active':
        return <span className="badge" style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>• Active</span>;
      case 'Scheduled':
        return <span className="badge" style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)', border: '1px solid var(--border-glow)' }}>• Scheduled</span>;
      case 'Draft':
      default:
        return <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.04)', color: 'var(--text-muted)' }}>• Draft</span>;
    }
  };

  return (
    <div style={{ padding: '24px', flex: 1, display: 'flex', gap: '24px', overflowY: 'auto' }}>
      {/* Main Table Column */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* Header & Create Button */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Workflows</h2>
          </div>
          <button className="btn btn-primary" onClick={onOpenModal}>
            <Plus size={16} /> Create Workflow
          </button>
        </div>

        {/* 4 Stats Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
          {stats.map((s, idx) => (
            <div key={idx} className="glass-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{s.label}</span>
              <div style={{ fontSize: '1.6rem', fontWeight: 700 }}>{s.val}</div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.sub}</span>
            </div>
          ))}
        </div>

        {/* Filter Bar */}
        <div className="glass-card" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: '16px' }}>
            {['all', 'active', 'scheduled', 'drafts', 'archived'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveSubTab(tab)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: activeSubTab === tab ? 'var(--text-primary)' : 'var(--text-muted)',
                  fontWeight: activeSubTab === tab ? 600 : 400,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  paddingBottom: '2px',
                  borderBottom: activeSubTab === tab ? '2px solid var(--accent-primary)' : '2px solid transparent'
                }}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '240px' }}>
            <Search size={16} color="var(--text-muted)" />
            <input
              type="text"
              placeholder="Search workflows..."
              style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: '0.85rem', width: '100%' }}
            />
          </div>
        </div>

        {/* Workflows Table */}
        <div className="glass-card" style={{ overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                <th style={{ padding: '12px 16px', fontWeight: 500 }}>Workflow Name</th>
                <th style={{ padding: '12px 16px', fontWeight: 500 }}>Apps / Integrations</th>
                <th style={{ padding: '12px 16px', fontWeight: 500 }}>Status</th>
                <th style={{ padding: '12px 16px', fontWeight: 500 }}>Last Run</th>
                <th style={{ padding: '12px 16px', fontWeight: 500 }}>Executions</th>
                <th style={{ padding: '12px 16px', fontWeight: 500 }}>Success Rate</th>
                <th style={{ padding: '12px 16px', fontWeight: 500, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {workflows.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                    No active workflows. Click <strong>+ New Workflow</strong> or pick a template to create one.
                  </td>
                </tr>
              ) : (
                workflows.map((wf) => (
                  <tr key={wf.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '14px 16px', fontWeight: 600 }}>{wf.name}</td>
                    <td style={{ padding: '14px 16px', color: 'var(--text-secondary)' }}>{wf.apps}</td>
                    <td style={{ padding: '14px 16px' }}>{getStatusBadge(wf.status)}</td>
                    <td style={{ padding: '14px 16px', color: 'var(--text-muted)' }}>{wf.lastRun}</td>
                    <td style={{ padding: '14px 16px' }}>{wf.executions}</td>
                    <td style={{ padding: '14px 16px' }}>{wf.successRate}</td>
                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                      <button className="btn-icon" title="Run Now" onClick={() => handleRunNow(wf.id)}><Play size={15} color="var(--accent-primary)" /></button>
                      <button className="btn-icon" title="Options"><MoreHorizontal size={15} /></button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right Templates & History */}
      <div style={{ width: '320px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* Templates */}
        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Popular Templates</h3>
            <button style={{ background: 'none', border: 'none', color: 'var(--accent-primary)', fontSize: '0.75rem', cursor: 'pointer' }}>Browse</button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {templates.map((t, idx) => (
              <div key={idx} style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.8rem' }}>{t.name}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px', lineHeight: 1.2 }}>{t.desc}</div>
                </div>
                <button className="btn" style={{ padding: '4px 8px', fontSize: '0.75rem' }}>Use</button>
              </div>
            ))}
          </div>
        </div>

        {/* Execution History */}
        <div className="glass-card" style={{ padding: '20px', flex: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Execution History</h3>
            <button style={{ background: 'none', border: 'none', color: 'var(--accent-primary)', fontSize: '0.75rem', cursor: 'pointer' }}>View All</button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.8rem' }}>
            {executionHistory.map((h, idx) => (
              <div key={idx} style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 10px',
                borderRadius: 'var(--radius-sm)',
                background: 'rgba(255, 255, 255, 0.02)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent-primary)' }} />
                  <div>
                    <div style={{ fontWeight: 500 }}>{h.name}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{h.time} • {h.status} • {h.duration}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
