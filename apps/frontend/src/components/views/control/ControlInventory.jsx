import React, { useState } from 'react';
import { Puzzle, Sparkles } from 'lucide-react';
import ControlPlugins from './ControlPlugins';
import ControlSkills from './ControlSkills';

const SHOW_PLUGINS = false;

export default function ControlInventory({ initialTab = 'skills' }) {
  const [activeTab, setActiveTab] = useState(SHOW_PLUGINS ? initialTab : 'skills');
  const [headerActions, setHeaderActions] = useState(null);

  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      gap: '16px', 
      flex: 1, 
      minHeight: 0, 
      height: '100%', 
      overflow: 'hidden' 
    }}>
      {/* Top Header Bar */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        borderBottom: '1px solid var(--border-color)',
        paddingBottom: '14px',
        flexWrap: 'wrap',
        gap: '12px',
        flexShrink: 0
      }}>
        {/* Left Side: Header Title or Tabs */}
        {SHOW_PLUGINS ? (
          <div style={{ 
            display: 'flex', 
            background: 'rgba(255, 255, 255, 0.04)', 
            padding: '4px', 
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-color)'
          }}>
            <button
              onClick={() => setActiveTab('plugins')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 20px',
                borderRadius: 'var(--radius-sm)',
                border: 'none',
                background: activeTab === 'plugins' ? 'var(--accent-gradient)' : 'transparent',
                color: activeTab === 'plugins' ? '#ffffff' : 'var(--text-secondary)',
                fontWeight: activeTab === 'plugins' ? 600 : 500,
                fontSize: '0.875rem',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: activeTab === 'plugins' ? 'var(--shadow-glow)' : 'none'
              }}
            >
              <Puzzle size={16} />
              <span>Plugins</span>
            </button>

            <button
              onClick={() => setActiveTab('skills')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 20px',
                borderRadius: 'var(--radius-sm)',
                border: 'none',
                background: activeTab === 'skills' ? 'var(--accent-gradient)' : 'transparent',
                color: activeTab === 'skills' ? '#ffffff' : 'var(--text-secondary)',
                fontWeight: activeTab === 'skills' ? 600 : 500,
                fontSize: '0.875rem',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: activeTab === 'skills' ? 'var(--shadow-glow)' : 'none'
              }}
            >
              <Sparkles size={16} />
              <span>Skills</span>
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              padding: '6px', 
              borderRadius: 'var(--radius-md)', 
              background: 'rgba(139, 92, 246, 0.15)', 
              color: 'var(--accent-primary)',
              border: '1px solid rgba(139, 92, 246, 0.3)'
            }}>
              <Sparkles size={18} />
            </div>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
                Agent Skills
              </h3>
              <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', margin: 0 }}>
                Manage installed capabilities, custom recipes, and runtime parameters
              </p>
            </div>
          </div>
        )}

        {/* Right Side: Header Action Slot */}
        <div>
          {headerActions}
        </div>
      </div>

      {/* Render Active View */}
      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {SHOW_PLUGINS && activeTab === 'plugins' ? (
          <ControlPlugins setHeaderActions={setHeaderActions} />
        ) : (
          <ControlSkills setHeaderActions={setHeaderActions} />
        )}
      </div>
    </div>
  );
}
