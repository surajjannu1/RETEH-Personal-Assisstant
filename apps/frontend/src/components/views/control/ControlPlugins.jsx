import React, { useState, useEffect, useRef } from 'react';
import { 
  Puzzle, 
  Search, 
  Plus, 
  Trash2, 
  ArrowRight, 
  Settings, 
  Upload, 
  Globe, 
  Code, 
  FileText, 
  Volume2, 
  Terminal, 
  Store, 
  ChevronDown, 
  X,
  Check,
  CheckCircle2,
  Sliders,
  Info,
  Eye,
  ShieldCheck,
  Zap,
  Database,
  AlertCircle,
  Power,
  HardDrive,
  MessageSquare,
  Clock
} from 'lucide-react';
import { fetchPlugins, togglePlugin, deletePlugin } from '../../../services/api';

const STORAGE_KEY = 'reteh_plugins_inventory';
const SETTINGS_KEY = 'reteh_plugins_settings';

// Icon resolver for plugins
const getPluginIcon = (name, cat) => {
  const n = (name || '').toLowerCase();
  const c = (cat || '').toLowerCase();
  if (n.includes('web') || n.includes('search') || n.includes('scraper')) return Globe;
  if (n.includes('code') || n.includes('interpreter') || n.includes('linear')) return Code;
  if (n.includes('pdf') || n.includes('document') || n.includes('doc')) return FileText;
  if (n.includes('audio') || n.includes('speech') || n.includes('voice')) return Volume2;
  if (n.includes('github') || n.includes('git') || n.includes('workflow') || n.includes('terminal')) return Terminal;
  if (n.includes('slack') || n.includes('discord') || n.includes('twitter')) return MessageSquare;
  if (n.includes('drive') || n.includes('storage')) return HardDrive;
  if (n.includes('sql') || n.includes('postgres') || n.includes('redis') || c.includes('database')) return Database;
  return Puzzle;
};

// 1. Existing Sample Plugins required by specification
const SAMPLE_PLUGINS = [
  { 
    id: 'plugin-1', 
    name: 'Web Search & Scraper', 
    desc: 'Real-time web browsing, Google search, and web page extraction with markdown formatting.', 
    cat: 'Search & Web', 
    status: 'Enabled', 
    version: 'v2.3.1', 
    author: 'MJ Engine',
    iconKey: 'Globe',
    tools: ['web_search(query)', 'fetch_page(url)', 'extract_markdown(url)'],
    permissions: ['Network Access', 'Outbound HTTPS'],
    timeout: 30,
    permLevel: 'Always Allow'
  },
  { 
    id: 'plugin-2', 
    name: 'Code Interpreter & Sandbox', 
    desc: 'Execute Python, JavaScript, and shell scripts in secure isolated sandbox environment.', 
    cat: 'Developer', 
    status: 'Enabled', 
    version: 'v1.8.0', 
    author: 'MJ Engine',
    iconKey: 'Code',
    tools: ['python_exec(code)', 'node_exec(code)', 'bash_exec(cmd)'],
    permissions: ['Container Sandbox', 'Local Filesystem (workspace/)'],
    timeout: 45,
    permLevel: 'Ask Permission'
  },
  { 
    id: 'plugin-3', 
    name: 'PDF & Document Parser', 
    desc: 'Extract text, tables, and metadata from PDF, DOCX, and CSV files natively.', 
    cat: 'Document AI', 
    status: 'Enabled', 
    version: 'v1.4.2', 
    author: 'MJ Engine',
    iconKey: 'FileText',
    tools: ['parse_pdf(file_path)', 'extract_tables(file_path)', 'summarize_doc(file_path)'],
    permissions: ['Read Local Files'],
    timeout: 60,
    permLevel: 'Always Allow'
  },
  { 
    id: 'plugin-4', 
    name: 'Audio & Speech Synthesis', 
    desc: 'Voice recognition, speech-to-text transcription, and text-to-speech audio rendering.', 
    cat: 'Media', 
    status: 'Disabled', 
    version: 'v1.1.0', 
    author: 'Community',
    iconKey: 'Volume2',
    tools: ['transcribe_audio(file)', 'synthesize_speech(text, voice)'],
    permissions: ['Audio Device', 'Media Codecs'],
    timeout: 30,
    permLevel: 'Ask Permission'
  },
  { 
    id: 'plugin-5', 
    name: 'GitHub Workflow Sync', 
    desc: 'Sync pull requests, issues, commit logs, and trigger CI/CD actions with AI agent.', 
    cat: 'Developer', 
    status: 'Disabled', 
    version: 'v1.0.5', 
    author: 'Community',
    iconKey: 'Terminal',
    tools: ['sync_pull_requests(repo)', 'inspect_issues(repo)', 'dispatch_workflow(name)'],
    permissions: ['GitHub Personal Access Token', 'API Access'],
    timeout: 25,
    permLevel: 'Allow Session'
  }
];

