import React, { useState, useEffect, useRef } from 'react';
import { Search, Sun, Moon, Bell, Command, Menu } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export default function Header({ activeTab, subTab, onOpenCommandPalette, onToggleMobileSidebar }) {
  const [showNotifications, setShowNotifications] = useState(false);
  const { themeMode, setThemeMode } = useTheme();
  const notificationRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notificationRef.current && !notificationRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    };
    if (showNotifications) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showNotifications]);

  const getTitle = () => {
    switch (activeTab) {
      case 'home': return 'Home';
      case 'chat': return 'Chat';
      case 'projects': return 'Projects';
      case 'workflows': return 'Workflows';
      case 'notifications': return 'Notifications';
      case 'control': 
        return `Control Center / ${subTab.charAt(0).toUpperCase() + subTab.slice(1)}`;
      case 'settings': return 'Settings';
      default: return 'Dashboard';
    }
  };

  const notifications = [
    { id: 1, title: 'Recruiter from Google emailed you', time: '9:15 AM', type: 'email' },
    { id: 2, title: 'Pull request #128 was merged', time: '8:45 AM', type: 'github' },
    { id: 3, title: 'Design Review Meeting starts in 2h 30m', time: '8:00 AM', type: 'calendar' },
    { id: 4, title: 'Daily Summary workflow completed', time: '7:30 AM', type: 'workflow' },
  ];

  return (
    <header style={{
      height: '60px',
      padding: '0 24px',
      backgroundColor: 'rgba(13, 15, 26, 0.7)',
      backdropFilter: 'blur(12px)',
      borderBottom: '1px solid var(--border-color)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      position: 'relative',
      zIndex: 10
    }}>
      {/* Left Title & Mobile Hamburger */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <button 
          onClick={onToggleMobileSidebar}
          className="show-on-mobile btn"
          style={{ padding: '6px', background: 'none', border: 'none' }}
          title="Toggle Navigation"
        >
          <Menu size={20} color="var(--text-primary)" />
        </button>
        <h1 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)' }}>
          {getTitle()}
        </h1>
      </div>

      {/* Center Search Bar */}
      <div 
        onClick={onOpenCommandPalette}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          backgroundColor: 'var(--bg-input)',
          border: '1px solid var(--border-color)',
          padding: '7px 16px',
          borderRadius: 'var(--radius-full)',
          maxWidth: '320px',
          flex: 1,
          margin: '0 16px',
          cursor: 'pointer',
          transition: 'all 0.2s ease',
          color: 'var(--text-muted)'
        }}
        className="search-trigger hide-on-mobile"
      >
        <Search size={16} color="var(--text-muted)" />
        <span style={{ fontSize: '0.85rem', flex: 1 }}>Search anything...</span>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '2px',
          padding: '2px 6px',
          background: 'rgba(255, 255, 255, 0.08)',
          borderRadius: '4px',
          fontSize: '0.75rem',
          fontWeight: 600
        }}>
          <Command size={11} /> K
        </div>
      </div>

      {/* Right Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', position: 'relative' }}>
        <button 
          onClick={onOpenCommandPalette} 
          className="show-on-mobile btn" 
          style={{ padding: '6px', background: 'none', border: 'none' }}
        >
          <Search size={18} />
        </button>

        <button 
          onClick={() => setThemeMode(themeMode === 'light' ? 'dark' : 'light')} 
          className="btn" 
          style={{ padding: '6px', background: 'none', border: 'none', cursor: 'pointer' }} 
          title={themeMode === 'light' ? "Switch to Uniform Black & White (Dark Mode)" : "Switch to Clean Light Mode"}
        >
          {themeMode === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>

        <div ref={notificationRef} style={{ position: 'relative' }}>
          <button 
            className="btn"
            onClick={() => setShowNotifications(!showNotifications)}
            title="Notifications"
            style={{ position: 'relative', padding: '6px', background: 'none', border: 'none' }}
          >
            <Bell size={18} />
            <span style={{
              position: 'absolute',
              top: '4px',
              right: '4px',
              width: '8px',
              height: '8px',
              backgroundColor: 'var(--accent-rose)',
              borderRadius: '50%',
              boxShadow: '0 0 8px var(--accent-rose)'
            }} />
          </button>

          {/* Notifications Dropdown */}
          {showNotifications && (
            <div className="glass-card" style={{
              position: 'absolute',
              right: 0,
              top: '45px',
              width: '320px',
              padding: '16px',
              zIndex: 50,
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Notifications</span>
                <span className="badge badge-purple">4 Unread</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {notifications.map(n => (
                  <div key={n.id} style={{
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid var(--border-color)',
                    fontSize: '0.8rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px'
                  }}>
                    <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{n.title}</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>{n.time}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Profile */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', paddingLeft: '8px', borderLeft: '1px solid var(--border-color)' }}>
          <div style={{ position: 'relative' }}>
            <img 
              src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80" 
              alt="Suraj J." 
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: '1px solid var(--accent-indigo)'
              }}
            />
            <span style={{
              position: 'absolute',
              bottom: 0,
              right: 0,
              width: '9px',
              height: '9px',
              backgroundColor: 'var(--accent-emerald)',
              borderRadius: '50%',
              border: '2px solid var(--bg-sidebar)'
            }} />
          </div>
        </div>
      </div>
    </header>
  );
}
