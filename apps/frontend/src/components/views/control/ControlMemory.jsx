import React, { useState, useEffect, useRef } from 'react';
import { Database, Plus, Search, Upload, Download, MoreHorizontal, ArrowRight, ShieldCheck, Layers, Trash2, RefreshCw, Sparkles, BookOpen, CheckCircle, UploadCloud, Activity } from 'lucide-react';
import { fetchMemory, clearMemoryCache, deleteKnowledgeBase, deleteMemoryEntry, addMemoryEntry, exportMemorySnapshot, importMemorySnapshot } from '../../../services/api';
import NewKnowledgeBaseModal from './memory/NewKnowledgeBaseModal';
import AddMemoryModal from './memory/AddMemoryModal';
import SearchMemoriesModal from './memory/SearchMemoriesModal';
import ManageKbDocumentsModal from './memory/ManageKbDocumentsModal';
import BenchmarkResultsModal from './memory/BenchmarkResultsModal';

export default function ControlMemory() {
  const [stats, setStats] = useState([
    { label: 'Total Memories', val: '0', sub: 'Indexed entries' },
    { label: 'Database Engine', val: 'SQLite', sub: 'mj_memory.db' },
    { label: 'Query Latency', val: '< 5ms', sub: 'Local DB speed' },
  ]);

  const [rawStats, setRawStats] = useState(null);
  const [knowledgeBases, setKnowledgeBases] = useState([]);
  const [memoryEntries, setMemoryEntries] = useState([]);
  const [activeViewTab, setActiveViewTab] = useState('knowledge_bases'); // 'knowledge_bases' | 'stored_memories'
  const [isLoading, setIsLoading] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState(null);

  // Modals
  const [isNewKbModalOpen, setIsNewKbModalOpen] = useState(false);
  const [isAddMemoryModalOpen, setIsAddMemoryModalOpen] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [selectedKbForDocs, setSelectedKbForDocs] = useState(null);
  const [isBenchmarkModalOpen, setIsBenchmarkModalOpen] = useState(false);

  // File import ref
  const fileInputRef = useRef(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const res = await fetchMemory();
      if (res) {
        if (res.stats) {
          setRawStats(res.stats);
          setStats([
            { label: 'Total Memories', val: `${res.stats.vector_items || res.stats.total_memories || '0'}`, sub: 'Indexed entries' },
            { label: 'Database Engine', val: 'SQLite', sub: `mj_memory.db (${res.stats.db_size_mb || '2.8'} MB)` },
            { label: 'Query Latency', val: `${res.stats.query_latency_ms || '1.2'}ms`, sub: 'WAL Trigram FTS5' },
          ]);
        }
        if (res.knowledge_bases) {
          setKnowledgeBases(res.knowledge_bases);
        }
        if (res.entries) {
          setMemoryEntries(res.entries);
        }
      }
    } catch (err) {
      console.warn('Failed to load memory data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKbCreated = (newKb) => {
    setKnowledgeBases(prev => [newKb, ...prev]);
    showFeedback(`Knowledge Base "${newKb.name}" created successfully.`);
  };

  const handleMemoryAdded = (newEntry) => {
    setMemoryEntries(prev => [newEntry, ...prev]);
    setStats(prev => prev.map(s => s.label === 'Total Memories' ? { ...s, val: `${parseInt(s.val || '0') + 1}` } : s));
    showFeedback(`Memory fact "${newEntry.title}" persisted to SQLite.`);
  };

  const handleDeleteKb = async (kbId, name) => {
    if (!window.confirm(`Delete Knowledge Base "${name}"?`)) return;
    try {
      await deleteKnowledgeBase(kbId);
      setKnowledgeBases(prev => prev.filter(k => k.id !== kbId));
      showFeedback(`Knowledge Base "${name}" removed.`);
    } catch (err) {
      console.warn('Failed to delete KB:', err);
    }
  };

  const handleDeleteMemory = async (entryId, title) => {
    try {
      await deleteMemoryEntry(entryId);
      setMemoryEntries(prev => prev.filter(m => m.id !== entryId));
      setStats(prev => prev.map(s => s.label === 'Total Memories' ? { ...s, val: `${Math.max(0, parseInt(s.val || '1') - 1)}` } : s));
      showFeedback(`Memory "${title}" deleted.`);
    } catch (err) {
      console.warn('Failed to delete memory:', err);
    }
  };

  const handleClearCache = async () => {
    setIsOptimizing(true);
    try {
      await clearMemoryCache();
      await loadData();
      showFeedback('SQLite WAL checkpoint completed & cache synced.');
    } catch (err) {
      console.warn('Failed to optimize memory:', err);
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleExportMemories = async () => {
    try {
      const res = await exportMemorySnapshot();
      if (res && res.status === 'success') {
        showFeedback(`Snapshot exported: ${res.filename}`);
        return;
      }
    } catch (err) {
      console.warn('Backend snapshot export failed, falling back to client JSON:', err);
    }

    // Client fallback
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({
      exported_at: new Date().toISOString(),
      knowledge_bases: knowledgeBases,
      memories: memoryEntries
    }, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `reteh_memory_backup_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showFeedback('Exported memory backup to JSON file.');
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);

      // Try full Snapshot restoration first (Blueprint §7.5)
      if (parsed && (parsed.format === 'reteh_memory_snapshot' || parsed.tables)) {
        const restoreRes = await importMemorySnapshot(parsed, 'merge');
        if (restoreRes && restoreRes.status === 'success') {
          const counts = restoreRes.restored || {};
          await loadData();
          showFeedback(`Restored snapshot: ${counts.memories || 0} memories, ${counts.knowledge_bases || 0} KBs, ${counts.kb_documents || 0} docs, ${counts.kb_chunks || 0} chunks.`);
          return;
        }
      }

      // Legacy memory list import fallback
      const itemsToImport = Array.isArray(parsed) ? parsed : (parsed.memories || []);
      if (itemsToImport.length === 0) {
        showFeedback('No memory records found in file.');
        return;
      }

      let count = 0;
      for (const item of itemsToImport) {
        const title = item.title || item.key || 'Imported Memory';
        const content = item.content || item.value || '';
        const cat = item.category || 'Imported';
        if (content) {
          await addMemoryEntry(title, cat, content);
          count++;
        }
      }

      await loadData();
      showFeedback(`Imported ${count} memories into SQLite.`);
    } catch (err) {
      alert(`Invalid JSON snapshot format: ${err.message}`);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const showFeedback = (msg) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 4000);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Synced':
        return <span className="badge" style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>• Synced</span>;
      case 'Syncing':
      default:
        return <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-muted)' }}>• Syncing</span>;
    }
  };


  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Hidden File Input for Import */}
      <input 
        type="file" 
        ref={fileInputRef} 
        style={{ display: 'none' }} 
        accept=".json" 
        onChange={handleImportFile} 
      />

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Memory & Knowledge Base</h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Persistent SQLite WAL repository, trigram FTS5 search & knowledge partitions</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button 
            onClick={handleClearCache} 
            disabled={isOptimizing} 
            className="btn"
            style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem' }}
          >
            <RefreshCw size={14} className={isOptimizing ? "animate-spin" : ""} />
            {isOptimizing ? 'Optimizing...' : 'Checkpoint WAL'}
          </button>
          <button 
            onClick={() => setIsAddMemoryModalOpen(true)} 
            className="btn"
            style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', color: 'var(--accent-purple)', borderColor: 'var(--accent-purple)', background: 'rgba(139, 92, 246, 0.1)' }}
          >
            <Sparkles size={14} /> Add Memory Fact
          </button>
          <button 
            onClick={() => setIsNewKbModalOpen(true)} 
            className="btn btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem' }}
          >
            <Plus size={14} /> New Knowledge Base
          </button>
        </div>
      </div>

      {/* Temporary Feedback Notification */}
      {feedbackMsg && (
        <div style={{
          padding: '10px 16px',
          borderRadius: '8px',
          background: 'rgba(16, 185, 129, 0.12)',
          border: '1px solid rgba(16, 185, 129, 0.3)',
          color: '#34d399',
          fontSize: '0.82rem',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <CheckCircle size={16} />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${stats.length}, 1fr)`, gap: '14px' }}>
        {stats.map((s, idx) => (
          <div key={idx} className="glass-card" style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{s.label}</span>
            <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>{s.val}</div>
            <span style={{ fontSize: '0.7rem', color: 'var(--accent-primary)' }}>• {s.sub}</span>
          </div>
        ))}
      </div>

      {/* Main Layout Grid */}
      <div style={{ display: 'flex', gap: '24px' }}>
        {/* Main Column */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Memory Overview Donut Chart Card */}
          <div className="glass-card" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '16px' }}>Memory Distribution</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '40px' }}>
              <div style={{ position: 'relative', width: '120px', height: '120px' }}>
                {(() => {
                  const totalIndexed = rawStats?.vector_items || ((rawStats?.total_messages || 0) + (rawStats?.total_memories || 0)) || 1;
                  const msgs = rawStats?.total_messages || 0;
                  const facts = rawStats?.total_memories || memoryEntries.length || 0;
                  const msgPct = Math.min(99, Math.max(1, Math.round((msgs / totalIndexed) * 100)));
                  const factPct = Math.max(1, 100 - msgPct);
                  return (
                    <svg width="120" height="120" viewBox="0 0 36 36">
                      <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="4" />
                      <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="var(--accent-primary)" strokeWidth="4" strokeDasharray={`${msgPct}, 100`} />
                      <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="var(--accent-purple)" strokeWidth="4" strokeDasharray={`${factPct}, 100`} strokeDashoffset={`-${msgPct}`} />
                    </svg>
                  );
                })()}
                <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ fontSize: '1rem', fontWeight: 700 }}>{rawStats?.vector_items || (rawStats?.total_messages || 0) + (rawStats?.total_memories || 0)}</span>
                  <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Items</span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px', flex: 1, fontSize: '0.85rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'var(--accent-primary)' }} />
                  <span style={{ color: 'var(--text-secondary)' }}>Indexed Messages</span>
                  <span style={{ fontWeight: 600, marginLeft: 'auto' }}>{rawStats?.total_messages || 0}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'var(--accent-blue)' }} />
                  <span style={{ color: 'var(--text-secondary)' }}>Chat Sessions</span>
                  <span style={{ fontWeight: 600, marginLeft: 'auto' }}>{rawStats?.total_sessions || 0}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'var(--accent-purple)' }} />
                  <span style={{ color: 'var(--text-secondary)' }}>Stored Facts & Rules</span>
                  <span style={{ fontWeight: 600, marginLeft: 'auto' }}>{rawStats?.total_memories || memoryEntries.length}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'var(--accent-emerald)' }} />
                  <span style={{ color: 'var(--text-secondary)' }}>Knowledge Bases</span>
                  <span style={{ fontWeight: 600, marginLeft: 'auto' }}>{knowledgeBases.length}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Table Container with View Switcher */}
          <div className="glass-card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
              {/* Segmented Switcher */}
              <div style={{ display: 'flex', background: 'rgba(255, 255, 255, 0.04)', padding: '3px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <button
                  onClick={() => setActiveViewTab('knowledge_bases')}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '6px',
                    border: 'none',
                    background: activeViewTab === 'knowledge_bases' ? 'var(--accent-gradient)' : 'transparent',
                    color: activeViewTab === 'knowledge_bases' ? '#ffffff' : 'var(--text-secondary)',
                    fontWeight: activeViewTab === 'knowledge_bases' ? 600 : 500,
                    fontSize: '0.8rem',
                    cursor: 'pointer'
                  }}
                >
                  Knowledge Bases ({knowledgeBases.length})
                </button>
                <button
                  onClick={() => setActiveViewTab('stored_memories')}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '6px',
                    border: 'none',
                    background: activeViewTab === 'stored_memories' ? 'var(--accent-gradient)' : 'transparent',
                    color: activeViewTab === 'stored_memories' ? '#ffffff' : 'var(--text-secondary)',
                    fontWeight: activeViewTab === 'stored_memories' ? 600 : 500,
                    fontSize: '0.8rem',
                    cursor: 'pointer'
                  }}
                >
                  Stored Memories ({memoryEntries.length})
                </button>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '8px' }}>
                {activeViewTab === 'knowledge_bases' ? (
                  <button 
                    onClick={() => setIsNewKbModalOpen(true)}
                    className="btn btn-primary" 
                    style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                  >
                    <Plus size={14} /> New Knowledge Base
                  </button>
                ) : (
                  <button 
                    onClick={() => setIsAddMemoryModalOpen(true)}
                    className="btn btn-primary" 
                    style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                  >
                    <Sparkles size={14} /> Add Memory Fact
                  </button>
                )}
              </div>
            </div>

            {/* View 1: Knowledge Bases Table */}
            {activeViewTab === 'knowledge_bases' && (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '12px 16px', fontWeight: 500 }}>Name</th>
                      <th style={{ padding: '12px 16px', fontWeight: 500 }}>Type</th>
                      <th style={{ padding: '12px 16px', fontWeight: 500 }}>Memories</th>
                      <th style={{ padding: '12px 16px', fontWeight: 500 }}>Last Updated</th>
                      <th style={{ padding: '12px 16px', fontWeight: 500 }}>Status</th>
                      <th style={{ padding: '12px 16px', fontWeight: 500, textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {knowledgeBases.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
                          No Knowledge Bases registered. Click "New Knowledge Base" to create your first partition.
                        </td>
                      </tr>
                    ) : (
                      knowledgeBases.map((kb, idx) => (
                        <tr key={kb.id || idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                          <td style={{ padding: '14px 16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                              <div style={{ padding: '8px', borderRadius: '8px', background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>
                                <Database size={18} />
                              </div>
                              <div>
                                <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{kb.name}</div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{kb.desc || 'Knowledge partition'}</div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: '14px 16px' }}>
                            <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-secondary)' }}>{kb.type}</span>
                          </td>
                          <td style={{ padding: '14px 16px', color: 'var(--text-secondary)' }}>{kb.memories}</td>
                          <td style={{ padding: '14px 16px', color: 'var(--text-muted)' }}>{kb.updated}</td>
                          <td style={{ padding: '14px 16px' }}>
                            {getStatusBadge(kb.status)}
                          </td>
                          <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                              <button 
                                onClick={() => setSelectedKbForDocs(kb)} 
                                className="btn-icon" 
                                title="Ingest & Manage Documents"
                                style={{ color: 'var(--accent-primary)' }}
                              >
                                <UploadCloud size={15} />
                              </button>
                              <button 
                                onClick={() => handleDeleteKb(kb.id, kb.name)} 
                                className="btn-icon" 
                                title="Delete Knowledge Base"
                                style={{ color: '#ef4444' }}
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* View 2: Stored Memories Table */}
            {activeViewTab === 'stored_memories' && (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '12px 16px', fontWeight: 500 }}>Key / Title</th>
                      <th style={{ padding: '12px 16px', fontWeight: 500 }}>Category</th>
                      <th style={{ padding: '12px 16px', fontWeight: 500 }}>Content / Fact</th>
                      <th style={{ padding: '12px 16px', fontWeight: 500 }}>Updated</th>
                      <th style={{ padding: '12px 16px', fontWeight: 500, textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {memoryEntries.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
                          No persistent memories found. Click "Add Memory Fact" to store custom preferences or rules.
                        </td>
                      </tr>
                    ) : (
                      memoryEntries.map((mem, idx) => (
                        <tr key={mem.id || idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                          <td style={{ padding: '14px 16px', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                            {mem.title}
                          </td>
                          <td style={{ padding: '14px 16px' }}>
                            <span className="badge" style={{ background: 'rgba(139, 92, 246, 0.12)', color: 'var(--accent-purple)' }}>
                              {mem.category}
                            </span>
                          </td>
                          <td style={{ padding: '14px 16px', color: 'var(--text-secondary)', maxWidth: '320px', lineHeight: 1.4 }}>
                            {mem.content}
                          </td>
                          <td style={{ padding: '14px 16px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                            {mem.updated}
                          </td>
                          <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                            <button 
                              onClick={() => handleDeleteMemory(mem.id || mem.title, mem.title)} 
                              className="btn-icon" 
                              title="Delete Memory Fact"
                              style={{ color: '#ef4444' }}
                            >
                              <Trash2 size={15} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Column Usage & Actions */}
        <div style={{ width: '320px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* RETEH Data & Storage Card */}
          <div className="glass-card" style={{ padding: '20px' }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '12px' }}>RETEH Data Stored</h4>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '4px' }}>
              {rawStats?.db_size_mb || '2.86'} MB
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '10px' }}>
              SQLite Database & FTS5 Index
            </div>
            <div style={{ height: '8px', borderRadius: '4px', background: 'rgba(255,255,255,0.08)', overflow: 'hidden', marginBottom: '14px' }}>
              <div style={{ width: `${Math.max(2, Math.min(100, rawStats?.reteh_usage_percent || 1))}%`, height: '100%', background: 'var(--accent-gradient)' }} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Database File</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>mj_memory.db</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Indexed Messages</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{rawStats?.total_messages || 0}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Stored Facts & Rules</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{rawStats?.total_memories || memoryEntries.length}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Knowledge Bases</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{knowledgeBases.length}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Chat Sessions</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{rawStats?.total_sessions || 0}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-color)', paddingTop: '8px', marginTop: '4px' }}>
                <span>Local Quota Target</span>
                <span style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>{rawStats?.reteh_storage_quota_mb || 500} MB</span>
              </div>
            </div>
          </div>

          {/* Quick Actions Card */}
          <div className="glass-card" style={{ padding: '20px', flex: 1 }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '14px' }}>Quick Actions</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {[
                { 
                  title: 'Search Memories', 
                  icon: Search, 
                  action: () => setIsSearchModalOpen(true) 
                },
                { 
                  title: 'Add Memory Fact', 
                  icon: Plus, 
                  action: () => setIsAddMemoryModalOpen(true) 
                },
                { 
                  title: 'Evaluation Benchmark', 
                  icon: Activity, 
                  action: () => setIsBenchmarkModalOpen(true) 
                },
                { 
                  title: 'Import Data (JSON)', 
                  icon: Upload, 
                  action: () => fileInputRef.current?.click() 
                },
                { 
                  title: 'Export Memories (JSON)', 
                  icon: Download, 
                  action: handleExportMemories 
                },
              ].map((qa, idx) => {
                const Icon = qa.icon;
                return (
                  <div 
                    key={idx} 
                    onClick={qa.action}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-md)',
                      background: 'rgba(255,255,255,0.02)',
                      border: '1px solid var(--border-color)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--accent-purple)'}
                    onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border-color)'}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <Icon size={16} color="var(--accent-primary)" />
                      <span>{qa.title}</span>
                    </div>
                    <ArrowRight size={14} color="var(--text-muted)" />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <NewKnowledgeBaseModal
        isOpen={isNewKbModalOpen}
        onClose={() => setIsNewKbModalOpen(false)}
        onCreated={handleKbCreated}
      />

      <AddMemoryModal
        isOpen={isAddMemoryModalOpen}
        onClose={() => setIsAddMemoryModalOpen(false)}
        onAdded={handleMemoryAdded}
      />

      <SearchMemoriesModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
      />

      <ManageKbDocumentsModal
        isOpen={!!selectedKbForDocs}
        kb={selectedKbForDocs}
        onClose={() => setSelectedKbForDocs(null)}
        onUpdated={loadData}
      />

      <BenchmarkResultsModal
        isOpen={isBenchmarkModalOpen}
        onClose={() => setIsBenchmarkModalOpen(false)}
      />
    </div>
  );
}
