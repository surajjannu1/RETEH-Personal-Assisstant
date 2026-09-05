import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, HardDrive, RotateCcw, CheckCircle2, Save } from 'lucide-react';
import { fetchSettings, updateSettings } from '../../../services/api';

export default function SettingsGeneral() {
  const [startAtLogin, setStartAtLogin] = useState(true);
  const [minimizeTray, setMinimizeTray] = useState(true);
  const [showTips, setShowTips] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    async function loadData() {
      const res = await fetchSettings();
      if (res && res.general) {
        if (typeof res.general.startAtLogin === 'boolean') setStartAtLogin(res.general.startAtLogin);
        if (typeof res.general.minimizeToTray === 'boolean') setMinimizeTray(res.general.minimizeToTray);
      }
    }
    loadData();
  }, []);

  const handleSave = async () => {
    setSaved(true);
    await updateSettings({
      general: {
        startAtLogin,
        minimizeToTray: minimizeTray,
        showTips
      }
    });
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* General Settings Section Card */}
      <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <SettingsIcon size={20} color="var(--accent-purple)" />
          <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>General Preferences</h3>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Language */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>Interface Language</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Choose the language for RETEH interface.</div>
            </div>
            <select style={{ padding: '8px 14px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none', width: '200px' }}>
              <option>English (US)</option>
              <option>Spanish</option>
              <option>French</option>
              <option>German</option>
              <option>Japanese</option>
            </select>
          </div>

          {/* Time Format */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>Time Format</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Choose how timestamps are displayed.</div>
            </div>
            <select style={{ padding: '8px 14px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none', width: '200px' }}>
              <option>12-hour (AM / PM)</option>
              <option>24-hour</option>
            </select>
          </div>

          {/* Toggles */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>Start RETEH at login</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Automatically launch RETEH when you start your system.</div>
            </div>
            <input type="checkbox" checked={startAtLogin} onChange={e => setStartAtLogin(e.target.checked)} style={{ width: '18px', height: '18px', cursor: 'pointer' }} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>Minimize to system tray</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Close button will minimize RETEH to the system tray.</div>
            </div>
            <input type="checkbox" checked={minimizeTray} onChange={e => setMinimizeTray(e.target.checked)} style={{ width: '18px', height: '18px', cursor: 'pointer' }} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>Show tips on startup</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Display helpful tips and updates when RETEH starts.</div>
            </div>
            <input type="checkbox" checked={showTips} onChange={e => setShowTips(e.target.checked)} style={{ width: '18px', height: '18px', cursor: 'pointer' }} />
          </div>
        </div>
      </div>

      {/* Data & Storage Section Card */}
      <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <HardDrive size={20} color="var(--accent-purple)" />
          <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Data & Local Storage</h3>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <div style={{ fontWeight: 500, fontSize: '0.85rem', marginBottom: '6px' }}>Default data location</div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <input type="text" readOnly value="C:\Users\suraj\AppData\Roaming\RETEH" style={{ flex: 1, padding: '8px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-secondary)' }} />
              <button className="btn">Browse</button>
            </div>
          </div>

          <div>
            <div style={{ fontWeight: 500, fontSize: '0.85rem', marginBottom: '6px' }}>Local models location</div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <input type="text" readOnly value="D:\AI_Models\RETEH" style={{ flex: 1, padding: '8px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-secondary)' }} />
              <button className="btn">Browse</button>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '20px' }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 500, fontSize: '0.85rem', marginBottom: '6px' }}>Keep chat history for</div>
              <select style={{ width: '100%', padding: '8px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}>
                <option>6 Months</option>
                <option>1 Year</option>
                <option>Forever</option>
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 500, fontSize: '0.85rem', marginBottom: '6px' }}>Max cache size</div>
              <select style={{ width: '100%', padding: '8px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}>
                <option>5 GB</option>
                <option>10 GB</option>
                <option>20 GB</option>
              </select>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' }}>
          <button className="btn" style={{ color: 'var(--accent-rose)', border: '1px solid rgba(244, 63, 94, 0.3)' }}>
            <RotateCcw size={16} /> Reset All Settings
          </button>

          <button className="btn btn-primary" onClick={handleSave}>
            {saved ? <CheckCircle2 size={16} /> : <Save size={16} />}
            {saved ? 'Saved!' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
