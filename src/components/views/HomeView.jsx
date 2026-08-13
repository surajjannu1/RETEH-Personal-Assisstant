import React from 'react';
import { 
  Mail, 
  GitBranch as Github, 
  Calendar, 
  CheckSquare, 
  MessageSquare, 
  Monitor, 
  Globe, 
  Zap, 
  Folder, 
  ArrowRight, 
  Cpu, 
  Activity, 
  Sparkles, 
  Edit3 
} from 'lucide-react';

export default function HomeView({ onNavigate, onOpenWorkflowModal }) {
  const stats = [
    { id: 1, label: 'Unread Emails', value: '2', sub: 'From recruiters', link: 'View Emails →', icon: Mail },
    { id: 2, label: 'GitHub Alerts', value: '3', sub: 'Issues & PR reviews', link: 'View on GitHub →', icon: Github },
    { id: 3, label: "Today's Events", value: '1', sub: 'Meeting in 2h 30m', link: 'View Calendar →', icon: Calendar },
    { id: 4, label: 'Active Tasks', value: '4', sub: 'Across workflows', link: 'View Tasks →', icon: CheckSquare },
  ];

  const quickActions = [
    { id: 'chat', title: 'New Chat', desc: 'Start a conversation', icon: MessageSquare, action: () => onNavigate('chat') },
    { id: 'screen', title: 'Analyze Screen', desc: "Get help with what's on screen", icon: Monitor, action: () => onNavigate('chat') },
    { id: 'research', title: 'Research', desc: 'Deep research anything', icon: Globe, action: () => onNavigate('chat') },
    { id: 'project', title: 'Open Project', desc: 'Continue your work', icon: Folder, action: () => onNavigate('projects') },
  ];

  const recentActivity = [
    { id: 1, title: 'Recruiter from Google emailed you', sub: 'sarah.johnson@google.com', time: '9:15 AM', type: 'mail' },
    { id: 2, title: 'Pull request #128 was merged', sub: 'RETEH/desktop-app', time: '8:45 AM', type: 'github' },
    { id: 3, title: 'Design Review Meeting starts in 2h 30m', sub: '10:30 AM - 11:30 AM', time: '8:00 AM', type: 'calendar' },
    { id: 4, title: '"Daily Summary" workflow completed', sub: 'Executed 7 tasks', time: '7:30 AM', type: 'workflow' },
    { id: 5, title: 'Ollama model updated', sub: 'llama3:latest', time: 'Yesterday', type: 'system' },
  ];

  const models = [
    { name: 'GPT-4o', type: 'API', status: 'Online' },
    { name: 'Claude 3.5 Sonnet', type: 'API', status: 'Idle' },
    { name: 'Llama 3.1 8B', type: 'Ollama', status: 'Running' },
    { name: 'Gemini 1.5 Pro', type: 'API', status: 'Offline' },
  ];

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Online':
      case 'Running':
        return <span className="badge" style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>• {status}</span>;
      case 'Idle':
        return <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-secondary)' }}>• {status}</span>;
      case 'Offline':
      default:
        return <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.03)', color: 'var(--text-muted)' }}>• {status}</span>;
    }
  };

  return (
    <div className="responsive-grid-2col" style={{ padding: '24px', overflowY: 'auto' }}>
      {/* Left Main Content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {/* Greeting Banner */}
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, letterSpacing: '-0.5px' }}>
            Good morning, Suraj 👋
          </h2>
        </div>

        {/* 4 Stat Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
          {stats.map(s => {
            const Icon = s.icon;
            return (
              <div key={s.id} className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ padding: '10px', borderRadius: '10px', background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>
                    <Icon size={20} />
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.sub}</span>
                </div>
                <div style={{ marginTop: '16px' }}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{s.label}</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 700, marginTop: '2px' }}>{s.value}</div>
                </div>
                <button 
                  onClick={() => onNavigate('chat')} 
                  style={{ background: 'none', border: 'none', color: 'var(--accent-primary)', fontSize: '0.8rem', fontWeight: 500, cursor: 'pointer', textAlign: 'left', marginTop: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                >
                  {s.link}
                </button>
              </div>
            );
          })}
        </div>

        {/* Quick Actions Grid */}
        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Quick Actions</h3>
            <button className="btn-icon" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', gap: '4px', alignItems: 'center' }}>
              Customize <Edit3 size={14} />
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px' }}>
            {quickActions.map(act => {
              const Icon = act.icon;
              return (
                <div 
                  key={act.id}
                  onClick={act.action}
                  style={{
                    padding: '16px',
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid var(--border-color)',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                    e.currentTarget.style.borderColor = 'var(--accent-primary)';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.02)';
                    e.currentTarget.style.borderColor = 'var(--border-color)';
                    e.currentTarget.style.transform = 'none';
                  }}
                >
                  <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: 'var(--badge-bg)', color: 'var(--badge-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={20} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{act.title}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px', lineHeight: 1.3 }}>{act.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Activity Timeline */}
        <div className="glass-card" style={{ padding: '20px', flex: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Recent Activity</h3>
            <button style={{ background: 'none', border: 'none', color: 'var(--accent-primary)', fontSize: '0.8rem', cursor: 'pointer' }}>View All</button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {recentActivity.map(act => (
              <div 
                key={act.id} 
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-md)',
                  background: 'rgba(255, 255, 255, 0.015)',
                  border: '1px solid var(--border-color)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent-primary)' }} />
                  <div>
                    <div style={{ fontWeight: 500, fontSize: '0.875rem' }}>{act.title}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{act.sub}</div>
                  </div>
                </div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{act.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Column Metrics & Companion */}
      <div className="responsive-sidebar-column">
        {/* System Status Sparklines */}
        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 600 }}>System Status</h3>
            <span className="badge" style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>Operational</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {[
              { label: 'CPU', val: '18%' },
              { label: 'RAM', val: '42%' },
              { label: 'GPU', val: '23%' },
              { label: 'Disk', val: '61%' },
              { label: 'Network', val: '18 Mbps' }
            ].map(m => (
              <div key={m.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{m.label}</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{m.val}</span>
                <svg width="60" height="16" viewBox="0 0 60 16" fill="none">
                  <path d="M0 8 Q 15 2, 30 10 T 60 4" stroke="var(--accent-primary)" strokeWidth="2" fill="none" />
                </svg>
              </div>
            ))}
          </div>
          <button 
            onClick={() => onNavigate('control', 'runtime')}
            style={{ width: '100%', marginTop: '16px', background: 'none', border: 'none', color: 'var(--accent-primary)', fontSize: '0.8rem', cursor: 'pointer', textAlign: 'center' }}
          >
            Go to Runtime →
          </button>
        </div>

        {/* Active Models Widget */}
        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Active Models</h3>
            <button onClick={() => onNavigate('control', 'models')} style={{ background: 'none', border: 'none', color: 'var(--accent-primary)', fontSize: '0.75rem', cursor: 'pointer' }}>Manage</button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {models.map(m => (
              <div key={m.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 500 }}>{m.name}</div>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{m.type}</span>
                </div>
                {getStatusBadge(m.status)}
              </div>
            ))}
          </div>
          <button 
            onClick={() => onNavigate('control', 'models')}
            style={{ width: '100%', marginTop: '14px', background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '0.75rem', cursor: 'pointer', textAlign: 'center' }}
          >
            View all models →
          </button>
        </div>
      </div>
    </div>
  );
}

