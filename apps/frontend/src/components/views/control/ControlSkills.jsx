import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, 
  Search, 
  Plus, 
  Settings, 
  Trash2, 
  MoreHorizontal,
  ArrowRight, 
  Globe, 
  Code, 
  FileText, 
  Database, 
  Terminal, 
  Store, 
  ChevronDown,
  X,
  Check,
  Zap,
  Brain,
  Wrench,
  Sliders
} from 'lucide-react';

const ICON_MAP = {
  Globe,
  Code,
  FileText,
  Database,
  Terminal,
  Sparkles,
  Zap,
  Brain,
  Wrench
};

const INITIAL_SKILLS = [
  { id: 'skill-1', name: 'Python Code Executor', desc: 'Executes Python 3 code snippets in an isolated, secure sandbox.', cat: 'Dev Tools', status: 'Enabled', execution: '30s sandbox', lastUsed: '2m ago', icon: Code, instructions: 'Run code in python3 sandbox and return stdout/stderr.' },
  { id: 'skill-2', name: 'Web Scraper & Content Parser', desc: 'Extracts clean structured text and metadata from target public URLs.', cat: 'Search', status: 'Enabled', execution: '15s HTTP client', lastUsed: '15m ago', icon: Globe, instructions: 'Fetch web pages using clean HTTP client, strip script tags and return markdown.' },
  { id: 'skill-3', name: 'PDF Document Reader', desc: 'Parses PDF documents, extracts text contents, and generates structured summaries.', cat: 'Documents', status: 'Enabled', execution: 'Native parser', lastUsed: '1h ago', icon: FileText, instructions: 'Extract text layout from PDF stream, summarize key bullet points.' },
  { id: 'skill-4', name: 'SQL Query Assistant', desc: 'Generates optimized SQL queries and provides execution plan analysis.', cat: 'Database', status: 'Enabled', execution: 'PostgreSQL driver', lastUsed: '3h ago', icon: Database, instructions: 'Target PostgreSQL dialect by default. Optimize joins and indexes.' },
  { id: 'skill-5', name: 'GitHub Workflow Dispatcher', desc: 'Triggers CI/CD GitHub action workflows and monitors repository status.', cat: 'Dev Tools', status: 'Enabled', execution: 'GitHub API', lastUsed: '5h ago', icon: Terminal, instructions: 'Interface with GitHub REST API to dispatch repo workflow runs.' },
  { id: 'skill-6', name: 'Custom Email Formatter', desc: 'Transforms text notifications into responsive, styled HTML email templates.', cat: 'Productivity', status: 'Enabled', execution: 'Template Engine', lastUsed: '1d ago', icon: Sparkles, instructions: 'Apply RETEH purple brand palette with inline CSS for responsive email clients.' },
  { id: 'skill-7', name: 'Data Cleaner & Normalizer', desc: 'Cleans, validates, and normalizes messy JSON and CSV data structures.', cat: 'Database', status: 'Enabled', execution: 'Pandas runtime', lastUsed: '2d ago', icon: Brain, instructions: 'Clean null values, format dates, and normalize tabular data structures.' }
];

