import React, { useState } from 'react';
import { 
  Folder, 
  CheckCircle2, 
  Clock, 
  Search, 
  Filter, 
  Plus, 
  MoreHorizontal, 
  ArrowRight,
  User,
  SlidersHorizontal,
  LayoutGrid,
  List
} from 'lucide-react';

export default function ProjectsView() {
  const [activeSubTab, setActiveSubTab] = useState('all');
  const [selectedProjectId, setSelectedProjectId] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');

  const stats = [
    { label: 'Total Projects', val: '8', sub: '4 active' },
    { label: 'Active Tasks', val: '24', sub: '12 completed' },
    { label: 'In Progress', val: '5', sub: '2 overdue' },
    { label: 'Completed', val: '18', sub: 'This month' },
  ];

  const projects = [
    { id: 1, name: 'RETEH Desktop App', desc: 'Core desktop application development', status: 'In Progress', progress: 68, tasks: '8 / 12', updated: '2h ago', owner: 'Suraj J.', startDate: 'May 10, 2025', dueDate: 'June 15, 2025', members: ['Suraj J.', 'Neha R.', 'Arjun M.', 'Pooja K.'] },
    { id: 2, name: 'Personal AI Assistant', desc: 'AI agent with memory and tools', status: 'In Progress', progress: 55, tasks: '6 / 11', updated: '5h ago', owner: 'Suraj J.', startDate: 'Apr 20, 2025', dueDate: 'May 30, 2025', members: ['Suraj J.', 'Neha R.'] },
    { id: 3, name: 'Knowledge Base System', desc: 'RAG + Vector database integration', status: 'Review', progress: 80, tasks: '5 / 6', updated: '1d ago', owner: 'Neha R.', startDate: 'May 01, 2025', dueDate: 'May 20, 2025', members: ['Neha R.', 'Arjun M.'] },
    { id: 4, name: 'Automation Workflows', desc: 'Custom workflows and triggers', status: 'In Progress', progress: 40, tasks: '3 / 8', updated: '2d ago', owner: 'Arjun M.', startDate: 'May 05, 2025', dueDate: 'Jun 05, 2025', members: ['Arjun M.'] },
    { id: 5, name: 'Website Redesign', desc: 'Marketing website for RETEH', status: 'Planning', progress: 20, tasks: '1 / 7', updated: '3d ago', owner: 'Pooja K.', startDate: 'May 12, 2025', dueDate: 'Jun 20, 2025', members: ['Pooja K.', 'Suraj J.'] },
    { id: 6, name: 'Analytics Dashboard', desc: 'Usage analytics and reporting', status: 'Completed', progress: 100, tasks: '9 / 9', updated: '1w ago', owner: 'Suraj J.', startDate: 'Apr 01, 2025', dueDate: 'May 01, 2025', members: ['Suraj J.'] },
    { id: 7, name: 'Security & Privacy', desc: 'Encryption, auth and data privacy', status: 'Review', progress: 75, tasks: '4 / 5', updated: '1w ago', owner: 'Neha R.', startDate: 'Apr 15, 2025', dueDate: 'May 15, 2025', members: ['Neha R.'] },
    { id: 8, name: 'Research & Experiments', desc: 'Ideas, experiments and prototypes', status: 'Planning', progress: 10, tasks: '0 / 6', updated: '2w ago', owner: 'Suraj J.', startDate: 'May 14, 2025', dueDate: 'Jul 01, 2025', members: ['Suraj J.'] },
  ];

  const selectedProject = projects.find(p => p.id === selectedProjectId) || projects[0];

  const getStatusBadge = (status) => {
    switch (status) {
      case 'In Progress':
        return <span className="badge" style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>• In Progress</span>;
      case 'Review':
        return <span className="badge" style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)', border: '1px solid var(--border-glow)' }}>• Review</span>;
      case 'Planning':
        return <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-secondary)' }}>• Planning</span>;
      case 'Completed':
      default:
        return <span className="badge" style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>• Completed</span>;
    }
  };

  const filteredProjects = projects.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div style={{ padding: '24px', flex: 1, display: 'flex', gap: '24px', overflowY: 'auto' }}>
      {/* Main Table Column */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* Top Header & New Button */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
            {['all', 'starred', 'recent', 'archived'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveSubTab(tab)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: activeSubTab === tab ? 'var(--text-primary)' : 'var(--text-muted)',
                  fontWeight: activeSubTab === tab ? 600 : 400,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  paddingBottom: '4px',
                  borderBottom: activeSubTab === tab ? '2px solid var(--accent-indigo)' : '2px solid transparent'
                }}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)} Projects
              </button>
            ))}
          </div>

          <button className="btn btn-primary">
            <Plus size={16} /> New Project
          </button>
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

        {/* Filter Controls Bar */}
        <div className="glass-card" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '300px' }}>
            <Search size={16} color="var(--text-muted)" />
            <input
              type="text"
              placeholder="Search projects..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: '0.85rem', width: '100%' }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button className="btn-icon"><Filter size={16} /></button>
            <button className="btn-icon"><LayoutGrid size={16} /></button>
            <button className="btn-icon" style={{ color: 'var(--accent-indigo)' }}><List size={16} /></button>
          </div>
        </div>

        {/* Projects Table */}
        <div className="glass-card" style={{ overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                <th style={{ padding: '12px 16px', fontWeight: 500 }}>Project Name</th>
                <th style={{ padding: '12px 16px', fontWeight: 500 }}>Status</th>
                <th style={{ padding: '12px 16px', fontWeight: 500 }}>Progress</th>
                <th style={{ padding: '12px 16px', fontWeight: 500 }}>Tasks</th>
                <th style={{ padding: '12px 16px', fontWeight: 500 }}>Updated</th>
                <th style={{ padding: '12px 16px', fontWeight: 500, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProjects.map(p => {
                const isSelected = selectedProjectId === p.id;
                return (
                  <tr 
                    key={p.id}
                    onClick={() => setSelectedProjectId(p.id)}
                    style={{
                      borderBottom: '1px solid var(--border-color)',
                      background: isSelected ? 'rgba(99, 102, 241, 0.08)' : 'transparent',
                      cursor: 'pointer',
                      transition: 'background 0.15s ease'
                    }}
                  >
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ padding: '8px', borderRadius: '8px', background: 'rgba(99, 102, 241, 0.15)', color: 'var(--accent-indigo)' }}>
                          <Folder size={18} />
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{p.name}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.desc}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px' }}>{getStatusBadge(p.status)}</td>
                    <td style={{ padding: '14px 16px', width: '160px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ flex: 1, height: '6px', borderRadius: '3px', background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                          <div style={{ width: `${p.progress}%`, height: '100%', background: p.progress === 100 ? 'var(--accent-emerald)' : 'var(--accent-indigo)' }} />
                        </div>
                        <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>{p.progress}%</span>
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px', color: 'var(--text-secondary)' }}>{p.tasks}</td>
                    <td style={{ padding: '14px 16px', color: 'var(--text-muted)' }}>{p.updated}</td>
                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                      <button className="btn-icon"><MoreHorizontal size={16} /></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right Project Detail Drawer Card */}
      <div style={{ width: '320px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Project Overview
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ padding: '10px', borderRadius: '10px', background: 'rgba(99, 102, 241, 0.2)', color: 'var(--accent-indigo)' }}>
              <Folder size={24} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>{selectedProject.name}</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>{selectedProject.desc}</p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '12px 0', borderTop: '1px solid var(--border-color)', borderBottom: '1px solid var(--border-color)', fontSize: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Status</span>
              {getStatusBadge(selectedProject.status)}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Start Date</span>
              <span>{selectedProject.startDate}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Due Date</span>
              <span>{selectedProject.dueDate}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Owner</span>
              <span>{selectedProject.owner}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-muted)' }}>Members</span>
              <div style={{ display: 'flex', marginLeft: 'auto' }}>
                {selectedProject.members.map((m, idx) => (
                  <div key={idx} style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    background: 'var(--badge-bg)',
                    color: 'var(--badge-text)',
                    fontSize: '0.65rem',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginLeft: idx > 0 ? '-6px' : 0,
                    border: '2px solid var(--bg-card)'
                  }}>
                    {m.charAt(0)}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '6px' }}>
              <span>Tasks</span>
              <span style={{ fontWeight: 600 }}>{selectedProject.tasks} completed</span>
            </div>
            <div style={{ height: '8px', borderRadius: '4px', background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
              <div style={{ width: `${selectedProject.progress}%`, height: '100%', background: 'var(--accent-gradient)' }} />
            </div>
          </div>

          <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'space-between', marginTop: '8px' }}>
            <span>Open Project</span>
            <ArrowRight size={16} />
          </button>
        </div>

        {/* Activity Feed */}
        <div className="glass-card" style={{ padding: '20px', flex: 1 }}>
          <h4 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '14px' }}>Recent Activity</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.8rem' }}>
            <div style={{ borderLeft: '2px solid var(--accent-emerald)', paddingLeft: '10px' }}>
              <div style={{ fontWeight: 500 }}>Design system updated</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Suraj J. • 2h ago</div>
            </div>
            <div style={{ borderLeft: '2px solid var(--accent-purple)', paddingLeft: '10px' }}>
              <div style={{ fontWeight: 500 }}>New task added</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Login flow implementation • 5h ago</div>
            </div>
            <div style={{ borderLeft: '2px solid var(--accent-amber)', paddingLeft: '10px' }}>
              <div style={{ fontWeight: 500 }}>Comment on UI mockups</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Neha R. • 1d ago</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
