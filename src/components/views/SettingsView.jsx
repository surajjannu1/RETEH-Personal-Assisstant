import React, { useState } from 'react';
import { 
  Settings as SettingsIcon, 
  Palette, 
  Bot, 
  Cpu, 
  ShieldCheck, 
  Mic, 
  Power, 
  Keyboard, 
  Bell, 
  Database, 
  Code, 
  Info
} from 'lucide-react';

import SettingsGeneral from './settings/SettingsGeneral';
import SettingsAppearance from './settings/SettingsAppearance';
import SettingsAbout from './settings/SettingsAbout';
import SettingsAI from './settings/SettingsAI';
import SettingsPrivacy from './settings/SettingsPrivacy';
import SettingsVoice from './settings/SettingsVoice';
import SettingsStartup from './settings/SettingsStartup';
import SettingsShortcuts from './settings/SettingsShortcuts';
import SettingsNotifications from './settings/SettingsNotifications';
import SettingsBackup from './settings/SettingsBackup';
import SettingsDeveloper from './settings/SettingsDeveloper';

export default function SettingsView() {
  const [activeSubTab, setActiveSubTab] = useState('general');

  const tabs = [
    { id: 'general', label: 'General', icon: SettingsIcon },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'ai', label: 'AI', icon: Bot },
    { id: 'privacy', label: 'Privacy & Access', icon: ShieldCheck },
    { id: 'voice', label: 'Voice', icon: Mic },
    { id: 'startup', label: 'Startup', icon: Power },
    { id: 'shortcuts', label: 'Shortcuts', icon: Keyboard },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'backup', label: 'Backup & Restore', icon: Database },
    { id: 'developer', label: 'Developer', icon: Code },
    { id: 'about', label: 'About Me', icon: Info },
  ];

  const renderActiveSubTabContent = () => {
    switch (activeSubTab) {
      case 'general':
        return <SettingsGeneral />;
      case 'appearance':
        return <SettingsAppearance />;
      case 'ai':
        return <SettingsAI />;
      case 'privacy':
        return <SettingsPrivacy />;
      case 'voice':
        return <SettingsVoice />;
      case 'startup':
        return <SettingsStartup />;
      case 'shortcuts':
        return <SettingsShortcuts />;
      case 'notifications':
        return <SettingsNotifications />;
      case 'backup':
        return <SettingsBackup />;
      case 'developer':
        return <SettingsDeveloper />;
      case 'about':
        return <SettingsAbout onNavigateTab={(tab) => setActiveSubTab(tab)} />;
      default:
        return <SettingsGeneral />;
    }
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '24px', overflowY: 'auto', gap: '20px' }}>
      {/* Top Title & Header */}
      <div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Settings</h2>
      </div>

      {/* Horizontal Sub-Tabs Navbar with no-scrollbar */}
      <div 
        className="no-scrollbar"
        style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '24px', 
          borderBottom: '1px solid var(--border-color)', 
          paddingBottom: '8px',
          overflowX: 'auto',
          width: '100%',
          minHeight: '42px',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none'
        }}
      >
        {tabs.map(t => {
          const Icon = t.icon;
          const isActive = activeSubTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveSubTab(t.id)}
              style={{
                background: 'none',
                border: 'none',
                color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                fontWeight: isActive ? 600 : 400,
                fontSize: '0.875rem',
                cursor: 'pointer',
                padding: '6px 2px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                borderBottom: isActive ? '2px solid var(--accent-purple)' : '2px solid transparent',
                marginBottom: '-9px',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease'
              }}
            >
              <Icon size={16} color={isActive ? 'var(--accent-purple)' : 'currentColor'} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Settings Content */}
      <div style={{ flex: 1, width: '100%' }}>
        {renderActiveSubTabContent()}
      </div>
    </div>
  );
}
