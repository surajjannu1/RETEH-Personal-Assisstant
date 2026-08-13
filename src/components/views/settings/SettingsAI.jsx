import React, { useState } from 'react';
import { Brain, Database, RotateCcw, Check, Sliders, Sparkles } from 'lucide-react';

export default function SettingsAI() {
  // State variables for AI Behavior & Context Memory options
  const [responseStyle, setResponseStyle] = useState('Balanced');
  const [creativityLevel, setCreativityLevel] = useState(70);
  const [reasoningEffort, setReasoningEffort] = useState('High');
  const [toolUsage, setToolUsage] = useState(true);
  const [autoPlanning, setAutoPlanning] = useState(true);
  const [confirmBeforeActions, setConfirmBeforeActions] = useState(true);

  const [contextWindow, setContextWindow] = useState('32K tokens');
  const [memoryAccess, setMemoryAccess] = useState('Smart (Recommended)');
  const [longTermMemory, setLongTermMemory] = useState(true);
  const [conversationSummaries, setConversationSummaries] = useState(true);

  const [savedMessage, setSavedMessage] = useState(false);

  const handleReset = () => {
    setResponseStyle('Balanced');
    setCreativityLevel(70);
    setReasoningEffort('High');
    setToolUsage(true);
    setAutoPlanning(true);
    setConfirmBeforeActions(true);
    setContextWindow('32K tokens');
    setMemoryAccess('Smart (Recommended)');
    setLongTermMemory(true);
    setConversationSummaries(true);
  };

  const handleDiscard = () => {
    handleReset();
  };

  const handleSave = () => {
    setSavedMessage(true);
    setTimeout(() => setSavedMessage(false), 3000);
  };

  // Reusable custom toggle switch component
  const ToggleSwitch = ({ checked, onChange }) => (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      style={{
        width: '44px',
        height: '24px',
        borderRadius: '12px',
        background: checked ? 'var(--accent-gradient, #6366f1)' : 'rgba(255, 255, 255, 0.12)',
        border: '1px solid var(--border-color)',
        position: 'relative',
        cursor: 'pointer',
        transition: 'all 0.25s ease',
        outline: 'none',
        padding: '2px'
      }}
    >
      <div
        style={{
          width: '18px',
          height: '18px',
          borderRadius: '50%',
          background: '#ffffff',
          position: 'absolute',
          top: '2px',
          left: checked ? '22px' : '2px',
          transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
          boxShadow: '0 2px 4px rgba(0, 0, 0, 0.3)'
        }}
      />
    </button>
  );

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {savedMessage && (
        <div className="glass-card" style={{ padding: '12px 16px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', color: '#34d399', borderRadius: 'var(--radius-md)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Check size={16} /> AI settings saved successfully!
        </div>
      )}

      {/* Section 1: AI Behavior */}
      <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', paddingBottom: '12px', borderBottom: '1px solid var(--border-color)' }}>
          <div style={{ padding: '8px', borderRadius: '8px', background: 'var(--badge-bg)', color: 'var(--accent-primary)' }}>
            <Brain size={20} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)' }}>AI Behavior</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>
              Control how RETEH thinks, responds and executes.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Response Style */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-primary)' }}>Response Style</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>Choose how RETEH should respond.</div>
            </div>
            <select
              value={responseStyle}
              onChange={e => setResponseStyle(e.target.value)}
              style={{
                padding: '8px 14px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-input)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                fontSize: '0.85rem',
                outline: 'none',
                cursor: 'pointer',
                minWidth: '180px'
              }}
            >
              <option value="Concise">Concise</option>
              <option value="Balanced">Balanced</option>
              <option value="Detailed">Detailed</option>
              <option value="Creative">Creative</option>
            </select>
          </div>

          {/* Creativity Level */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-primary)' }}>Creativity Level</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>Higher values allow more creative and diverse responses.</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: '220px' }}>
              <input
                type="range"
                min="0"
                max="100"
                value={creativityLevel}
                onChange={e => setCreativityLevel(Number(e.target.value))}
                style={{ flex: 1, accentColor: 'var(--accent-primary)', cursor: 'pointer' }}
              />
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', width: '36px', textAlign: 'right' }}>
                {creativityLevel}%
              </span>
            </div>
          </div>

          {/* Reasoning Effort */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-primary)' }}>Reasoning Effort</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>Control how much effort RETEH puts into reasoning.</div>
            </div>
            <select
              value={reasoningEffort}
              onChange={e => setReasoningEffort(e.target.value)}
              style={{
                padding: '8px 14px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-input)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                fontSize: '0.85rem',
                outline: 'none',
                cursor: 'pointer',
                minWidth: '180px'
              }}
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Maximum">Maximum</option>
            </select>
          </div>

          {/* Tool Usage */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-primary)' }}>Tool Usage</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>Allow RETEH to use tools, plugins and integrations automatically.</div>
            </div>
            <ToggleSwitch checked={toolUsage} onChange={setToolUsage} />
          </div>

          {/* Auto-Planning */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-primary)' }}>Auto-Planning</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>RETEH will break down complex tasks into steps automatically.</div>
            </div>
            <ToggleSwitch checked={autoPlanning} onChange={setAutoPlanning} />
          </div>

          {/* Confirm Before Actions */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-primary)' }}>Confirm Before Actions</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>Ask for confirmation before performing sensitive actions.</div>
            </div>
            <ToggleSwitch checked={confirmBeforeActions} onChange={setConfirmBeforeActions} />
          </div>
        </div>
      </div>

      {/* Section 2: Context & Memory */}
      <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', paddingBottom: '12px', borderBottom: '1px solid var(--border-color)' }}>
          <div style={{ padding: '8px', borderRadius: '8px', background: 'var(--badge-bg)', color: 'var(--accent-primary)' }}>
            <Database size={20} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)' }}>Context & Memory</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>
              Manage how RETEH remembers and uses context.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Context Window */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-primary)' }}>Context Window</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>Maximum tokens RETEH can use in a conversation.</div>
            </div>
            <select
              value={contextWindow}
              onChange={e => setContextWindow(e.target.value)}
              style={{
                padding: '8px 14px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-input)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                fontSize: '0.85rem',
                outline: 'none',
                cursor: 'pointer',
                minWidth: '180px'
              }}
            >
              <option value="8K tokens">8K tokens</option>
              <option value="16K tokens">16K tokens</option>
              <option value="32K tokens">32K tokens</option>
              <option value="64K tokens">64K tokens</option>
              <option value="128K tokens">128K tokens</option>
            </select>
          </div>

          {/* Memory Access */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-primary)' }}>Memory Access</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>Allow RETEH to access saved memories.</div>
            </div>
            <select
              value={memoryAccess}
              onChange={e => setMemoryAccess(e.target.value)}
              style={{
                padding: '8px 14px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-input)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                fontSize: '0.85rem',
                outline: 'none',
                cursor: 'pointer',
                minWidth: '180px'
              }}
            >
              <option value="Disabled">Disabled</option>
              <option value="Smart (Recommended)">Smart (Recommended)</option>
              <option value="Always On">Always On</option>
            </select>
          </div>

          {/* Long Term Memory */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-primary)' }}>Long Term Memory</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>Store important information for future conversations.</div>
            </div>
            <ToggleSwitch checked={longTermMemory} onChange={setLongTermMemory} />
          </div>

          {/* Conversation Summaries */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-primary)' }}>Conversation Summaries</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>Automatically summarize long conversations.</div>
            </div>
            <ToggleSwitch checked={conversationSummaries} onChange={setConversationSummaries} />
          </div>
        </div>
      </div>

      {/* Bottom Actions Footer */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '12px' }}>
        <button 
          className="btn" 
          onClick={handleReset}
          style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem' }}
        >
          <RotateCcw size={15} />
          Reset to Defaults
        </button>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn" onClick={handleDiscard} style={{ fontSize: '0.85rem' }}>
            Discard Changes
          </button>
          <button className="btn btn-primary" onClick={handleSave} style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Check size={16} />
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
