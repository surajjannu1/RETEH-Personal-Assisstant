import React, { useState } from 'react';
import { Puzzle, Sparkles } from 'lucide-react';
import ControlPlugins from './ControlPlugins';
import ControlSkills from './ControlSkills';

export default function ControlInventory({ initialTab = 'plugins' }) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [headerActions, setHeaderActions] = useState(null);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top Header Bar with [Plugins | Skills] Tabs on the Left AND Action Buttons on the Right */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        borderBottom: '1px solid var(--border-color)',
        paddingBottom: '14px',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        {/* Left Side: Segmented Tabs */}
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

        {/* Right Side: Header Action Slot */}
        <div>
          {headerActions}
        </div>
      </div>

      {/* Render Active View */}
      <div>
        {activeTab === 'plugins' ? (
          <ControlPlugins setHeaderActions={setHeaderActions} />
        ) : (
          <ControlSkills setHeaderActions={setHeaderActions} />
        )}
      </div>
    </div>
  );
}
