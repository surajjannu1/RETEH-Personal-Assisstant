import React, { useState, useEffect } from 'react';
import { Zap, X, Plus, Check } from 'lucide-react';

export default function NewWorkflowModal({ isOpen, onClose, onCreate }) {
  const [name, setName] = useState('');
  const [trigger, setTrigger] = useState('Schedule (Cron)');
  const [action, setAction] = useState('Send Email Alert');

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

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreate({
      id: Date.now(),
      name,
      trigger,
      action,
      status: 'Active',
      lastRun: 'Just now',
      executions: 0,
      successRate: '100%'
    });
    setName('');
    onClose();
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.75)',
      backdropFilter: 'blur(8px)',
      zIndex: 100,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }} onClick={onClose}>
      <div 
        className="glass-card"
        style={{
          width: '500px',
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
          border: '1px solid rgba(139, 92, 246, 0.4)',
          boxShadow: '0 20px 50px rgba(0,0,0,0.8)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              padding: '8px',
              borderRadius: '8px',
              background: 'rgba(139, 92, 246, 0.2)',
              color: 'var(--accent-purple)'
            }}>
              <Zap size={20} />
            </div>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 600 }}>Create New Workflow</h2>
          </div>
          <button className="btn-icon" onClick={onClose}><X size={18} /></button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>
              Workflow Name
            </label>
            <input
              type="text"
              placeholder="e.g. Daily Standup Summary & Slack Post"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-input)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                outline: 'none'
              }}
            />
          </div>

          <div>
            <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>
              Trigger Type
            </label>
            <select
              value={trigger}
              onChange={(e) => setTrigger(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-input)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                outline: 'none'
              }}
            >
              <option value="Schedule (Cron)">Schedule (Cron Timer)</option>
              <option value="Webhook Event">Webhook Event</option>
              <option value="File Watcher">File Watcher</option>
              <option value="Email Received">Email Received</option>
              <option value="GitHub PR Event">GitHub PR Event</option>
            </select>
          </div>

          <div>
            <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>
              Primary Action
            </label>
            <select
              value={action}
              onChange={(e) => setAction(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-input)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                outline: 'none'
              }}
            >
              <option value="Send Email Alert">Send Email Alert</option>
              <option value="Post to Slack">Post to Slack Channel</option>
              <option value="Run AI Summarizer">Run AI Model Summarizer</option>
              <option value="Execute Python Script">Execute Python Script</option>
              <option value="Update Notion Page">Update Notion Page</option>
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">
              <Check size={16} /> Create Workflow
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