// Separate catalog dataset for Marketplace
const MARKETPLACE_CATALOG = [
  { 
    id: 'mp-1',
    name: 'Trello Boards', 
    cat: 'Productivity', 
    rating: '4.6 • 12K installs', 
    desc: 'Manage boards, lists, cards, and team tasks directly via Trello API.', 
    version: 'v1.0.4',
    author: 'Atlassian',
    tools: ['list_boards()', 'create_card(list, title)', 'move_card(card_id, list)']
  },
  { 
    id: 'mp-2',
    name: 'Slack Integration Hub', 
    cat: 'Communication', 
    rating: '4.8 • 32K installs', 
    desc: 'Send messages, listen to channel mentions, and dispatch bot notifications.', 
    version: 'v2.1.0',
    author: 'Slack Tech',
    tools: ['send_message(channel, text)', 'list_channels()', 'read_history(channel)']
  },
  { 
    id: 'mp-3',
    name: 'Google Drive Sync', 
    cat: 'Storage', 
    rating: '4.7 • 28K installs', 
    desc: 'Access, search, and manage Google Drive files with secure read scopes.', 
    version: 'v1.2.3',
    author: 'Google Cloud',
    tools: ['search_drive(query)', 'read_file(file_id)', 'list_recent()']
  },
  { 
    id: 'mp-4',
    name: 'Notion Workspace Sync', 
    cat: 'Productivity', 
    rating: '4.6 • 19K installs', 
    desc: 'Create, update, and search Notion database pages, blocks, and tasks.', 
    version: 'v1.6.1',
    author: 'Notion Labs',
    tools: ['query_database(db_id)', 'create_page(parent, title)', 'search_notion(query)']
  },
  { 
    id: 'mp-5',
    name: 'PostgreSQL Database Client', 
    cat: 'Database', 
    rating: '4.9 • 24K installs', 
    desc: 'Connect, query, inspect schemas, and analyze Postgres relational databases.', 
    version: 'v2.0.0',
    author: 'Postgres Org',
    tools: ['run_query(sql)', 'inspect_schema()', 'explain_plan(sql)']
  },
  { 
    id: 'mp-6',
    name: 'Twitter / X Automation', 
    cat: 'Media', 
    rating: '4.3 • 9K installs', 
    desc: 'Draft and schedule tweets, read mentions, and inspect engagement analytics.', 
    version: 'v1.1.2',
    author: 'Community',
    tools: ['post_tweet(text)', 'search_tweets(q)', 'get_user_timeline(user)']
  },
  { 
    id: 'mp-7',
    name: 'Redis Cache Manager', 
    cat: 'Database', 
    rating: '4.5 • 8K installs', 
    desc: 'Fast in-memory key-value caching, TTL tracking, and pub/sub message listener.', 
    version: 'v1.2.0',
    author: 'Redis Ltd',
    tools: ['redis_get(key)', 'redis_set(key, val)', 'redis_del(key)']
  },
  { 
    id: 'mp-8',
    name: 'Linear Issue Tracker', 
    cat: 'Developer', 
    rating: '4.9 • 21K installs', 
    desc: 'High-speed sync for Linear software projects, cycles, and engineering tasks.', 
    version: 'v2.0.1',
    author: 'Linear Orbit',
    tools: ['create_issue(team, title)', 'update_status(issue_id, state)', 'list_cycles()']
  }
];

