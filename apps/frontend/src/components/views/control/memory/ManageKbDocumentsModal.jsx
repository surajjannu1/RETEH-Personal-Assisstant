import React, { useState, useEffect } from 'react';
import { 
  X, 
  UploadCloud, 
  FileText, 
  Trash2, 
  CheckCircle, 
  AlertCircle, 
  RefreshCw, 
  FileCode, 
  Layers, 
  Eye, 
  Edit3, 
  Image as ImageIcon, 
  ArrowLeft, 
  Save, 
  Copy, 
  Check, 
  ExternalLink 
} from 'lucide-react';
import { 
  fetchKbDocuments, 
  fetchKbDocument, 
  ingestKbDocument, 
  uploadKbDocumentFile, 
  updateKbDocument, 
  deleteKbDocument 
} from '../../../../services/api';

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

  // Document Viewer & Editor State
  const [viewingDoc, setViewingDoc] = useState(null);
  const [editingDoc, setEditingDoc] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [viewerTab, setViewerTab] = useState('content'); // 'content' | 'chunks'
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [isLoadingDocDetail, setIsLoadingDocDetail] = useState(false);
  const [copiedChunkId, setCopiedChunkId] = useState(null);

  useEffect(() => {
    if (isOpen && kb?.id) {
      loadDocuments();
      setError(null);
      setSuccessMsg(null);
      setViewingDoc(null);
      setEditingDoc(null);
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
        const res = await uploadKbDocumentFile(kb.id, file);
        if (res?.document) {
          ingestedCount++;
          totalChunks += (res.document.total_chunks || 1);
        }
      }

      setSuccessMsg(`Successfully parsed & ingested ${ingestedCount} file(s) producing ${totalChunks} chunks.`);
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
      if (viewingDoc?.id === docId) setViewingDoc(null);
      if (editingDoc?.id === docId) setEditingDoc(null);
      if (onUpdated) onUpdated();
    } catch (err) {
      setError('Failed to delete document.');
    }
  };

  const handleOpenView = async (doc) => {
    setIsLoadingDocDetail(true);
    setViewingDoc(doc);
    setViewerTab('content');
    try {
      const res = await fetchKbDocument(doc.id);
      if (res?.document) {
        setViewingDoc(res.document);
      }
    } catch (err) {
      console.warn('Failed to fetch full document detail:', err);
    } finally {
      setIsLoadingDocDetail(false);
    }
  };

  const handleOpenEdit = async (doc) => {
    setEditingDoc(doc);
    setEditTitle(doc.filename || '');
    setEditContent(doc.content || '');
    try {
      const res = await fetchKbDocument(doc.id);
      if (res?.document) {
        setEditingDoc(res.document);
        setEditTitle(res.document.filename || '');
        setEditContent(res.document.content || '');
      }
    } catch (err) {
      console.warn('Failed to fetch doc for editing:', err);
    }
  };

  const handleSaveEdit = async () => {
    if (!editingDoc?.id) return;
    if (!editTitle.trim() || !editContent.trim()) {
      setError('Document title and content cannot be empty.');
      return;
    }
    setIsSavingEdit(true);
    setError(null);
    try {
      const res = await updateKbDocument(editingDoc.id, editTitle.trim(), editContent.trim());
      if (res?.document) {
        setSuccessMsg(`Document '${res.document.filename}' updated and re-indexed into ${res.document.total_chunks} chunks.`);
        setEditingDoc(null);
        if (viewingDoc?.id === editingDoc.id) {
          setViewingDoc(res.document);
        }
        await loadDocuments();
        if (onUpdated) onUpdated();
      }
    } catch (err) {
      setError(err.message || 'Failed to update document.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleCopyChunk = (chunkId, text) => {
    navigator.clipboard.writeText(text);
    setCopiedChunkId(chunkId);
    setTimeout(() => setCopiedChunkId(null), 2000);
  };

  const formatFileSize = (bytes) => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  const getFileTypeInfo = (doc) => {
    const ext = (doc.filename || '').split('.').pop().toLowerCase();
    const ft = (doc.file_type || '').toLowerCase();
    if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'].includes(ext) || ft === 'image') {
      return { type: 'image', label: 'Image', color: '#10b981', icon: ImageIcon };
    }
    if (ext === 'pdf' || ft === 'pdf') {
      return { type: 'pdf', label: 'PDF Document', color: '#ef4444', icon: FileText };
    }
    if (['docx', 'doc'].includes(ext) || ft === 'docx') {
      return { type: 'docx', label: 'Word Document', color: '#3b82f6', icon: FileText };
    }
    if (['md', 'markdown'].includes(ext)) {
      return { type: 'markdown', label: 'Markdown', color: '#8b5cf6', icon: FileText };
    }
    return { type: 'code', label: ext.toUpperCase() || 'Text', color: '#f59e0b', icon: FileCode };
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
        maxWidth: (viewingDoc || editingDoc) ? '860px' : '720px',
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '16px',
        border: '1px solid var(--border-color)',
        boxShadow: '0 24px 48px rgba(0, 0, 0, 0.5)',
        overflow: 'hidden',
        transition: 'max-width 0.2s ease'
      }}>
        {/* Header */}
        <div style={{
          padding: '18px 24px',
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
                {kb.name} — Document Ingestion & Files
              </h2>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {kb.type} partition • View, Edit & Delete Uploaded Files
              </span>
            </div>
          </div>
          <button onClick={onClose} className="btn-icon" style={{ color: 'var(--text-muted)' }}>
            <X size={18} />
          </button>
        </div>

        {/* FEEDBACK ALERTS */}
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

        {/* ================= VIEW 1: DOCUMENT VIEWER ================= */}
        {viewingDoc ? (() => {
          const fileInfo = getFileTypeInfo(viewingDoc);
          const Icon = fileInfo.icon;
          const isImg = fileInfo.type === 'image';
          const dataUrl = viewingDoc.metadata?.data_url;

          return (
            <div style={{ padding: '20px 24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
              {/* Back Bar */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button 
                  onClick={() => setViewingDoc(null)} 
                  className="btn" 
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', padding: '6px 12px' }}
                >
                  <ArrowLeft size={14} /> Back to Document List
                </button>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button 
                    onClick={() => {
                      const d = viewingDoc;
                      setViewingDoc(null);
                      handleOpenEdit(d);
                    }} 
                    className="btn btn-primary"
                    style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', padding: '6px 12px' }}
                  >
                    <Edit3 size={14} /> Edit Document
                  </button>
                  <button 
                    onClick={() => handleDelete(viewingDoc.id, viewingDoc.filename)} 
                    className="btn"
                    style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', padding: '6px 12px', color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.3)' }}
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>

              {/* Doc Meta Header */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                padding: '14px 16px',
                borderRadius: '10px',
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid var(--border-color)'
              }}>
                <div style={{
                  padding: '10px',
                  borderRadius: '10px',
                  background: `${fileInfo.color}18`,
                  color: fileInfo.color,
                  display: 'flex',
                  alignItems: 'center'
                }}>
                  <Icon size={22} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {viewingDoc.filename}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                    <span className="badge" style={{ background: `${fileInfo.color}20`, color: fileInfo.color }}>
                      {fileInfo.label}
                    </span>
                    <span>•</span>
                    <span>{formatFileSize(viewingDoc.file_size)}</span>
                    <span>•</span>
                    <span>{viewingDoc.total_chunks || (viewingDoc.chunks?.length || 1)} Chunks Indexed</span>
                    {viewingDoc.metadata?.image_metadata && (
                      <>
                        <span>•</span>
                        <span>{viewingDoc.metadata.image_metadata.width}x{viewingDoc.metadata.image_metadata.height} px</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Image Preview if applicable */}
              {isImg && dataUrl && (
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  padding: '16px',
                  borderRadius: '12px',
                  background: 'rgba(0, 0, 0, 0.35)',
                  border: '1px solid var(--border-color)'
                }}>
                  <img 
                    src={dataUrl} 
                    alt={viewingDoc.filename} 
                    style={{ 
                      maxWidth: '100%', 
                      maxHeight: '360px', 
                      borderRadius: '8px', 
                      objectFit: 'contain',
                      boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)' 
                    }} 
                  />
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '10px' }}>
                    Visual Image Representation • Ready for Vision Context
                  </div>
                </div>
              )}

              {/* Sub-tab Switcher for text/chunks */}
              <div style={{ display: 'flex', background: 'rgba(255, 255, 255, 0.04)', padding: '3px', borderRadius: '8px', border: '1px solid var(--border-color)', alignSelf: 'flex-start' }}>
                <button
                  onClick={() => setViewerTab('content')}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '6px',
                    border: 'none',
                    background: viewerTab === 'content' ? 'var(--accent-gradient)' : 'transparent',
                    color: viewerTab === 'content' ? '#ffffff' : 'var(--text-secondary)',
                    fontWeight: viewerTab === 'content' ? 600 : 500,
                    fontSize: '0.8rem',
                    cursor: 'pointer'
                  }}
                >
                  Extracted Content
                </button>
                <button
                  onClick={() => setViewerTab('chunks')}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '6px',
                    border: 'none',
                    background: viewerTab === 'chunks' ? 'var(--accent-gradient)' : 'transparent',
                    color: viewerTab === 'chunks' ? '#ffffff' : 'var(--text-secondary)',
                    fontWeight: viewerTab === 'chunks' ? 600 : 500,
                    fontSize: '0.8rem',
                    cursor: 'pointer'
                  }}
                >
                  Semantic Chunks ({viewingDoc.chunks?.length || viewingDoc.total_chunks || 0})
                </button>
              </div>

              {/* Tab 1: Extracted Content */}
              {viewerTab === 'content' && (
                <div style={{
                  padding: '16px',
                  borderRadius: '10px',
                  background: 'rgba(255, 255, 255, 0.02)',
                  border: '1px solid var(--border-color)',
                  maxHeight: '320px',
                  overflowY: 'auto'
                }}>
                  {isLoadingDocDetail ? (
                    <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>
                      Loading full text...
                    </div>
                  ) : (
                    <pre style={{
                      margin: 0,
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                      fontSize: '0.82rem',
                      fontFamily: 'monospace',
                      color: 'var(--text-secondary)',
                      lineHeight: 1.5
                    }}>
                      {viewingDoc.content || 'No text extracted.'}
                    </pre>
                  )}
                </div>
              )}

              {/* Tab 2: Semantic Chunks */}
              {viewerTab === 'chunks' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '340px', overflowY: 'auto' }}>
                  {(!viewingDoc.chunks || viewingDoc.chunks.length === 0) ? (
                    <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                      No separate chunks loaded for this document.
                    </div>
                  ) : (
                    viewingDoc.chunks.map((chk, idx) => (
                      <div 
                        key={chk.id || idx}
                        style={{
                          padding: '12px 14px',
                          borderRadius: '8px',
                          background: 'rgba(255, 255, 255, 0.025)',
                          border: '1px solid var(--border-color)',
                          fontSize: '0.8rem'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span className="badge" style={{ background: 'rgba(139, 92, 246, 0.15)', color: 'var(--accent-purple)' }}>
                              Chunk #{chk.chunk_index ?? idx}
                            </span>
                            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                              {chk.token_count || '~'} tokens
                            </span>
                          </div>
                          <button 
                            onClick={() => handleCopyChunk(chk.id || idx, chk.content)} 
                            className="btn-icon"
                            title="Copy Chunk Text"
                          >
                            {copiedChunkId === (chk.id || idx) ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                          </button>
                        </div>
                        <div style={{ 
                          fontFamily: 'monospace', 
                          fontSize: '0.78rem', 
                          color: 'var(--text-secondary)', 
                          whiteSpace: 'pre-wrap',
                          maxHeight: '120px',
                          overflowY: 'auto',
                          background: 'rgba(0, 0, 0, 0.2)',
                          padding: '8px 10px',
                          borderRadius: '6px'
                        }}>
                          {chk.content}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          );
        })() : editingDoc ? (
          /* ================= VIEW 2: DOCUMENT EDITOR ================= */
          <div style={{ padding: '20px 24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button 
                onClick={() => setEditingDoc(null)} 
                className="btn" 
                style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', padding: '6px 12px' }}
              >
                <ArrowLeft size={14} /> Cancel Editing
              </button>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button 
                  onClick={handleSaveEdit} 
                  disabled={isSavingEdit}
                  className="btn btn-primary"
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', padding: '6px 14px' }}
                >
                  <Save size={14} />
                  {isSavingEdit ? 'Saving & Re-Indexing...' : 'Save & Re-Index'}
                </button>
              </div>
            </div>

            <div style={{
              padding: '10px 14px',
              borderRadius: '8px',
              background: 'rgba(59, 130, 246, 0.1)',
              border: '1px solid rgba(59, 130, 246, 0.25)',
              color: '#60a5fa',
              fontSize: '0.8rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <RefreshCw size={14} />
              <span>
                Saving modifications will automatically re-run semantic chunking and re-index dense cosine embeddings in SQLite.
              </span>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Document Name / Title
              </label>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="input-field"
                style={{ width: '100%', padding: '8px 12px', fontSize: '0.85rem' }}
              />
            </div>

            <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Document Content ({editContent.length} characters)
              </label>
              <textarea
                rows={12}
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                className="input-field"
                style={{
                  width: '100%',
                  padding: '12px',
                  fontSize: '0.85rem',
                  fontFamily: 'monospace',
                  lineHeight: 1.5,
                  resize: 'vertical'
                }}
              />
            </div>
          </div>
        ) : (
          /* ================= VIEW 3: INGESTION DROPZONE & LIST ================= */
          <>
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
                File Dropzone (PDF, DOCX, Images)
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
                    padding: '26px',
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
                    accept=".pdf,.docx,.doc,.txt,.md,.markdown,.json,.py,.js,.jsx,.ts,.tsx,.html,.css,.yaml,.yml,.csv,.xlsx,.png,.jpg,.jpeg,.webp,.gif,.bmp"
                    style={{ display: 'none' }}
                    onChange={(e) => handleFileUpload(e.target.files)}
                  />
                  <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'rgba(255,255,255,0.04)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px', color: 'var(--accent-primary)' }}>
                    {isUploading ? <RefreshCw size={24} className="spin-animate" /> : <UploadCloud size={24} />}
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', marginBottom: '4px' }}>
                    {isUploading ? 'Parsing & Generating Embeddings...' : 'Drop PDF, Images, Word (.docx), Markdown, or Code files here'}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Supports PDF, DOCX, PNG, JPG, Markdown, TXT • Automatic Extraction, Chunking & Cosine Embeddings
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
                    <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>Raw Text Content</label>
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
                    {documents.map((doc) => {
                      const fileInfo = getFileTypeInfo(doc);
                      const Icon = fileInfo.icon;
                      return (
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
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                            <div style={{
                              padding: '6px',
                              borderRadius: '6px',
                              background: `${fileInfo.color}15`,
                              color: fileInfo.color,
                              display: 'flex',
                              alignItems: 'center'
                            }}>
                              <Icon size={16} />
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '280px' }}>
                                {doc.filename}
                              </div>
                              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                                <span style={{ color: fileInfo.color }}>{fileInfo.label}</span> • {formatFileSize(doc.file_size)} • {doc.total_chunks} chunks
                              </div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                            <button
                              onClick={() => handleOpenView(doc)}
                              className="btn-icon"
                              title="View Document & Chunks"
                              style={{ color: 'var(--accent-primary)' }}
                            >
                              <Eye size={15} />
                            </button>
                            <button
                              onClick={() => handleOpenEdit(doc)}
                              className="btn-icon"
                              title="Edit Document"
                              style={{ color: '#60a5fa' }}
                            >
                              <Edit3 size={15} />
                            </button>
                            <button
                              onClick={() => handleDelete(doc.id, doc.filename)}
                              className="btn-icon"
                              title="Delete Document"
                              style={{ color: '#ef4444' }}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </>
        )}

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
