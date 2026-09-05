import React, { useState, useEffect } from 'react';
import { Search, MessageSquare, Monitor, Folder, Zap, Cpu, Settings, X, Terminal, Database, Clock, ArrowLeft } from 'lucide-react';
import { fetchConversations } from '../../services/api';

export default function CommandPaletteModal({ isOpen, onClose, onNavigate }) {
  const [query, setQuery] = useState('');
  const [conversations, setConversations] = useState([]);
  const [viewMode, setViewMode] = useState('root'); // 'root' | 'chats'

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (viewMode === 'chats' && !query) {
          setViewMode('root');
        } else {
          onClose();
        }
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, viewMode, query]);

  useEffect(() => {
    if (isOpen) {
      setViewMode('root');
      setQuery('');
      async function loadConvs() {
        try {
          const res = await fetchConversations();
          if (res && Array.isArray(res.conversations)) {
            setConversations(res.conversations);
          }
        } catch (err) {
          console.error("Error fetching conversations for search:", err);
        }
      }
      loadConvs();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const staticCommands = [
    { id: 'chat-history-folder', title: '💬 Chat History', subtitle: `${conversations.length} saved chat sessions`, category: 'History', icon: Clock, action: () => setViewMode('chats') },
    { id: 'chat-new', title: '+ Start New Chat', category: 'General', icon: MessageSquare, action: () => { localStorage.setItem('reteh_active_conv_id', 'new'); onNavigate('chat'); } },
    { id: 'screen', title: 'Analyze Screen', category: 'Tools', icon: Monitor, action: () => onNavigate('chat') },
    { id: 'project', title: 'Open Project', category: 'Projects', icon: Folder, action: () => onNavigate('projects') },
    { id: 'models', title: 'Manage AI Models', category: 'System', icon: Cpu, action: () => onNavigate('control', 'models') },
    { id: 'runtime', title: 'View Runtime Sandboxes', category: 'System', icon: Terminal, action: () => onNavigate('control', 'runtime') },
    { id: 'memory', title: 'Knowledge Base & Memories', category: 'Data', icon: Database, action: () => onNavigate('control', 'memory') },
    { id: 'settings', title: 'Open System Settings', category: 'Settings', icon: Settings, action: () => onNavigate('settings') },
  ];

  const chatCommands = conversations.map(c => ({
    id: `conv-${c.id}`,
    title: c.title || 'Untitled Conversation',
    subtitle: c.preview || 'Chat History',
    category: 'Chats',
    icon: MessageSquare,
    action: () => {
      localStorage.setItem('reteh_active_conv_id', c.id);
      onNavigate('chat');
    }
  }));

  // Determine displayed items based on viewMode and search query
  let displayedItems = [];
  if (query.trim().length > 0) {
    if (viewMode === 'chats') {
      displayedItems = chatCommands.filter(c => 
        c.title.toLowerCase().includes(query.toLowerCase()) || 
        (c.subtitle && c.subtitle.toLowerCase().includes(query.toLowerCase()))
      );
    } else {
      const allCommands = [...chatCommands, ...staticCommands.filter(s => s.id !== 'chat-history-folder')];
      displayedItems = allCommands.filter(c => 
        c.title.toLowerCase().includes(query.toLowerCase()) || 
        (c.subtitle && c.subtitle.toLowerCase().includes(query.toLowerCase())) ||
        c.category.toLowerCase().includes(query.toLowerCase())
      );
    }
  } else {
    if (viewMode === 'chats') {
      displayedItems = chatCommands;
    } else {
      displayedItems = staticCommands;
    }
  }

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
          gap: '10px',
          padding: '16px 20px',
          borderBottom: '1px solid var(--border-color)'
        }}>
          {viewMode === 'chats' ? (
            <button 
              onClick={() => setViewMode('root')}
              className="btn-icon"
              title="Back to commands"
              style={{ color: 'var(--accent-indigo)', padding: '4px' }}
            >
              <ArrowLeft size={18} />
            </button>
          ) : (
            <Search size={20} color="var(--accent-indigo)" />
          )}

          <input
            type="text"
            placeholder={viewMode === 'chats' ? "Search past chat conversations..." : "Type a command or search..."}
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

          {viewMode === 'chats' && (
            <span className="badge badge-purple" style={{ fontSize: '0.7rem' }}>
              Chat History
            </span>
          )}

          <button className="btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Command List */}
        <div style={{ maxHeight: '340px', overflowY: 'auto', padding: '8px' }}>
          {displayedItems.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>
              No results found
            </div>
          ) : (
            displayedItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    item.action();
                    if (item.id !== 'chat-history-folder') {
                      onClose();
                    }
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
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: 1 }}>
                    <div style={{
                      padding: '8px',
                      borderRadius: '8px',
                      background: item.category === 'Chats' || item.id === 'chat-history-folder' ? 'rgba(168, 85, 247, 0.18)' : 'rgba(99, 102, 241, 0.15)',
                      color: item.category === 'Chats' || item.id === 'chat-history-folder' ? '#c084fc' : 'var(--accent-indigo)',
                      flexShrink: 0
                    }}>
                      <Icon size={16} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1, textAlign: 'left' }}>
                      <span style={{ fontWeight: 500, fontSize: '0.88rem', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.title}
                      </span>
                      {item.subtitle && (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.subtitle}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className={`badge ${item.category === 'Chats' || item.id === 'chat-history-folder' ? 'badge-purple' : 'badge-amber'}`} style={{ fontSize: '0.7rem', flexShrink: 0, marginLeft: '8px' }}>
                    {item.category}
                  </span>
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