export default function ControlSkills({ setHeaderActions }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isPresetsOpen, setIsPresetsOpen] = useState(false);
  const presetsRef = useRef(null);

  const [skillList, setSkillList] = useState(INITIAL_SKILLS);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    cat: 'Dev Tools',
    desc: '',
    instructions: '',
    iconName: 'Code',
    execution: '30s sandbox'
  });

  // Settings modal state
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [configuredSkill, setConfiguredSkill] = useState(null);
  const [settingsTimeout, setSettingsTimeout] = useState(30);

  // Toast notification
  const [toastMsg, setToastMsg] = useState(null);
  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (presetsRef.current && !presetsRef.current.contains(e.target)) {
        setIsPresetsOpen(false);
      }
    };
    if (isPresetsOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isPresetsOpen]);

  const presets = [
    { name: 'Deep Research Agent', cat: 'Search', rating: '4.9 • 15K installs' },
    { name: 'Automated Code Reviewer', cat: 'Dev Tools', rating: '4.8 • 22K installs' },
    { name: 'API Schema Generator', cat: 'Dev Tools', rating: '4.7 • 14K installs' },
    { name: 'LaTeX Math Renderer', cat: 'Productivity', rating: '4.5 • 8K installs' },
  ];

  const handleOpenAddModal = () => {
    setFormData({
      name: '',
      cat: 'Dev Tools',
      desc: '',
      instructions: '',
      iconName: 'Code',
      execution: '30s sandbox'
    });
    setIsModalOpen(true);
  };

  // Sync header action buttons to parent top header bar
  useEffect(() => {
    if (setHeaderActions) {
      setHeaderActions(
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', position: 'relative' }}>
          <div ref={presetsRef} style={{ position: 'relative' }}>
            <button 
              className={`btn ${isPresetsOpen ? 'btn-primary' : ''}`}
              onClick={() => setIsPresetsOpen(prev => !prev)}
              style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem' }}
            >
              <Store size={16} />
              Skill Presets
              <ChevronDown size={14} style={{ transform: isPresetsOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease' }} />
            </button>

            {isPresetsOpen && (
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
                  <h4 style={{ fontSize: '0.9rem', fontWeight: 600 }}>Skill Presets</h4>
                  <span style={{ fontSize: '0.75rem', color: 'var(--accent-primary)', cursor: 'pointer', fontWeight: 500 }}>View All</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '280px', overflowY: 'auto' }}>
                  {presets.map((p, idx) => (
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
                        <div style={{ fontWeight: 600, fontSize: '0.8rem' }}>{p.name}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{p.cat} • {p.rating}</div>
                      </div>
                      <button className="btn btn-primary" style={{ padding: '4px 10px', fontSize: '0.75rem' }}>Install</button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button onClick={handleOpenAddModal} className="btn btn-primary">
            <Plus size={16} /> Install Skill
          </button>
        </div>
      );
    }
  }, [setHeaderActions, isPresetsOpen]);

  const handleDelete = (id) => {
    const target = skillList.find(s => s.id === id);
    if (window.confirm(`Are you sure you want to delete skill "${target?.name || ''}"?`)) {
      setSkillList(prev => prev.filter(s => s.id !== id));
      showToast(`Skill "${target?.name || ''}" was deleted.`);
    }
  };

  const handleSaveModal = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    const IconComp = ICON_MAP[formData.iconName] || Code;

    const newSkill = {
      id: `skill-${Date.now()}`,
      name: formData.name,
      desc: formData.desc || 'Agent skill capability',
      cat: formData.cat,
      status: 'Enabled',
      execution: formData.execution || '30s sandbox',
      lastUsed: 'Just now',
      icon: IconComp,
      instructions: formData.instructions || 'Execute skill task cleanly.'
    };
    setSkillList(prev => [newSkill, ...prev]);
    showToast(`Skill "${formData.name}" added successfully.`);
    setIsModalOpen(false);
  };

  const handleOpenSettings = (skill) => {
    setConfiguredSkill(skill);
    setSettingsTimeout(30);
    setIsSettingsModalOpen(true);
  };

  const filteredSkills = skillList.filter(s => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = s.name.toLowerCase().includes(q);
      const matchDesc = s.desc.toLowerCase().includes(q);
      const matchCat = s.cat.toLowerCase().includes(q);
      if (!matchName && !matchDesc && !matchCat) return false;
    }
    return true;
  });

  const getStatusBadge = () => {
    return <span className="badge" style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>• Enabled</span>;
  };

  return (
    <div style={{ display: 'flex', gap: '24px' }}>
      {/* Toast Notification */}
      {toastMsg && (
        <div style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          zIndex: 100,
          background: 'var(--accent-gradient)',
          color: '#ffffff',
          padding: '12px 20px',
          borderRadius: 'var(--radius-md)',
          boxShadow: 'var(--shadow-glow)',
          fontSize: '0.875rem',
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <Check size={18} />
          {toastMsg}
        </div>
      )}

      {/* Main Table Column */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Search Bar */}
        <div className="glass-card" style={{ padding: '10px 16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Search size={16} color="var(--text-muted)" />
          <input
            type="text"
            placeholder="Search installed skills..."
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

        {/* Skills Table Box (Fully identical to Plugins box) */}
        <div className="glass-card" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div style={{ maxHeight: '480px', overflowY: 'auto', overflowX: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem', tableLayout: 'fixed' }}>
              <thead>
                <tr style={{ position: 'sticky', top: 0, zIndex: 2, background: 'var(--bg-card)', borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                  <th style={{ width: '45%', padding: '12px 16px', fontWeight: 500, background: 'var(--bg-card)' }}>Skill</th>
                  <th style={{ width: '15%', padding: '12px 16px', fontWeight: 500, background: 'var(--bg-card)' }}>Category</th>
                  <th style={{ width: '25%', padding: '12px 16px', fontWeight: 500, background: 'var(--bg-card)' }}>Execution</th>
                  <th style={{ width: '15%', padding: '12px 16px', fontWeight: 500, textAlign: 'right', background: 'var(--bg-card)' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSkills.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>
                      No skills found matching your search.
                    </td>
                  </tr>
                ) : (
                  filteredSkills.map((s, idx) => {
                    const Icon = s.icon;
                    return (
                      <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '14px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{ padding: '8px', borderRadius: '8px', background: 'var(--badge-bg)', color: 'var(--badge-text)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                              <Icon size={18} />
                            </div>
                            <div style={{ minWidth: 0, overflow: 'hidden' }}>
                              <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.85rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.name}</div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: '1.35', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{s.desc}</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: '14px 16px' }}>
                          <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{s.cat}</span>
                        </td>
                        <td style={{ padding: '14px 16px', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.execution}</td>
                        <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                            <button onClick={() => handleOpenSettings(s)} className="btn-icon" title="Settings"><Settings size={15} /></button>
                            <button onClick={() => handleDelete(s.id)} className="btn-icon" title="Delete Skill"><Trash2 size={15} color="var(--accent-rose)" /></button>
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
              { title: 'Browse Presets', sub: 'Explore all skill presets', icon: Sparkles, action: () => setIsPresetsOpen(prev => !prev) },
              { title: 'Upload Skill', sub: 'Install custom skill', icon: Plus, action: () => handleOpenAddModal() },
              { title: 'Skill Settings', sub: 'Configure skills', icon: Settings, action: () => {} },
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

      {/* Add Skill Modal */}
      {isModalOpen && (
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
            maxWidth: '500px',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            boxShadow: 'var(--shadow-glow)',
            border: '1px solid var(--border-glow)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '12px', borderBottom: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Sparkles size={20} color="var(--accent-primary)" />
                <h3 style={{ fontSize: '1.1rem', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
                  Install New Skill
                </h3>
              </div>
              <button onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveModal} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px', fontWeight: 500 }}>
                  Skill Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Code Interpreter"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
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
                    Category
                  </label>
                  <select
                    value={formData.cat}
                    onChange={(e) => setFormData({ ...formData, cat: e.target.value })}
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
                    <option value="Dev Tools" style={{ background: '#111' }}>Dev Tools</option>
                    <option value="Search" style={{ background: '#111' }}>Search</option>
                    <option value="Documents" style={{ background: '#111' }}>Documents</option>
                    <option value="Database" style={{ background: '#111' }}>Database</option>
                    <option value="Productivity" style={{ background: '#111' }}>Productivity</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px', fontWeight: 500 }}>
                    Icon
                  </label>
                  <select
                    value={formData.iconName}
                    onChange={(e) => setFormData({ ...formData, iconName: e.target.value })}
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
                    {Object.keys(ICON_MAP).map(iconKey => (
                      <option key={iconKey} value={iconKey} style={{ background: '#111' }}>
                        {iconKey}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px', fontWeight: 500 }}>
                  Description
                </label>
                <input
                  type="text"
                  placeholder="Short description..."
                  value={formData.desc}
                  onChange={(e) => setFormData({ ...formData, desc: e.target.value })}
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

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px', fontWeight: 500 }}>
                  Instructions / System Prompt
                </label>
                <textarea
                  rows={3}
                  placeholder="Instructions for AI execution..."
                  value={formData.instructions}
                  onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
                  style={{
                    width: '100%',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '8px 12px',
                    color: 'var(--text-primary)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.8rem',
                    outline: 'none'
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Install Skill
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {isSettingsModalOpen && configuredSkill && (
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
            maxWidth: '440px',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '12px', borderBottom: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Sliders size={18} color="var(--accent-primary)" />
                <h4 style={{ fontSize: '0.95rem', fontWeight: 600, margin: 0 }}>
                  Settings: {configuredSkill.name}
                </h4>
              </div>
              <button onClick={() => setIsSettingsModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Execution Timeout (seconds)
                </label>
                <input
                  type="number"
                  value={settingsTimeout}
                  onChange={(e) => setSettingsTimeout(e.target.value)}
                  style={{
                    width: '100%',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '8px 12px',
                    color: 'var(--text-primary)',
                    fontSize: '0.85rem'
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button onClick={() => setIsSettingsModalOpen(false)} className="btn">
                  Cancel
                </button>
                <button onClick={() => { showToast(`Saved settings for ${configuredSkill.name}`); setIsSettingsModalOpen(false); }} className="btn btn-primary">
                  Save Settings
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
