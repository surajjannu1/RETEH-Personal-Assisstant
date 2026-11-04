import React, { useState, useEffect } from 'react';
import { 
  ChevronDown, 
  ChevronRight, 
  PanelLeftClose,
  Home,
  MessageSquare,
  FileText,
  Headset,
  Settings,
  Search,
  Bell
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { fetchNotifications } from '../../services/api';

export default function Sidebar({ 
  activeTab, 
  setActiveTab, 
  subTab, 
  setSubTab, 
  isCollapsed, 
  setIsCollapsed,
  isMobileOpen,
  onCloseMobile,
  onOpenCommandPalette
}) {
  const { accentId } = useTheme();
  const [controlOpen, setControlOpen] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let isMounted = true;
    const checkUnread = async () => {
      try {
        const res = await fetchNotifications(1, null, true);
        if (isMounted && res && res.stats) {
          setUnreadCount(res.stats.unread || 0);
        }
      } catch (e) {
        // silent fallback
      }
    };
    checkUnread();
    const timer = setInterval(checkUnread, 12000);
    return () => {
      isMounted = false;
      clearInterval(timer);
    };
  }, [activeTab]);

  const mainNav = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'chat', label: 'Chat', icon: MessageSquare },
    { id: 'projects', label: 'Projects', icon: FileText },
  ];

  const controlSubNav = [
    { id: 'overview', label: 'Overview' },
    { id: 'runtime', label: 'Runtime' },
    { id: 'models', label: 'Models' },
    { id: 'memory', label: 'Memory' },
    { id: 'inventory', label: 'Inventory' },
    { id: 'integrations', label: 'Integrations' },
  ];

  const handleNavClick = (tabId, subId = null) => {
    setActiveTab(tabId);
    if (subId) setSubTab(subId);
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {isMobileOpen && (
        <div className="sidebar-backdrop" onClick={onCloseMobile} />
      )}

      <aside 
        className={`sidebar-container ${isMobileOpen ? 'mobile-open' : ''}`}
        style={{
          width: isCollapsed ? '70px' : '250px',
          height: '100%',
          background: 'var(--sidebar-ombre, var(--bg-sidebar))',
          borderRight: '1px solid var(--sidebar-border, var(--border-color))',
          display: 'flex',
          flexDirection: 'column',
          transition: 'width 0.25s cubic-bezier(0.4, 0, 0.2, 1), background 0.3s ease',
          userSelect: 'none',
          zIndex: 20
        }}
      >
        {/* Sidebar Header / Brand */}
        <div style={{
          height: '60px',
          padding: '0 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: isCollapsed ? 'center' : 'space-between',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)'
        }}>
          <div 
            onClick={() => isCollapsed && setIsCollapsed(false)}
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '10px',
              cursor: isCollapsed ? 'pointer' : 'default'
            }}
            title={isCollapsed ? "Expand sidebar" : undefined}
          >
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: 'var(--accent-gradient)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: accentId === 'mono' ? '#18181b' : '#fff',
              fontWeight: 700,
              fontSize: '0.9rem',
              boxShadow: 'var(--shadow-glow)'
            }}>
              R
            </div>
            {!isCollapsed && (
              <span style={{ fontWeight: 700, fontSize: '1.25rem', letterSpacing: '-0.5px', color: 'var(--sidebar-text-primary, #ffffff)' }}>
                RETEH
              </span>
            )}
          </div>

          {!isCollapsed && (
            <button 
              onClick={() => setIsCollapsed(true)}
              className="btn-icon hide-on-mobile"
              title="Collapse sidebar"
              style={{ color: 'var(--sidebar-text-primary, #ffffff)' }}
            >
              <PanelLeftClose size={18} />
            </button>
          )}
        </div>

        {/* Sidebar Search Bar Trigger */}
        <div style={{ padding: '10px 10px 0 10px' }}>
          <button
            onClick={onOpenCommandPalette}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: isCollapsed ? 'center' : 'space-between',
              gap: '8px',
              padding: isCollapsed ? '10px 0' : '8px 12px',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid var(--border-color)',
              color: 'var(--sidebar-text-secondary, rgba(255, 255, 255, 0.7))',
              cursor: 'pointer',
              fontSize: '0.8rem',
              transition: 'all 0.15s ease'
            }}
            title="Search commands and features (Ctrl+K)"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Search size={16} color="var(--sidebar-text-secondary, rgba(255, 255, 255, 0.7))" />
              {!isCollapsed && <span>Search...</span>}
            </div>
            {!isCollapsed && (
              <span style={{
                fontSize: '0.68rem',
                padding: '2px 5px',
                borderRadius: '4px',
                background: 'rgba(255, 255, 255, 0.1)',
                color: 'var(--sidebar-text-secondary, rgba(255, 255, 255, 0.7))',
                fontFamily: 'monospace'
              }}>
                ⌘K
              </span>
            )}
          </button>
        </div>

        {/* Navigation List */}
        <div style={{ flex: 1, padding: '16px 10px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {mainNav.map((item) => {
            const isActive = activeTab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: isCollapsed ? 'center' : 'space-between',
                  padding: isCollapsed ? '10px 0' : '10px 14px',
                  borderRadius: 'var(--radius-md)',
                  border: 'none',
                  background: isActive ? 'var(--accent-gradient)' : 'transparent',
                  color: isActive ? 'var(--accent-active-text, #ffffff)' : 'var(--sidebar-text-secondary, rgba(255, 255, 255, 0.85))',
                  fontWeight: isActive ? 600 : 400,
                  boxShadow: isActive ? 'var(--shadow-glow)' : 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
                className="nav-btn"
                title={isCollapsed ? item.label : undefined}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: isCollapsed ? 0 : '12px', justifyContent: isCollapsed ? 'center' : 'flex-start', width: isCollapsed ? '100%' : 'auto' }}>
                  <Icon size={isCollapsed ? 20 : 18} style={{ flexShrink: 0 }} />
                  {!isCollapsed && (
                    <span style={{ fontSize: '0.875rem', fontWeight: isActive ? 600 : 400 }}>
                      {item.label}
                    </span>
                  )}
                </div>
                {!isCollapsed && item.badge && (
                  <span className="badge" style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>{item.badge}</span>
                )}
              </button>
            );
          })}

          {/* Control Center Section */}
          <div style={{ marginTop: '16px' }}>
            <button
              onClick={() => {
                setActiveTab('control');
                if (!isCollapsed) setControlOpen(!controlOpen);
              }}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: isCollapsed ? 'center' : 'space-between',
                padding: isCollapsed ? '10px 0' : '10px 14px',
                borderRadius: 'var(--radius-md)',
                border: 'none',
                background: activeTab === 'control' ? 'var(--accent-gradient)' : 'transparent',
                color: activeTab === 'control' ? 'var(--accent-active-text, #ffffff)' : 'var(--sidebar-text-secondary, rgba(255, 255, 255, 0.85))',
                fontWeight: activeTab === 'control' ? 600 : 400,
                boxShadow: activeTab === 'control' ? 'var(--shadow-glow)' : 'none',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
              className="nav-btn"
              title={isCollapsed ? "Control Center" : undefined}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: isCollapsed ? 0 : '12px', justifyContent: isCollapsed ? 'center' : 'flex-start', width: isCollapsed ? '100%' : 'auto' }}>
                <Headset size={isCollapsed ? 20 : 18} style={{ flexShrink: 0 }} />
                {!isCollapsed && (
                  <span style={{ fontSize: '0.875rem', fontWeight: activeTab === 'control' ? 600 : 400 }}>
                    Control Center
                  </span>
                )}
              </div>
              {!isCollapsed && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {controlOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </div>
              )}
            </button>

            {/* Sub Navigation */}
            {(!isCollapsed && controlOpen) && (
              <div style={{ paddingLeft: '16px', marginTop: '4px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                {controlSubNav.map((sub) => {
                  const isSubActive = activeTab === 'control' && subTab === sub.id;
                  return (
                    <button
                      key={sub.id}
                      onClick={() => handleNavClick('control', sub.id)}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        padding: '8px 12px',
                        borderRadius: 'var(--radius-sm)',
                        border: 'none',
                        background: isSubActive ? 'var(--badge-bg)' : 'transparent',
                        color: isSubActive ? (accentId === 'mono' ? '#18181b' : 'var(--badge-text)') : 'var(--sidebar-text-secondary, rgba(255, 255, 255, 0.75))',
                        fontWeight: isSubActive ? 600 : 400,
                        fontSize: '0.8125rem',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <span>{sub.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar Footer */}
        <div style={{ padding: '12px 10px', borderTop: '1px solid rgba(255, 255, 255, 0.08)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {/* Notifications Nav Item */}
          <button
            onClick={() => handleNavClick('notifications')}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              padding: isCollapsed ? '10px 0' : '10px 14px',
              justifyContent: isCollapsed ? 'center' : 'flex-start',
              borderRadius: 'var(--radius-md)',
              border: 'none',
              background: activeTab === 'notifications' ? 'var(--accent-gradient)' : 'transparent',
              color: activeTab === 'notifications' ? 'var(--accent-active-text, #ffffff)' : 'var(--sidebar-text-secondary, rgba(255, 255, 255, 0.85))',
              boxShadow: activeTab === 'notifications' ? 'var(--shadow-glow)' : 'none',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              position: 'relative'
            }}
            className="nav-btn"
            title={isCollapsed ? "Notifications" : undefined}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: isCollapsed ? 0 : '12px', justifyContent: isCollapsed ? 'center' : 'space-between', width: '100%', position: 'relative' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: isCollapsed ? 0 : '12px' }}>
                <div style={{ position: 'relative', display: 'flex' }}>
                  <Bell size={isCollapsed ? 20 : 18} style={{ flexShrink: 0 }} />
                  {unreadCount > 0 && (
                    <span style={{
                      position: 'absolute',
                      top: '-2px',
                      right: '-2px',
                      width: '8px',
                      height: '8px',
                      backgroundColor: '#f43f5e',
                      borderRadius: '50%',
                      boxShadow: '0 0 8px #f43f5e'
                    }} />
                  )}
                </div>
                {!isCollapsed && (
                  <span style={{ fontSize: '0.875rem', fontWeight: activeTab === 'notifications' ? 600 : 400 }}>
                    Notifications
                  </span>
                )}
              </div>
              {!isCollapsed && unreadCount > 0 && (
                <span style={{
                  fontSize: '0.72rem',
                  padding: '2px 7px',
                  borderRadius: '10px',
                  backgroundColor: '#f43f5e',
                  color: '#ffffff',
                  fontWeight: 700,
                  lineHeight: 1
                }}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </div>
          </button>

          <button
            onClick={() => handleNavClick('settings')}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              padding: isCollapsed ? '10px 0' : '10px 14px',
              justifyContent: isCollapsed ? 'center' : 'flex-start',
              borderRadius: 'var(--radius-md)',
              border: 'none',
              background: activeTab === 'settings' ? 'var(--accent-gradient)' : 'transparent',
              color: activeTab === 'settings' ? 'var(--accent-active-text, #ffffff)' : 'var(--sidebar-text-secondary, rgba(255, 255, 255, 0.85))',
              boxShadow: activeTab === 'settings' ? 'var(--shadow-glow)' : 'none',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
            className="nav-btn"
            title={isCollapsed ? "Settings" : undefined}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: isCollapsed ? 0 : '12px', justifyContent: isCollapsed ? 'center' : 'flex-start', width: isCollapsed ? '100%' : 'auto' }}>
              <Settings size={isCollapsed ? 20 : 18} style={{ flexShrink: 0 }} />
              {!isCollapsed && (
                <span style={{ fontSize: '0.875rem', fontWeight: activeTab === 'settings' ? 600 : 400 }}>
                  Settings
                </span>
              )}
            </div>
          </button>

          {!isCollapsed && (
            <div style={{
              padding: '10px 12px',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid rgba(255, 255, 255, 0.06)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <div style={{
                width: '7px',
                height: '7px',
                borderRadius: '50%',
                backgroundColor: '#10b981',
                boxShadow: '0 0 8px rgba(16, 185, 129, 0.7)',
                flexShrink: 0
              }} />
              <span style={{ fontSize: '0.75rem', color: 'rgba(255, 255, 255, 0.85)', fontWeight: 500 }}>
                RETEH running smoothly
              </span>
            </div>
          )}
        </div>

      </aside>
    </>
  );
}