export default function ControlPlugins({ setHeaderActions }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  
  // Modals & Popovers
  const [isMarketplaceOpen, setIsMarketplaceOpen] = useState(false);
  const marketplaceRef = useRef(null);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [detailPlugin, setDetailPlugin] = useState(null);

  // Initialize Installed Plugins from localStorage or predefined Sample Plugins
  const [pluginList, setPluginList] = useState(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Could not read plugins from localStorage:', e);
    }
    return SAMPLE_PLUGINS;
  });

  // Global Plugin Settings
  const [globalSettings, setGlobalSettings] = useState(() => {
    try {
      const stored = localStorage.getItem(SETTINGS_KEY);
      if (stored) return JSON.parse(stored);
    } catch (e) {
      console.warn('Could not read plugin settings from localStorage:', e);
    }
    return {
      defaultTimeout: 30,
      approvalPolicy: 'Always Allow',
      autoCheckUpdates: true,
      auditLogging: true
    };
  });

  // Toast notification
  const [toastMsg, setToastMsg] = useState(null);
  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  // Sync state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(pluginList));
    } catch (e) {
      console.warn('Failed to persist pluginList:', e);
    }
  }, [pluginList]);

  // Install Custom Plugin Form State
  const [installForm, setInstallForm] = useState({
    name: '',
    cat: 'Developer',
    version: 'v1.0.0',
    desc: ''
  });
  const [formError, setFormError] = useState(null);

  // Close marketplace dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (marketplaceRef.current && !marketplaceRef.current.contains(e.target)) {
        setIsMarketplaceOpen(false);
      }
    };
    if (isMarketplaceOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMarketplaceOpen]);

  // Sync header action buttons to parent top header bar
  useEffect(() => {
    if (setHeaderActions) {
      setHeaderActions(
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', position: 'relative' }}>
          {/* Plugin Marketplace Dropdown */}
          <div ref={marketplaceRef} style={{ position: 'relative' }}>
            <button 
              className={`btn ${isMarketplaceOpen ? 'btn-primary' : ''}`}
              onClick={() => setIsMarketplaceOpen(prev => !prev)}
              style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem' }}
            >
              <Store size={16} />
              Plugin Marketplace
              <ChevronDown size={14} style={{ transform: isMarketplaceOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease' }} />
            </button>

            {isMarketplaceOpen && (
              <div 
                className="glass-card" 
                style={{ 
                  position: 'absolute', 
                  top: 'calc(100% + 8px)', 
                  right: 0, 
                  width: '370px', 
                  padding: '16px', 
                  zIndex: 100, 
                  boxShadow: 'var(--shadow-glow)', 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '12px',
                  background: '#121217',
                  border: '1px solid var(--border-glow)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '8px', borderBottom: '1px solid var(--border-color)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Store size={16} color="var(--accent-primary)" />
                    <h4 style={{ fontSize: '0.9rem', fontWeight: 600, margin: 0 }}>Plugin Marketplace</h4>
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{MARKETPLACE_CATALOG.length} Available</span>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '340px', overflowY: 'auto' }}>
                  {MARKETPLACE_CATALOG.map((mp) => {
                    const isInstalled = pluginList.some(p => p.name.toLowerCase() === mp.name.toLowerCase());
                    const Icon = getPluginIcon(mp.name, mp.cat);
                    return (
                      <div key={mp.id} style={{
                        padding: '10px 12px',
                        borderRadius: 'var(--radius-md)',
                        background: 'rgba(255, 255, 255, 0.03)',
                        border: '1px solid var(--border-color)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                          <div style={{ padding: '6px', borderRadius: '6px', background: 'var(--badge-bg)', color: 'var(--badge-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Icon size={14} />
                          </div>
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ fontWeight: 600, fontSize: '0.82rem', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{mp.name}</div>
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{mp.cat} • {mp.rating}</div>
                          </div>
                        </div>

                        <button 
                          className={`btn ${isInstalled ? '' : 'btn-primary'}`} 
                          onClick={() => handleInstallFromMarketplace(mp)}
                          disabled={isInstalled}
                          style={{ padding: '5px 12px', fontSize: '0.75rem', flexShrink: 0, minWidth: '70px', textAlign: 'center' }}
                        >
                          {isInstalled ? 'Installed' : 'Install'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Install Custom Plugin Button */}
          <button 
            onClick={() => handleOpenInstallModal()} 
            className="btn btn-primary" 
            style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            <Plus size={16} /> Install Plugin
          </button>
        </div>
      );
    }
  }, [setHeaderActions, isMarketplaceOpen, pluginList]);

  // Open Install Custom Plugin Modal
  const handleOpenInstallModal = () => {
    setFormError(null);
    setInstallForm({
      name: '',
      cat: 'Developer',
      version: 'v1.0.0',
      desc: ''
    });
    setIsInstallModalOpen(true);
  };

  // Submit Install Custom Plugin
  const handleInstallSubmit = (e) => {
    e.preventDefault();
    setFormError(null);

    const name = installForm.name.trim();
    const version = installForm.version.trim();
    const desc = installForm.desc.trim();

    // 1. Validate required fields
    if (!name) {
      setFormError('Plugin Name is required.');
      return;
    }
    if (!version) {
      setFormError('Version is required.');
      return;
    }
    if (!desc) {
      setFormError('Please provide a brief description.');
      return;
    }

    // 2. Validate version format (e.g., v1.0.0, 1.0.0, v2.1.4)
    const versionRegex = /^v?\d+(\.\d+)*(-[\w\.]+)?$/i;
    if (!versionRegex.test(version)) {
      setFormError('Version must follow semantic format (e.g., v1.0.0 or 1.0.0).');
      return;
    }

    // 3. Prevent duplicate plugin names or IDs
    const duplicate = pluginList.some(p => p.name.toLowerCase() === name.toLowerCase());
    if (duplicate) {
      setFormError(`A plugin named "${name}" is already installed in your inventory.`);
      return;
    }

    // 4. Create new plugin entry
    const newPlugin = {
      id: `plugin-${Date.now()}`,
      name: name,
      desc: desc,
      cat: installForm.cat,
      status: 'Enabled',
      version: version.startsWith('v') ? version : `v${version}`,
      author: 'Custom / Local',
      iconKey: 'Puzzle',
      tools: ['execute_action()', 'health_check()'],
      permissions: ['Sandbox Isolation', 'Workspace Storage'],
      timeout: globalSettings.defaultTimeout || 30,
      permLevel: globalSettings.approvalPolicy || 'Always Allow'
    };

    setPluginList(prev => [newPlugin, ...prev]);
    showToast(`Plugin "${newPlugin.name}" installed successfully!`);
    setIsInstallModalOpen(false);
  };

  // Install from Marketplace Catalog
  const handleInstallFromMarketplace = (mp) => {
    const isInstalled = pluginList.some(p => p.name.toLowerCase() === mp.name.toLowerCase());
    if (isInstalled) {
      showToast(`"${mp.name}" is already installed.`);
      return;
    }

    const newPlugin = {
      id: `plugin-${Date.now()}`,
      name: mp.name,
      desc: mp.desc,
      cat: mp.cat,
      status: 'Enabled',
      version: mp.version,
      author: mp.author || 'Marketplace Verified',
      tools: mp.tools || ['execute_action()'],
      permissions: ['Network Access', 'Standard API'],
      timeout: globalSettings.defaultTimeout || 30,
      permLevel: globalSettings.approvalPolicy || 'Always Allow'
    };

    setPluginList(prev => [newPlugin, ...prev]);
    showToast(`Installed "${mp.name}" from marketplace!`);
    setIsMarketplaceOpen(false);
  };

  // Toggle Enable / Disable
  const handleToggle = async (id, e) => {
    if (e) e.stopPropagation();
    const target = pluginList.find(p => p.id === id);
    if (!target) return;
    const nextStatus = target.status === 'Enabled' ? 'Disabled' : 'Enabled';

    setPluginList(prev => prev.map(p => p.id === id ? { ...p, status: nextStatus } : p));
    if (detailPlugin && detailPlugin.id === id) {
      setDetailPlugin(prev => prev ? { ...prev, status: nextStatus } : null);
    }
    showToast(`Plugin "${target.name}" is now ${nextStatus}.`);

    try {
      await togglePlugin(id);
    } catch (err) {
      // Local state is already updated
    }
  };

  // Remove Plugin with confirmation
  const handleDelete = async (id, e) => {
    if (e) e.stopPropagation();
    const target = pluginList.find(p => p.id === id);
    if (!target) return;

    if (window.confirm(`Are you sure you want to remove plugin "${target.name}"?`)) {
      setPluginList(prev => prev.filter(p => p.id !== id));
      if (detailPlugin && detailPlugin.id === id) {
        setDetailPlugin(null);
      }
      showToast(`Plugin "${target.name}" removed from inventory.`);

      try {
        await deletePlugin(id);
      } catch (err) {
        // Handled via local inventory
      }
    }
  };

  // Bulk Actions in Settings
  const handleBulkStatus = (newStatus) => {
    setPluginList(prev => prev.map(p => ({ ...p, status: newStatus })));
    showToast(`All plugins have been ${newStatus}.`);
  };

  const handleSaveSettings = (e) => {
    e.preventDefault();
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(globalSettings));
    } catch (err) {
      console.warn('Failed to save settings:', err);
    }
    showToast('Plugin settings saved.');
    setIsSettingsModalOpen(false);
  };

  // Dynamic Category Pills: 'All' + unique categories from installed inventory
  const categories = ['All', ...Array.from(new Set(pluginList.map(p => p.cat)))];

  // Filtering by search query & category
  const filteredPlugins = pluginList.filter(p => {
    const matchesCategory = selectedCategory === 'All' || p.cat === selectedCategory;
    if (!matchesCategory) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = p.name.toLowerCase().includes(q);
      const matchDesc = p.desc.toLowerCase().includes(q);
      const matchCat = p.cat.toLowerCase().includes(q);
      const matchAuthor = p.author?.toLowerCase().includes(q);
      if (!matchName && !matchDesc && !matchCat && !matchAuthor) return false;
    }
    return true;
  });

  return (
    <div style={{ display: 'flex', gap: '24px', flex: 1, minHeight: 0, height: '100%', overflow: 'hidden' }}>
      {/* Toast Notification */}
      {toastMsg && (
        <div style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          zIndex: 1000,
          background: 'var(--accent-gradient)',
          color: '#ffffff',
          padding: '12px 20px',
          borderRadius: 'var(--radius-md)',
          boxShadow: 'var(--shadow-glow)',
          fontSize: '0.875rem',
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          animation: 'fadeIn 0.2s ease'
        }}>
          <Check size={18} />
          {toastMsg}
        </div>
      )}

      {/* Main Table Column */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '14px', minHeight: 0, height: '100%', overflow: 'hidden' }}>
        {/* Search Bar & Category Filter Pills */}
        <div className="glass-card" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: '12px', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Search size={16} color="var(--text-muted)" />
            <input
              type="text"
              placeholder="Search installed plugins by name, category, or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: '0.85rem', width: '100%' }}
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', padding: 0 }}
                title="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Category Filter Pills */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflowX: 'auto', paddingBottom: '2px' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500, marginRight: '4px' }}>Filter:</span>
            {categories.map((cat, idx) => {
              const count = cat === 'All' ? pluginList.length : pluginList.filter(p => p.cat === cat).length;
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={idx}
                  onClick={() => setSelectedCategory(cat)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 12px',
                    borderRadius: 'var(--radius-full)',
                    border: '1px solid',
                    borderColor: isSelected ? 'var(--accent-primary)' : 'var(--border-color)',
                    background: isSelected ? 'var(--accent-gradient)' : 'rgba(255, 255, 255, 0.03)',
                    color: isSelected ? '#ffffff' : 'var(--text-secondary)',
                    fontSize: '0.75rem',
                    fontWeight: isSelected ? 600 : 500,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <span>{cat}</span>
                  <span style={{
                    fontSize: '0.7rem',
                    padding: '1px 5px',
                    borderRadius: '10px',
                    background: isSelected ? 'rgba(255, 255, 255, 0.25)' : 'rgba(255, 255, 255, 0.08)',
                    color: isSelected ? '#ffffff' : 'var(--text-muted)'
                  }}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Plugins Table Box */}
        <div className="glass-card" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
          <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'hidden', overscrollBehavior: 'contain' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem', tableLayout: 'fixed' }}>
              <thead>
                <tr style={{ position: 'sticky', top: 0, zIndex: 2, background: 'var(--bg-card)', borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                  <th style={{ width: '56%', padding: '12px 16px', fontWeight: 500, background: 'var(--bg-card)' }}>Plugin</th>
                  <th style={{ width: '18%', padding: '12px 16px', fontWeight: 500, background: 'var(--bg-card)' }}>Category</th>
                  <th style={{ width: '13%', padding: '12px 16px', fontWeight: 500, background: 'var(--bg-card)' }}>Version</th>
                  <th style={{ width: '13%', padding: '12px 16px', fontWeight: 500, textAlign: 'right', background: 'var(--bg-card)' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPlugins.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ padding: '48px 16px', textAlign: 'center' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
                        <Puzzle size={36} color="var(--text-muted)" style={{ opacity: 0.5 }} />
                        <div style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: '0.9rem' }}>
                          No plugins found matching your query
                        </div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem', maxWidth: '360px' }}>
                          Try adjusting your search query, selecting another category, or installing new modules from the marketplace.
                        </div>
                        <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                          <button 
                            onClick={() => { setSearchQuery(''); setSelectedCategory('All'); }} 
                            className="btn" 
                            style={{ fontSize: '0.78rem' }}
                          >
                            Reset Filters
                          </button>
                          <button 
                            onClick={() => setIsMarketplaceOpen(true)} 
                            className="btn btn-primary" 
                            style={{ fontSize: '0.78rem' }}
                          >
                            Browse Marketplace
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredPlugins.map((p) => {
                    const Icon = getPluginIcon(p.name, p.cat);
                    const isEnabled = p.status === 'Enabled';
                    return (
                      <tr 
                        key={p.id} 
                        onClick={() => setDetailPlugin(p)}
                        style={{ 
                          borderBottom: '1px solid var(--border-color)', 
                          cursor: 'pointer',
                          transition: 'background 0.15s ease'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.02)'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                      >
                        <td style={{ padding: '14px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{ padding: '8px', borderRadius: '8px', background: 'var(--badge-bg)', color: 'var(--badge-text)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                              <Icon size={18} />
                            </div>
                            <div style={{ minWidth: 0, overflow: 'hidden' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.85rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</span>
                                <span 
                                  onClick={(e) => handleToggle(p.id, e)}
                                  title="Click to toggle status"
                                  className="badge" 
                                  style={{ 
                                    cursor: 'pointer',
                                    fontSize: '0.68rem',
                                    padding: '2px 8px',
                                    background: isEnabled ? 'rgba(34, 197, 94, 0.12)' : 'rgba(255, 255, 255, 0.05)', 
                                    color: isEnabled ? '#4ade80' : 'var(--text-muted)',
                                    border: `1px solid ${isEnabled ? 'rgba(34, 197, 94, 0.3)' : 'var(--border-color)'}`
                                  }}
                                >
                                  • {p.status}
                                </span>
                              </div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: '1.35', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{p.desc}</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: '14px 16px' }}>
                          <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{p.cat}</span>
                        </td>
                        <td style={{ padding: '14px 16px', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.version}</td>
                        <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                            <button 
                              className="btn-icon" 
                              onClick={(e) => { e.stopPropagation(); setDetailPlugin(p); }} 
                              title="View Details"
                            >
                              <Info size={15} color="var(--text-secondary)" />
                            </button>
                            <button 
                              className="btn-icon" 
                              onClick={(e) => handleToggle(p.id, e)} 
                              title={isEnabled ? "Disable Plugin" : "Enable Plugin"}
                            >
                              <Power size={15} color={isEnabled ? "#4ade80" : "var(--text-muted)"} />
                            </button>
                            <button 
                              className="btn-icon" 
                              onClick={(e) => handleDelete(p.id, e)} 
                              title="Remove Plugin"
                            >
                              <Trash2 size={15} color="var(--accent-rose)" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Right Actions Column */}
      <div style={{ width: '320px', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '16px', overflowY: 'auto' }}>
        <div className="glass-card" style={{ padding: '20px' }}>
          <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '14px' }}>Quick Actions</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {[
              { 
                title: 'Browse Marketplace', 
                sub: 'Explore verified plugins', 
                icon: Store, 
                action: () => setIsMarketplaceOpen(prev => !prev) 
              },
              { 
                title: 'Upload Plugin', 
                sub: 'Install custom plugin', 
                icon: Upload, 
                action: () => handleOpenInstallModal() 
              },
              { 
                title: 'Plugin Settings', 
                sub: 'Configure execution rules', 
                icon: Settings, 
                action: () => setIsSettingsModalOpen(true) 
              },
            ].map((qa, idx) => {
              const Icon = qa.icon;
              return (
                <div key={idx} onClick={qa.action} style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  transition: 'background 0.15s ease'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.02)'}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Icon size={16} color="var(--accent-indigo)" />
                    <div>
                      <div style={{ fontWeight: 600 }}>{qa.title}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{qa.sub}</div>
                    </div>
                  </div>
                  <ArrowRight size={14} color="var(--text-muted)" />
                </div>
              );
            })}
          </div>

          {/* Plugin Inventory Summary */}
          <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '10px', fontWeight: 600 }}>
              INVENTORY STATUS
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div style={{ padding: '10px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#4ade80' }}>
                  {pluginList.filter(p => p.status === 'Enabled').length}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Active Plugins</div>
              </div>
              <div style={{ padding: '10px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {pluginList.length}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Total Installed</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. INSTALL CUSTOM PLUGIN MODAL */}
      {isInstallModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(8px)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div className="glass-card" style={{
            width: '100%',
            maxWidth: '520px',
            background: '#121217',
            border: '1px solid var(--border-glow)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: 'var(--shadow-glow)',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '12px', borderBottom: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ padding: '8px', borderRadius: '8px', background: 'var(--badge-bg)', color: 'var(--badge-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Puzzle size={18} />
                </div>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
                  Install Custom Plugin
                </h3>
              </div>
              <button onClick={() => setIsInstallModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            {formError && (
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
                <AlertCircle size={16} flexShrink={0} />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleInstallSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px', fontWeight: 500 }}>
                  Plugin Name <span style={{ color: 'var(--accent-rose)' }}>*</span>
                </label>
                <input 
                  type="text"
                  placeholder="e.g. Jira Issue Tracker"
                  value={installForm.name}
                  onChange={(e) => setInstallForm({ ...installForm, name: e.target.value })}
                  style={{
                    width: '100%',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '8px 12px',
                    color: 'var(--text-primary)',
                    fontSize: '0.85rem',
                    outline: 'none'
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px', fontWeight: 500 }}>
                    Category <span style={{ color: 'var(--accent-rose)' }}>*</span>
                  </label>
                  <select
                    value={installForm.cat}
                    onChange={(e) => setInstallForm({ ...installForm, cat: e.target.value })}
                    style={{
                      width: '100%',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '8px 12px',
                      color: 'var(--text-primary)',
                      fontSize: '0.85rem',
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="Developer" style={{ background: '#111' }}>Developer</option>
                    <option value="Search & Web" style={{ background: '#111' }}>Search & Web</option>
                    <option value="Document AI" style={{ background: '#111' }}>Document AI</option>
                    <option value="Media" style={{ background: '#111' }}>Media</option>
                    <option value="Communication" style={{ background: '#111' }}>Communication</option>
                    <option value="Storage" style={{ background: '#111' }}>Storage</option>
                    <option value="Productivity" style={{ background: '#111' }}>Productivity</option>
                    <option value="Database" style={{ background: '#111' }}>Database</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px', fontWeight: 500 }}>
                    Version <span style={{ color: 'var(--accent-rose)' }}>*</span>
                  </label>
                  <input 
                    type="text"
                    placeholder="v1.0.0"
                    value={installForm.version}
                    onChange={(e) => setInstallForm({ ...installForm, version: e.target.value })}
                    style={{
                      width: '100%',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '8px 12px',
                      color: 'var(--text-primary)',
                      fontSize: '0.85rem',
                      outline: 'none'
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px', fontWeight: 500 }}>
                  Description <span style={{ color: 'var(--accent-rose)' }}>*</span>
                </label>
                <textarea 
                  rows={3}
                  placeholder="Describe the capabilities and tools this plugin provides to agents..."
                  value={installForm.desc}
                  onChange={(e) => setInstallForm({ ...installForm, desc: e.target.value })}
                  style={{
                    width: '100%',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '8px 12px',
                    color: 'var(--text-primary)',
                    fontSize: '0.85rem',
                    outline: 'none',
                    lineHeight: 1.4
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button type="button" onClick={() => setIsInstallModalOpen(false)} className="btn">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Install Plugin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PLUGIN DETAILS DIALOG */}
      {detailPlugin && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(8px)',
          zIndex: 999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div className="glass-card" style={{
            width: '100%',
            maxWidth: '560px',
            background: '#121217',
            border: '1px solid var(--border-glow)',
            borderRadius: '16px',
            boxShadow: 'var(--shadow-glow)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}>
            {/* Modal Header */}
            <div style={{
              padding: '20px 24px',
              borderBottom: '1px solid var(--border-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{
                  padding: '10px',
                  borderRadius: '10px',
                  background: 'var(--badge-bg)',
                  color: 'var(--badge-text)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {React.createElement(getPluginIcon(detailPlugin.name, detailPlugin.cat), { size: 22 })}
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0, color: '#fff' }}>
                      {detailPlugin.name}
                    </h3>
                    <span className="badge" style={{ fontSize: '0.7rem' }}>{detailPlugin.version}</span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    Category: <span style={{ color: 'var(--text-secondary)' }}>{detailPlugin.cat}</span> • By {detailPlugin.author || 'RETEH System'}
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setDetailPlugin(null)} 
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px', maxHeight: '65vh', overflowY: 'auto' }}>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Description
                </label>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px', lineHeight: 1.5 }}>
                  {detailPlugin.desc}
                </p>
              </div>

              {/* Status and Permissions */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div style={{ padding: '12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>STATUS</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
                    <span className="badge" style={{ 
                      background: detailPlugin.status === 'Enabled' ? 'rgba(34, 197, 94, 0.12)' : 'rgba(255, 255, 255, 0.05)',
                      color: detailPlugin.status === 'Enabled' ? '#4ade80' : 'var(--text-muted)'
                    }}>
                      • {detailPlugin.status}
                    </span>
                    <button 
                      onClick={() => handleToggle(detailPlugin.id)}
                      className="btn" 
                      style={{ fontSize: '0.72rem', padding: '2px 8px' }}
                    >
                      {detailPlugin.status === 'Enabled' ? 'Disable' : 'Enable'}
                    </button>
                  </div>
                </div>

                <div style={{ padding: '12px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>ACCESS PERMISSION</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--accent-indigo)', fontWeight: 600, marginTop: '6px' }}>
                    {detailPlugin.permLevel || 'Always Allow'}
                  </div>
                </div>
              </div>

              {/* Tools Provided */}
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Tools & Capabilities Provided
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '6px' }}>
                  {(detailPlugin.tools || ['execute_action()', 'health_check()']).map((tool, idx) => (
                    <div key={idx} style={{
                      padding: '8px 12px',
                      borderRadius: '6px',
                      background: 'rgba(0,0,0,0.3)',
                      border: '1px solid var(--border-color)',
                      fontSize: '0.78rem',
                      fontFamily: 'var(--font-mono)',
                      color: 'var(--badge-text)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}>
                      <Code size={13} color="var(--accent-primary)" />
                      {tool}
                    </div>
                  ))}
                </div>
              </div>

              {/* Required Permissions */}
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Security & Isolation
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
                  {(detailPlugin.permissions || ['Sandbox Isolation']).map((perm, idx) => (
                    <span key={idx} style={{
                      padding: '4px 10px',
                      borderRadius: '6px',
                      background: 'rgba(255, 255, 255, 0.04)',
                      border: '1px solid var(--border-color)',
                      fontSize: '0.72rem',
                      color: 'var(--text-secondary)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px'
                    }}>
                      <ShieldCheck size={12} color="var(--accent-primary)" />
                      {perm}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div style={{
              padding: '16px 24px',
              borderTop: '1px solid var(--border-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'rgba(0,0,0,0.2)'
            }}>
              <button 
                onClick={(e) => handleDelete(detailPlugin.id, e)}
                className="btn" 
                style={{ color: 'var(--accent-rose)', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem' }}
              >
                <Trash2 size={14} /> Remove Plugin
              </button>
              
              <div style={{ display: 'flex', gap: '10px' }}>
                <button 
                  onClick={() => handleToggle(detailPlugin.id)}
                  className="btn" 
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem' }}
                >
                  <Power size={14} /> {detailPlugin.status === 'Enabled' ? 'Disable' : 'Enable'}
                </button>
                <button 
                  onClick={() => setDetailPlugin(null)}
                  className="btn btn-primary" 
                  style={{ fontSize: '0.8rem' }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PLUGIN SETTINGS DIALOG */}
      {isSettingsModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(8px)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div className="glass-card" style={{
            width: '100%',
            maxWidth: '480px',
            background: '#121217',
            border: '1px solid var(--border-glow)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: 'var(--shadow-glow)',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '12px', borderBottom: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Sliders size={18} color="var(--accent-primary)" />
                <h4 style={{ fontSize: '1rem', fontWeight: 600, margin: 0, color: '#fff' }}>
                  Global Plugin Settings
                </h4>
              </div>
              <button onClick={() => setIsSettingsModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveSettings} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Default Execution Timeout: {globalSettings.defaultTimeout}s
                </label>
                <input 
                  type="range"
                  min="10"
                  max="120"
                  step="5"
                  value={globalSettings.defaultTimeout}
                  onChange={(e) => setGlobalSettings({ ...globalSettings, defaultTimeout: Number(e.target.value) })}
                  style={{ width: '100%', accentColor: 'var(--accent-primary)' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Security Approval Policy
                </label>
                <select
                  value={globalSettings.approvalPolicy}
                  onChange={(e) => setGlobalSettings({ ...globalSettings, approvalPolicy: e.target.value })}
                  style={{
                    width: '100%',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '8px 12px',
                    color: 'var(--text-primary)',
                    fontSize: '0.85rem',
                    cursor: 'pointer'
                  }}
                >
                  <option value="Always Allow" style={{ background: '#111' }}>Always Allow (Full autonomous tool access)</option>
                  <option value="Allow Session" style={{ background: '#111' }}>Allow Session (Prompt once per browser session)</option>
                  <option value="Ask Permission" style={{ background: '#111' }}>Ask Permission (Prompt on each tool invocation)</option>
                </select>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '6px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  <input 
                    type="checkbox"
                    checked={globalSettings.autoCheckUpdates}
                    onChange={(e) => setGlobalSettings({ ...globalSettings, autoCheckUpdates: e.target.checked })}
                    style={{ accentColor: 'var(--accent-primary)' }}
                  />
                  <span>Auto-check for verified plugin updates</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  <input 
                    type="checkbox"
                    checked={globalSettings.auditLogging}
                    onChange={(e) => setGlobalSettings({ ...globalSettings, auditLogging: e.target.checked })}
                    style={{ accentColor: 'var(--accent-primary)' }}
                  />
                  <span>Log plugin invocations in security audit trail</span>
                </label>
              </div>

              {/* Bulk actions */}
              <div style={{ paddingTop: '10px', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Bulk Controls:</span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button 
                    type="button" 
                    onClick={() => handleBulkStatus('Enabled')}
                    className="btn" 
                    style={{ fontSize: '0.72rem', padding: '4px 10px' }}
                  >
                    Enable All
                  </button>
                  <button 
                    type="button" 
                    onClick={() => handleBulkStatus('Disabled')}
                    className="btn" 
                    style={{ fontSize: '0.72rem', padding: '4px 10px', color: 'var(--text-muted)' }}
                  >
                    Disable All
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setIsSettingsModalOpen(false)} className="btn">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Settings
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
