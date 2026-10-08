import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  ArrowUpDown, 
  Settings, 
  MoreHorizontal, 
  Compass, 
  PlusCircle, 
  Webhook, 
  Key, 
  ChevronLeft, 
  ChevronRight,
  Send,
  Radio,
  CheckCircle,
  XCircle,
  AlertCircle,
  ExternalLink,
  GitBranch,
  Star,
  RefreshCw,
  Lock,
  Globe
} from 'lucide-react';
import { 
  fetchIntegrations, 
  toggleIntegration, 
  sendBroadcastAlert,
  fetchGithubStatus,
  connectGithub,
  disconnectGithub,
  fetchGithubRepos
} from '../../../services/api';

// Brand SVG Logos
const DriveIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <path d="M7.71 3.5L1.42 14.39L4.57 19.85L10.86 8.96L7.71 3.5Z" fill="#0066DA"/>
    <path d="M16.29 3.5H7.71L10.86 8.96H19.44L16.29 3.5Z" fill="#00AC47"/>
    <path d="M19.44 8.96H10.86L14.01 14.42L22.58 14.39L19.44 8.96Z" fill="#EA4335"/>
    <path d="M14.01 14.42L10.86 8.96L4.57 19.85H17.15L14.01 14.42Z" fill="#2684FC"/>
    <path d="M16.29 3.5L22.58 14.39L19.44 19.85L13.15 8.96L16.29 3.5Z" fill="#FFBA00"/>
  </svg>
);

const SlackIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <path d="M6 15A2.5 2.5 0 1 0 3.5 12.5H6V15Z" fill="#E01E5A"/>
    <path d="M7.5 15A2.5 2.5 0 1 0 10 17.5V15H7.5Z" fill="#E01E5A"/>
    <path d="M9 6A2.5 2.5 0 1 0 11.5 8.5V6H9Z" fill="#36C5F0"/>
    <path d="M9 7.5A2.5 2.5 0 1 0 6.5 5H9V7.5Z" fill="#36C5F0"/>
    <path d="M18 9A2.5 2.5 0 1 0 20.5 11.5H18V9Z" fill="#2EB67D"/>
    <path d="M16.5 9A2.5 2.5 0 1 0 14 6.5V9H16.5Z" fill="#2EB67D"/>
    <path d="M15 18A2.5 2.5 0 1 0 12.5 15.5V18H15Z" fill="#ECB22E"/>
    <path d="M15 16.5A2.5 2.5 0 1 0 17.5 19H15V16.5Z" fill="#ECB22E"/>
  </svg>
);

const GithubIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" color="var(--text-primary)">
    <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"/>
  </svg>
);

const NotionIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <rect width="24" height="24" rx="4" fill="var(--text-primary)" />
    <path d="M6 5.5L16.2 5.5L18 7.3V18.5L7.8 18.5L6 16.7V5.5Z" fill="var(--bg-dark)" stroke="var(--bg-dark)" strokeWidth="0.5"/>
    <path d="M8.5 7.5L15 7.5V9L11.5 14H15V16.5H8.5V15L12 10H8.5V7.5Z" fill="var(--text-primary)"/>
  </svg>
);

const GCalIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <rect x="3" y="4" width="18" height="17" rx="3" fill="#ffffff" />
    <path d="M3 8H21V18C21 19.6569 19.6569 21 18 21H6C4.34315 21 3 19.6569 3 18V8Z" fill="#4285F4"/>
    <path d="M16.5 3V6M7.5 3V6" stroke="#4285F4" strokeWidth="2" strokeLinecap="round"/>
    <text x="12" y="17" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="700" fontFamily="sans-serif">31</text>
  </svg>
);

const ZapierIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <path d="M12 2L14.5 9.5H22L16 14L18.5 21.5L12 17L5.5 21.5L8 14L2 9.5H9.5L12 2Z" fill="#FF4F00"/>
  </svg>
);

const OpenAIIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" color="var(--text-primary)">
    <path d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0813 4.7792-2.7582a.795.795 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.5045 4.5045 0 0 1-4.4954 4.4953zM3.6 18.3721a4.4707 4.4707 0 0 1-.5355-3.0137l.142.0859 4.7839 2.7582a.795.795 0 0 0 .7854 0l5.833-3.368-2.02-1.1686a.071.071 0 0 1-.038-.052v-5.5826l.0001-.0618a4.5045 4.5045 0 0 1 4.2982 4.2982l-.0001 5.5826a4.5045 4.5045 0 0 1-4.4954 4.4953z"/>
  </svg>
);

const PostgresIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <rect width="24" height="24" rx="4" fill="#336791"/>
    <path d="M12 4C7.58 4 4 7.58 4 12C4 16.42 7.58 20 12 20C16.42 20 20 16.42 20 12C20 7.58 16.42 4 12 4ZM12 18C8.69 18 6 15.31 6 12C6 8.69 8.69 6 12 6C15.31 6 18 8.69 18 12C18 15.31 15.31 18 12 18Z" fill="#ffffff" opacity="0.9"/>
  </svg>
);

const FigmaIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <path d="M8 24C5.79086 24 4 22.2091 4 20C4 17.7909 5.79086 16 8 16H12V20C12 22.2091 10.2091 24 8 24Z" fill="#0ACF83"/>
    <path d="M4 12C4 9.79086 5.79086 8 8 8H12V16H8C5.79086 16 4 14.2091 4 12Z" fill="#A259FF"/>
    <path d="M4 4C4 1.79086 5.79086 0 8 0H12V8H8C5.79086 8 4 6.20914 4 4Z" fill="#F24E1E"/>
    <path d="M12 0H16C18.2091 0 20 1.79086 20 4C20 6.20914 18.2091 8 16 8H12V0Z" fill="#FF7262"/>
    <path d="M20 12C20 14.2091 18.2091 16 16 16C13.7909 16 12 14.2091 12 12C12 9.79086 13.7909 8 16 8C18.2091 8 20 9.79086 20 12Z" fill="#1ABCFE"/>
  </svg>
);

const TelegramIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="12" r="12" fill="#24A1DE"/>
    <path d="M5.4 11.9l11.7-4.8c.5-.2 1 .1.9.7l-2 9.4c-.1.6-.7.8-1.2.5l-3.3-2.4-1.6 1.5c-.2.2-.4.3-.7.3l.2-3.4 6.2-5.6c.3-.2-.1-.4-.4-.2l-7.7 4.9-3.3-1c-.7-.2-.7-.7.1-1z" fill="#ffffff"/>
  </svg>
);

const DiscordIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <rect width="24" height="24" rx="5" fill="#5865F2"/>
    <path d="M17.5 7.5A13.4 13.4 0 0 0 14.2 6.5a.1.1 0 0 0-.1.1c-.2.4-.4.8-.5 1.1a12.4 12.4 0 0 0-3.6 0 .1.1 0 0 0-.5-1.1.1.1 0 0 0-.1-.1A13.4 13.4 0 0 0 6.5 7.5a.1.1 0 0 0 0 .1c-2.1 3.2-2.7 6.3-2.4 9.4 0 .1.1.1.2.2a13.5 13.5 0 0 0 4.1 2.1.1.1 0 0 0 .2 0c.3-.4.6-.9.8-1.4 0-.1 0-.1-.1-.2a8.9 8.9 0 0 1-1.3-.6.1.1 0 0 1 0-.2c.1-.1.2-.1.3-.2a9.6 9.6 0 0 0 8.4 0c.1.1.2.1.3.2a.1.1 0 0 1 0 .2c-.4.2-.9.4-1.3.6 0 .1-.1.1-.1.2.3.5.5 1 .8 1.4 0 .1.1.1.2 0a13.5 13.5 0 0 0 4.1-2.1.1.1 0 0 0 .2-.2c.4-3.5-.6-6.6-2.4-9.4a.1.1 0 0 0 0-.1zM9.5 14.5c-.8 0-1.5-.7-1.5-1.6s.7-1.6 1.5-1.6 1.5.7 1.5 1.6-.7 1.6-1.5 1.6zm5 0c-.8 0-1.5-.7-1.5-1.6s.7-1.6 1.5-1.6 1.5.7 1.5 1.6-.7 1.6-1.5 1.6z" fill="#ffffff"/>
  </svg>
);

const XIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" color="var(--text-primary)">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
  </svg>
);

