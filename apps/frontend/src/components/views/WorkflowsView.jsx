import React, { useState, useEffect } from 'react';
import { fetchWorkflows, runWorkflow, createWorkflow, deleteWorkflow } from '../../services/api';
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
  RotateCw,
  Trash2,
  X
} from 'lucide-react';

export default function WorkflowsView() {
  const [activeSubTab, setActiveSubTab] = useState('all');
  const [workflows, setWorkflows] = useState([]);
  const [executionHistory, setExecutionHistory] = useState([]);
  const [runningWfId, setRunningWfId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newWfName, setNewWfName] = useState('');
  const [newWfTrigger, setNewWfTrigger] = useState('Manual');
  const [newWfGoal, setNewWfGoal] = useState('');
  const [newWfApps, setNewWfApps] = useState('RETEH Agent • System');
  const [stats, setStats] = useState([
    { label: 'Total Workflows', val: '0', sub: 'Active' },
    { label: 'Running Now', val: '0', sub: 'Scheduled' },
    { label: 'Executions', val: '0', sub: 'Today' },
    { label: 'Success Rate', val: '100%', sub: 'System Optimal' },
  ]);

  const loadData = async () => {
    const res = await fetchWorkflows();
    if (res) {
      if (res.workflows) setWorkflows(res.workflows);
      if (res.stats) setStats(res.stats);
      if (res.executionHistory) setExecutionHistory(res.executionHistory);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRunNow = async (id) => {
    setRunningWfId(id);
    try {
      const res = await runWorkflow(id);
      if (res && res.workflow) {
        setWorkflows(prev => prev.map(w => w.id === id ? res.workflow : w));
      }
      if (res && res.execution) {
        setExecutionHistory(prev => [res.execution, ...prev.slice(0, 19)]);
      }
    } catch (err) {
      console.error("Run workflow failed:", err);
    } finally {
      setRunningWfId(null);
      loadData();
    }
  };

  const handleDeleteWorkflow = async (id, e) => {
    e?.stopPropagation();
    if (window.confirm("Are you sure you want to delete this scheduled workflow?")) {
      await deleteWorkflow(id);
      setWorkflows(prev => prev.filter(w => w.id !== id));
      loadData();
    }
  };

  const handleCreateNewWorkflow = async (e) => {
    e?.preventDefault();
    if (!newWfName.trim()) return;

    const payload = {
      name: newWfName.trim(),
      trigger: newWfTrigger,
      apps: newWfApps.trim() || 'RETEH Agent • System',
      description: newWfGoal.trim() || `Automated workflow for ${newWfName}`,
      action_payload: newWfGoal.trim() || newWfName.trim()
    };

    const res = await createWorkflow(payload);
    if (res && res.workflow) {
      setWorkflows(prev => [res.workflow, ...prev]);
    }
    setIsModalOpen(false);
    setNewWfName('');
    setNewWfGoal('');
    loadData();
  };

  const handleUseTemplate = async (template) => {
    const payload = {
      name: template.name,
      trigger: 'Manual',
      apps: template.apps || 'RETEH Agent • Web',
      description: template.desc,
      action_payload: template.desc
    };
    const res = await createWorkflow(payload);
    if (res && res.workflow) {
      setWorkflows(prev => [res.workflow, ...prev]);
    }
    loadData();
  };

  const templates = [
    { name: 'Daily Standup Summary', desc: 'Summarize updates from local files and compile standup notes', apps: 'Git • Workspace • Markdown' },
    { name: 'Latest Tech & AI Radar', desc: 'Search live web for top technology and AI advancements today', apps: 'Deep Research • Web Search' },
    { name: 'Code Quality & Lint Check', desc: 'Audit repo workspace for syntax integrity and formatting', apps: 'Code Agent • Workspace' },
    { name: 'System Performance Audit', desc: 'Analyze CPU, memory, and disk health metrics', apps: 'System Diagnostics • Monitor' },
    { name: 'Database Memory Compact', desc: 'Clean transient tokens and optimize SQLite database caches', apps: 'Memory DB • SQLite' },
  ];

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Active':
        return <span className="badge" style={{ background: 'rgba(52, 211, 153, 0.15)', color: '#34d399', border: '1px solid rgba(52, 211, 153, 0.3)' }}>• Active</span>;
      case 'Scheduled':
        return <span className="badge" style={{ background: 'rgba(168, 85, 247, 0.15)', color: '#c084fc', border: '1px solid rgba(168, 85, 247, 0.3)' }}>• Scheduled</span>;
      case 'Draft':
      default:
        return <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.04)', color: 'var(--text-muted)' }}>• Draft</span>;
    }
  };

  const filteredWorkflows = workflows.filter(w => {
    if (activeSubTab === 'active' && w.status !== 'Active') return false;
    if (activeSubTab === 'scheduled' && w.status !== 'Scheduled') return false;
    if (activeSubTab === 'drafts' && w.status !== 'Draft') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return w.name.toLowerCase().includes(q) || (w.apps && w.apps.toLowerCase().includes(q));
    }
    return true;
  });

  return (
    <div style={{ padding: '24px', flex: 1, display: 'flex', gap: '24px', overflowY: 'auto' }}>
      {/* Main Table Column */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* Header & Create Button */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Workflows & Automation Engine</h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              Autonomous cron scheduler powered by APScheduler background daemon
            </p>
          </div>
          <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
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
            {['all', 'active', 'scheduled', 'drafts'].map(tab => (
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
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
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
              {filteredWorkflows.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                    No workflows found matching criteria. Click <strong>+ Create Workflow</strong> to register one.
                  </td>
                </tr>
              ) : (
                filteredWorkflows.map((wf) => {
                  const isRunning = runningWfId === wf.id;
                  return (
                    <tr key={wf.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '14px 16px', fontWeight: 600 }}>{wf.name}</td>
                      <td style={{ padding: '14px 16px', color: 'var(--text-secondary)' }}>{wf.apps}</td>
                      <td style={{ padding: '14px 16px' }}>{getStatusBadge(wf.status)}</td>
                      <td style={{ padding: '14px 16px', color: 'var(--text-muted)' }}>{wf.lastRun || 'Never'}</td>
                      <td style={{ padding: '14px 16px' }}>{wf.executions || 0}</td>
                      <td style={{ padding: '14px 16px' }}>{wf.successRate || '100%'}</td>
                      <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                        <button 
                          className="btn-icon" 
                          title="Run Now" 
                          disabled={isRunning}
                          onClick={() => handleRunNow(wf.id)}
                          style={{ marginRight: '6px' }}
                        >
                          {isRunning ? <RotateCw size={15} className="spin-slow" color="#c084fc" /> : <Play size={15} color="var(--accent-primary)" />}
                        </button>
                        <button 
                          className="btn-icon" 
                          title="Delete Workflow"
                          onClick={(e) => handleDeleteWorkflow(wf.id, e)}
                        >
                          <Trash2 size={15} color="#ef4444" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right Column: Templates & Live Execution History */}
      <div style={{ width: '340px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* Templates */}
        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Quick Templates</h3>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Click to add</span>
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
                justifyContent: 'space-between',
                gap: '8px'
              }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.8rem', color: 'var(--text-primary)' }}>{t.name}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px', lineHeight: 1.2 }}>{t.desc}</div>
                </div>
                <button 
                  className="btn" 
                  onClick={() => handleUseTemplate(t)}
                  style={{ padding: '4px 10px', fontSize: '0.75rem', flexShrink: 0 }}
                >
                  Use
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Live Execution History */}
        <div className="glass-card" style={{ padding: '20px', flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Live Execution History</h3>
            <button onClick={loadData} title="Refresh History" style={{ background: 'none', border: 'none', color: 'var(--accent-primary)', cursor: 'pointer', padding: 0 }}>
              <RotateCw size={13} />
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.8rem', overflowY: 'auto', maxHeight: '420px' }}>
            {executionHistory.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '20px' }}>
                No executions recorded yet. Click Run on any workflow to start.
              </div>
            ) : (
              executionHistory.map((h, idx) => (
                <div key={idx} style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'rgba(255, 255, 255, 0.02)',
                  border: '1px solid rgba(255, 255, 255, 0.06)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', minWidth: 0, flex: 1 }}>
                    <div style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      background: h.status === 'Success' ? '#10b981' : h.status === 'Running' ? '#f59e0b' : '#ef4444',
                      marginTop: '4px',
                      flexShrink: 0
                    }} />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {h.name}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {h.time} • <span style={{ color: h.status === 'Success' ? '#10b981' : '#ef4444' }}>{h.status}</span> • {h.duration}
                      </div>
                      {h.output && (
                        <div style={{ fontSize: '0.68rem', color: '#9ca3af', marginTop: '4px', fontStyle: 'italic', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {h.output}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Modal for Creating Workflow */}
      {isModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.7)',
          backdropFilter: 'blur(6px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <form 
            onSubmit={handleCreateNewWorkflow}
            className="glass-card" 
            style={{
              width: '100%',
              maxWidth: '460px',
              padding: '24px',
              background: '#16161a',
              border: '1px solid var(--border-glow)',
              borderRadius: '16px',
              boxShadow: '0 20px 50px rgba(0,0,0,0.8)',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>Create Automated Workflow</h3>
              <button 
                type="button" 
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Workflow Title</label>
              <input
                type="text"
                placeholder="e.g. Daily Standup Digest"
                value={newWfName}
                onChange={(e) => setNewWfName(e.target.value)}
                required
                style={{
                  padding: '9px 12px',
                  borderRadius: '8px',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem'
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Schedule Trigger</label>
              <select
                value={newWfTrigger}
                onChange={(e) => setNewWfTrigger(e.target.value)}
                style={{
                  padding: '9px 12px',
                  borderRadius: '8px',
                  background: '#222228',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem'
                }}
              >
                <option value="Manual">Manual Trigger (On Demand)</option>
                <option value="Daily">Daily Schedule (Cron: 9:00 AM)</option>
                <option value="Hourly">Hourly Interval (Every 60 minutes)</option>
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Agent Goal / Instruction</label>
              <textarea
                placeholder="What should RETEH execute? e.g. Check system stats and summarize findings"
                rows={3}
                value={newWfGoal}
                onChange={(e) => setNewWfGoal(e.target.value)}
                style={{
                  padding: '9px 12px',
                  borderRadius: '8px',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  resize: 'none'
                }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
              <button 
                type="button" 
                onClick={() => setIsModalOpen(false)}
                className="btn" 
                style={{ padding: '8px 16px' }}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="btn btn-primary" 
                style={{ padding: '8px 18px' }}
              >
                Save & Activate
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
