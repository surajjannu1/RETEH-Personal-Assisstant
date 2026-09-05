import React, { useState } from 'react';
import { 
  Keyboard, 
  Search, 
  MessageSquare, 
  Edit3, 
  Mic, 
  Camera, 
  PanelLeft, 
  Bookmark, 
  Database, 
  XCircle, 
  Send, 
  CornerDownLeft, 
  RotateCw, 
  Copy, 
  MoreVertical, 
  Edit2, 
  Trash2, 
  Plus, 
  RotateCcw, 
  Check, 
  Settings as SettingsIcon, 
  ChevronRight 
} from 'lucide-react';

export default function SettingsShortcuts() {
  const [subTab, setSubTab] = useState('global');
  const [editingId, setEditingId] = useState(null);
  const [savedMessage, setSavedMessage] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const [newShortcutName, setNewShortcutName] = useState('');
  const [newShortcutKeys, setNewShortcutKeys] = useState('');

  const [shortcuts, setShortcuts] = useState([
    { id: 1, action: 'Open RETEH', desc: 'Open RETEH from anywhere', shortcut: '⌘ Space', tab: 'global', icon: Search },
    { id: 2, action: 'New Chat', desc: 'Start a new conversation', shortcut: '⌘ N', tab: 'global', icon: MessageSquare },
    { id: 3, action: 'Quick Ask', desc: 'Ask a quick question', shortcut: '⌘ ⇧ Space', tab: 'global', icon: Edit3 },
    { id: 4, action: 'Voice Input', desc: 'Start voice input', shortcut: '⌘ V', tab: 'global', icon: Mic },
    { id: 5, action: 'Screenshot', desc: 'Capture and analyze screenshot', shortcut: '⌘ ⇧ 4', tab: 'global', icon: Camera },
    { id: 6, action: 'Toggle Sidebar', desc: 'Show / hide the sidebar', shortcut: '⌘ B', tab: 'global', icon: PanelLeft },
    { id: 7, action: 'Search', desc: 'Search across chats and memories', shortcut: '⌘ F', tab: 'global', icon: Search },
    { id: 8, action: 'Save to Memory', desc: 'Save selection to memory', shortcut: '⌘ Enter', tab: 'global', icon: Bookmark },
    { id: 9, action: 'Recall Memory', desc: 'Recall last relevant memory', shortcut: '⌘ M', tab: 'global', icon: Database },
    { id: 10, action: 'Clear Context', desc: 'Clear current chat context', shortcut: '⌘ ⇧ X', tab: 'global', icon: XCircle },

    // Chat shortcuts
    { id: 11, action: 'Send Message', desc: 'Send current prompt input', shortcut: 'Enter', tab: 'chat', icon: Send },
    { id: 12, action: 'New Line', desc: 'Insert new line break in prompt', shortcut: '⇧ Enter', tab: 'chat', icon: CornerDownLeft },
    { id: 13, action: 'Regenerate Response', desc: 'Retry generating AI answer', shortcut: '⌘ R', tab: 'chat', icon: RotateCw },
    { id: 14, action: 'Copy Code', desc: 'Copy last generated code block', shortcut: '⌘ ⇧ C', tab: 'chat', icon: Copy },
  ]);

  const [customShortcuts, setCustomShortcuts] = useState([
    { id: 101, name: 'Summarize Conversation', shortcut: '⌘ ⇧ S' },
    { id: 102, name: 'Focus Mode', shortcut: '⌘ ⇧ F' },
  ]);

  const categories = [
    { label: 'General', count: '6 shortcuts', color: '#8b5cf6' },
    { label: 'Chat & Conversation', count: '4 shortcuts', color: '#3b82f6' },
    { label: 'Memory & Context', count: '3 shortcuts', color: '#10b981' },
    { label: 'Tools & Utilities', count: '3 shortcuts', color: '#f59e0b' },
  ];

  const filteredShortcuts = shortcuts.filter(s => s.tab === subTab);

  const handleReset = () => {
    setSubTab('global');
    setEditingId(null);
  };

  const handleSave = () => {
    setSavedMessage(true);
    setTimeout(() => setSavedMessage(false), 3000);
  };

  const handleAddCustomShortcut = (e) => {
    e.preventDefault();
    if (!newShortcutName.trim() || !newShortcutKeys.trim()) return;
    setCustomShortcuts([
      ...customShortcuts,
      { id: Date.now(), name: newShortcutName, shortcut: newShortcutKeys }
    ]);
    setNewShortcutName('');
    setNewShortcutKeys('');
    setIsAddModalOpen(false);
  };

  const handleDeleteCustom = (id) => {
    setCustomShortcuts(customShortcuts.filter(c => c.id !== id));
  };

  const renderShortcutBadge = (keys) => {
    const parts = keys.split(' ');
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
        {parts.map((p, i) => (
          <kbd
            key={i}
            style={{
              padding: '3px 8px',
              borderRadius: 'var(--radius-sm)',
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid var(--border-color)',
              fontFamily: 'var(--font-mono, monospace)',
              fontSize: '0.78rem',
              fontWeight: 600,
              color: 'var(--text-primary)',
              boxShadow: '0 1px 2px rgba(0, 0, 0, 0.3)'
            }}
          >
            {p}
          </kbd>
        ))}
      </div>
    );
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {savedMessage && (
        <div className="glass-card" style={{ padding: '12px 16px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', color: '#34d399', borderRadius: 'var(--radius-md)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Check size={16} /> Keyboard shortcuts updated successfully!
        </div>
      )}

      {/* Header section with Top Action Buttons */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ padding: '10px', borderRadius: '10px', background: 'var(--badge-bg)', color: 'var(--accent-primary)' }}>
            <Keyboard size={22} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)' }}>Shortcuts</h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>
              Keyboard shortcuts to help you work faster.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button className="btn" onClick={handleReset} style={{ fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <RotateCcw size={14} /> Restore Defaults
          </button>
          <button className="btn btn-primary" onClick={() => setIsAddModalOpen(true)} style={{ fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Plus size={16} /> Add Shortcut
          </button>
        </div>
      </div>

      {/* Main Grid: Shortcuts Table (Left) & Right Sidebar Cards */}
      <div style={{ display: 'flex', gap: '24px' }}>
        {/* Left Column: Sub-tabs & Shortcuts Table */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Sub-tabs bar */}
          <div className="glass-card" style={{ padding: '10px 16px', display: 'flex', gap: '16px' }}>
            {['global', 'chat'].map(tab => (
              <button
                key={tab}
                onClick={() => setSubTab(tab)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: subTab === tab ? 'var(--text-primary)' : 'var(--text-muted)',
                  fontWeight: subTab === tab ? 600 : 400,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  paddingBottom: '4px',
                  borderBottom: subTab === tab ? '2px solid var(--accent-primary)' : '2px solid transparent'
                }}
              >
                {tab === 'global' ? 'Global Shortcuts' : 'Chat Shortcuts'}
              </button>
            ))}
          </div>

          {/* Table Container */}
          <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.83rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Action</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Description</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Shortcut</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500, textAlign: 'right' }} />
                </tr>
              </thead>
              <tbody>
                {filteredShortcuts.map((s) => {
                  const Icon = s.icon;
                  return (
                    <tr key={s.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 600, color: 'var(--text-primary)' }}>
                          <Icon size={15} color="var(--accent-primary)" />
                          <span>{s.action}</span>
                        </div>
                      </td>
                      <td style={{ padding: '12px 16px', color: 'var(--text-muted)' }}>{s.desc}</td>
                      <td style={{ padding: '12px 16px' }}>
                        {renderShortcutBadge(s.shortcut)}
                      </td>
                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                        <button className="btn-icon" title="Edit Shortcut">
                          <MoreVertical size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Footer Tip */}
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px', paddingLeft: '4px' }}>
            <span>💡 Tip: You can press</span>
            <kbd style={{ padding: '2px 6px', borderRadius: '4px', background: 'rgba(255, 255, 255, 0.08)', border: '1px solid var(--border-color)', fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>
              ⌘ /
            </kbd>
            <span>to view all available shortcuts anytime.</span>
          </div>
        </div>

        {/* Right Column: Categories & Custom Shortcuts */}
        <div style={{ width: '320px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Shortcut Categories Card */}
          <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)' }}>Shortcut Categories</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {categories.map((c, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: c.color }} />
                    <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{c.label}</span>
                  </div>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{c.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Custom Shortcuts Card */}
          <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px', flex: 1 }}>
            <div>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)' }}>Custom Shortcuts</h4>
              <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                {customShortcuts.length} custom shortcuts created
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {customShortcuts.map(cs => (
                <div key={cs.id} style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'rgba(255, 255, 255, 0.02)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>{cs.name}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {renderShortcutBadge(cs.shortcut)}
                    <button className="btn-icon" title="Edit"><Edit2 size={13} /></button>
                    <button className="btn-icon" title="Delete" onClick={() => handleDeleteCustom(cs.id)}><Trash2 size={13} color="var(--accent-rose)" /></button>
                  </div>
                </div>
              ))}
            </div>

            <button className="btn" onClick={() => setIsAddModalOpen(true)} style={{ width: '100%', fontSize: '0.8rem', marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
              <SettingsIcon size={14} /> Manage Custom Shortcuts <ChevronRight size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Add Custom Shortcut Modal */}
      {isAddModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0, 0, 0, 0.75)', backdropFilter: 'blur(8px)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => setIsAddModalOpen(false)}>
          <div className="glass-card" style={{ width: '420px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }} onClick={e => e.stopPropagation()}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Add Custom Shortcut</h3>
            <form onSubmit={handleAddCustomShortcut} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px', display: 'block' }}>Shortcut Action Name</label>
                <input
                  type="text"
                  placeholder="e.g. Export Chat to PDF"
                  value={newShortcutName}
                  onChange={e => setNewShortcutName(e.target.value)}
                  required
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px', display: 'block' }}>Key Combination</label>
                <input
                  type="text"
                  placeholder="e.g. ⌘ ⇧ E"
                  value={newShortcutKeys}
                  onChange={e => setNewShortcutKeys(e.target.value)}
                  required
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
                <button type="button" className="btn" onClick={() => setIsAddModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Add Shortcut</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bottom Actions Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '12px' }}>
        <button 
          className="btn" 
          onClick={handleReset}
          style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem' }}
        >
          <RotateCcw size={15} />
          Reset to Defaults
        </button>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn" onClick={handleReset} style={{ fontSize: '0.85rem' }}>
            Discard Changes
          </button>
          <button className="btn btn-primary" onClick={handleSave} style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Check size={16} />
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
