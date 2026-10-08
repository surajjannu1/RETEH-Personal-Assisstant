import React, { useState, useEffect, useRef } from 'react';
import { Puzzle, Search, Plus, MoreHorizontal, ArrowRight, Settings, Upload, Globe, Code, FileText, MessageSquare as Slack, HardDrive, Store, ChevronDown, X } from 'lucide-react';
import { fetchPlugins, togglePlugin } from '../../../services/api';

const DEFAULT_PLUGINS = [
  { id: 'plugin-1', name: 'Web Search & Scraper', desc: 'Real-time web browsing, Google search, and web page extraction.', cat: 'Search & Web', status: 'Enabled', version: 'v2.3.1', lastUsed: '2m ago', icon: Globe },
  { id: 'plugin-2', name: 'Code Interpreter & Sandbox', desc: 'Execute Python, JavaScript, and shell scripts in secure isolated sandbox.', cat: 'Developer', status: 'Enabled', version: 'v1.8.0', lastUsed: '15m ago', icon: Code },
  { id: 'plugin-3', name: 'PDF & Document Parser', desc: 'Extract text, tables, and metadata from PDF, DOCX, and CSV files.', cat: 'Document AI', status: 'Enabled', version: 'v1.4.2', lastUsed: '1h ago', icon: FileText },
  { id: 'plugin-4', name: 'Slack Integration Engine', desc: 'Send messages, read channels, and manage Slack notifications.', cat: 'Communication', status: 'Enabled', version: 'v2.1.0', lastUsed: '3h ago', icon: Slack },
  { id: 'plugin-5', name: 'Google Drive Sync', desc: 'Access, search, and manage Google Drive files and documents.', cat: 'Storage', status: 'Enabled', version: 'v1.2.3', lastUsed: '5h ago', icon: HardDrive },
  { id: 'plugin-6', name: 'Notion Workspace Connector', desc: 'Create, update, and search Notion database pages and blocks.', cat: 'Productivity', status: 'Enabled', version: 'v1.6.1', lastUsed: '1d ago', icon: Puzzle },
  { id: 'plugin-7', name: 'Email Sender & SMTP API', desc: 'Send automated transaction and alert emails via SMTP or REST API.', cat: 'Communication', status: 'Enabled', version: 'v1.1.0', lastUsed: '2d ago', icon: Puzzle },
  { id: 'plugin-8', name: 'PostgreSQL Database Client', desc: 'Connect, query, and analyze PostgreSQL relational databases.', cat: 'Database', status: 'Enabled', version: 'v2.0.0', lastUsed: '3d ago', icon: Puzzle }
];

