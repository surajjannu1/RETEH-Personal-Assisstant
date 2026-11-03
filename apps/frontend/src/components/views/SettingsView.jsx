import React, { useState } from 'react';
import SettingsGeneral from './settings/SettingsGeneral';
import SettingsAppearance from './settings/SettingsAppearance';
import SettingsAI from './settings/SettingsAI';
import SettingsVoice from './settings/SettingsVoice';
import SettingsPrivacy from './settings/SettingsPrivacy';
import SettingsShortcuts from './settings/SettingsShortcuts';
import SettingsNotifications from './settings/SettingsNotifications';
import SettingsBackup from './settings/SettingsBackup';
import SettingsDeveloper from './settings/SettingsDeveloper';

export default function SettingsView() {
  const [activeSubTab, setActiveSubTab] = useState('general');
  const [aiVoiceSubTab, setAiVoiceSubTab] = useState('ai');
  const [shortcutsAlertsSubTab, setShortcutsAlertsSubTab] = useState('shortcuts');

  const tabs = [
    { id: 'general', label: 'General' },
    { id: 'appearance', label: 'Appearance' },
    { id: 'ai-voice', label: 'AI & Voice' },
    { id: 'privacy', label: 'Privacy & Access' },
    { id: 'shortcuts-alerts', label: 'Shortcuts & Alerts' },
    { id: 'backup', label: 'Backup & Restore' },
    { id: 'advanced', label: 'Advanced' },
  ];

  const renderActiveSubTabContent = () => {
    switch (activeSubTab) {
      case 'general':
        return <SettingsGeneral />;
      case 'appearance':
        return <SettingsAppearance />;
      case 'ai-voice':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setAiVoiceSubTab('ai')}
                style={{
                  padding: '7px 16px',
                  borderRadius: '8px',
                  background: aiVoiceSubTab === 'ai' ? 'rgba(249, 115, 22, 0.15)' : '#11141c',
                  border: aiVoiceSubTab === 'ai' ? '1px solid #f97316' : '1px solid rgba(255, 255, 255, 0.08)',
                  color: aiVoiceSubTab === 'ai' ? '#f97316' : '#94a3b8',
                  fontSize: '0.85rem',
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                AI & Reasoning
              </button>
              <button
                type="button"
                onClick={() => setAiVoiceSubTab('voice')}
                style={{
                  padding: '7px 16px',
                  borderRadius: '8px',
                  background: aiVoiceSubTab === 'voice' ? 'rgba(249, 115, 22, 0.15)' : '#11141c',
                  border: aiVoiceSubTab === 'voice' ? '1px solid #f97316' : '1px solid rgba(255, 255, 255, 0.08)',
                  color: aiVoiceSubTab === 'voice' ? '#f97316' : '#94a3b8',
                  fontSize: '0.85rem',
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                Voice & Speech
              </button>
            </div>
            {aiVoiceSubTab === 'ai' ? <SettingsAI /> : <SettingsVoice />}
          </div>
        );
      case 'privacy':
        return <SettingsPrivacy />;
      case 'shortcuts-alerts':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setShortcutsAlertsSubTab('shortcuts')}
                style={{
                  padding: '7px 16px',
                  borderRadius: '8px',
                  background: shortcutsAlertsSubTab === 'shortcuts' ? 'rgba(249, 115, 22, 0.15)' : '#11141c',
                  border: shortcutsAlertsSubTab === 'shortcuts' ? '1px solid #f97316' : '1px solid rgba(255, 255, 255, 0.08)',
                  color: shortcutsAlertsSubTab === 'shortcuts' ? '#f97316' : '#94a3b8',
                  fontSize: '0.85rem',
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                Shortcuts
              </button>
              <button
                type="button"
                onClick={() => setShortcutsAlertsSubTab('alerts')}
                style={{
                  padding: '7px 16px',
                  borderRadius: '8px',
                  background: shortcutsAlertsSubTab === 'alerts' ? 'rgba(249, 115, 22, 0.15)' : '#11141c',
                  border: shortcutsAlertsSubTab === 'alerts' ? '1px solid #f97316' : '1px solid rgba(255, 255, 255, 0.08)',
                  color: shortcutsAlertsSubTab === 'alerts' ? '#f97316' : '#94a3b8',
                  fontSize: '0.85rem',
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                Alerts & Notifications
              </button>
            </div>
            {shortcutsAlertsSubTab === 'shortcuts' ? <SettingsShortcuts /> : <SettingsNotifications />}
          </div>
        );
      case 'backup':
        return <SettingsBackup />;
      case 'advanced':
        return <SettingsDeveloper />;
      default:
        return <SettingsGeneral />;
    }
  };

  return (
    <div style={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      padding: '28px 36px',
      overflowY: 'auto',
      gap: '24px',
      backgroundColor: '#0c0f16'
    }}>
      {/* Top Title & Header */}
      <div>
        <h1 style={{
          fontSize: '1.75rem',
          fontWeight: 700,
          color: '#ffffff',
          letterSpacing: '-0.02em',
          margin: 0
        }}>
          Settings
        </h1>
      </div>

      {/* Horizontal Sub-Tabs Navbar matching reference screenshot */}
      <div 
        className="no-scrollbar"
        style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '28px', 
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)', 
          paddingBottom: '0px',
          overflowX: 'auto',
          width: '100%',
          minHeight: '38px',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none'
        }}
      >
        {tabs.map((t) => {
          const isActive = activeSubTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveSubTab(t.id)}
              style={{
                background: 'none',
                border: 'none',
                color: isActive ? '#ffffff' : '#94a3b8',
                fontWeight: isActive ? 600 : 400,
                fontSize: '0.875rem',
                cursor: 'pointer',
                padding: '6px 0 12px 0',
                borderBottom: isActive ? '2px solid #f97316' : '2px solid transparent',
                marginBottom: '-1px',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => {
                if (!isActive) e.currentTarget.style.color = '#ffffff';
              }}
              onMouseLeave={(e) => {
                if (!isActive) e.currentTarget.style.color = '#94a3b8';
              }}
            >
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Settings Content */}
      <div style={{ flex: 1, width: '100%', marginTop: '4px' }}>
        {renderActiveSubTabContent()}
      </div>
    </div>
  );
}
