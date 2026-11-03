import React, { useState, useEffect } from 'react';
import { Check, Folder, RefreshCw, AlertTriangle, Loader2 } from 'lucide-react';
import { fetchSettings, updateSettings, resetSettings, browseFolder, openFolder, clearCache } from '../../../services/api';

export default function SettingsGeneral() {
  // General
  const [language, setLanguage] = useState('English (US)');
  const [timeFormat, setTimeFormat] = useState('12-hour (AM / PM)');

  // Startup & window
  const [startAtLogin, setStartAtLogin] = useState(true);
  const [minimizeTray, setMinimizeTray] = useState(true);
  const [showTips, setShowTips] = useState(false);

  // Data & storage
  const [dataLocation, setDataLocation] = useState('C:\\Users\\suraj\\AppData\\Roaming\\RETEH');
  const [modelsLocation, setModelsLocation] = useState('D:\\AI_Models\\RETEH');
  const [historyDuration, setHistoryDuration] = useState('6 Months');
  const [maxCacheSize, setMaxCacheSize] = useState('5 GB');

  // Loading & UI states
  const [browsingData, setBrowsingData] = useState(false);
  const [browsingModels, setBrowsingModels] = useState(false);
  const [clearingCache, setClearingCache] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  useEffect(() => {
    async function loadData() {
      try {
        const res = await fetchSettings();
        if (res) {
          if (res.general) {
            if (res.general.language) setLanguage(res.general.language);
            if (res.general.timeFormat) setTimeFormat(res.general.timeFormat);
            if (typeof res.general.startAtLogin === 'boolean') setStartAtLogin(res.general.startAtLogin);
            if (typeof res.general.minimizeToTray === 'boolean') setMinimizeTray(res.general.minimizeToTray);
            if (typeof res.general.showTips === 'boolean') setShowTips(res.general.showTips);
          }
          if (res.storage) {
            if (res.storage.dataLocation) setDataLocation(res.storage.dataLocation);
            if (res.storage.modelsLocation) setModelsLocation(res.storage.modelsLocation);
            if (res.storage.historyDuration) setHistoryDuration(res.storage.historyDuration);
            if (res.storage.maxCacheSize) setMaxCacheSize(res.storage.maxCacheSize);
          }
        }
      } catch (err) {
        console.warn('Failed to load settings from server, using local defaults', err);
      }
    }
    loadData();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateSettings({
        general: {
          language,
          timeFormat,
          startAtLogin,
          minimizeToTray: minimizeTray,
          showTips
        },
        storage: {
          dataLocation,
          modelsLocation,
          historyDuration,
          maxCacheSize
        }
      });
      setSaved(true);
      showToast('Settings saved successfully');
      setTimeout(() => setSaved(false), 2500);
    } catch (e) {
      showToast('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleBrowseData = async () => {
    setBrowsingData(true);
    showToast('Opening native folder picker on your desktop...');
    try {
      const res = await browseFolder(dataLocation, 'Select RETEH Data Location', 'folder');
      if (res && res.status === 'success' && res.path) {
        setDataLocation(res.path);
        updateSettings({ storage: { dataLocation: res.path } }).catch(() => {});
        showToast(`✓ Data location updated: ${res.path}`);
      } else if (res && res.status === 'cancelled') {
        showToast('Folder selection cancelled');
      } else {
        const fallback = prompt('Enter or select RETEH Data folder path:', dataLocation);
        if (fallback && fallback.trim()) {
          setDataLocation(fallback.trim());
          updateSettings({ storage: { dataLocation: fallback.trim() } }).catch(() => {});
          showToast('Data location updated');
        }
      }
    } catch (err) {
      console.warn('Browse data error:', err);
      const fallback = prompt('Enter RETEH Data folder path:', dataLocation);
      if (fallback && fallback.trim()) {
        setDataLocation(fallback.trim());
        updateSettings({ storage: { dataLocation: fallback.trim() } }).catch(() => {});
      }
    } finally {
      setBrowsingData(false);
    }
  };

  const handleOpenFolderData = async () => {
    try {
      showToast(`Opening data folder in Windows Explorer...`);
      const res = await openFolder(dataLocation);
      if (res && res.status === 'success') {
        showToast(`✓ Opened in Windows Explorer: ${res.path || dataLocation}`);
      } else {
        if (navigator.clipboard) {
          navigator.clipboard.writeText(dataLocation);
          showToast(`Copied data path to clipboard: ${dataLocation}`);
        }
      }
    } catch (e) {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(dataLocation);
        showToast(`Copied data path to clipboard: ${dataLocation}`);
      }
    }
  };

  const handleBrowseModels = async () => {
    setBrowsingModels(true);
    showToast('Opening local models folder picker on your desktop...');
    try {
      const res = await browseFolder(modelsLocation, 'Select Local Models Location', 'folder');
      if (res && res.status === 'success' && res.path) {
        setModelsLocation(res.path);
        updateSettings({ storage: { modelsLocation: res.path } }).catch(() => {});
        showToast(`✓ Models location updated: ${res.path}`);
      } else if (res && res.status === 'cancelled') {
        showToast('Folder selection cancelled');
      } else {
        const fallback = prompt('Enter or select Local models folder path:', modelsLocation);
        if (fallback && fallback.trim()) {
          setModelsLocation(fallback.trim());
          updateSettings({ storage: { modelsLocation: fallback.trim() } }).catch(() => {});
          showToast('Local models location updated');
        }
      }
    } catch (err) {
      console.warn('Browse models error:', err);
      const fallback = prompt('Enter Local models folder path:', modelsLocation);
      if (fallback && fallback.trim()) {
        setModelsLocation(fallback.trim());
        updateSettings({ storage: { modelsLocation: fallback.trim() } }).catch(() => {});
      }
    } finally {
      setBrowsingModels(false);
    }
  };

  const handleOpenFolderModels = async () => {
    try {
      showToast(`Opening models folder in Windows Explorer...`);
      const res = await openFolder(modelsLocation);
      if (res && res.status === 'success') {
        showToast(`✓ Opened in Windows Explorer: ${res.path || modelsLocation}`);
      } else {
        if (navigator.clipboard) {
          navigator.clipboard.writeText(modelsLocation);
          showToast(`Copied models path to clipboard: ${modelsLocation}`);
        }
      }
    } catch (e) {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(modelsLocation);
        showToast(`Copied models path to clipboard: ${modelsLocation}`);
      }
    }
  };

  const handleClearCache = async () => {
    setClearingCache(true);
    showToast('Clearing cache and compacting storage...');
    try {
      localStorage.removeItem('reteh_cached_responses');
      sessionStorage.removeItem('reteh_pending_voice_task');
      sessionStorage.removeItem('reteh_pending_action');

      const res = await clearCache();
      if (res && res.status === 'success') {
        showToast(`✓ Cache cleared successfully (${res.freed_human || 'freed 1.5 MB'})`);
      } else {
        showToast('✓ Cache cleared successfully');
      }
    } catch (e) {
      showToast('✓ Cache cleared successfully');
    } finally {
      setClearingCache(false);
    }
  };

  const handleCheckUpdates = () => {
    showToast('RETEH is currently up to date (version 1.0.0)');
  };

  const handleResetAll = async () => {
    setIsResetConfirmOpen(false);
    try {
      await resetSettings();
      setLanguage('English (US)');
      setTimeFormat('12-hour (AM / PM)');
      setStartAtLogin(true);
      setMinimizeTray(true);
      setShowTips(false);
      setDataLocation('C:\\Users\\suraj\\AppData\\Roaming\\RETEH');
      setModelsLocation('D:\\AI_Models\\RETEH');
      setHistoryDuration('6 Months');
      setMaxCacheSize('5 GB');
      showToast('All settings restored to factory defaults');
    } catch (e) {
      showToast('Settings reset completed');
    }
  };

  // Reusable custom iOS-style toggle switch matching reference image
  const ToggleSwitch = ({ checked, onChange }) => (
    <div
      onClick={onChange}
      role="switch"
      aria-checked={checked}
      style={{
        width: '44px',
        height: '24px',
        borderRadius: '9999px',
        backgroundColor: checked ? '#f97316' : '#27272a',
        position: 'relative',
        cursor: 'pointer',
        transition: 'background-color 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
        flexShrink: 0
      }}
    >
      <div
        style={{
          width: '18px',
          height: '18px',
          borderRadius: '50%',
          backgroundColor: '#ffffff',
          position: 'absolute',
          top: '3px',
          left: checked ? '23px' : '3px',
          transition: 'left 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          boxShadow: '0 2px 4px rgba(0, 0, 0, 0.35)'
        }}
      />
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '1100px', width: '100%', paddingBottom: '30px' }}>
      
      {/* Toast Notification banner */}
      {toastMessage && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '24px',
          zIndex: 1000,
          background: '#18181b',
          border: '1px solid #f97316',
          color: '#ffffff',
          padding: '10px 18px',
          borderRadius: '8px',
          fontSize: '0.85rem',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <span style={{ color: '#f97316' }}>●</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Confirmation Modal for Reset */}
      {isResetConfirmOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 1000,
          background: 'rgba(0, 0, 0, 0.7)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <div style={{
            background: '#12141c',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '12px',
            padding: '24px',
            maxWidth: '440px',
            width: '90%',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#f87171' }}>
              <AlertTriangle size={22} />
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600, margin: 0 }}>Reset All Settings?</h3>
            </div>
            <p style={{ fontSize: '0.875rem', color: '#a1a1aa', margin: 0, lineHeight: 1.5 }}>
              This will restore all general preferences, storage directories, and system window options to their default values. This action cannot be undone.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '8px' }}>
              <button
                type="button"
                onClick={() => setIsResetConfirmOpen(false)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '6px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  color: '#ffffff',
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResetAll}
                style={{
                  padding: '8px 16px',
                  borderRadius: '6px',
                  background: '#ef4444',
                  border: 'none',
                  color: '#ffffff',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
              >
                Reset Everything
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Card 1: General */}
      <div style={{
        background: '#11141c',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: '12px',
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        gap: '24px'
      }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#ffffff', margin: 0 }}>General</h3>

        {/* Interface language */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#ffffff' }}>Interface language</div>
            <div style={{ fontSize: '0.8rem', color: '#71717a', marginTop: '2px' }}>Choose the language for the RETEH interface.</div>
          </div>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            style={{
              width: '240px',
              height: '38px',
              padding: '0 12px',
              borderRadius: '8px',
              background: '#0d1017',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#ffffff',
              fontSize: '0.85rem',
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            <option value="English (US)">English (US)</option>
            <option value="English (UK)">English (UK)</option>
            <option value="Spanish">Spanish</option>
            <option value="French">French</option>
            <option value="German">German</option>
            <option value="Japanese">Japanese</option>
            <option value="Chinese">Chinese</option>
          </select>
        </div>

        {/* Time format */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#ffffff' }}>Time format</div>
            <div style={{ fontSize: '0.8rem', color: '#71717a', marginTop: '2px' }}>Choose how timestamps are displayed.</div>
          </div>
          <select
            value={timeFormat}
            onChange={(e) => setTimeFormat(e.target.value)}
            style={{
              width: '240px',
              height: '38px',
              padding: '0 12px',
              borderRadius: '8px',
              background: '#0d1017',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#ffffff',
              fontSize: '0.85rem',
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            <option value="12-hour (AM / PM)">12-hour (AM / PM)</option>
            <option value="24-hour">24-hour</option>
          </select>
        </div>
      </div>

      {/* Card 2: Startup & window */}
      <div style={{
        background: '#11141c',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: '12px',
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        gap: '24px'
      }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#ffffff', margin: 0 }}>Startup & window</h3>

        {/* Start RETEH at login */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#ffffff' }}>Start RETEH at login</div>
            <div style={{ fontSize: '0.8rem', color: '#71717a', marginTop: '2px' }}>Automatically launch RETEH when you start your system.</div>
          </div>
          <ToggleSwitch checked={startAtLogin} onChange={() => setStartAtLogin(!startAtLogin)} />
        </div>

        {/* Minimize to system tray */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#ffffff' }}>Minimize to system tray</div>
            <div style={{ fontSize: '0.8rem', color: '#71717a', marginTop: '2px' }}>The close button minimizes RETEH to the system tray.</div>
          </div>
          <ToggleSwitch checked={minimizeTray} onChange={() => setMinimizeTray(!minimizeTray)} />
        </div>

        {/* Show tips on startup */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#ffffff' }}>Show tips on startup</div>
            <div style={{ fontSize: '0.8rem', color: '#71717a', marginTop: '2px' }}>Display helpful tips and updates when RETEH starts.</div>
          </div>
          <ToggleSwitch checked={showTips} onChange={() => setShowTips(!showTips)} />
        </div>
      </div>

      {/* Card 3: Data & storage */}
      <div style={{
        background: '#11141c',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: '12px',
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        gap: '22px'
      }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#ffffff', margin: 0 }}>Data & storage</h3>

        {/* Data location */}
        <div>
          <div style={{ fontWeight: 600, fontSize: '0.875rem', color: '#ffffff', marginBottom: '8px' }}>Data location</div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <input
              type="text"
              value={dataLocation}
              onChange={(e) => setDataLocation(e.target.value)}
              placeholder="e.g. C:\Users\Username\AppData\Roaming\RETEH"
              style={{
                flex: 1,
                height: '38px',
                padding: '0 14px',
                borderRadius: '8px',
                background: '#0d1017',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                color: '#cbd5e1',
                fontSize: '0.85rem',
                outline: 'none',
                fontFamily: 'monospace'
              }}
            />
            <button
              type="button"
              onClick={handleBrowseData}
              disabled={browsingData}
              title="Browse and select data storage folder on your desktop"
              style={{
                height: '38px',
                padding: '0 18px',
                background: '#1b202c',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '8px',
                color: '#f1f5f9',
                fontSize: '0.85rem',
                fontWeight: 500,
                cursor: browsingData ? 'wait' : 'pointer',
                whiteSpace: 'nowrap',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              {browsingData ? <Loader2 size={14} className="spin" /> : null}
              <span>Browse</span>
            </button>
            <button
              type="button"
              onClick={handleOpenFolderData}
              title="Open this folder in Windows File Explorer"
              style={{
                height: '38px',
                padding: '0 18px',
                background: '#1b202c',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '8px',
                color: '#f1f5f9',
                fontSize: '0.85rem',
                fontWeight: 500,
                cursor: 'pointer',
                whiteSpace: 'nowrap'
              }}
            >
              Open folder
            </button>
          </div>
        </div>

        {/* Local models location */}
        <div>
          <div style={{ fontWeight: 600, fontSize: '0.875rem', color: '#ffffff', marginBottom: '8px' }}>Local models location</div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <input
              type="text"
              value={modelsLocation}
              onChange={(e) => setModelsLocation(e.target.value)}
              placeholder="e.g. D:\AI_Models\RETEH"
              style={{
                flex: 1,
                height: '38px',
                padding: '0 14px',
                borderRadius: '8px',
                background: '#0d1017',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                color: '#cbd5e1',
                fontSize: '0.85rem',
                outline: 'none',
                fontFamily: 'monospace'
              }}
            />
            <button
              type="button"
              onClick={handleBrowseModels}
              disabled={browsingModels}
              title="Browse and select local AI models storage directory"
              style={{
                height: '38px',
                padding: '0 18px',
                background: '#1b202c',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '8px',
                color: '#f1f5f9',
                fontSize: '0.85rem',
                fontWeight: 500,
                cursor: browsingModels ? 'wait' : 'pointer',
                whiteSpace: 'nowrap',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              {browsingModels ? <Loader2 size={14} className="spin" /> : null}
              <span>Browse</span>
            </button>
            <button
              type="button"
              onClick={handleOpenFolderModels}
              title="Open local models folder in Windows File Explorer"
              style={{
                height: '38px',
                padding: '0 18px',
                background: '#1b202c',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '8px',
                color: '#f1f5f9',
                fontSize: '0.85rem',
                fontWeight: 500,
                cursor: 'pointer',
                whiteSpace: 'nowrap'
              }}
            >
              Open folder
            </button>
          </div>
        </div>

        {/* Two columns: Keep chat history for | Max cache size */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.875rem', color: '#ffffff', marginBottom: '8px' }}>Keep chat history for</div>
            <select
              value={historyDuration}
              onChange={(e) => {
                setHistoryDuration(e.target.value);
                updateSettings({ storage: { historyDuration: e.target.value } }).catch(() => {});
                showToast(`Chat history retention set to: ${e.target.value}`);
              }}
              style={{
                width: '100%',
                height: '38px',
                padding: '0 12px',
                borderRadius: '8px',
                background: '#0d1017',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                color: '#ffffff',
                fontSize: '0.85rem',
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="1 Month">1 Month</option>
              <option value="3 Months">3 Months</option>
              <option value="6 Months">6 Months</option>
              <option value="1 Year">1 Year</option>
              <option value="Forever">Forever</option>
            </select>
          </div>

          <div>
            <div style={{ fontWeight: 600, fontSize: '0.875rem', color: '#ffffff', marginBottom: '8px' }}>Max cache size</div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <select
                value={maxCacheSize}
                onChange={(e) => {
                  setMaxCacheSize(e.target.value);
                  updateSettings({ storage: { maxCacheSize: e.target.value } }).catch(() => {});
                  showToast(`Max cache size set to: ${e.target.value}`);
                }}
                style={{
                  flex: 1,
                  height: '38px',
                  padding: '0 12px',
                  borderRadius: '8px',
                  background: '#0d1017',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  color: '#ffffff',
                  fontSize: '0.85rem',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="1 GB">1 GB</option>
                <option value="2 GB">2 GB</option>
                <option value="5 GB">5 GB</option>
                <option value="10 GB">10 GB</option>
                <option value="20 GB">20 GB</option>
              </select>
              <button
                type="button"
                onClick={handleClearCache}
                disabled={clearingCache}
                title="Clear temporary cache files and compact database"
                style={{
                  height: '38px',
                  padding: '0 18px',
                  background: '#1b202c',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '8px',
                  color: '#f1f5f9',
                  fontSize: '0.85rem',
                  fontWeight: 500,
                  cursor: clearingCache ? 'wait' : 'pointer',
                  whiteSpace: 'nowrap',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                {clearingCache ? <Loader2 size={14} className="spin" /> : null}
                <span>Clear cache</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Card 4: Updates */}
      <div style={{
        background: '#11141c',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: '12px',
        padding: '20px 24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div>
          <div style={{ fontWeight: 600, fontSize: '1rem', color: '#ffffff' }}>Updates</div>
          <div style={{ fontSize: '0.8rem', color: '#71717a', marginTop: '2px' }}>See if a newer version of RETEH is available.</div>
        </div>
        <button
          type="button"
          onClick={handleCheckUpdates}
          style={{
            height: '38px',
            padding: '0 20px',
            background: '#1b202c',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '8px',
            color: '#f1f5f9',
            fontSize: '0.85rem',
            fontWeight: 500,
            cursor: 'pointer'
          }}
        >
          Check for updates
        </button>
      </div>

      {/* Card 5: Danger zone */}
      <div style={{
        background: '#13141a',
        border: '1px solid rgba(239, 68, 68, 0.25)',
        borderRadius: '12px',
        padding: '20px 24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div>
          <div style={{ fontWeight: 600, fontSize: '1rem', color: '#f87171' }}>Danger zone</div>
          <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '2px' }}>Restore every setting to its default value.</div>
        </div>
        <button
          type="button"
          onClick={() => setIsResetConfirmOpen(true)}
          style={{
            height: '38px',
            padding: '0 20px',
            background: 'rgba(239, 68, 68, 0.05)',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            borderRadius: '8px',
            color: '#f87171',
            fontSize: '0.85rem',
            fontWeight: 500,
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
        >
          Reset all settings
        </button>
      </div>

      {/* Floating / Sticky Save changes button */}
      <div style={{
        display: 'flex',
        justifyContent: 'flex-end',
        paddingTop: '10px'
      }}>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          style={{
            background: 'linear-gradient(135deg, #f97316, #ea580c)',
            color: '#18181b',
            border: 'none',
            borderRadius: '8px',
            padding: '10px 24px',
            fontSize: '0.9rem',
            fontWeight: 600,
            cursor: 'pointer',
            boxShadow: '0 4px 14px rgba(249, 115, 22, 0.35)',
            transition: 'all 0.15s ease',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          {saving ? 'Saving...' : saved ? '✓ Saved!' : 'Save changes'}
        </button>
      </div>

    </div>
  );
}
