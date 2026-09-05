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



      {/* Right Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', position: 'relative' }}>
        <button 
          onClick={onOpenCommandPalette} 
          className="show-on-mobile btn" 
          style={{ padding: '6px', background: 'none', border: 'none' }}
        >
          <Search size={18} />
        </button>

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