export default function ControlPlugins({ setHeaderActions }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isMarketplaceOpen, setIsMarketplaceOpen] = useState(false);
  const marketplaceRef = useRef(null);

  const [pluginList, setPluginList] = useState(DEFAULT_PLUGINS);

  useEffect(() => {
    async function loadData() {
      const res = await fetchPlugins();
      if (res && res.plugins && res.plugins.length >= 4) {
        setPluginList(res.plugins.map(p => ({
          ...p,
          desc: p.desc || p.description || 'Extension module',
          cat: p.category || 'General',
          icon: p.name?.includes('Web') ? Globe : p.name?.includes('Code') ? Code : p.name?.includes('PDF') ? FileText : p.name?.includes('Slack') ? Slack : p.name?.includes('Drive') ? HardDrive : Puzzle
        })));
      }
    }
    loadData();
  }, []);

  const handleToggle = async (id) => {
    const res = await togglePlugin(id);
    if (res && res.plugin) {
      setPluginList(prev => prev.map(p => p.id === id ? { ...p, status: res.plugin.status } : p));
    } else {
      setPluginList(prev => prev.map(p => p.id === id ? { ...p, status: p.status === 'Enabled' ? 'Disabled' : 'Enabled' } : p));
    }
  };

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

  const marketplace = [
    { name: 'Trello', cat: 'Productivity', rating: '4.6 • 12K installs' },
    { name: 'GitHub', cat: 'Dev Tools', rating: '4.8 • 25K installs' },
    { name: 'Zapier', cat: 'Automation', rating: '4.7 • 18K installs' },
    { name: 'Twitter / X', cat: 'Social Media', rating: '4.3 • 9K installs' },
  ];

  // Sync header action buttons to parent top header bar
  useEffect(() => {
    if (setHeaderActions) {
      setHeaderActions(
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', position: 'relative' }}>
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
                  width: '320px', 
                  padding: '16px', 
                  zIndex: 50, 
                  boxShadow: 'var(--shadow-glow)', 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '12px' 
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '8px', borderBottom: '1px solid var(--border-color)' }}>
                  <h4 style={{ fontSize: '0.9rem', fontWeight: 600 }}>Plugin Marketplace</h4>
                  <span style={{ fontSize: '0.75rem', color: 'var(--accent-primary)', cursor: 'pointer', fontWeight: 500 }}>View All</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '280px', overflowY: 'auto' }}>
                  {marketplace.map((mp, idx) => (
                    <div key={idx} style={{
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-md)',
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--border-color)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.8rem' }}>{mp.name}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{mp.cat} • {mp.rating}</div>
                      </div>
                      <button className="btn btn-primary" style={{ padding: '4px 10px', fontSize: '0.75rem' }}>Install</button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button className="btn btn-primary"><Plus size={16} /> Install Plugin</button>
        </div>
      );
    }
  }, [setHeaderActions, isMarketplaceOpen]);

  const filteredPlugins = pluginList.filter(p => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = p.name.toLowerCase().includes(q);
      const matchDesc = p.desc.toLowerCase().includes(q);
      const matchCat = p.cat.toLowerCase().includes(q);
      if (!matchName && !matchDesc && !matchCat) return false;
    }
    return true;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Enabled':
        return <span className="badge" style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>• Enabled</span>;
      case 'Update Available':
        return <span className="badge" style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)', border: '1px solid var(--border-glow)' }}>• Update Available</span>;
      case 'Disabled':
      default:
        return <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.04)', color: 'var(--text-muted)' }}>• Disabled</span>;
    }
  };

  return (
    <div style={{ display: 'flex', gap: '24px' }}>
      {/* Main Table Column */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Search Bar */}
        <div className="glass-card" style={{ padding: '10px 16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Search size={16} color="var(--text-muted)" />
          <input
            type="text"
            placeholder="Search installed plugins..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: '0.85rem', width: '100%' }}
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery('')}
              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', padding: 0 }}
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Plugins Table Box (Extended to bottom, scrollable internally) */}
        <div className="glass-card" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div style={{ maxHeight: '480px', overflowY: 'auto', overflowX: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem', tableLayout: 'fixed' }}>
              <thead>
                <tr style={{ position: 'sticky', top: 0, zIndex: 2, background: 'var(--bg-card)', borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                  <th style={{ width: '45%', padding: '12px 16px', fontWeight: 500, background: 'var(--bg-card)' }}>Plugin</th>
                  <th style={{ width: '15%', padding: '12px 16px', fontWeight: 500, background: 'var(--bg-card)' }}>Category</th>
                  <th style={{ width: '25%', padding: '12px 16px', fontWeight: 500, background: 'var(--bg-card)' }}>Version</th>
                  <th style={{ width: '15%', padding: '12px 16px', fontWeight: 500, textAlign: 'right', background: 'var(--bg-card)' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPlugins.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>
                      No plugins found matching the search.
                    </td>
                  </tr>
                ) : (
                  filteredPlugins.map((p, idx) => {
                    const Icon = p.icon || Puzzle;
                    return (
                      <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '14px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{ padding: '8px', borderRadius: '8px', background: 'var(--badge-bg)', color: 'var(--badge-text)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                              <Icon size={18} />
                            </div>
                            <div style={{ minWidth: 0, overflow: 'hidden' }}>
                              <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.85rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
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
                            <button className="btn-icon" onClick={() => handleToggle(p.id)} title="Settings"><Settings size={15} /></button>
                            <button className="btn-icon" title="More Options"><MoreHorizontal size={15} /></button>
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
      <div style={{ width: '320px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div className="glass-card" style={{ padding: '20px', flex: 1 }}>
          <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '14px' }}>Quick Actions</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {[
              { title: 'Browse Marketplace', sub: 'Explore all plugins', icon: Puzzle, action: () => setIsMarketplaceOpen(prev => !prev) },
              { title: 'Upload Plugin', sub: 'Install custom plugin', icon: Upload, action: () => {} },
              { title: 'Plugin Settings', sub: 'Configure plugins', icon: Settings, action: () => {} },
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
                  cursor: 'pointer'
                }}>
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
        </div>
      </div>
    </div>
  );
}
