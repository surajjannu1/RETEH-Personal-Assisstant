import React, { useState, useEffect, useCallback } from 'react';
import { 
  Bell, 
  Sparkles, 
  CheckCircle2, 
  Clock, 
  Mail, 
  GitPullRequest, 
  Calendar, 
  Zap, 
  ShieldCheck,
  Trash2,
  Check,
  FolderGit2,
  Cpu,
  Radio,
  RefreshCw,
  AlertTriangle,
  Info
} from 'lucide-react';
import { 
  fetchNotifications, 
  markNotificationRead, 
  markAllNotificationsRead, 
  deleteNotification, 
  clearNotifications, 
  triggerTestToast 
} from '../../services/api';

export default function NotificationsCenterView() {
  const [notifications, setNotifications] = useState([]);
  const [stats, setStats] = useState({ total: 0, unread: 0, read: 0, by_type: {}, os_toast_enabled: true });
  const [activeFilter, setActiveFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  const loadNotifications = useCallback(async (filter = activeFilter, isManual = false) => {
    try {
      setIsRefreshing(true);
      const typeParam = filter === 'all' || filter === 'unread' ? null : filter;
      const unreadParam = filter === 'unread';
      const fetchPromise = fetchNotifications(50, typeParam, unreadParam);
      const [data] = await Promise.all([
        fetchPromise,
        isManual ? new Promise(res => setTimeout(res, 450)) : Promise.resolve()
      ]);
      if (data && data.status === 'success') {
        setNotifications(data.notifications || []);
        if (data.stats) {
          setStats(data.stats);
        }
      }
    } catch (e) {
      console.warn('[Notifications] Fetch failed:', e);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [activeFilter]);

  useEffect(() => {
    loadNotifications(activeFilter);
    const interval = setInterval(() => {
      loadNotifications(activeFilter);
    }, 12000);
    return () => clearInterval(interval);
  }, [activeFilter, loadNotifications]);

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setStats(prev => ({ ...prev, unread: 0, read: prev.total }));
      await loadNotifications(activeFilter);
    } catch (e) {
      console.warn('Failed to mark all as read:', e);
    }
  };

  const handleMarkOneRead = async (id, e) => {
    if (e) e.stopPropagation();
    try {
      await markNotificationRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
      setStats(prev => ({ ...prev, unread: Math.max(0, prev.unread - 1), read: prev.read + 1 }));
    } catch (err) {
      console.warn('Failed to mark notification read:', err);
    }
  };

  const handleDelete = async (id, e) => {
    if (e) e.stopPropagation();
    try {
      await deleteNotification(id);
      setNotifications(prev => prev.filter(n => n.id !== id));
      loadNotifications();
    } catch (err) {
      console.warn('Failed to delete notification:', err);
    }
  };

  const handleClearRead = async () => {
    try {
      await clearNotifications(true);
      loadNotifications();
    } catch (err) {
      console.warn('Failed to clear read notifications:', err);
    }
  };

  const handleClearAll = async () => {
    try {
      setIsClearing(true);
      await clearNotifications(false);
      setNotifications([]);
      setStats(prev => ({
        total: 0,
        unread: 0,
        read: 0,
        by_type: {},
        os_toast_enabled: prev.os_toast_enabled
      }));
      await loadNotifications(activeFilter, false);
    } catch (err) {
      console.warn('Failed to clear all notifications:', err);
    } finally {
      setIsClearing(false);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'project':
        return <FolderGit2 size={18} color="#818cf8" />;
      case 'workflow':
        return <Zap size={18} color="#10b981" />;
      case 'model':
        return <Cpu size={18} color="#f59e0b" />;
      case 'integration':
        return <Radio size={18} color="#38bdf8" />;
      case 'security':
        return <ShieldCheck size={18} color="#f43f5e" />;
      case 'email':
        return <Mail size={18} color="#3b82f6" />;
      case 'github':
        return <GitPullRequest size={18} color="#c084fc" />;
      case 'calendar':
        return <Calendar size={18} color="#fbbf24" />;
      default:
        return <Sparkles size={18} color="#60a5fa" />;
    }
  };

  const getSeverityBadge = (sev) => {
    switch (sev) {
      case 'success':
        return <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', fontWeight: 600 }}>Success</span>;
      case 'warning':
        return <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: '10px', background: 'rgba(245, 158, 11, 0.15)', color: '#fbbf24', fontWeight: 600 }}>Warning</span>;
      case 'critical':
        return <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: '10px', background: 'rgba(244, 63, 94, 0.15)', color: '#fb7185', fontWeight: 600 }}>Critical</span>;
      default:
        return <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: '10px', background: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa', fontWeight: 600 }}>Info</span>;
    }
  };

  const formatTimestamp = (isoStr) => {
    if (!isoStr) return 'Recent';
    try {
      const d = new Date(isoStr);
      if (isNaN(d.getTime())) return isoStr;
      const now = new Date();
      const diffMs = now - d;
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      return d.toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch {
      return isoStr;
    }
  };

  const filterTabs = [
    { id: 'all', label: 'All', count: stats.total },
    { id: 'unread', label: 'Unread', count: stats.unread },
    { id: 'project', label: 'Projects', count: stats.by_type?.project || 0 },
    { id: 'integration', label: 'Integrations', count: stats.by_type?.integration || 0 },
    { id: 'system', label: 'System', count: (stats.by_type?.system || 0) + (stats.by_type?.model || 0) }
  ];

  return (
    <div style={{ flex: 1, padding: '32px 40px', overflowY: 'auto', backgroundColor: 'var(--bg-dark)', color: 'var(--text-primary)' }}>
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Bell size={26} color="#60a5fa" />
            <span>Notification Center & AI Alerts</span>
          </h1>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            onClick={() => loadNotifications(activeFilter, true)}
            disabled={isRefreshing}
            className="btn glass-card"
            title="Refresh notifications"
            style={{ 
              padding: '8px 12px', 
              fontSize: '0.85rem', 
              display: 'flex', 
              alignItems: 'center', 
              gap: '6px', 
              cursor: isRefreshing ? 'wait' : 'pointer' 
            }}
          >
            <RefreshCw 
              size={15} 
              style={{
                animation: isRefreshing ? 'spin 0.7s linear infinite' : 'none'
              }}
            />
          </button>

          <button
            onClick={handleClearAll}
            disabled={isClearing || stats.total === 0}
            className="btn glass-card"
            title="Clear all notifications"
            style={{ 
              padding: '8px 14px', 
              fontSize: '0.85rem', 
              fontWeight: 600,
              display: 'flex', 
              alignItems: 'center', 
              gap: '6px', 
              color: stats.total > 0 ? '#f87171' : 'var(--text-muted)',
              cursor: (isClearing || stats.total === 0) ? 'not-allowed' : 'pointer',
              opacity: stats.total === 0 ? 0.6 : 1
            }}
          >
            <Trash2 size={15} />
            <span>Clear All</span>
          </button>

          <button 
            onClick={handleMarkAllRead} 
            className="btn btn-primary"
            style={{ 
              padding: '8px 16px', 
              fontSize: '0.85rem', 
              fontWeight: 600, 
              display: 'flex', 
              alignItems: 'center', 
              gap: '8px', 
              cursor: 'pointer' 
            }}
            title="Mark unread notifications as read"
          >
            <CheckCircle2 size={16} />
            <span>Mark Read</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
        {filterTabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveFilter(tab.id)}
            style={{
              padding: '8px 16px',
              borderRadius: '10px',
              border: 'none',
              background: activeFilter === tab.id ? 'var(--accent-gradient)' : 'rgba(255, 255, 255, 0.04)',
              color: activeFilter === tab.id ? '#ffffff' : 'var(--text-secondary)',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'all 0.15s ease'
            }}
          >
            <span>{tab.label}</span>
            <span style={{
              fontSize: '0.72rem',
              padding: '1px 6px',
              borderRadius: '8px',
              background: activeFilter === tab.id ? 'rgba(255, 255, 255, 0.25)' : 'rgba(255, 255, 255, 0.08)',
              color: activeFilter === tab.id ? '#ffffff' : 'var(--text-muted)'
            }}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Notifications Feed List */}
      <div className="glass-card" style={{ padding: '24px', borderRadius: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
            System Events & Major Change Feed
          </h3>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Showing {notifications.length} entries
          </span>
        </div>

        {isLoading ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
            Loading notification feed...
          </div>
        ) : notifications.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 0', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'rgba(255, 255, 255, 0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Bell size={22} color="var(--text-muted)" />
            </div>
            <p style={{ margin: 0, fontSize: '0.92rem', fontWeight: 600 }}>No notifications found in this category</p>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Major changes and automated alerts will appear here as they happen.</span>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {notifications.map(n => (
              <div 
                key={n.id}
                style={{
                  padding: '16px 18px',
                  borderRadius: '14px',
                  background: n.read ? 'rgba(255, 255, 255, 0.02)' : 'rgba(59, 130, 246, 0.06)',
                  border: n.read ? '1px solid rgba(255, 255, 255, 0.05)' : '1px solid rgba(59, 130, 246, 0.25)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: '16px',
                  transition: 'all 0.15s ease'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', flex: 1 }}>
                  <div style={{
                    padding: '10px',
                    borderRadius: '12px',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginTop: '2px',
                    flexShrink: 0
                  }}>
                    {getIcon(n.type)}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)' }}>{n.title}</span>
                      {getSeverityBadge(n.severity)}
                      {!n.read && (
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#3b82f6', boxShadow: '0 0 8px #3b82f6' }} title="Unread" />
                      )}
                    </div>
                    <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                      {n.message}
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    <Clock size={12} />
                    <span>{formatTimestamp(n.created_at)}</span>
                  </div>

                  <div style={{ display: 'flex', gap: '6px' }}>
                    {!n.read && (
                      <button
                        onClick={(e) => handleMarkOneRead(n.id, e)}
                        className="btn-icon"
                        title="Mark as read"
                        style={{ padding: '6px', borderRadius: '8px', background: 'rgba(255, 255, 255, 0.05)', border: 'none', cursor: 'pointer', color: '#34d399' }}
                      >
                        <Check size={14} />
                      </button>
                    )}
                    <button
                      onClick={(e) => handleDelete(n.id, e)}
                      className="btn-icon"
                      title="Delete notification"
                      style={{ padding: '6px', borderRadius: '8px', background: 'rgba(255, 255, 255, 0.05)', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