export default function ControlIntegrations() {
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isBroadcastModalOpen, setIsBroadcastModalOpen] = useState(false);
  const [broadcastMsg, setBroadcastMsg] = useState('🚀 RETEH System Test: Omni-Channel Gateway is operational.');
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [broadcastResult, setBroadcastResult] = useState(null);

  // GitHub Integration State
  const [githubStatus, setGithubStatus] = useState(null);
  const [isGithubModalOpen, setIsGithubModalOpen] = useState(false);
  const [githubTokenInput, setGithubTokenInput] = useState('');
  const [isConnectingGithub, setIsConnectingGithub] = useState(false);
  const [githubError, setGithubError] = useState(null);
  const [githubRepos, setGithubRepos] = useState([]);
  const [isLoadingRepos, setIsLoadingRepos] = useState(false);

  useEffect(() => {
    loadGithubStatus();
  }, []);

  const loadGithubStatus = async () => {
    try {
      const res = await fetchGithubStatus();
      setGithubStatus(res);
      if (res && res.connected) {
        loadGithubRepos();
      }
    } catch (err) {
      console.warn('Failed to load GitHub status:', err);
    }
  };

  const loadGithubRepos = async () => {
    setIsLoadingRepos(true);
    try {
      const repos = await fetchGithubRepos(20);
      setGithubRepos(repos || []);
    } catch (err) {
      console.warn('Failed to load GitHub repos:', err);
    } finally {
      setIsLoadingRepos(false);
    }
  };

  const handleConnectGithub = async (useCli = false) => {
    setIsConnectingGithub(true);
    setGithubError(null);
    try {
      const res = await connectGithub(githubTokenInput || null, useCli);
      if (res && res.status === 'connected') {
        await loadGithubStatus();
        setGithubTokenInput('');
      }
    } catch (err) {
      setGithubError(err.message || 'Failed to connect to GitHub');
    } finally {
      setIsConnectingGithub(false);
    }
  };

  const handleDisconnectGithub = async () => {
    setIsConnectingGithub(true);
    try {
      await disconnectGithub();
      setGithubStatus({ connected: false, user: null, cli_available: githubStatus?.cli_available });
      setGithubRepos([]);
    } catch (err) {
      console.warn('Failed to disconnect GitHub:', err);
    } finally {
      setIsConnectingGithub(false);
    }
  };

  const stats = [
    { label: 'Connected Integrations', val: '12', sub: 'Omni-channel active' },
    { label: 'Active Connections', val: '28', sub: 'All channels operational' },
    { label: 'Data Syncs (24h)', val: '1.2K', sub: '+15% vs yesterday' },
    { label: 'Success Rate', val: '99.6%', sub: '+0.8% vs yesterday' },
    { label: 'Avg Response Time', val: '210ms', sub: '-10% vs yesterday' },
  ];

  const isGithubConnected = Boolean(githubStatus?.connected);

  const integrations = [
    { id: 'tg', name: 'Telegram Bot Gateway', desc: 'Real-time inbound command listener & broadcasts.', cat: 'Messaging Channel', status: 'Connected', lastSynced: 'Polling Active', usage: '64', sparkColor: 'var(--accent-primary)', icon: TelegramIcon },
    { id: 'dc', name: 'Discord Webhook Alert', desc: 'Broadcast operational notifications & alert webhooks.', cat: 'Messaging Channel', status: 'Connected', lastSynced: 'Webhook Ready', usage: '48', sparkColor: 'var(--accent-indigo)', icon: DiscordIcon },
    { id: 1, name: 'Google Drive', desc: 'Store and access files seamlessly.', cat: 'Storage', status: 'Connected', lastSynced: '2m ago', usage: '342', sparkColor: 'var(--accent-emerald)', icon: DriveIcon },
    { id: 2, name: 'Slack', desc: 'Communicate and get updates.', cat: 'Communication', status: 'Connected', lastSynced: '5m ago', usage: '198', sparkColor: 'var(--accent-indigo)', icon: SlackIcon },
    { 
      id: 3, 
      name: 'GitHub', 
      desc: isGithubConnected ? `Connected as @${githubStatus?.user?.login} (${githubStatus?.user?.name || ''})` : 'Sync repositories, issues, and code.', 
      cat: 'Developer Tools', 
      status: isGithubConnected ? 'Connected' : 'Disconnected', 
      lastSynced: isGithubConnected ? 'Active' : '—', 
      usage: isGithubConnected ? `${githubStatus?.user?.public_repos || 0}` : '0', 
      sparkColor: 'var(--accent-emerald)', 
      icon: GithubIcon 
    },
    { id: 4, name: 'Notion', desc: 'Sync notes and documentation.', cat: 'Productivity', status: 'Connected', lastSynced: '18m ago', usage: '112', sparkColor: 'var(--accent-purple)', icon: NotionIcon },
    { id: 5, name: 'Google Calendar', desc: 'Manage events and schedules.', cat: 'Productivity', status: 'Connected', lastSynced: '20m ago', usage: '89', sparkColor: 'var(--accent-purple)', icon: GCalIcon },
    { id: 6, name: 'Zapier', desc: 'Automate workflows and tasks.', cat: 'Automation', status: 'Connected', lastSynced: '25m ago', usage: '143', sparkColor: 'var(--accent-indigo)', icon: ZapierIcon },
    { id: 7, name: 'OpenAI API', desc: 'Access OpenAI models and APIs.', cat: 'AI Services', status: 'Connected', lastSynced: '1h ago', usage: '512', sparkColor: 'var(--accent-emerald)', icon: OpenAIIcon },
    { id: 8, name: 'PostgreSQL', desc: 'Connect to PostgreSQL databases.', cat: 'Database', status: 'Connected', lastSynced: '2h ago', usage: '78', sparkColor: 'var(--accent-primary)', icon: PostgresIcon },
    { id: 9, name: 'Figma', desc: 'Access design files and assets.', cat: 'Design', status: 'Disconnected', lastSynced: '—', usage: '0', sparkColor: 'var(--text-muted)', icon: FigmaIcon },
    { id: 10, name: 'Twitter / X', desc: 'Monitor mentions and trends.', cat: 'Social Media', status: 'Disconnected', lastSynced: '—', usage: '0', sparkColor: 'var(--text-muted)', icon: XIcon },
  ];

  const handleBroadcast = async () => {
    if (!broadcastMsg.trim()) return;
    setIsBroadcasting(true);
    setBroadcastResult(null);
    try {
      const res = await sendBroadcastAlert(broadcastMsg);
      setBroadcastResult(res);
    } catch (err) {
      setBroadcastResult({ status: 'error', error: err.message });
    } finally {
      setIsBroadcasting(false);
    }
  };

  const filteredIntegrations = integrations.filter(item => {
    const matchesTab = 
      activeTab === 'all' ? true : 
      activeTab === 'connected' ? item.status === 'Connected' : 
      item.status === 'Disconnected';

    const matchesSearch = 
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      item.cat.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.desc.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesTab && matchesSearch;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Connected':
        return <span className="badge" style={{ background: 'var(--badge-bg)', color: 'var(--badge-text)' }}>• Connected</span>;
      case 'Disconnected':
      default:
        return <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.04)', color: 'var(--text-muted)' }}>• Disconnected</span>;
    }
  };

  const recentActivity = [
    { id: 'act-tg', title: 'Telegram Gateway', sub: 'Inbound poll heartbeat normal', icon: TelegramIcon },
    { id: 'act-dc', title: 'Discord Webhook', sub: 'Ready for omni-channel dispatch', icon: DiscordIcon },
    { id: 1, title: 'Google Drive', sub: 'File "Project_Proposal.pdf" uploaded', icon: DriveIcon },
    { id: 2, title: 'Slack', sub: 'New message from #general', icon: SlackIcon },
    { id: 3, title: 'GitHub', sub: 'Pushed 3 commits to main', icon: GithubIcon },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Subheader */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Integrations & Channels</h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Manage third-party tools and Omni-Channel gateways</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button 
            className="btn" 
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '8px', 
              background: 'rgba(124, 58, 237, 0.12)', 
              borderColor: 'var(--accent-purple)', 
              color: 'var(--accent-purple)',
              fontWeight: 600
            }}
            onClick={() => {
              setBroadcastResult(null);
              setIsBroadcastModalOpen(true);
            }}
          >
            <Radio size={16} /> Broadcast Alert
          </button>
          <button className="btn btn-primary"><Plus size={16} /> Add Integration</button>
        </div>
      </div>

      {/* 5 Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '14px' }}>
        {stats.map((s, idx) => (
          <div key={idx} className="glass-card" style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{s.label}</span>
            <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>{s.val}</div>
            <span style={{ fontSize: '0.7rem', color: 'var(--accent-primary)' }}>• {s.sub}</span>
          </div>
        ))}
      </div>

      {/* Main Content Layout */}
      <div style={{ display: 'flex', gap: '24px' }}>
        {/* Left Column (Filter Bar + Integrations Table) */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Sub-tabs Nav & Filter Controls */}
          <div className="glass-card" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {/* Tabs */}
            <div style={{ display: 'flex', gap: '16px' }}>
              {[
                { id: 'all', label: 'All Integrations (14)' },
                { id: 'connected', label: 'Connected (10)' },
                { id: 'disconnected', label: 'Disconnected (4)' },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: activeTab === tab.id ? 'var(--text-primary)' : 'var(--text-muted)',
                    fontWeight: activeTab === tab.id ? 600 : 400,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    paddingBottom: '2px',
                    borderBottom: activeTab === tab.id ? '2px solid var(--accent-primary)' : '2px solid transparent'
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Filter controls */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '180px' }}>
                <Search size={16} color="var(--text-muted)" />
                <input
                  type="text"
                  placeholder="Search integrations..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: '0.85rem', width: '100%' }}
                />
              </div>

              <button className="btn" style={{ fontSize: '0.8rem', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Filter size={14} /> Filter
              </button>

              <button className="btn" style={{ fontSize: '0.8rem', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <ArrowUpDown size={14} /> Sort
              </button>
            </div>
          </div>

          {/* Integrations Table */}
          <div className="glass-card" style={{ overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Integration</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Category</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Status</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Last Synced</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Usage (24h)</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredIntegrations.map((item) => {
                  const Icon = item.icon;
                  const isConnected = item.status === 'Connected';
                  return (
                    <tr key={item.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      {/* Name & Icon */}
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div style={{ padding: '8px', borderRadius: '8px', background: 'var(--badge-bg)', color: 'var(--badge-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Icon />
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{item.name}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.desc}</div>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td style={{ padding: '14px 16px' }}>
                        <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-secondary)' }}>{item.cat}</span>
                      </td>

                      {/* Status */}
                      <td style={{ padding: '14px 16px' }}>
                        {getStatusBadge(item.status)}
                      </td>

                      {/* Last Synced */}
                      <td style={{ padding: '14px 16px', color: 'var(--text-muted)' }}>
                        {item.lastSynced}
                      </td>

                      {/* Usage + Sparkline */}
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '0.85rem', fontWeight: 600, width: '28px' }}>{item.usage}</span>
                          <svg width="60" height="16" viewBox="0 0 60 16" fill="none">
                            {isConnected ? (
                              <path 
                                d="M0 12 L 12 10 L 24 14 L 36 6 L 48 8 L 60 2" 
                                stroke="var(--accent-primary)" 
                                strokeWidth="2" 
                                fill="none" 
                              />
                            ) : (
                              <path 
                                d="M0 10 L 60 10" 
                                stroke="var(--text-muted)" 
                                strokeWidth="2" 
                                strokeDasharray="3 3"
                                fill="none" 
                              />
                            )}
                          </svg>
                        </div>
                      </td>

                      {/* Actions */}
                      <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                          {item.id === 3 ? (
                            isConnected ? (
                              <button 
                                className="btn" 
                                style={{ padding: '4px 12px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px', borderColor: 'var(--border-color)' }}
                                onClick={() => setIsGithubModalOpen(true)}
                              >
                                <Settings size={13} /> Manage
                              </button>
                            ) : (
                              <button 
                                className="btn btn-primary" 
                                style={{ padding: '4px 12px', fontSize: '0.75rem' }}
                                onClick={() => setIsGithubModalOpen(true)}
                              >
                                Connect
                              </button>
                            )
                          ) : isConnected ? (
                            <button className="btn-icon" title="Settings">
                              <Settings size={15} />
                            </button>
                          ) : (
                            <button className="btn btn-primary" style={{ padding: '4px 12px', fontSize: '0.75rem' }}>
                              Connect
                            </button>
                          )}
                          <button className="btn-icon">
                            <MoreHorizontal size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Table Footer Pagination */}
            <div style={{ 
              padding: '12px 16px', 
              borderTop: '1px solid var(--border-color)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between',
              fontSize: '0.75rem',
              color: 'var(--text-muted)'
            }}>
              <div>Showing 1 to 10 of 14 integrations</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <button className="btn-icon" style={{ padding: '4px' }} disabled>
                  <ChevronLeft size={14} />
                </button>
                <button className="badge badge-purple" style={{ padding: '4px 8px', cursor: 'pointer' }}>
                  1
                </button>
                <button className="btn-icon" style={{ padding: '4px 8px', fontSize: '0.75rem' }}>
                  2
                </button>
                <button className="btn-icon" style={{ padding: '4px' }}>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Sidebar Widgets */}
        <div style={{ width: '320px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Integration Health Widget */}
          <div className="glass-card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Integration Health</h4>
              <button style={{ background: 'none', border: 'none', color: 'var(--accent-primary)', fontSize: '0.75rem', cursor: 'pointer' }}>View All</button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
              {/* Circular Gauge */}
              <div style={{ position: 'relative', width: '90px', height: '90px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="90" height="90" viewBox="0 0 90 90">
                  <circle cx="45" cy="45" r="36" stroke="rgba(255,255,255,0.06)" strokeWidth="8" fill="none" />
                  <circle 
                    cx="45" 
                    cy="45" 
                    r="36" 
                    stroke="var(--accent-emerald)" 
                    strokeWidth="8" 
                    fill="none" 
                    strokeDasharray="226.2" 
                    strokeDashoffset="0" 
                    strokeLinecap="round"
                    transform="rotate(-90 45 45)"
                  />
                </svg>
                <div style={{ position: 'absolute', textAlign: 'center' }}>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>100%</div>
                  <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Healthy</div>
                </div>
              </div>

              {/* Health Legend */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.75rem', flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent-emerald)' }} />
                    <span style={{ color: 'var(--text-secondary)' }}>Healthy</span>
                  </div>
                  <span style={{ fontWeight: 600 }}>10</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#f59e0b' }} />
                    <span style={{ color: 'var(--text-secondary)' }}>Warning</span>
                  </div>
                  <span style={{ fontWeight: 600 }}>0</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#ef4444' }} />
                    <span style={{ color: 'var(--text-secondary)' }}>Error</span>
                  </div>
                  <span style={{ fontWeight: 600 }}>0</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--text-muted)' }} />
                    <span style={{ color: 'var(--text-secondary)' }}>Disconnected</span>
                  </div>
                  <span style={{ fontWeight: 600 }}>4</span>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Activity Widget */}
          <div className="glass-card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Recent Activity</h4>
              <button style={{ background: 'none', border: 'none', color: 'var(--accent-primary)', fontSize: '0.75rem', cursor: 'pointer' }}>View All</button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {recentActivity.map(act => {
                const Icon = act.icon;
                return (
                  <div key={act.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ padding: '6px', borderRadius: '6px', background: 'var(--badge-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Icon />
                      </div>
                      <div>
                        <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>{act.title}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{act.sub}</div>
                      </div>
                    </div>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--accent-emerald)', display: 'inline-block' }} />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick Actions Grid */}
          <div className="glass-card" style={{ padding: '20px' }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '14px' }}>Quick Actions</h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
              {[
                { title: 'Browse Integrations', sub: 'Explore all available', icon: Compass },
                { title: 'Add Custom Integration', sub: 'Connect any service', icon: PlusCircle },
                { title: 'Manage Webhooks', sub: 'Configure webhooks', icon: Webhook },
                { title: 'View API Keys', sub: 'Manage API keys', icon: Key },
              ].map((qa, idx) => {
                const Icon = qa.icon;
                return (
                  <div key={idx} style={{
                    padding: '12px',
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid var(--border-color)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px'
                  }}>
                    <Icon size={16} color="var(--accent-indigo)" />
                    <div style={{ fontWeight: 600, fontSize: '0.8rem' }}>{qa.title}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{qa.sub}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Broadcast Alert Modal */}
      {isBroadcastModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px'
        }}>
          <div className="glass-card" style={{
            width: '100%',
            maxWidth: '560px',
            padding: '28px',
            borderRadius: '16px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5)'
          }}>
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  padding: '10px',
                  borderRadius: '10px',
                  background: 'rgba(124, 58, 237, 0.15)',
                  color: 'var(--accent-purple)'
                }}>
                  <Radio size={22} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>Omni-Channel Broadcast</h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
                    Push live alerts directly to Telegram and Discord channels
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setIsBroadcastModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  fontSize: '1.3rem',
                  cursor: 'pointer',
                  padding: '4px'
                }}
              >
                ✕
              </button>
            </div>

            {/* Target Channels Status */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '12px',
              padding: '12px',
              background: 'rgba(255, 255, 255, 0.02)',
              borderRadius: '10px',
              border: '1px solid var(--border-color)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <TelegramIcon />
                <div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>Telegram Bot</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--accent-emerald)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent-emerald)' }}></span>
                    Polling Gateway
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <DiscordIcon />
                <div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>Discord Webhook</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--accent-emerald)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent-emerald)' }}></span>
                    Webhook Channel
                  </div>
                </div>
              </div>
            </div>

            {/* Message Input */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                Broadcast Message
              </label>
              <textarea
                value={broadcastMsg}
                onChange={(e) => setBroadcastMsg(e.target.value)}
                placeholder="Enter alert message to send across all channels..."
                rows={3}
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '10px',
                  background: 'rgba(0, 0, 0, 0.25)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.9rem',
                  resize: 'none',
                  outline: 'none',
                  fontFamily: 'inherit'
                }}
              />
              {/* Quick Preset Buttons */}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
                {[
                  '🚀 System Test: All services online',
                  '✅ Workflow Execution Completed',
                  '⚠️ Warning: High CPU resource usage',
                ].map((txt, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setBroadcastMsg(txt)}
                    style={{
                      background: 'rgba(255, 255, 255, 0.04)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '6px',
                      padding: '4px 8px',
                      fontSize: '0.72rem',
                      color: 'var(--text-muted)',
                      cursor: 'pointer'
                    }}
                  >
                    {txt.slice(0, 24)}...
                  </button>
                ))}
              </div>
            </div>

            {/* Result Display */}
            {broadcastResult && (
              <div style={{
                padding: '12px',
                borderRadius: '10px',
                background: broadcastResult.status === 'error' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                border: `1px solid ${broadcastResult.status === 'error' ? '#ef4444' : 'var(--accent-emerald)'}`,
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                fontSize: '0.82rem'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
                  {broadcastResult.status === 'error' ? (
                    <XCircle size={16} color="#ef4444" />
                  ) : (
                    <CheckCircle size={16} color="var(--accent-emerald)" />
                  )}
                  <span>
                    {broadcastResult.status === 'error' ? 'Broadcast Failed' : 'Broadcast Dispatched Successfully!'}
                  </span>
                </div>
                {broadcastResult.results && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    <div>• Telegram: {broadcastResult.results.telegram?.status || 'dispatched'}</div>
                    <div>• Discord: {broadcastResult.results.discord?.status || 'dispatched'}</div>
                  </div>
                )}
              </div>
            )}

            {/* Modal Actions */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
              <button 
                type="button"
                className="btn"
                onClick={() => setIsBroadcastModalOpen(false)}
                disabled={isBroadcasting}
              >
                Close
              </button>
              <button 
                type="button"
                className="btn btn-primary"
                onClick={handleBroadcast}
                disabled={isBroadcasting || !broadcastMsg.trim()}
                style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
              >
                {isBroadcasting ? (
                  <>Sending...</>
                ) : (
                  <>
                    <Send size={15} /> Send Broadcast
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GitHub Integration Modal */}
      {isGithubModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px'
        }}>
          <div className="glass-card" style={{
            width: '100%',
            maxWidth: '640px',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '28px',
            borderRadius: '16px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5)'
          }}>
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  padding: '10px',
                  borderRadius: '10px',
                  background: 'rgba(255, 255, 255, 0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <GithubIcon />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>GitHub Integration</h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
                    Sync repositories, query pull requests, and enable autonomous codebase awareness.
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setIsGithubModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  fontSize: '1.3rem',
                  cursor: 'pointer',
                  padding: '4px'
                }}
              >
                ✕
              </button>
            </div>

            {/* Error Alert */}
            {githubError && (
              <div style={{
                padding: '12px',
                borderRadius: '8px',
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid #ef4444',
                color: '#ef4444',
                fontSize: '0.8rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <XCircle size={16} />
                <span>{githubError}</span>
              </div>
            )}

            {isGithubConnected ? (
              /* CONNECTED VIEW */
              <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                {/* User Card */}
                <div style={{
                  padding: '16px',
                  borderRadius: '12px',
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    {githubStatus?.user?.avatar_url ? (
                      <img 
                        src={githubStatus.user.avatar_url} 
                        alt={githubStatus.user.login} 
                        style={{ width: '48px', height: '48px', borderRadius: '50%', border: '2px solid var(--accent-emerald)' }}
                      />
                    ) : (
                      <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'var(--badge-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <GithubIcon />
                      </div>
                    )}
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>
                          {githubStatus?.user?.name || githubStatus?.user?.login}
                        </h4>
                        <span className="badge" style={{ background: 'rgba(34, 197, 94, 0.15)', color: 'var(--accent-emerald)', fontSize: '0.7rem' }}>
                          • Connected
                        </span>
                      </div>
                      <a 
                        href={githubStatus?.user?.html_url || `https://github.com/${githubStatus?.user?.login}`} 
                        target="_blank" 
                        rel="noreferrer"
                        style={{ fontSize: '0.8rem', color: 'var(--accent-primary)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}
                      >
                        @{githubStatus?.user?.login} <ExternalLink size={12} />
                      </a>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '12px', textAlign: 'right' }}>
                    <div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>{githubStatus?.user?.public_repos || 0}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Public Repos</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>{githubStatus?.user?.followers || 0}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Followers</div>
                    </div>
                  </div>
                </div>

                {/* Repositories Explorer Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h4 style={{ fontSize: '0.9rem', fontWeight: 600, margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <GitBranch size={16} color="var(--accent-primary)" /> Repositories ({githubRepos.length})
                  </h4>
                  <button 
                    onClick={loadGithubRepos}
                    disabled={isLoadingRepos}
                    className="btn"
                    style={{ fontSize: '0.75rem', padding: '4px 10px', display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    <RefreshCw size={12} className={isLoadingRepos ? 'spinning' : ''} /> Refresh
                  </button>
                </div>

                {/* Repositories List */}
                <div style={{
                  maxHeight: '260px',
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  paddingRight: '4px'
                }}>
                  {isLoadingRepos && githubRepos.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      Fetching repositories...
                    </div>
                  ) : githubRepos.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      No repositories found.
                    </div>
                  ) : (
                    githubRepos.map(repo => (
                      <div key={repo.id} style={{
                        padding: '12px',
                        borderRadius: '8px',
                        background: 'rgba(255, 255, 255, 0.02)',
                        border: '1px solid var(--border-color)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }}>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <a 
                              href={repo.html_url} 
                              target="_blank" 
                              rel="noreferrer" 
                              style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)', textDecoration: 'none' }}
                            >
                              {repo.name}
                            </a>
                            <span className="badge" style={{ fontSize: '0.65rem', padding: '2px 6px', display: 'flex', alignItems: 'center', gap: '3px' }}>
                              {repo.private ? <Lock size={10} /> : <Globe size={10} />}
                              {repo.private ? 'Private' : 'Public'}
                            </span>
                            {repo.language && (
                              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                                • {repo.language}
                              </span>
                            )}
                          </div>
                          {repo.description && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {repo.description}
                            </div>
                          )}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginLeft: '12px' }}>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '3px' }}>
                            <Star size={12} color="#f59e0b" /> {repo.stargazers_count}
                          </span>
                          <a 
                            href={repo.html_url} 
                            target="_blank" 
                            rel="noreferrer"
                            className="btn-icon" 
                            style={{ padding: '6px' }}
                            title="Open on GitHub"
                          >
                            <ExternalLink size={13} />
                          </a>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Footer Controls */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid var(--border-color)' }}>
                  <button 
                    onClick={handleDisconnectGithub}
                    disabled={isConnectingGithub}
                    className="btn"
                    style={{ color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.4)', fontSize: '0.8rem' }}
                  >
                    Disconnect GitHub
                  </button>
                  <button 
                    onClick={() => setIsGithubModalOpen(false)}
                    className="btn btn-primary"
                    style={{ fontSize: '0.8rem', padding: '6px 18px' }}
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              /* DISCONNECTED / CONNECT FORM VIEW */
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* Option 1: Auto-detect from GitHub CLI */}
                {githubStatus?.cli_available && (
                  <div style={{
                    padding: '16px',
                    borderRadius: '12px',
                    background: 'rgba(124, 58, 237, 0.08)',
                    border: '1px solid var(--accent-purple)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent-emerald)' }}></span>
                      <strong style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                        Local GitHub CLI Detected (Recommended)
                      </strong>
                    </div>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>
                      An active login session was found on your machine via <code>gh auth token</code>. You can connect instantly with 1-click.
                    </p>
                    <button 
                      onClick={() => handleConnectGithub(true)}
                      disabled={isConnectingGithub}
                      className="btn btn-primary"
                      style={{ alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}
                    >
                      {isConnectingGithub ? 'Connecting...' : '⚡ Auto-Connect via GitHub CLI'}
                    </button>
                  </div>
                )}

                {/* Option 2: Enter Personal Access Token */}
                <div style={{
                  padding: '16px',
                  borderRadius: '12px',
                  background: 'rgba(255, 255, 255, 0.02)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    Personal Access Token (Classic or Fine-Grained)
                  </label>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>
                    Generate a token in GitHub Settings &gt; Developer settings &gt; Personal access tokens with <code>repo</code> and <code>read:user</code> scopes.
                  </p>
                  <input 
                    type="password"
                    placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                    value={githubTokenInput}
                    onChange={(e) => setGithubTokenInput(e.target.value)}
                    style={{
                      padding: '10px 14px',
                      borderRadius: '8px',
                      background: 'rgba(0, 0, 0, 0.3)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                      fontSize: '0.85rem',
                      outline: 'none',
                      fontFamily: 'monospace'
                    }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                    <button 
                      type="button" 
                      className="btn" 
                      onClick={() => setIsGithubModalOpen(false)}
                    >
                      Cancel
                    </button>
                    <button 
                      type="button" 
                      className="btn btn-primary"
                      disabled={isConnectingGithub || !githubTokenInput.trim()}
                      onClick={() => handleConnectGithub(false)}
                    >
                      {isConnectingGithub ? 'Verifying...' : 'Connect Token'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
