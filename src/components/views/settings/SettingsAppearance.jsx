import React from 'react';
import { Palette, Moon, Sun, Monitor, Sparkles, Sliders, Check } from 'lucide-react';
import { useTheme } from '../../../context/ThemeContext';

export default function SettingsAppearance() {
  const {
    themeMode,
    setThemeMode,
    accentId,
    setAccentId,
    glassIntensity,
    setGlassIntensity,
    uiScale,
    setUiScale,
    fontFamily,
    setFontFamily,
    ACCENT_PRESETS
  } = useTheme();

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* Theme Mode Selection */}
      <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Palette size={20} color="var(--accent-primary)" />
          <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Main Application Theme</h3>
        </div>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          Uniform monochrome black & white body design system with customizable sidebar ombre accents.
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
          {[
            { id: 'dark', title: 'Uniform Black & White', desc: 'Sleek pitch black (#000000) canvas with high contrast cards', icon: Moon },
            { id: 'light', title: 'Clean Light Mode', desc: 'Bright daylight canvas with dark gray typography', icon: Sun },
            { id: 'system', title: 'System Default', desc: 'Matches your OS appearance preferences', icon: Monitor },
          ].map(item => {
            const Icon = item.icon;
            const isSelected = themeMode === item.id;
            return (
              <div
                key={item.id}
                onClick={() => setThemeMode(item.id)}
                style={{
                  padding: '16px',
                  borderRadius: 'var(--radius-md)',
                  background: isSelected ? 'var(--badge-bg)' : 'var(--bg-input)',
                  border: isSelected ? '2px solid var(--accent-primary)' : '1px solid var(--border-color)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  transition: 'all 0.2s ease'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Icon size={18} color={isSelected ? 'var(--accent-primary)' : 'var(--text-secondary)'} />
                  {isSelected && <Check size={16} color="var(--accent-primary)" />}
                </div>
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.title}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.desc}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Sidebar Ombre & Accent Color Palettes */}
      <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Sparkles size={20} color="var(--accent-primary)" />
            <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Sidebar Ombre & Accent Palettes</h3>
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--accent-primary)', fontWeight: 600, background: 'var(--badge-bg)', padding: '2px 8px', borderRadius: '4px' }}>
            Updates Sidebar Live
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
          {Object.values(ACCENT_PRESETS).map(preset => {
            const isSelected = accentId === preset.id;
            return (
              <div
                key={preset.id}
                onClick={() => setAccentId(preset.id)}
                style={{
                  padding: '14px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-input)',
                  border: isSelected ? `2px solid ${preset.color}` : '1px solid var(--border-color)',
                  boxShadow: isSelected ? preset.shadowGlow : 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  transition: 'all 0.2s ease'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      background: preset.accentGradient,
                      boxShadow: `0 0 10px ${preset.color}bb`,
                      display: 'inline-block'
                    }} />
                    <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{preset.name}</span>
                  </div>
                  {isSelected && <Check size={16} color={preset.color} />}
                </div>

                {/* Mini Sidebar Ombre Preview Swatch */}
                <div style={{
                  height: '36px',
                  borderRadius: 'var(--radius-sm)',
                  background: preset.sidebarOmbre,
                  border: `1px solid ${preset.sidebarBorder}`,
                  padding: '4px 8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <div style={{ width: '14px', height: '14px', borderRadius: '3px', background: preset.accentGradient }} />
                    <div style={{ width: '20px', height: '4px', background: 'rgba(255,255,255,0.4)', borderRadius: '2px', alignSelf: 'center' }} />
                  </div>
                  <span style={{ fontSize: '0.65rem', color: preset.badgeText, fontWeight: 500 }}>Ombre Gradient</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* UI Scaling & Font Selection */}
      <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Sliders size={20} color="var(--accent-primary)" />
          <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>UI Scaling & Typography</h3>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.875rem' }}>
              <span>Glassmorphism Backdrop Intensity</span>
              <span style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>{glassIntensity}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={glassIntensity}
              onChange={e => setGlassIntensity(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--accent-primary)', cursor: 'pointer' }}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.875rem' }}>
              <span>Interface Zoom / Scaling</span>
              <span style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>{uiScale}%</span>
            </div>
            <input
              type="range"
              min="80"
              max="130"
              step="5"
              value={uiScale}
              onChange={e => setUiScale(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--accent-primary)', cursor: 'pointer' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
            <div>
              <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>Primary UI Font</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Typography applied globally across all RETEH views.</div>
            </div>
            <select
              value={fontFamily}
              onChange={e => setFontFamily(e.target.value)}
              style={{ padding: '8px 14px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', width: '200px' }}
            >
              <option value="Inter">Inter (Default Modern)</option>
              <option value="JetBrains Mono">JetBrains Mono (Developer)</option>
              <option value="Roboto">Roboto</option>
              <option value="System UI">System Native</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}

