import React, { useState } from 'react';
import { Bell, Sparkles, CheckCircle2, Clock, Mail, GitPullRequest, Calendar, Zap, ShieldCheck } from 'lucide-react';

export default function NotificationsCenterView() {
  const [notifications, setNotifications] = useState([
    { id: 1, title: 'RETEH AI System Status', message: 'All 7 AI Agents (Coordinator, Coding, Research, Memory, Browser, Vision, Notification) are online & healthy.', time: 'Just now', type: 'system', read: false },
    { id: 2, title: 'Gmail Integration', message: 'Recruiter from Google sent you an update regarding Senior AI Architect role.', time: '9:15 AM', type: 'email', read: false },
    { id: 3, title: 'GitHub Alerts', message: 'Pull request #128 "Multi-Query Deep Research Engine" merged into main.', time: '8:45 AM', type: 'github', read: true },
    { id: 4, title: 'Calendar Synced', message: 'Design Review Meeting scheduled for 2:30 PM today.', time: '8:00 AM', type: 'calendar', read: true },
    { id: 5, title: 'Workflows Engine', message: 'Daily Web & Repository Summary workflow completed in 1.4 seconds.', time: '7:30 AM', type: 'workflow', read: true }
  ]);

  const [toastSentMessage, setToastSentMessage] = useState(null);

  const triggerMockNotification = async () => {
    try {
      setToastSentMessage("Dispatching mock Windows OS desktop notification...");
      // Trigger python test script or API endpoint
      setTimeout(() => {
        setNotifications(prev => [
          {
            id: Date.now(),
            title: 'RETEH Desktop Toast Sent',
            message: 'Mock desktop balloon notification popped up on your Windows taskbar.',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            type: 'system',
            read: false
          },
          ...prev
        ]);
        setToastSentMessage("✅ Mock desktop notification dispatched successfully!");
        setTimeout(() => setToastSentMessage(null), 3000);
      }, 800);
    } catch (e) {
      setToastSentMessage("Error triggering notification");
    }
  };

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const getIcon = (type) => {
    switch (type) {
      case 'email': return <Mail size={18} color="#3b82f6" />;
      case 'github': return <GitPullRequest size={18} color="#c084fc" />;
      case 'calendar': return <Calendar size={18} color="#f59e0b" />;
      case 'workflow': return <Zap size={18} color="#10b981" />;
      default: return <Sparkles size={18} color="#60a5fa" />;
    }
  };

  return (
    <div style={{ flex: 1, padding: '32px 40px', overflowY: 'auto', backgroundColor: 'var(--bg-dark)', color: 'var(--text-primary)' }}>
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Bell size={26} color="#60a5fa" />
            <span>Notification Center & AI Alerts</span>
          </h1>
          <p style={{ margin: '6px 0 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Manage scheduled notifications, real-time desktop toasts, and workspace events.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button 
            onClick={markAllAsRead} 
            className="btn glass-card"
            style={{ padding: '8px 16px', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            <CheckCircle2 size={16} color="#10b981" />
            <span>Mark All Read</span>
          </button>
          
          <button 
            onClick={triggerMockNotification}
            className="btn btn-primary"
            style={{ padding: '8px 18px', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            <Sparkles size={16} />
            <span>Trigger Mock Toast</span>
          </button>
        </div>
      </div>

      {toastSentMessage && (
        <div style={{
          padding: '12px 18px',
          borderRadius: '12px',
          background: 'rgba(59, 130, 246, 0.12)',
          border: '1px solid rgba(59, 130, 246, 0.3)',
          color: '#93c5fd',
          marginBottom: '24px',
          fontSize: '0.9rem',
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          animation: 'fadeIn 0.2s ease'
        }}>
          <ShieldCheck size={18} color="#60a5fa" />
          <span>{toastSentMessage}</span>
        </div>
      )}

      {/* Top Summary Metric Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', marginBottom: '32px' }}>
        <div className="glass-card" style={{ padding: '20px', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Unread Alerts</span>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#60a5fa' }}>
            {notifications.filter(n => !n.read).length}
          </div>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>System & app notifications</span>
        </div>

        <div className="glass-card" style={{ padding: '20px', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Windows Toast Integration</span>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#10b981', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>Active</span>
            <span style={{ fontSize: '0.8rem', padding: '2px 8px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.2)', color: '#34d399' }}>OS Toast</span>
          </div>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>PowerShell toast notifications enabled</span>
        </div>

        <div className="glass-card" style={{ padding: '20px', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Notification Agent</span>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#c084fc' }}>
            Operational
          </div>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Registered in 7-agent AI suite</span>
        </div>
      </div>

      {/* Notifications Feed List */}
      <div className="glass-card" style={{ padding: '24px', borderRadius: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: '0 0 8px 0', color: 'var(--text-primary)' }}>
          Recent Notifications & Scheduled Feeds
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {notifications.map(n => (
            <div 
              key={n.id}
              style={{
                padding: '16px 18px',
                borderRadius: '14px',
                background: n.read ? 'rgba(255, 255, 255, 0.02)' : 'rgba(59, 130, 246, 0.06)',
                border: n.read ? '1px solid rgba(255, 255, 255, 0.05)' : '1px solid rgba(59, 130, 246, 0.2)',
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: '16px',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
                <div style={{
                  padding: '10px',
                  borderRadius: '12px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginTop: '2px'
                }}>
                  {getIcon(n.type)}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)' }}>{n.title}</span>
                    {!n.read && (
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#3b82f6', boxShadow: '0 0 8px #3b82f6' }} />
                    )}
                  </div>
                  <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                    {n.message}
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: 'var(--text-muted)', flexShrink: 0 }}>
                <Clock size={12} />
                <span>{n.time}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
