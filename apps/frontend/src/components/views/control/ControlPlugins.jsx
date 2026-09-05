import React, { useState, useEffect, useRef } from 'react';
import { Puzzle, Search, Filter, Plus, MoreHorizontal, ArrowRight, Settings, Upload, Globe, Code, FileText, MessageSquare as Slack, HardDrive, Store, ChevronDown } from 'lucide-react';
import { fetchPlugins, togglePlugin } from '../../../services/api';

export default function ControlPlugins() {
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isMarketplaceOpen, setIsMarketplaceOpen] = useState(false);
  const marketplaceRef = useRef(null);

  const [pluginList, setPluginList] = useState([]);

  useEffect(() => {
    async function loadData() {
      const res = await fetchPlugins();
      if (res && res.plugins) {
        setPluginList(res.plugins.map(p => ({
          ...p,
          desc: p.desc || p.description || 'Extension module',
          cat: p.category || 'General',
          icon: p.name?.includes('Web') ? Globe : p.name?.includes('Code') ? Code : p.name?.includes('PDF') ? FileText : Puzzle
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

  const stats = [
    { label: 'Installed Plugins', val: `${pluginList.length}`, sub: 'Active' },
    { label: 'Enabled Plugins', val: `${pluginList.filter(p => p.status === 'Enabled').length}`, sub: 'Ready' },
    { label: 'Plugin Registry', val: 'Operational', sub: 'Extensible' },
    { label: 'Success Rate', val: '100%', sub: 'System optimal' },
    { label: 'Avg Execution', val: '< 50ms', sub: 'Native' },
  ];

  const plugins = [
    { name: 'Web Search', desc: 'Search the web for real-time information.', cat: 'Search', status: 'Enabled', version: 'v2.3.1', lastUsed: '2m ago', icon: Globe },
    { name: 'Code Interpreter', desc: 'Run code in multiple programming languages.', cat: 'Dev Tools', status: 'Enabled', version: 'v1.8.0', lastUsed: '15m ago', icon: Code },
    { name: 'PDF Reader', desc: 'Extract and analyze PDF documents.', cat: 'Documents', status: 'Enabled', version: 'v1.4.2', lastUsed: '1h ago', icon: FileText },
    { name: 'Slack', desc: 'Send messages and notifications to Slack.', cat: 'Communication', status: 'Enabled', version: 'v2.1.0', lastUsed: '3h ago', icon: Slack },
    { name: 'Google Drive', desc: 'Access and manage Google Drive files.', cat: 'Storage', status: 'Enabled', version: 'v1.2.3', lastUsed: '5h ago', icon: HardDrive },
    { name: 'Notion', desc: 'Create and update Notion pages.', cat: 'Productivity', status: 'Disabled', version: 'v1.6.1', lastUsed: '-', icon: Puzzle },
    { name: 'Email Sender', desc: 'Send emails via SMTP or API.', cat: 'Communication', status: 'Disabled', version: 'v1.1.0', lastUsed: '-', icon: Puzzle },
    { name: 'Database (PostgreSQL)', desc: 'Connect and query PostgreSQL databases.', cat: 'Database', status: 'Update Available', version: 'v2.0.0 (v1.7.3)', lastUsed: '1d ago', icon: Puzzle },
  ];

  const filteredPlugins = plugins.filter(p => {
    if (activeTab === 'enabled' && p.status !== 'Enabled') return false;
    if (activeTab === 'disabled' && p.status !== 'Disabled') return false;
    if (activeTab === 'updates' && p.status !== 'Update Available') return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = p.name.toLowerCase().includes(q);
      const matchDesc = p.desc.toLowerCase().includes(q);
      const matchCat = p.cat.toLowerCase().includes(q);
      if (!matchName && !matchDesc && !matchCat) return false;
    }
    return true;
  });

  const marketplace = [
    { name: 'Trello', cat: 'Productivity', rating: '4.6 • 12K installs' },
    { name: 'GitHub', cat: 'Dev Tools', rating: '4.8 • 25K installs' },
    { name: 'Zapier', cat: 'Automation', rating: '4.7 • 18K installs' },
    { name: 'Twitter / X', cat: 'Social Media', rating: '4.3 • 9K installs' },
  ];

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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Plugins</h2>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', position: 'relative' }}>
          {/* Plugin Marketplace Dropdown Button */}
          <div ref={marketplaceRef} style={{ position: 'relative' }}>
            <button 
              className={`btn ${isMarketplaceOpen ? 'btn-primary' : ''}`}
              onClick={() => setIsMarketplaceOpen(!isMarketplaceOpen)}
              style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem' }}
            >
              <Store size={16} />
              Plugin Marketplace
              <ChevronDown size={14} style={{ transform: isMarketplaceOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease' }} />
            </button>

            {/* Dropdown Menu */}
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
      </div>

      {/* 5 Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '14px' }}>
        {stats.map((s, idx) => (
          <div key={idx} className="glass-card" style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{s.label}</span>
            <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>{s.val}</div>
            <span style={{ fontSize: '0.7rem', color: 'var(--accent-primary)' }}>• {s.sub}</span>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '24px' }}>
        {/* Main Table Column */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Sub-tabs & Search */}
          <div className="glass-card" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '16px' }}>
              {['all', 'enabled', 'disabled', 'updates'].map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: activeTab === tab ? 'var(--text-primary)' : 'var(--text-muted)',
                    fontWeight: activeTab === tab ? 600 : 400,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    paddingBottom: '2px',
                    borderBottom: activeTab === tab ? '2px solid var(--accent-primary)' : '2px solid transparent'
                  }}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '220px' }}>
              <Search size={16} color="var(--text-muted)" />
              <input
                type="text"
                placeholder="Search installed plugins..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: '0.85rem', width: '100%' }}
              />
            </div>
          </div>

          {/* Plugins Table */}
          <div className="glass-card" style={{ overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Plugin</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Category</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Status</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Version</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Last Used</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPlugins.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>
                      No plugins found matching the selected filter.
                    </td>
                  </tr>
                ) : (
                  filteredPlugins.map((p, idx) => {
                    const Icon = p.icon;
                    return (
                      <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '14px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{ padding: '8px', borderRadius: '8px', background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>
                              <Icon size={18} />
                            </div>
                            <div>
                              <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{p.name}</div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.desc}</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: '14px 16px' }}>
                          <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-secondary)' }}>{p.cat}</span>
                        </td>
                        <td style={{ padding: '14px 16px' }}>
                          {getStatusBadge(p.status)}
                        </td>
                        <td style={{ padding: '14px 16px', color: 'var(--text-secondary)' }}>{p.version}</td>
                        <td style={{ padding: '14px 16px', color: 'var(--text-muted)' }}>{p.lastUsed}</td>
                        <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                          <button className="btn-icon"><Settings size={15} /></button>
                          <button className="btn-icon"><MoreHorizontal size={15} /></button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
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
    </div>
  );
}
