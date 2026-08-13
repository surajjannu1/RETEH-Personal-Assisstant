import React, { useState, useEffect } from 'react';
import { Search, MessageSquare, Monitor, Folder, Zap, Cpu, Settings, X, Terminal, Database } from 'lucide-react';

export default function CommandPaletteModal({ isOpen, onClose, onNavigate }) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const commands = [
    { id: 'chat', title: 'New Chat', category: 'General', icon: MessageSquare, action: () => onNavigate('chat') },
    { id: 'screen', title: 'Analyze Screen', category: 'Tools', icon: Monitor, action: () => onNavigate('chat') },
    { id: 'project', title: 'Open Project', category: 'Projects', icon: Folder, action: () => onNavigate('projects') },
    { id: 'models', title: 'Manage AI Models', category: 'System', icon: Cpu, action: () => onNavigate('control', 'models') },
    { id: 'runtime', title: 'View Runtime Sandboxes', category: 'System', icon: Terminal, action: () => onNavigate('control', 'runtime') },
    { id: 'memory', title: 'Knowledge Base & Memories', category: 'Data', icon: Database, action: () => onNavigate('control', 'memory') },
    { id: 'settings', title: 'Open System Settings', category: 'Settings', icon: Settings, action: () => onNavigate('settings') },
  ];

  const filtered = commands.filter(c => c.title.toLowerCase().includes(query.toLowerCase()));

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      backdropFilter: 'blur(8px)',
      zIndex: 100,
      display: 'flex',
      alignItems: 'flex-start',
      justifyContent: 'center',
      paddingTop: '100px'
    }} onClick={onClose}>
      <div 
        className="glass-card" 
        style={{
          width: '560px',
          padding: 0,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.8)',
          border: '1px solid rgba(99, 102, 241, 0.3)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '16px 20px',
          borderBottom: '1px solid var(--border-color)'
        }}>
          <Search size={20} color="var(--accent-indigo)" />
          <input
            type="text"
            placeholder="Type a command or search..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'var(--text-primary)',
              fontSize: '1rem',
              fontFamily: 'inherit'
            }}
          />
          <button className="btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Command List */}
        <div style={{ maxHeight: '340px', overflowY: 'auto', padding: '8px' }}>
          {filtered.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>
              No commands found
            </div>
          ) : (
            filtered.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    item.action();
                    onClose();
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-md)',
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--text-primary)',
                    cursor: 'pointer',
                    transition: 'background 0.15s ease'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      padding: '6px',
                      borderRadius: '6px',
                      background: 'rgba(99, 102, 241, 0.15)',
                      color: 'var(--accent-indigo)'
                    }}>
                      <Icon size={16} />
                    </div>
                    <span style={{ fontWeight: 500, fontSize: '0.9rem' }}>{item.title}</span>
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.category}</span>
                </button>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div style={{
          padding: '10px 20px',
          background: 'rgba(0, 0, 0, 0.2)',
          borderTop: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '0.75rem',
          color: 'var(--text-muted)'
        }}>
          <span>Press <strong>ESC</strong> to exit</span>
          <span>RETEH Desktop Control v1.0</span>
        </div>
      </div>
    </div>
  );
}
