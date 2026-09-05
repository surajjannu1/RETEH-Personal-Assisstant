import React, { useState, useEffect } from 'react';
import { fetchProjects, createProject } from '../../services/api';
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
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [projects, setProjects] = useState([]);
  const [stats, setStats] = useState([
    { label: 'Total Projects', val: '0', sub: 'Active' },
    { label: 'Active Tasks', val: '0', sub: 'Pending' },
    { label: 'In Progress', val: '0', sub: 'Current' },
    { label: 'Completed', val: '0', sub: 'Total' },
  ]);

  useEffect(() => {
    async function loadData() {
      const res = await fetchProjects();
      if (res) {
        if (res.projects) {
          setProjects(res.projects);
          if (res.projects.length > 0) setSelectedProjectId(res.projects[0].id);
        }
        if (res.stats) setStats(res.stats);
      }
    }
    loadData();
  }, []);

  useEffect(() => {
    // Dynamic stats update
    setStats([
      { label: 'Total Projects', val: `${projects.length}`, sub: 'Active' },
      { label: 'Active Tasks', val: `${projects.reduce((acc, p) => acc + (parseInt(p.tasks?.split('/')[0] || 0)), 0)}`, sub: 'Pending' },
      { label: 'In Progress', val: `${projects.filter(p => p.status === 'In Progress').length}`, sub: 'Current' },
      { label: 'Completed', val: `${projects.filter(p => p.status === 'Completed').length}`, sub: 'Total' },
    ]);
  }, [projects]);

  const handleNewProject = async () => {
    const name = prompt('Enter project name:');
    if (!name) return;
    const desc = prompt('Enter project description:') || 'New project';
    const res = await createProject({ name, desc });
    if (res && res.project) {
      setProjects(prev => [res.project, ...prev]);
      setSelectedProjectId(res.project.id);
    } else {
      const newProj = {
        id: Date.now(),
        name,
        desc,
        status: 'In Progress',
        progress: 0,
        tasks: '0 / 5',
        updated: 'Just now',
        owner: 'User',
        startDate: 'Today',
        dueDate: 'Next Month',
        members: ['User']
      };
      setProjects(prev => [newProj, ...prev]);
      setSelectedProjectId(newProj.id);
    }
  };

  const selectedProject = projects.find(p => p.id === selectedProjectId) || projects[0] || null;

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

          <button className="btn btn-primary" onClick={handleNewProject}>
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
              {filteredProjects.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                    No projects found. Click <strong>+ New Project</strong> to create your first project.
                  </td>
                </tr>
              ) : (
                filteredProjects.map(p => {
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
                            <div style={{ width: `${p.progress || 0}%`, height: '100%', background: (p.progress || 0) === 100 ? 'var(--accent-emerald)' : 'var(--accent-indigo)' }} />
                          </div>
                          <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>{p.progress || 0}%</span>
                        </div>
                      </td>
                      <td style={{ padding: '14px 16px', color: 'var(--text-secondary)' }}>{p.tasks || '0 / 0'}</td>
                      <td style={{ padding: '14px 16px', color: 'var(--text-muted)' }}>{p.updated || 'Recently'}</td>
                      <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                        <button className="btn-icon"><MoreHorizontal size={16} /></button>
                      </td>
                    </tr>
                  );
                })
              )}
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

          {selectedProject ? (
            <>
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
                  <span>{selectedProject.startDate || 'Today'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Due Date</span>
                  <span>{selectedProject.dueDate || 'Next Month'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Owner</span>
                  <span>{selectedProject.owner || 'User'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Members</span>
                  <div style={{ display: 'flex', marginLeft: 'auto' }}>
                    {(selectedProject.members || ['User']).map((m, idx) => (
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
                  <span style={{ fontWeight: 600 }}>{selectedProject.tasks || '0 / 0'}</span>
                </div>
                <div style={{ height: '8px', borderRadius: '4px', background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                  <div style={{ width: `${selectedProject.progress || 0}%`, height: '100%', background: 'var(--accent-gradient)' }} />
                </div>
              </div>

              <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'space-between', marginTop: '8px' }}>
                <span>Open Project</span>
                <ArrowRight size={16} />
              </button>
            </>
          ) : (
            <div style={{ padding: '20px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              No project selected. Click <strong>+ New Project</strong> to create one.
            </div>
          )}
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
