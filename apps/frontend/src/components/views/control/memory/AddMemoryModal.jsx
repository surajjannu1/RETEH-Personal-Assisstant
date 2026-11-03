import React, { useState } from 'react';
import { X, Sparkles, Plus, AlertCircle, CheckCircle } from 'lucide-react';
import { addMemoryEntry } from '../../../../services/api';

export default function AddMemoryModal({ isOpen, onClose, onAdded }) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Preference');
  const [content, setContent] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setError('Please provide both a Title and Content for this memory.');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const res = await addMemoryEntry(title.trim(), category, content.trim());
      if (res && (res.entry || res.status === 'created')) {
        const createdEntry = res.entry || {
          id: `mem-${Date.now()}`,
          title: title.trim(),
          category,
          content: content.trim(),
          score: '0.99',
          updated: 'Just now'
        };
        onAdded(createdEntry);
        setTitle('');
        setContent('');
        setCategory('Preference');
        onClose();
      } else {
        setError('Failed to persist memory. Please try again.');
      }
    } catch (err) {
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.75)',
      backdropFilter: 'blur(8px)',
      zIndex: 9999,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px'
    }}>
      <div className="glass-card" style={{
        width: '100%',
        maxWidth: '540px',
        background: '#121216',
        border: '1px solid var(--border-glow)',
        borderRadius: '16px',
        boxShadow: '0 24px 60px rgba(0, 0, 0, 0.85)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden'
      }}>
        {/* Header */}
        <div style={{
          padding: '20px 24px',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              background: 'rgba(139, 92, 246, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-purple)'
            }}>
              <Sparkles size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Add Memory Fact</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Store a persistent rule, fact, or preference in SQLite WAL memory</p>
            </div>
          </div>
          <button onClick={onClose} className="btn-icon">
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {error && (
            <div style={{
              padding: '10px 14px',
              borderRadius: '8px',
              background: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#f87171',
              fontSize: '0.8rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <AlertCircle size={15} />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px' }}>
              Memory Key / Topic Title <span style={{ color: 'var(--accent-primary)' }}>*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. User Code Formatting Rule, Preferred Docker Port"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: '8px',
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                fontSize: '0.85rem',
                outline: 'none'
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px' }}>
              Category Tag
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: '8px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                fontSize: '0.85rem',
                outline: 'none'
              }}
            >
              <option value="Preference" style={{ background: '#18181b' }}>Preference</option>
              <option value="Context" style={{ background: '#18181b' }}>Context</option>
              <option value="Rule" style={{ background: '#18181b' }}>Rule</option>
              <option value="Document" style={{ background: '#18181b' }}>Document</option>
              <option value="Fact" style={{ background: '#18181b' }}>Fact</option>
              <option value="Profile" style={{ background: '#18181b' }}>Profile</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px' }}>
              Memory Content / Fact Text <span style={{ color: 'var(--accent-primary)' }}>*</span>
            </label>
            <textarea
              placeholder="Enter the exact fact, rule, or guideline the assistant must remember across sessions..."
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: '8px',
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                fontSize: '0.85rem',
                outline: 'none',
                resize: 'none'
              }}
            />
          </div>

          {/* Footer Actions */}
          <div style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '10px',
            marginTop: '10px',
            paddingTop: '16px',
            borderTop: '1px solid var(--border-color)'
          }}>
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="btn"
              style={{ fontSize: '0.82rem', padding: '8px 16px' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading || !title.trim() || !content.trim()}
              className="btn btn-primary"
              style={{ fontSize: '0.82rem', padding: '8px 20px', fontWeight: 600 }}
            >
              {isLoading ? 'Saving...' : 'Add Memory'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
