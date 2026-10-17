import React, { useState, useEffect } from 'react';
import { X, UploadCloud, FileText, Trash2, CheckCircle, AlertCircle, RefreshCw, FileCode, Layers } from 'lucide-react';
import { fetchKbDocuments, ingestKbDocument, deleteKbDocument } from '../../../../services/api';

export default function ManageKbDocumentsModal({ isOpen, onClose, kb, onUpdated }) {
  const [documents, setDocuments] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Manual Ingestion Form State
  const [activeTab, setActiveTab] = useState('upload'); // 'upload' | 'text'
  const [manualTitle, setManualTitle] = useState('');
  const [manualContent, setManualContent] = useState('');

  useEffect(() => {
    if (isOpen && kb?.id) {
      loadDocuments();
      setError(null);
      setSuccessMsg(null);
    }
  }, [isOpen, kb?.id]);

  const loadDocuments = async () => {
    if (!kb?.id) return;
    setIsLoading(true);
    try {
      const res = await fetchKbDocuments(kb.id);
      if (res?.documents) {
        setDocuments(res.documents);
      }
    } catch (err) {
      console.warn('Failed to load KB documents:', err);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen || !kb) return null;

  const handleFileUpload = async (files) => {
    if (!files || files.length === 0) return;
    setIsUploading(true);
    setError(null);
    setSuccessMsg(null);

    let ingestedCount = 0;
    let totalChunks = 0;

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const content = await file.text();
        if (content.trim()) {
          const res = await ingestKbDocument(kb.id, file.name, content);
          if (res?.document) {
            ingestedCount++;
            totalChunks += (res.document.total_chunks || 1);
          }
        }
      }

      setSuccessMsg(`Successfully ingested ${ingestedCount} document(s) producing ${totalChunks} chunks (Blueprint §3.9).`);
      await loadDocuments();
      if (onUpdated) onUpdated();
    } catch (err) {
      setError(err.message || 'Failed to ingest file(s).');
    } finally {
      setIsUploading(false);
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    if (!manualTitle.trim() || !manualContent.trim()) {
      setError('Please provide both a document title and content.');
      return;
    }

    setIsUploading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await ingestKbDocument(kb.id, manualTitle.trim(), manualContent.trim());
      if (res?.document) {
        setSuccessMsg(`Document '${manualTitle}' ingested successfully into ${res.document.total_chunks} chunks.`);
        setManualTitle('');
        setManualContent('');
        await loadDocuments();
        if (onUpdated) onUpdated();
      }
    } catch (err) {
      setError(err.message || 'Failed to ingest manual document.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (docId, filename) => {
    if (!window.confirm(`Delete '${filename}' and its indexed chunks?`)) return;
    try {
      await deleteKbDocument(docId);
      setDocuments(prev => prev.filter(d => d.id !== docId));
      if (onUpdated) onUpdated();
    } catch (err) {
      setError('Failed to delete document.');
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.78)',
      backdropFilter: 'blur(8px)',
      zIndex: 9999,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px'
    }}>
      <div className="glass-card" style={{
        width: '100%',
        maxWidth: '720px',
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '16px',
        border: '1px solid var(--border-color)',
        boxShadow: '0 24px 48px rgba(0, 0, 0, 0.5)',
        overflow: 'hidden'
      }}>
        {/* Header */}
        <div style={{
          padding: '20px 24px',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: 'rgba(255, 255, 255, 0.02)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, rgba(234, 88, 12, 0.2), rgba(249, 115, 22, 0.1))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-primary)',
              border: '1px solid rgba(234, 88, 12, 0.3)'
            }}>
              <Layers size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                {kb.name} — Document Ingestion
              </h2>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {kb.type} partition • FTS5 & Vector Embeddings
              </span>
            </div>
          </div>
          <button onClick={onClose} className="btn-icon" style={{ color: 'var(--text-muted)' }}>
            <X size={18} />
          </button>
        </div>

        {/* Tab Switcher */}
        <div style={{ display: 'flex', gap: '8px', padding: '12px 24px', background: 'rgba(255, 255, 255, 0.01)', borderBottom: '1px solid var(--border-color)' }}>
          <button
            onClick={() => setActiveTab('upload')}
            style={{
              padding: '6px 14px',
              borderRadius: '6px',
              border: 'none',
              background: activeTab === 'upload' ? 'var(--accent-gradient)' : 'transparent',
              color: activeTab === 'upload' ? '#ffffff' : 'var(--text-secondary)',
              fontWeight: activeTab === 'upload' ? 600 : 500,
              fontSize: '0.8rem',
              cursor: 'pointer'
            }}
          >
            File Dropzone
          </button>
          <button
            onClick={() => setActiveTab('text')}
            style={{
              padding: '6px 14px',
              borderRadius: '6px',
              border: 'none',
              background: activeTab === 'text' ? 'var(--accent-gradient)' : 'transparent',
              color: activeTab === 'text' ? '#ffffff' : 'var(--text-secondary)',
              fontWeight: activeTab === 'text' ? 600 : 500,
              fontSize: '0.8rem',
              cursor: 'pointer'
            }}
          >
            Direct Text Ingestion
          </button>
        </div>

        {/* Feedback Alerts */}
        <div style={{ padding: '0 24px' }}>
          {error && (
            <div style={{
              margin: '12px 0 0',
              padding: '10px 14px',
              borderRadius: '8px',
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.25)',
              color: '#ef4444',
              fontSize: '0.82rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div style={{
              margin: '12px 0 0',
              padding: '10px 14px',
              borderRadius: '8px',
              background: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.25)',
              color: '#10b981',
              fontSize: '0.82rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <CheckCircle size={16} />
              <span>{successMsg}</span>
            </div>
          )}
        </div>

        {/* Body Container */}
        <div style={{ padding: '16px 24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {activeTab === 'upload' ? (
            /* Dropzone Box */
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFileUpload(e.dataTransfer.files);
              }}
              style={{
                border: '2px dashed var(--border-color)',
                borderRadius: '12px',
                padding: '28px',
                textAlign: 'center',
                background: 'rgba(255, 255, 255, 0.015)',
                cursor: 'pointer',
                transition: 'border-color 0.2s ease'
              }}
              onClick={() => document.getElementById('kb-file-input').click()}
            >
              <input
                id="kb-file-input"
                type="file"
                multiple
                accept=".txt,.md,.markdown,.json,.py,.js,.html,.csv,.pdf"
                style={{ display: 'none' }}
                onChange={(e) => handleFileUpload(e.target.files)}
              />
              <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'rgba(255,255,255,0.04)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px', color: 'var(--accent-primary)' }}>
                {isUploading ? <RefreshCw size={24} className="spin-animate" /> : <UploadCloud size={24} />}
              </div>
              <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', marginBottom: '4px' }}>
                {isUploading ? 'Chunking & Generating Embeddings...' : 'Drop Markdown, TXT, or Code files here'}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Supports .md, .txt, .py, .js, .json • Automatic Blueprint §3.9 Chunking & Cosine Embeddings
              </div>
            </div>
          ) : (
            /* Manual Text Form */
            <form onSubmit={handleManualSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>Document Name / Source</label>
                <input
                  type="text"
                  placeholder="e.g. System_Directives.md or User_Manual.txt"
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  className="input-field"
                  style={{ width: '100%', padding: '8px 12px', fontSize: '0.85rem' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>Document Content</label>
                <textarea
                  rows={5}
                  placeholder="Paste Markdown or text to chunk and embed into this partition..."
                  value={manualContent}
                  onChange={(e) => setManualContent(e.target.value)}
                  className="input-field"
                  style={{ width: '100%', padding: '8px 12px', fontSize: '0.85rem', fontFamily: 'monospace' }}
                />
              </div>
              <button
                type="submit"
                disabled={isUploading}
                className="btn btn-primary"
                style={{ alignSelf: 'flex-start', padding: '8px 16px', fontSize: '0.85rem' }}
              >
                {isUploading ? 'Ingesting...' : 'Ingest & Chunk Document'}
              </button>
            </form>
          )}

          {/* Ingested Documents List */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                Ingested Documents ({documents.length})
              </span>
              <button onClick={loadDocuments} className="btn-icon" title="Refresh">
                <RefreshCw size={14} className={isLoading ? 'spin-animate' : ''} />
              </button>
            </div>

            {documents.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '24px', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '10px', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                No documents uploaded yet. Drop files above to populate this Knowledge Base.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '240px', overflowY: 'auto' }}>
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      background: 'rgba(255, 255, 255, 0.03)',
                      border: '1px solid var(--border-color)',
                      fontSize: '0.82rem'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <FileCode size={16} style={{ color: 'var(--accent-primary)' }} />
                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{doc.filename}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          {formatFileSize(doc.file_size)} • {doc.total_chunks} chunks indexed
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDelete(doc.id, doc.filename)}
                      className="btn-icon"
                      title="Delete Document"
                      style={{ color: '#ef4444' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div style={{
          padding: '14px 24px',
          borderTop: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'flex-end',
          background: 'rgba(255, 255, 255, 0.01)'
        }}>
          <button onClick={onClose} className="btn btn-secondary" style={{ padding: '6px 16px', fontSize: '0.85rem' }}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
