import React, { useState } from 'react';
import { 
  Cloud, 
  UploadCloud, 
  MessageSquare, 
  Database, 
  Settings as SettingsIcon, 
  Puzzle, 
  ArrowRight, 
  Download, 
  Trash2, 
  AlertTriangle, 
  RotateCcw, 
  Check 
} from 'lucide-react';

export default function SettingsBackup() {
  const [autoBackup, setAutoBackup] = useState(true);
  const [frequency, setFrequency] = useState('Weekly');
  const [includeConversations, setIncludeConversations] = useState(true);
  const [includeMemories, setIncludeMemories] = useState(true);
  const [includeSettings, setIncludeSettings] = useState(true);
  const [includePlugins, setIncludePlugins] = useState(true);

  const [selectedRestore, setSelectedRestore] = useState('May 20, 2025 at 10:30 PM');
  const [toastMessage, setToastMessage] = useState(null);

  const [backups, setBackups] = useState([
    { id: 1, date: 'May 20, 2025 at 10:30 PM', size: '1.24 GB', data: 'Conversations, Memories, Settings, Plugins' },
    { id: 2, date: 'May 13, 2025 at 10:30 PM', size: '1.18 GB', data: 'Conversations, Memories, Settings, Plugins' },
    { id: 3, date: 'May 6, 2025 at 10:30 PM', size: '1.05 GB', data: 'Conversations, Memories, Settings' },
    { id: 4, date: 'Apr 29, 2025 at 10:30 PM', size: '980 MB', data: 'Conversations, Memories, Settings' },
  ]);

  const handleCreateBackup = () => {
    const newBackup = {
      id: Date.now(),
      date: 'Just now',
      size: '1.26 GB',
      data: 'Conversations, Memories, Settings, Plugins'
    };
    setBackups([newBackup, ...backups]);
    setToastMessage('New backup archive created successfully!');
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleRestore = () => {
    setToastMessage(`System successfully restored to ${selectedRestore}!`);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleDeleteBackup = (id) => {
    setBackups(backups.filter(b => b.id !== id));
  };

  const ToggleSwitch = ({ checked, onChange }) => (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      style={{
        width: '44px',
        height: '24px',
        borderRadius: '12px',
        background: checked ? 'var(--accent-gradient, #6366f1)' : 'rgba(255, 255, 255, 0.12)',
        border: '1px solid var(--border-color)',
        position: 'relative',
        cursor: 'pointer',
        transition: 'all 0.25s ease',
        outline: 'none',
        padding: '2px'
      }}
    >
      <div
        style={{
          width: '18px',
          height: '18px',
          borderRadius: '50%',
          background: '#ffffff',
          position: 'absolute',
          top: '2px',
          left: checked ? '22px' : '2px',
          transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
          boxShadow: '0 2px 4px rgba(0, 0, 0, 0.3)'
        }}
      />
    </button>
  );

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {toastMessage && (
        <div className="glass-card" style={{ padding: '12px 16px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', color: '#34d399', borderRadius: 'var(--radius-md)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Check size={16} /> {toastMessage}
        </div>
      )}

      {/* Header section */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{ padding: '10px', borderRadius: '10px', background: 'var(--badge-bg)', color: 'var(--accent-primary)' }}>
          <UploadCloud size={22} />
        </div>
        <div>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)' }}>Backup & Restore</h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>
            Back up your data and restore it across devices.
          </p>
        </div>
      </div>

      {/* Two Column Grid: Backup & Restore */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        {/* Left Column: Backup */}
        <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Backup</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Create a backup of your data and settings.</p>
          </div>

          {/* Dotted Create Backup Card */}
          <div style={{
            padding: '24px',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(255, 255, 255, 0.02)',
            border: '2px dashed var(--border-color)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
            textAlign: 'center'
          }}>
            <div style={{ padding: '12px', borderRadius: '50%', background: 'var(--badge-bg)', color: 'var(--accent-primary)' }}>
              <UploadCloud size={24} />
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)' }}>Create New Backup</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>Back up your data, settings, and preferences.</div>
            </div>
            <button className="btn btn-primary" onClick={handleCreateBackup} style={{ marginTop: '6px', width: '100%', padding: '10px' }}>
              Create Backup Now
            </button>
          </div>

          {/* Auto Backup */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingTop: '12px', borderTop: '1px solid var(--border-color)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>Auto Backup</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>Automatically back up your data at regular intervals.</div>
              </div>
              <ToggleSwitch checked={autoBackup} onChange={setAutoBackup} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>Frequency</span>
              <select
                value={frequency}
                onChange={e => setFrequency(e.target.value)}
                style={{
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  outline: 'none',
                  cursor: 'pointer',
                  width: '160px'
                }}
              >
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
              </select>
            </div>

            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>Include</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  <input type="checkbox" checked={includeConversations} onChange={e => setIncludeConversations(e.target.checked)} />
                  <MessageSquare size={13} color="var(--accent-purple)" /> Conversations
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  <input type="checkbox" checked={includeMemories} onChange={e => setIncludeMemories(e.target.checked)} />
                  <Database size={13} color="var(--accent-emerald)" /> Memories
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  <input type="checkbox" checked={includeSettings} onChange={e => setIncludeSettings(e.target.checked)} />
                  <SettingsIcon size={13} color="var(--accent-indigo)" /> Settings
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  <input type="checkbox" checked={includePlugins} onChange={e => setIncludePlugins(e.target.checked)} />
                  <Puzzle size={13} color="var(--accent-rose)" /> Plugins & Integrations
                </label>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: 'var(--text-muted)', paddingTop: '8px' }}>
              <span>Last backup: May 20, 2025 at 10:30 PM</span>
              <span style={{ color: 'var(--accent-primary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                View All Backups <ArrowRight size={12} />
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Restore */}
        <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Restore</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Restore your data from a previous backup.</p>
          </div>

          <div>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>
              Restore from Backup
            </label>
            <select
              value={selectedRestore}
              onChange={e => setSelectedRestore(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-input)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                fontSize: '0.85rem',
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              {backups.map(b => (
                <option key={b.id} value={b.date}>{b.date}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '14px', borderRadius: 'var(--radius-md)', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>What will be restored?</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-primary)' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Check size={14} color="var(--accent-emerald)" /> Conversations
              </span>
              <span style={{ color: 'var(--text-muted)' }}>12,842 items</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-primary)' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Check size={14} color="var(--accent-emerald)" /> Memories
              </span>
              <span style={{ color: 'var(--text-muted)' }}>1,256 items</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-primary)' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Check size={14} color="var(--accent-emerald)" /> Settings
              </span>
              <span style={{ color: 'var(--text-muted)' }}>All preferences</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-primary)' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Check size={14} color="var(--accent-emerald)" /> Plugins & Integrations
              </span>
              <span style={{ color: 'var(--text-muted)' }}>24 items</span>
            </div>
          </div>

          <button className="btn btn-primary" onClick={handleRestore} style={{ width: '100%', padding: '10px' }}>
            Restore Selected Backup
          </button>

          {/* Warning Box */}
          <div style={{
            padding: '12px 16px',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(245, 158, 11, 0.08)',
            border: '1px solid rgba(245, 158, 11, 0.25)',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '12px'
          }}>
            <AlertTriangle size={18} color="#f59e0b" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.82rem', color: '#f59e0b' }}>This will replace your current data</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>Make sure to create a backup of your current data first.</div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section: Backup History */}
      <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Backup History</h3>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Manage your previous backups.</p>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.83rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
              <th style={{ padding: '10px 12px', fontWeight: 500 }}>Backup Date</th>
              <th style={{ padding: '10px 12px', fontWeight: 500 }}>Size</th>
              <th style={{ padding: '10px 12px', fontWeight: 500 }}>Included Data</th>
              <th style={{ padding: '10px 12px', fontWeight: 500, textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {backups.map((b) => (
              <tr key={b.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '12px', fontWeight: 500, color: 'var(--text-primary)' }}>{b.date}</td>
                <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{b.size}</td>
                <td style={{ padding: '12px', color: 'var(--text-muted)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <MessageSquare size={12} color="var(--accent-primary)" /> {b.data}
                  </span>
                </td>
                <td style={{ padding: '12px', textAlign: 'right' }}>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                    <button className="btn-icon" title="Download Backup"><Download size={14} /></button>
                    <button className="btn-icon" title="Delete Backup" onClick={() => handleDeleteBackup(b.id)}><Trash2 size={14} color="var(--accent-rose)" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ fontSize: '0.75rem', color: 'var(--accent-primary)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
          View More Backups <ArrowRight size={12} />
        </div>
      </div>

      {/* Bottom Actions Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '12px' }}>
        <button 
          className="btn" 
          onClick={() => {
            setAutoBackup(true);
            setFrequency('Weekly');
          }}
          style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem' }}
        >
          <RotateCcw size={15} />
          Reset to Defaults
        </button>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn" style={{ fontSize: '0.85rem' }}>
            Discard Changes
          </button>
          <button className="btn btn-primary" onClick={() => {
            setToastMessage('Backup settings updated successfully!');
            setTimeout(() => setToastMessage(null), 3000);
          }} style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Check size={16} />
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
