import React, { useState } from 'react';
import { 
  Power, 
  Rocket, 
  Zap, 
  MinusCircle, 
  Gauge, 
  Folder, 
  Cpu, 
  Monitor, 
  Minimize2, 
  RotateCw, 
  BellOff, 
  Clock, 
  RotateCcw, 
  Check 
} from 'lucide-react';

export default function SettingsStartup() {
  // Launch Behavior state: 'open' | 'background' | 'manual'
  const [launchBehavior, setLaunchBehavior] = useState('open');

  // Auto Start states
  const [startOnLogin, setStartOnLogin] = useState(true);
  const [startCoreService, setStartCoreService] = useState(true);
  const [enableTrayIcon, setEnableTrayIcon] = useState(true);
  const [checkForUpdates, setCheckForUpdates] = useState(true);

  // Startup Performance states
  const [fastStartup, setFastStartup] = useState(true);
  const [preloadProjects, setPreloadProjects] = useState(true);
  const [memoryPreallocation, setMemoryPreallocation] = useState(false);
  const [hardwareAcceleration, setHardwareAcceleration] = useState(true);

  // Background Behavior states
  const [minimizeToTray, setMinimizeToTray] = useState(true);
  const [continueRunning, setContinueRunning] = useState(true);
  const [quietMode, setQuietMode] = useState(false);
  const [idleTimeout, setIdleTimeout] = useState('30 minutes');

  const [savedMessage, setSavedMessage] = useState(false);

  const autoStartCount = [startOnLogin, startCoreService, enableTrayIcon, checkForUpdates].filter(Boolean).length;

  const handleReset = () => {
    setLaunchBehavior('open');
    setStartOnLogin(true);
    setStartCoreService(true);
    setEnableTrayIcon(true);
    setCheckForUpdates(true);
    setFastStartup(true);
    setPreloadProjects(true);
    setMemoryPreallocation(false);
    setHardwareAcceleration(true);
    setMinimizeToTray(true);
    setContinueRunning(true);
    setQuietMode(false);
    setIdleTimeout('30 minutes');
  };

  const handleSave = () => {
    setSavedMessage(true);
    setTimeout(() => setSavedMessage(false), 3000);
  };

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
          <Check size={16} /> Startup preferences saved successfully!
        </div>
      )}

      {/* Header section */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{ padding: '10px', borderRadius: '10px', background: 'var(--badge-bg)', color: 'var(--accent-primary)' }}>
          <Power size={22} />
        </div>
        <div>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)' }}>Startup</h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>
            Configure how RETEH starts and runs in the background.
          </p>
        </div>
      </div>

      {/* Top Grid: Launch Behavior & Auto Start */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        {/* Launch Behavior */}
        <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Launch Behavior</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Choose how RETEH should start when you log in.</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginTop: '4px' }}>
            {/* Open RETEH */}
            <div 
              onClick={() => setLaunchBehavior('open')}
              style={{
                padding: '16px 12px',
                borderRadius: 'var(--radius-md)',
                background: launchBehavior === 'open' ? 'rgba(99, 102, 241, 0.1)' : 'rgba(255, 255, 255, 0.02)',
                border: launchBehavior === 'open' ? '1px solid var(--accent-primary)' : '1px solid var(--border-color)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: '8px',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              <Rocket size={22} color={launchBehavior === 'open' ? 'var(--accent-primary)' : 'var(--text-muted)'} />
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.82rem', color: 'var(--text-primary)' }}>Open RETEH</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px', lineHeight: 1.2 }}>
                  Launch RETEH automatically at startup.
                </div>
              </div>
              <div style={{
                width: '14px',
                height: '14px',
                borderRadius: '50%',
                border: launchBehavior === 'open' ? '4px solid var(--accent-primary)' : '1px solid var(--text-muted)',
                background: '#fff',
                marginTop: 'auto'
              }} />
            </div>

            {/* Start in Background */}
            <div 
              onClick={() => setLaunchBehavior('background')}
              style={{
                padding: '16px 12px',
                borderRadius: 'var(--radius-md)',
                background: launchBehavior === 'background' ? 'rgba(99, 102, 241, 0.1)' : 'rgba(255, 255, 255, 0.02)',
                border: launchBehavior === 'background' ? '1px solid var(--accent-primary)' : '1px solid var(--border-color)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: '8px',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              <Zap size={22} color={launchBehavior === 'background' ? 'var(--accent-primary)' : 'var(--text-muted)'} />
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.82rem', color: 'var(--text-primary)' }}>Start in Background</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px', lineHeight: 1.2 }}>
                  Run RETEH in the background without opening.
                </div>
              </div>
              <div style={{
                width: '14px',
                height: '14px',
                borderRadius: '50%',
                border: launchBehavior === 'background' ? '4px solid var(--accent-primary)' : '1px solid var(--text-muted)',
                background: '#fff',
                marginTop: 'auto'
              }} />
            </div>

            {/* Manual Start */}
            <div 
              onClick={() => setLaunchBehavior('manual')}
              style={{
                padding: '16px 12px',
                borderRadius: 'var(--radius-md)',
                background: launchBehavior === 'manual' ? 'rgba(99, 102, 241, 0.1)' : 'rgba(255, 255, 255, 0.02)',
                border: launchBehavior === 'manual' ? '1px solid var(--accent-primary)' : '1px solid var(--border-color)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: '8px',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              <MinusCircle size={22} color={launchBehavior === 'manual' ? 'var(--accent-primary)' : 'var(--text-muted)'} />
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.82rem', color: 'var(--text-primary)' }}>Manual Start</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px', lineHeight: 1.2 }}>
                  Don't start RETEH automatically. Open it manually.
                </div>
              </div>
              <div style={{
                width: '14px',
                height: '14px',
                borderRadius: '50%',
                border: launchBehavior === 'manual' ? '4px solid var(--accent-primary)' : '1px solid var(--text-muted)',
                background: '#fff',
                marginTop: 'auto'
              }} />
            </div>
          </div>
        </div>

        {/* Auto Start */}
        <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Auto Start</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Background services and essential components.</p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>Start RETEH on System Login</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>Open RETEH automatically when you log in.</div>
              </div>
              <ToggleSwitch checked={startOnLogin} onChange={setStartOnLogin} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>Start Core Service</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>Keep core service running in background.</div>
              </div>
              <ToggleSwitch checked={startCoreService} onChange={setStartCoreService} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>Enable Tray Icon</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>Show RETEH icon in system tray.</div>
              </div>
              <ToggleSwitch checked={enableTrayIcon} onChange={setEnableTrayIcon} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>Check for Updates</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>Automatically check for updates at startup.</div>
              </div>
              <ToggleSwitch checked={checkForUpdates} onChange={setCheckForUpdates} />
            </div>
          </div>
        </div>
      </div>

      {/* Middle Grid: Startup Performance & Background Behavior */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        {/* Startup Performance */}
        <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Startup Performance</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Optimize RETEH startup for your device.</p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Gauge size={16} color="var(--accent-primary)" />
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>Fast Startup Mode</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>Reduces startup time by loading essential services only.</div>
                </div>
              </div>
              <ToggleSwitch checked={fastStartup} onChange={setFastStartup} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Folder size={16} color="var(--accent-purple)" />
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>Preload Recent Projects</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>Load your recent projects for quick access.</div>
                </div>
              </div>
              <ToggleSwitch checked={preloadProjects} onChange={setPreloadProjects} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Cpu size={16} color="var(--accent-emerald)" />
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>Memory Pre-allocation</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>Allocate memory in advance for smoother performance.</div>
                </div>
              </div>
              <ToggleSwitch checked={memoryPreallocation} onChange={setMemoryPreallocation} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Monitor size={16} color="var(--accent-indigo)" />
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>Enable Hardware Acceleration</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>Use GPU acceleration when available.</div>
                </div>
              </div>
              <ToggleSwitch checked={hardwareAcceleration} onChange={setHardwareAcceleration} />
            </div>
          </div>
        </div>

        {/* Background Behavior */}
        <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Background Behavior</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Manage how RETEH behaves when running in the background.</p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Minimize2 size={16} color="var(--accent-primary)" />
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>Minimize to Tray</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>Close button minimizes RETEH to the tray.</div>
                </div>
              </div>
              <ToggleSwitch checked={minimizeToTray} onChange={setMinimizeToTray} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <RotateCw size={16} color="var(--accent-purple)" />
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>Continue Running</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>Keep RETEH running in background when closed.</div>
                </div>
              </div>
              <ToggleSwitch checked={continueRunning} onChange={setContinueRunning} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <BellOff size={16} color="var(--accent-rose)" />
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>Quiet Mode</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>Reduce notifications and system alerts.</div>
                </div>
              </div>
              <ToggleSwitch checked={quietMode} onChange={setQuietMode} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Clock size={16} color="var(--accent-indigo)" />
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>Idle Timeout</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>Pause heavy tasks after a period of inactivity.</div>
                </div>
              </div>
              <select
                value={idleTimeout}
                onChange={e => setIdleTimeout(e.target.value)}
                style={{
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  outline: 'none',
                  cursor: 'pointer',
                  width: '140px'
                }}
              >
                <option value="15 minutes">15 minutes</option>
                <option value="30 minutes">30 minutes</option>
                <option value="1 hour">1 hour</option>
                <option value="Never">Never</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Startup Summary Section */}
      <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Startup Summary</h3>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Overview of current startup configuration.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
          {/* Card 1 */}
          <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-md)', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ padding: '8px', borderRadius: '8px', background: 'var(--badge-bg)', color: 'var(--accent-primary)' }}>
              <Rocket size={16} />
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Launch Behavior</div>
              <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                {launchBehavior === 'open' ? 'Open RETEH' : launchBehavior === 'background' ? 'Start in Background' : 'Manual Start'}
              </div>
            </div>
          </div>

          {/* Card 2 */}
          <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-md)', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#34d399', boxShadow: '0 0 8px #34d399', marginLeft: '6px' }} />
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Auto Start</div>
              <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>{autoStartCount} of 4 enabled</div>
            </div>
          </div>

          {/* Card 3 */}
          <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-md)', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ padding: '8px', borderRadius: '8px', background: 'var(--badge-bg)', color: 'var(--accent-emerald)' }}>
              <Gauge size={16} />
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Performance Mode</div>
              <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>Optimized</div>
            </div>
          </div>

          {/* Card 4 */}
          <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-md)', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ padding: '8px', borderRadius: '8px', background: 'var(--badge-bg)', color: 'var(--accent-indigo)' }}>
              <Monitor size={16} />
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Background Mode</div>
              <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>Active</div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Actions Bar */}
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
          <button className="btn" onClick={handleReset} style={{ fontSize: '0.85rem' }}>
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
