import React, { useState } from 'react';
import { X, Database, Layers, CheckCircle, AlertCircle } from 'lucide-react';
import { createKnowledgeBase } from '../../../../services/api';

export default function NewKnowledgeBaseModal({ isOpen, onClose, onCreated }) {
  const [name, setName] = useState('');
  const [type, setType] = useState('Documentation');
  const [desc, setDesc] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please provide a name for the Knowledge Base.');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const res = await createKnowledgeBase(name.trim(), type, desc.trim());
      if (res && (res.knowledge_base || res.status === 'created')) {
        const createdKb = res.knowledge_base || {
          id: `kb-${Date.now()}`,
          name: name.trim(),
          type,
          desc: desc.trim(),
          memories: '0',
          status: 'Synced',
          updated: 'Just now'
        };
        onCreated(createdKb);
        setName('');
        setDesc('');
        setType('Documentation');
        onClose();
      } else {
        setError('Failed to create Knowledge Base. Please try again.');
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
        maxWidth: '520px',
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
              <Database size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>New Knowledge Base</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Create a dedicated persistent knowledge partition in SQLite</p>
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
              Knowledge Base Name <span style={{ color: 'var(--accent-primary)' }}>*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Architectural Guidelines, Client Dossier"
              value={name}
              onChange={(e) => setName(e.target.value)}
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
              Source Type
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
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
              <option value="Documentation" style={{ background: '#18181b' }}>Documentation</option>
              <option value="Personalization" style={{ background: '#18181b' }}>Personalization & Rules</option>
              <option value="Codebase" style={{ background: '#18181b' }}>Codebase & Symbols</option>
              <option value="Research" style={{ background: '#18181b' }}>Research & Findings</option>
              <option value="Web" style={{ background: '#18181b' }}>Web & API Sources</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px' }}>
              Description
            </label>
            <textarea
              placeholder="Brief summary of the data and context stored in this partition..."
              rows={3}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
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
              disabled={isLoading || !name.trim()}
              className="btn btn-primary"
              style={{ fontSize: '0.82rem', padding: '8px 20px', fontWeight: 600 }}
            >
              {isLoading ? 'Creating...' : 'Create Knowledge Base'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
