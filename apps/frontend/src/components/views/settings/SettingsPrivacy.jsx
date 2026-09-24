import React, { useState } from 'react';
import {
  Shield, Folder, Monitor, Mail, CalendarDays, Mic, MapPin, Clipboard,
  RotateCcw, Eye, FileText, CheckCircle2, Key, ArrowRight, Activity, PanelLeft,
  Sun, ExternalLink, MessageCircle, Database, Brain, AlertTriangle, Clock3,
  Link2, Download, ChevronDown, Trash2, ShieldCheck
} from 'lucide-react';

export default function SettingsPrivacy() {
  const [telemetry, setTelemetry] = useState(false);
  const [encryptDatabase, setEncryptDatabase] = useState(true);
  const [privacyMode, setPrivacyMode] = useState(false);
  const [cleared, setCleared] = useState(false);
  const [activePrivacyTab, setActivePrivacyTab] = useState('permissions');
  const [systemPermissions, setSystemPermissions] = useState({ fileSystem: true, desktop: true, camera: false, microphone: true, clipboard: true, location: false });
  const [workspacePermissions, setWorkspacePermissions] = useState({ gmail: true, github: true, gcalendar: false });

  const handleClearHistory = () => {
    setCleared(true);
    setTimeout(() => setCleared(false), 2000);
  };

  const togglePermission = (category, key) => {
    const setter = category === 'system' ? setSystemPermissions : setWorkspacePermissions;
    setter(previous => ({ ...previous, [key]: !previous[key] }));
  };

  const Toggle = ({ checked, onChange }) => (
    <button type="button" className={`privacy-toggle ${checked ? 'is-on' : ''}`} onClick={() => onChange(!checked)} aria-pressed={checked}>
      <span />
    </button>
  );

  const permissionRows = [
    { key: 'fileSystem', label: 'File System Access', detail: 'Allow MJ to read and manage files on your device.', icon: Folder, category: 'system', status: 'Granted' },
    { key: 'desktop', label: 'Screen Capture', detail: 'Allow MJ to capture your screen when needed.', icon: Monitor, category: 'system', status: 'Granted' },
    { key: 'gmail', label: 'Gmail Access', detail: 'Allow MJ to read and send emails.', icon: Mail, category: 'workspace', status: 'Granted' },
    { key: 'github', label: 'GitHub Access', detail: 'Allow MJ to read your repositories and manage code.', icon: Shield, category: 'workspace', status: 'Granted' },
    { key: 'gcalendar', label: 'Calendar Access', detail: 'Allow MJ to read and manage your events.', icon: CalendarDays, category: 'workspace', status: 'Prompt' },
    { key: 'microphone', label: 'Microphone Access', detail: 'Allow MJ to use voice input and commands.', icon: Mic, category: 'system', status: 'Granted' },
    { key: 'location', label: 'Location Access', detail: 'Allow MJ to access your location for contextual help.', icon: MapPin, category: 'system', status: 'Denied' },
    { key: 'clipboard', label: 'Clipboard Access', detail: 'Allow MJ to access clipboard content.', icon: Clipboard, category: 'system', status: 'Granted' }
  ];

  const isPermissionOn = row => row.category === 'system' ? systemPermissions[row.key] : workspacePermissions[row.key];

  const dataControls = [
    { key: 'localFirst', label: 'Local First', detail: 'Keep as much data as possible on your device.', icon: Monitor, enabled: true, color: 'blue' },
    { key: 'telemetry', label: 'Telemetry', detail: 'Help improve MJ by sharing anonymous usage data.', icon: Activity, enabled: !telemetry, color: 'amber' },
    { key: 'improveModels', label: 'Improve Models', detail: 'Allow anonymized data to help improve MJ models.', icon: Brain, enabled: false, color: 'purple' },
    { key: 'crashReports', label: 'Crash Reports', detail: 'Send crash reports to help fix issues faster.', icon: AlertTriangle, enabled: true, color: 'red' },
    { key: 'retention', label: 'Data Retention', detail: 'Automatically delete old data you no longer need.', icon: Clock3, enabled: true, color: 'green' }
  ];

  const dataSummary = [
    { label: 'Conversations', value: '2,842', icon: MessageCircle, color: 'purple' },
    { label: 'Memories', value: '1,256', icon: Database, color: 'green' },
    { label: 'Files Accessed', value: '482', icon: FileText, color: 'blue' },
    { label: 'Plugins Used', value: '24', icon: ShieldCheck, color: 'purple' },
    { label: 'Integrations', value: '6', icon: Link2, color: 'amber' }
  ];

  const dataTools = [
    { label: 'Clear Conversation History', detail: 'Delete all or specific conversations.', icon: MessageCircle },
    { label: 'Clear Memories', detail: 'Remove all saved memories and context.', icon: Shield },
    { label: 'Clear Cache', detail: 'Delete temporary files and cached data.', icon: Database },
    { label: 'Manage Access Logs', detail: 'View and manage access to your data.', icon: FileText }
  ];

  return (
    <div className="privacy-page">
      <div className="privacy-heading">
        <div className="privacy-title"><div className="privacy-title-icon"><Shield size={19} /></div><div><h2>Privacy &amp; Access</h2><p>Control what MJ can access and how your data is used.</p></div></div>
        <button className="privacy-reset"><RotateCcw size={14} /> Reset Permissions</button>
      </div>
      <div className="privacy-tabs"><button className={activePrivacyTab === 'permissions' ? 'active' : ''} onClick={() => setActivePrivacyTab('permissions')}>Permissions</button><button className={activePrivacyTab === 'data' ? 'active' : ''} onClick={() => setActivePrivacyTab('data')}>Data &amp; Privacy</button></div>

      {activePrivacyTab === 'permissions' ? <>
      <div className="privacy-main-grid">
        <section className="privacy-permissions-panel">
          <div className="privacy-section-heading"><h3>Grant Access</h3><p>Enable the tools and data sources MJ can use to assist you.</p></div>
          <div className="privacy-permission-list">
            {permissionRows.map(row => {
              const Icon = row.icon;
              return <div className="privacy-permission-row" key={row.key}>
                <div className={`privacy-permission-icon privacy-icon-${row.key}`}><Icon size={20} /></div>
                <div className="privacy-permission-copy"><strong>{row.label}</strong><span>{row.detail}</span></div>
                <span className={`privacy-grant-label ${row.status.toLowerCase()}`}>{row.status}</span>
                <Toggle checked={isPermissionOn(row)} onChange={() => togglePermission(row.category, row.key)} />
                <ArrowRight size={15} className="privacy-row-arrow" />
              </div>;
            })}
          </div>
          <div className="privacy-note"><Shield size={13} /> MJ respects your privacy. All data stays on your device unless you choose otherwise. <button>Learn more about privacy <ExternalLink size={11} /></button></div>
        </section>

        <aside className="privacy-summary-column">
          <section className="privacy-summary-card"><h3>Access Summary</h3><div className="privacy-summary-content"><div className="privacy-donut"><strong>6</strong><span>Granted</span></div><div className="privacy-legend"><span><i className="green" /> 6 &nbsp;Granted</span><span><i className="amber" /> 1 &nbsp;Needs Action</span><span><i className="red" /> 1 &nbsp;Denied</span></div></div><div className="privacy-last-change"><strong>Last Permission Change</strong><span><CheckCircle2 size={12} /> Gmail Access was granted <em>◷ 2 hours ago</em></span></div></section>
          <section className="privacy-security-card"><h3>Security Mode</h3><p>Choose how MJ handles sensitive data and access.</p>{[['standard', 'Standard (Recommended)', 'MJ asks for permission when needed.'], ['strict', 'Strict', 'MJ never accesses anything automatically.'], ['custom', 'Custom', 'Configure each permission manually.']].map(([id, title, detail]) => <label key={id}><input type="radio" name="security" defaultChecked={id === 'standard'} /><span><strong>{title}</strong><small>{detail}</small></span></label>)}</section>
          <section className="privacy-audit-card"><h3>Audit Log</h3><p>View a log of all permission changes and access events.</p><button className="privacy-outline-button"><FileText size={14} /> View Audit Log</button></section>
        </aside>
      </div>

      <div className="privacy-bottom-grid">
        <section className="privacy-quick-panel"><h3>Privacy Controls</h3><div className="privacy-quick-row"><div><Eye size={15} /><span><strong>Privacy Mode</strong><small>Minimize data collection</small></span></div><Toggle checked={privacyMode} onChange={setPrivacyMode} /></div><div className="privacy-quick-row"><div><Activity size={15} /><span><strong>Zero Telemetry</strong><small>Never collect usage analytics</small></span></div><Toggle checked={!telemetry} onChange={value => setTelemetry(!value)} /></div><div className="privacy-quick-row"><div><Key size={15} /><span><strong>Database Encryption</strong><small>Encrypt local data at rest</small></span></div><Toggle checked={encryptDatabase} onChange={setEncryptDatabase} /></div></section>
        <section className="privacy-about-panel"><h3>About MJ</h3><div className="privacy-about-brand"><div>MJ</div><span>MJ Desktop Assistant<small>Version 1.0.0<br />Build 2025.05.14</small></span></div><p>Your personal AI assistant.<br />Private. Local. Powerful.</p><button>View Changelog</button></section>
        <section className="privacy-shortcuts-panel"><div className="privacy-panel-title"><h3>Quick Shortcuts</h3><button>View All</button></div>{[[Sun, 'Open MJ', '⌘ + Space'], [FileText, 'New Chat', '⌘ + N'], [Monitor, 'Quick Ask', '⌘ + ⇧ + Space'], [Mic, 'Voice Input', '⌘ + V'], [Monitor, 'Screenshot', '⌘ + ⇧ + S'], [PanelLeft, 'Toggle Sidebar', '⌘ + B']].map(([Icon, label, keys]) => <div className="privacy-shortcut" key={label}><Icon size={14} /><span>{label}</span><kbd>{keys}</kbd></div>)}</section>
        <section className="privacy-status-panel"><h3>System Status</h3>{[['MJ Service', 'Running'], ['Local LLM (Ollama)', 'Running'], ['Internet Connection', 'Connected'], ['Updates', 'Up to date']].map(([label, status]) => <div key={label}><span>{label}</span><strong><i />{status}</strong></div>)}<div className="privacy-status-actions"><button><Activity size={13} /> Diagnostics</button><button><FileText size={13} /> Open Logs</button></div></section>
      </div>

      <div className="privacy-footer-actions"><button onClick={handleClearHistory}>{cleared ? <CheckCircle2 size={15} /> : <RotateCcw size={15} />}{cleared ? 'Cleared!' : 'Reset to Defaults'}</button><div><button>Discard Changes</button><button className="privacy-save"><CheckCircle2 size={15} /> Save Changes</button></div></div>
      </> : <div className="data-privacy-layout">
        <div className="data-privacy-main">
          <section className="data-controls-panel"><div className="privacy-section-heading"><h3>Privacy Controls</h3><p>Manage how your data is stored, used, and protected.</p></div><div className="data-control-list">{dataControls.map(control => { const Icon = control.icon; const checked = control.key === 'telemetry' ? !telemetry : control.enabled; return <div className="data-control-row" key={control.key}><div className={`data-control-icon ${control.color}`}><Icon size={17} /></div><div className="privacy-permission-copy"><strong>{control.label}</strong><span>{control.detail}</span></div><span className={`data-control-status ${checked ? 'enabled' : 'disabled'}`}>{checked ? 'Enabled' : 'Disabled'}</span><Toggle checked={checked} onChange={value => control.key === 'telemetry' ? setTelemetry(!value) : undefined} /></div>; })}</div></section>
          <section className="data-handling-panel"><div className="privacy-section-heading"><h3>Data Handling</h3><p>Control how MJ manages your information.</p></div><div className="data-handling-list">{[['Chat History Storage', 'Where your conversations are stored.', MessageCircle], ['Memory & Context Storage', 'Where MJ stores learned context and memories.', Database], ['Temporary Files', 'Where temporary files and caches are stored.', FileText]].map(([label, detail, Icon]) => <div className="data-handling-row" key={label}><div className="data-handling-icon"><Icon size={15} /></div><div className="privacy-permission-copy"><strong>{label}</strong><span>{detail}</span></div><button className="data-select">Local Only <ChevronDown size={13} /></button></div>)}<div className="data-handling-row"><div className="data-handling-icon"><Download size={15} /></div><div className="privacy-permission-copy"><strong>Export Your Data</strong><span>Download a copy of your data anytime.</span></div><button className="data-export"><Download size={13} /> Export Data</button></div></div></section>
        </div>
        <div className="data-privacy-side"><section className="data-summary-panel"><div className="privacy-section-heading"><h3>Data Summary</h3><p>Overview of your data stored on this device.</p></div><div className="data-summary-list">{dataSummary.map(item => { const Icon = item.icon; return <div key={item.label}><div className={`data-summary-icon ${item.color}`}><Icon size={14} /></div><span>{item.label}</span><strong>{item.value}</strong></div>; })}</div><div className="storage-used"><div className="storage-donut"><span>1.8 GB</span></div><div><strong>Storage Used</strong><span>of 10 GB</span></div><div className="storage-percent">18% Used<br /><button>View Details</button></div></div></section><section className="privacy-tools-panel"><div className="privacy-section-heading"><h3>Privacy Tools</h3></div>{dataTools.map(tool => { const Icon = tool.icon; return <button className="privacy-tool-row" key={tool.label}><div className="privacy-tool-icon"><Icon size={14} /></div><span><strong>{tool.label}</strong><small>{tool.detail}</small></span><ArrowRight size={14} /></button>; })}</section></div>
      </div>}
    </div>
  );
}
