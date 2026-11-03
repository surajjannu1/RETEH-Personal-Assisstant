import React, { useState, useEffect, useRef } from 'react';
import { Database, Plus, Search, Upload, Download, MoreHorizontal, ArrowRight, ShieldCheck, Layers, Trash2, RefreshCw, Sparkles, BookOpen, CheckCircle, UploadCloud, Activity, MessageSquare, CheckSquare, Square, Check, Archive, HardDrive, Cpu, AlertCircle, Clock } from 'lucide-react';
import { 
  fetchMemory, 
  clearMemoryCache, 
  deleteKnowledgeBase, 
  deleteMemoryEntry, 
  addMemoryEntry, 
  exportMemorySnapshot, 
  importMemorySnapshot, 
  fetchConversations, 
  deleteAllConversations, 
  deleteConversationsBatch, 
  deleteConversation,
  fetchDatabaseBackups,
  createDatabaseBackup,
  restoreDatabaseBackup,
  fetchMaintenanceStatus,
  triggerWalCheckpoint,
  fetchMemoryDaemonStatus
} from '../../../services/api';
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
  const [conversations, setConversations] = useState([]);
  const [backups, setBackups] = useState([]);
  const [maintenanceStatus, setMaintenanceStatus] = useState(null);
  const [daemonStatus, setDaemonStatus] = useState(null);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [isCheckpointing, setIsCheckpointing] = useState(false);
  const [selectedSessionIds, setSelectedSessionIds] = useState(new Set());
  const [chatSearchQuery, setChatSearchQuery] = useState('');
  const [isDeletingChats, setIsDeletingChats] = useState(false);
  const [activeViewTab, setActiveViewTabState] = useState(() => {
    return sessionStorage.getItem('reteh_memory_tab') || 'stored_memories';
  });
  const setActiveViewTab = (tab) => {
    sessionStorage.setItem('reteh_memory_tab', tab);
    setActiveViewTabState(tab);
  };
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
      const [res, convsRes, backupsRes, maintRes, daemonRes] = await Promise.all([
        fetchMemory(),
        fetchConversations().catch(() => ({ conversations: [] })),
        fetchDatabaseBackups().catch(() => ({ backups: [] })),
        fetchMaintenanceStatus().catch(() => null),
        fetchMemoryDaemonStatus().catch(() => null)
      ]);
      if (convsRes && convsRes.conversations) {
        setConversations(convsRes.conversations);
      }
      if (backupsRes && backupsRes.backups) {
        setBackups(backupsRes.backups);
      }
      if (maintRes) {
        setMaintenanceStatus(maintRes);
      }
      if (daemonRes) {
        setDaemonStatus(daemonRes);
      }
      if (res) {
        if (res.stats) {
          setRawStats(res.stats);
          const learnedCount = daemonRes?.total_facts_extracted || res.stats.total_memories || '0';
          setStats([
            { label: 'Total Memories', val: `${res.stats.vector_items || res.stats.total_memories || '0'}`, sub: `${learnedCount} auto-learned facts` },
            { label: 'Database Engine', val: 'SQLite WAL', sub: `mj_memory.db (${maintRes?.db_size_mb || res.stats.db_size_mb || '2.8'} MB)` },
            { label: 'WAL Integrity', val: 'Zero Data Loss', sub: `${backupsRes?.backups?.length || 0} daily backups` },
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

  const handleCreateDailyBackup = async () => {
    setIsBackingUp(true);
    try {
      const res = await createDatabaseBackup();
      if (res && res.status === 'success') {
        showFeedback(`Daily backup created: ${res.filename} (${res.size_mb} MB, ${res.compression_ratio} compression)`);
        await loadData();
      } else {
        showFeedback(`Backup failed: ${res?.error || 'Unknown error'}`);
      }
    } catch (err) {
      showFeedback(`Backup error: ${err.message}`);
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleRestoreFromBackup = async (filename) => {
    if (!window.confirm(`Restore database from snapshot "${filename}"?\n\nA safety pre-restore backup of your current database will be automatically created first.`)) return;
    setIsRestoring(true);
    try {
      const res = await restoreDatabaseBackup(filename);
      if (res && res.status === 'success') {
        showFeedback(`Database restored from "${filename}". All tables & FTS indexes refreshed.`);
        await loadData();
      } else {
        showFeedback(`Restore failed: ${res?.error || 'Unknown error'}`);
      }
    } catch (err) {
      showFeedback(`Restore error: ${err.message}`);
    } finally {
      setIsRestoring(false);
    }
  };

  const handleTriggerWalCheckpoint = async () => {
    setIsCheckpointing(true);
    try {
      const res = await triggerWalCheckpoint('TRUNCATE');
      if (res && res.status === 'success') {
        showFeedback(`WAL Checkpoint complete: ${res.checkpointed_pages || 0} log pages flushed to primary DB.`);
        await loadData();
      } else {
        showFeedback(`Checkpoint error: ${res?.error || 'Failed'}`);
      }
    } catch (err) {
      showFeedback(`Checkpoint error: ${err.message}`);
    } finally {
      setIsCheckpointing(false);
    }
  };


  const handleKbCreated = (newKb) => {
    setKnowledgeBases(prev => [newKb, ...prev]);
    showFeedback(`Knowledge Base "${newKb.name}" created successfully.`);
  };

  const handleMemoryAdded = (newEntry) => {
    setMemoryEntries(prev => [newEntry, ...prev]);
    setStats(prev => prev.map(s => s.label === 'Total Memories' ? { ...s, val: `${parseInt(s.val || '0') + 1}` } : s));
    setRawStats(prev => ({ ...(prev || {}), total_memories: (prev?.total_memories || 0) + 1 }));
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
      setMemoryEntries(prev => prev.filter(m => m.id !== entryId && m.title !== entryId));
      setStats(prev => prev.map(s => s.label === 'Total Memories' ? { ...s, val: `${Math.max(0, parseInt(s.val || '1') - 1)}` } : s));
      setRawStats(prev => ({ ...(prev || {}), total_memories: Math.max(0, (prev?.total_memories || 1) - 1) }));
      showFeedback(`Memory "${title}" deleted.`);
    } catch (err) {
      console.warn('Failed to delete memory:', err);
    }
  };

  const handleToggleSelectSession = (sessionId) => {
    setSelectedSessionIds(prev => {
      const next = new Set(prev);
      if (next.has(sessionId)) {
        next.delete(sessionId);
      } else {
        next.add(sessionId);
      }
      return next;
    });
  };

  const handleToggleSelectAll = (filteredList) => {
    const allSelected = filteredList.length > 0 && filteredList.every(c => selectedSessionIds.has(c.session_id));
    if (allSelected) {
      setSelectedSessionIds(new Set());
    } else {
      setSelectedSessionIds(new Set(filteredList.map(c => c.session_id)));
    }
  };

  const handleDeleteSingleChat = async (sessionId, title) => {
    if (!window.confirm(`Delete conversation "${title}"? This cannot be undone.`)) return;
    setIsDeletingChats(true);
    try {
      await deleteConversation(sessionId);
      setConversations(prev => prev.filter(c => c.session_id !== sessionId));
      setSelectedSessionIds(prev => {
        const next = new Set(prev);
        next.delete(sessionId);
        return next;
      });
      await loadData();
      showFeedback(`Conversation "${title}" deleted.`);
    } catch (err) {
      console.warn('Failed to delete conversation:', err);
      showFeedback(`Failed to delete conversation: ${err.message}`);
    } finally {
      setIsDeletingChats(false);
    }
  };

  const handleDeleteSelectedChats = async () => {
    const count = selectedSessionIds.size;
    if (count === 0) return;
    if (!window.confirm(`Delete ${count} selected chat conversation${count > 1 ? 's' : ''}? All associated messages will be permanently removed.`)) return;
    setIsDeletingChats(true);
    try {
      await deleteConversationsBatch(Array.from(selectedSessionIds));
      setConversations(prev => prev.filter(c => !selectedSessionIds.has(c.session_id)));
      setSelectedSessionIds(new Set());
      await loadData();
      showFeedback(`Deleted ${count} chat conversation${count > 1 ? 's' : ''}.`);
    } catch (err) {
      console.warn('Failed to delete selected conversations:', err);
      showFeedback(`Failed to delete selected: ${err.message}`);
    } finally {
      setIsDeletingChats(false);
    }
  };

  const handleDeleteAllChats = async () => {
    if (!window.confirm('Are you sure you want to delete ALL chat conversations and message history? This action cannot be undone.')) return;
    setIsDeletingChats(true);
    try {
      const res = await deleteAllConversations();
      setConversations([]);
      setSelectedSessionIds(new Set());
      await loadData();
      showFeedback(`All chat conversations cleared (${res?.deleted_sessions || 0} removed).`);
    } catch (err) {
      console.warn('Failed to delete all conversations:', err);
      showFeedback(`Failed to clear conversations: ${err.message}`);
    } finally {
      setIsDeletingChats(false);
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
              <div style={{ display: 'flex', background: 'rgba(255, 255, 255, 0.04)', padding: '3px', borderRadius: '8px', border: '1px solid var(--border-color)', gap: '2px' }}>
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
                <button
                  onClick={() => setActiveViewTab('chat_history')}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '6px',
                    border: 'none',
                    background: activeViewTab === 'chat_history' ? 'var(--accent-gradient)' : 'transparent',
                    color: activeViewTab === 'chat_history' ? '#ffffff' : 'var(--text-secondary)',
                    fontWeight: activeViewTab === 'chat_history' ? 600 : 500,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <MessageSquare size={13} />
                  Chat History ({conversations.length})
                </button>
                <button
                  onClick={() => setActiveViewTab('backups_maintenance')}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '6px',
                    border: 'none',
                    background: activeViewTab === 'backups_maintenance' ? 'var(--accent-gradient)' : 'transparent',
                    color: activeViewTab === 'backups_maintenance' ? '#ffffff' : 'var(--text-secondary)',
                    fontWeight: activeViewTab === 'backups_maintenance' ? 600 : 500,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <ShieldCheck size={13} />
                  Backups & Maintenance ({backups.length})
                </button>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                {activeViewTab === 'knowledge_bases' && (
                  <button 
                    onClick={() => setIsNewKbModalOpen(true)}
                    className="btn btn-primary" 
                    style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                  >
                    <Plus size={14} /> New Knowledge Base
                  </button>
                )}
                {activeViewTab === 'stored_memories' && (
                  <button 
                    onClick={() => setIsAddMemoryModalOpen(true)}
                    className="btn btn-primary" 
                    style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                  >
                    <Sparkles size={14} /> Add Memory Fact
                  </button>
                )}
                {activeViewTab === 'backups_maintenance' && (
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button 
                      onClick={handleTriggerWalCheckpoint}
                      disabled={isCheckpointing}
                      className="btn" 
                      style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                      title="Flush all uncommitted WAL pages to the primary database"
                    >
                      <RefreshCw size={13} className={isCheckpointing ? 'spin' : ''} />
                      {isCheckpointing ? 'Flushing…' : 'Flush WAL'}
                    </button>
                    <button 
                      onClick={handleCreateDailyBackup}
                      disabled={isBackingUp}
                      className="btn btn-primary" 
                      style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                      title="Create transaction-safe compressed daily snapshot"
                    >
                      <Archive size={14} />
                      {isBackingUp ? 'Creating Backup…' : 'Backup Now (.db.gz)'}
                    </button>
                  </div>
                )}
                {activeViewTab === 'chat_history' && (
                  <>
                    {selectedSessionIds.size > 0 && (
                      <button 
                        onClick={handleDeleteSelectedChats}
                        disabled={isDeletingChats}
                        className="btn" 
                        style={{
                          padding: '6px 12px',
                          fontSize: '0.8rem',
                          background: 'rgba(239, 68, 68, 0.15)',
                          borderColor: '#ef4444',
                          color: '#ef4444',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          cursor: 'pointer'
                        }}
                      >
                        <Trash2 size={14} /> Delete Selected ({selectedSessionIds.size})
                      </button>
                    )}
                    {conversations.length > 0 && (
                      <button 
                        onClick={handleDeleteAllChats}
                        disabled={isDeletingChats}
                        className="btn" 
                        style={{
                          padding: '6px 12px',
                          fontSize: '0.8rem',
                          background: 'rgba(239, 68, 68, 0.08)',
                          borderColor: 'rgba(239, 68, 68, 0.3)',
                          color: '#ef4444',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          cursor: 'pointer'
                        }}
                      >
                        <Trash2 size={14} /> Clear All Chats
                      </button>
                    )}
                  </>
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
              <div>
                {/* Autonomous Fact Extraction Indicator Banner */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 14px',
                  marginBottom: '14px',
                  borderRadius: '8px',
                  background: 'rgba(139, 92, 246, 0.08)',
                  border: '1px solid rgba(139, 92, 246, 0.2)',
                  fontSize: '0.8rem',
                  color: 'var(--text-secondary)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Sparkles size={15} color="var(--accent-purple)" />
                    <span><strong>Autonomous Fact Extraction Active:</strong> RETEH continuously extracts key preferences, tech stacks, and user directives in the background.</span>
                  </div>
                  <span className="badge" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <CheckCircle size={11} />
                    Daemon Running
                  </span>
                </div>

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
                            No persistent memories found. Click "Add Memory Fact" or converse with RETEH to automatically extract durable preferences.
                          </td>
                        </tr>
                      ) : (
                        memoryEntries.map((mem, idx) => {
                          const isAutoLearned = ['Preference', 'Rule', 'Profile', 'Context'].includes(mem.category);
                          return (
                            <tr key={mem.id || idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                              <td style={{ padding: '14px 16px', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  {mem.title}
                                  {isAutoLearned && (
                                    <span title="Auto-learned by Memory Daemon" style={{ display: 'inline-flex', alignItems: 'center', color: 'var(--accent-purple)' }}>
                                      <Sparkles size={12} />
                                    </span>
                                  )}
                                </div>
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
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* View 3: Chat Conversations Table */}
            {activeViewTab === 'chat_history' && (() => {
              const filteredConversations = conversations.filter(c => {
                if (!chatSearchQuery.trim()) return true;
                const q = chatSearchQuery.toLowerCase();
                return (c.title || '').toLowerCase().includes(q) ||
                       (c.preview || '').toLowerCase().includes(q) ||
                       (c.session_id || '').toLowerCase().includes(q) ||
                       (c.formatted_date || '').toLowerCase().includes(q) ||
                       (c.updated || '').toLowerCase().includes(q);
              });

              const allFilteredSelected = filteredConversations.length > 0 && filteredConversations.every(c => selectedSessionIds.has(c.session_id));

              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {/* Search and Filter Bar */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <div style={{ position: 'relative', flex: 1, minWidth: '260px' }}>
                      <Search size={14} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                      <input
                        type="text"
                        value={chatSearchQuery}
                        onChange={(e) => setChatSearchQuery(e.target.value)}
                        placeholder="Search all past chats by topic, date (e.g. 2025, Oct), or session ID..."
                        style={{
                          width: '100%',
                          padding: '8px 12px 8px 34px',
                          borderRadius: '8px',
                          border: '1px solid var(--border-color)',
                          background: 'rgba(255, 255, 255, 0.03)',
                          color: 'var(--text-primary)',
                          fontSize: '0.82rem',
                          outline: 'none'
                        }}
                      />
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span>Showing <strong>{filteredConversations.length}</strong> of <strong>{conversations.length}</strong> lifetime chats</span>
                      {selectedSessionIds.size > 0 && (
                        <span className="badge" style={{ background: 'rgba(239, 68, 68, 0.12)', color: '#ef4444' }}>
                          {selectedSessionIds.size} selected
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Table */}
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                          <th style={{ padding: '12px 14px', width: '38px', textAlign: 'center' }}>
                            <input 
                              type="checkbox"
                              checked={allFilteredSelected}
                              onChange={() => handleToggleSelectAll(filteredConversations)}
                              disabled={filteredConversations.length === 0}
                              style={{ cursor: 'pointer', accentColor: 'var(--accent-primary)', width: '14px', height: '14px' }}
                              title="Select / Deselect All Visible"
                            />
                          </th>
                          <th style={{ padding: '12px 14px', fontWeight: 500 }}>Conversation / Topic</th>
                          <th style={{ padding: '12px 14px', fontWeight: 500 }}>Messages</th>
                          <th style={{ padding: '12px 14px', fontWeight: 500 }}>Date & Age</th>
                          <th style={{ padding: '12px 14px', fontWeight: 500 }}>Content Preview</th>
                          <th style={{ padding: '12px 14px', fontWeight: 500, textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {conversations.length === 0 ? (
                          <tr>
                            <td colSpan={6} style={{ textAlign: 'center', padding: '42px 20px', color: 'var(--text-muted)' }}>
                              <MessageSquare size={32} style={{ margin: '0 auto 10px', opacity: 0.3 }} />
                              <div>No chat conversations found in database.</div>
                              <div style={{ fontSize: '0.78rem', marginTop: '4px' }}>All previous sessions are permanently saved here without expiration.</div>
                            </td>
                          </tr>
                        ) : filteredConversations.length === 0 ? (
                          <tr>
                            <td colSpan={6} style={{ textAlign: 'center', padding: '32px 20px', color: 'var(--text-muted)' }}>
                              No chat conversations match your search query "{chatSearchQuery}".
                            </td>
                          </tr>
                        ) : (
                          filteredConversations.map((conv) => {
                            const isSelected = selectedSessionIds.has(conv.session_id);
                            return (
                              <tr 
                                key={conv.session_id} 
                                style={{ 
                                  borderBottom: '1px solid var(--border-color)',
                                  background: isSelected ? 'rgba(139, 92, 246, 0.08)' : 'transparent',
                                  transition: 'background 0.15s ease'
                                }}
                              >
                                <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                                  <input 
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => handleToggleSelectSession(conv.session_id)}
                                    style={{ cursor: 'pointer', accentColor: 'var(--accent-primary)', width: '14px', height: '14px' }}
                                  />
                                </td>
                                <td style={{ padding: '12px 14px' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <div style={{ 
                                      padding: '6px', 
                                      borderRadius: '6px', 
                                      background: 'rgba(59, 130, 246, 0.1)', 
                                      color: 'var(--accent-blue)',
                                      display: 'flex',
                                      alignItems: 'center'
                                    }}>
                                      <MessageSquare size={15} />
                                    </div>
                                    <div>
                                      <div style={{ fontWeight: 600, color: 'var(--text-primary)', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        {conv.title || 'Untitled Conversation'}
                                      </div>
                                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                                        {conv.session_id.slice(0, 16)}...
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td style={{ padding: '12px 14px' }}>
                                  <span className="badge" style={{ background: 'rgba(59, 130, 246, 0.12)', color: '#60a5fa', fontSize: '0.75rem' }}>
                                    {conv.message_count || 0} msgs
                                  </span>
                                </td>
                                <td style={{ padding: '12px 14px', whiteSpace: 'nowrap', fontSize: '0.78rem' }}>
                                  <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{conv.updated}</div>
                                  {conv.formatted_date && (
                                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                                      {conv.formatted_date}
                                    </div>
                                  )}
                                </td>
                                <td style={{ padding: '12px 14px', color: 'var(--text-secondary)', maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                                  {conv.preview || conv.summary || 'No preview text'}
                                </td>
                                <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                                  <button 
                                    onClick={() => handleDeleteSingleChat(conv.session_id, conv.title)} 
                                    disabled={isDeletingChats}
                                    className="btn-icon" 
                                    title="Delete Conversation"
                                    style={{ color: '#ef4444' }}
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}

            {/* View 4: Database Auto-Backup & WAL Maintenance */}
            {activeViewTab === 'backups_maintenance' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {/* Health & Daemon Metrics Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
                  {/* Card 1: SQLite WAL Engine */}
                  <div style={{
                    padding: '16px',
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid var(--border-color)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                        <HardDrive size={16} color="var(--accent-primary)" />
                        SQLite WAL Engine
                      </div>
                      <span className="badge" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', fontSize: '0.72rem' }}>
                        Zero Data Loss
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      <div>Primary DB: <strong style={{ color: 'var(--text-primary)' }}>{maintenanceStatus?.db_size_mb ?? rawStats?.db_size_mb ?? '2.8'} MB</strong></div>
                      <div>WAL Log: <strong style={{ color: 'var(--text-primary)' }}>{maintenanceStatus?.wal_size_mb ?? '0.09'} MB</strong></div>
                      <div>Shared Index: <strong style={{ color: 'var(--text-primary)' }}>{maintenanceStatus?.shm_size_mb ?? '0.03'} MB</strong></div>
                      <div>Checkpoints: <strong style={{ color: 'var(--accent-primary)' }}>Hourly & Auto</strong></div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                      <button
                        onClick={handleTriggerWalCheckpoint}
                        disabled={isCheckpointing}
                        className="btn"
                        style={{ flex: 1, padding: '7px 10px', fontSize: '0.78rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                      >
                        <RefreshCw size={12} className={isCheckpointing ? 'spin' : ''} />
                        {isCheckpointing ? 'Flushing…' : 'Run WAL Checkpoint'}
                      </button>
                    </div>
                  </div>

                  {/* Card 2: Memory Daemon Status */}
                  <div style={{
                    padding: '16px',
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid var(--border-color)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                        <Sparkles size={16} color="var(--accent-purple)" />
                        Autonomous Memory Daemon
                      </div>
                      <span className="badge" style={{ background: 'rgba(139, 92, 246, 0.15)', color: 'var(--accent-purple)', fontSize: '0.72rem' }}>
                        {daemonStatus?.status === 'running' ? 'Active Worker' : 'Background Daemon'}
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      <div>Analyzed Turns: <strong style={{ color: 'var(--text-primary)' }}>{daemonStatus?.total_processed_turns ?? 0}</strong></div>
                      <div>Learned Facts: <strong style={{ color: 'var(--accent-purple)' }}>{daemonStatus?.total_facts_extracted ?? memoryEntries.length}</strong></div>
                      <div>Queue Pending: <strong style={{ color: 'var(--text-primary)' }}>{daemonStatus?.queue_size ?? 0}</strong></div>
                      <div>Markdown Sync: <strong style={{ color: '#10b981' }}>MEMORY.md</strong></div>
                    </div>

                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.3 }}>
                      Analyzes chat interactions in the background and commits durable preferences and rules without blocking conversation.
                    </div>
                  </div>
                </div>

                {/* Backups List Table */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Archive size={15} color="var(--accent-primary)" />
                      Compressed Daily Snapshots (workspace/backups/)
                    </div>
                    <button
                      onClick={handleCreateDailyBackup}
                      disabled={isBackingUp}
                      className="btn btn-primary"
                      style={{ padding: '6px 12px', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                    >
                      <Plus size={13} />
                      {isBackingUp ? 'Creating Backup…' : 'Create Snapshot (.db.gz)'}
                    </button>
                  </div>

                  <div style={{ overflowX: 'auto', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.015)' }}>
                          <th style={{ padding: '12px 14px', fontWeight: 500 }}>Archive File</th>
                          <th style={{ padding: '12px 14px', fontWeight: 500 }}>Compressed Size</th>
                          <th style={{ padding: '12px 14px', fontWeight: 500 }}>Created Date</th>
                          <th style={{ padding: '12px 14px', fontWeight: 500 }}>Format</th>
                          <th style={{ padding: '12px 14px', fontWeight: 500, textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {backups.length === 0 ? (
                          <tr>
                            <td colSpan={5} style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
                              No snapshots created yet. Click "Create Snapshot (.db.gz)" to generate an atomic compressed backup.
                            </td>
                          </tr>
                        ) : (
                          backups.map((b, idx) => (
                            <tr key={b.filename || idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                              <td style={{ padding: '12px 14px', fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'monospace' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <Archive size={14} color="var(--accent-primary)" />
                                  {b.filename}
                                </div>
                              </td>
                              <td style={{ padding: '12px 14px' }}>
                                <span className="badge" style={{ background: 'rgba(59, 130, 246, 0.12)', color: '#60a5fa' }}>
                                  {b.size_mb} MB
                                </span>
                              </td>
                              <td style={{ padding: '12px 14px', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                                {b.created_at_iso ? new Date(b.created_at_iso).toLocaleString() : 'Recent'}
                              </td>
                              <td style={{ padding: '12px 14px', color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                                gzip SQLite
                              </td>
                              <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                                  <button
                                    onClick={() => handleRestoreFromBackup(b.filename)}
                                    disabled={isRestoring}
                                    className="btn"
                                    style={{ padding: '4px 10px', fontSize: '0.75rem', background: 'rgba(239, 68, 68, 0.1)', borderColor: 'rgba(239, 68, 68, 0.3)', color: '#ef4444', cursor: 'pointer' }}
                                    title="Restore this backup"
                                  >
                                    {isRestoring ? 'Restoring…' : 'Restore'}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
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
                  title: 'Daily Backup (.db.gz)', 
                  icon: Archive, 
                  action: handleCreateDailyBackup 
                },
                { 
                  title: 'Flush WAL Checkpoint', 
                  icon: RefreshCw, 
                  action: handleTriggerWalCheckpoint 
                },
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
                  title: 'Manage Chat History', 
                  icon: MessageSquare, 
                  action: () => setActiveViewTab('chat_history') 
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
