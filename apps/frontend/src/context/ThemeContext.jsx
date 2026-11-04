import React, { createContext, useContext, useState, useEffect } from 'react';

export const ACCENT_PRESETS = {
  orange: {
    id: 'orange',
    name: 'Sunset Orange',
    color: '#f97316',
    secondaryColor: '#ef4444',
    sidebarOmbre: 'linear-gradient(180deg, #180c05 0%, #0d0603 45%, #050302 100%)',
    sidebarBorder: 'rgba(249, 115, 22, 0.3)',
    accentGradient: 'linear-gradient(135deg, #f97316, #ef4444)',
    borderGlow: 'rgba(249, 115, 22, 0.4)',
    shadowGlow: '0 0 20px rgba(249, 115, 22, 0.3)',
    badgeBg: 'rgba(249, 115, 22, 0.15)',
    badgeText: '#fb923c',
    activeText: '#18181b'
  },
  purple: {
    id: 'purple',
    name: 'Purple Glow',
    color: '#8b5cf6',
    secondaryColor: '#6366f1',
    sidebarOmbre: 'linear-gradient(180deg, #1d0c3d 0%, #110727 45%, #050508 100%)',
    sidebarBorder: 'rgba(139, 92, 246, 0.3)',
    accentGradient: 'linear-gradient(135deg, #8b5cf6, #6366f1)',
    borderGlow: 'rgba(139, 92, 246, 0.4)',
    shadowGlow: '0 0 20px rgba(139, 92, 246, 0.3)',
    badgeBg: 'rgba(139, 92, 246, 0.15)',
    badgeText: '#c084fc'
  },
  indigo: {
    id: 'indigo',
    name: 'Indigo Neon',
    color: '#6366f1',
    secondaryColor: '#3b82f6',
    sidebarOmbre: 'linear-gradient(180deg, #0e123d 0%, #080b27 45%, #04050d 100%)',
    sidebarBorder: 'rgba(99, 102, 241, 0.3)',
    accentGradient: 'linear-gradient(135deg, #6366f1, #3b82f6)',
    borderGlow: 'rgba(99, 102, 241, 0.4)',
    shadowGlow: '0 0 20px rgba(99, 102, 241, 0.3)',
    badgeBg: 'rgba(99, 102, 241, 0.15)',
    badgeText: '#a5b4fc'
  },
  cyan: {
    id: 'cyan',
    name: 'Electric Cyan',
    color: '#06b6d4',
    secondaryColor: '#3b82f6',
    sidebarOmbre: 'linear-gradient(180deg, #042538 0%, #031624 45%, #02080d 100%)',
    sidebarBorder: 'rgba(6, 182, 212, 0.3)',
    accentGradient: 'linear-gradient(135deg, #06b6d4, #3b82f6)',
    borderGlow: 'rgba(6, 182, 212, 0.4)',
    shadowGlow: '0 0 20px rgba(6, 182, 212, 0.3)',
    badgeBg: 'rgba(6, 182, 212, 0.15)',
    badgeText: '#67e8f9'
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald Wave',
    color: '#10b981',
    secondaryColor: '#06b6d4',
    sidebarOmbre: 'linear-gradient(180deg, #042d20 0%, #031a12 45%, #020a07 100%)',
    sidebarBorder: 'rgba(16, 185, 129, 0.3)',
    accentGradient: 'linear-gradient(135deg, #10b981, #06b6d4)',
    borderGlow: 'rgba(16, 185, 129, 0.4)',
    shadowGlow: '0 0 20px rgba(16, 185, 129, 0.3)',
    badgeBg: 'rgba(16, 185, 129, 0.15)',
    badgeText: '#6ee7b7'
  },
  rose: {
    id: 'rose',
    name: 'Rose Synth',
    color: '#f43f5e',
    secondaryColor: '#8b5cf6',
    sidebarOmbre: 'linear-gradient(180deg, #380b1a 0%, #21050e 45%, #080204 100%)',
    sidebarBorder: 'rgba(244, 63, 94, 0.3)',
    accentGradient: 'linear-gradient(135deg, #f43f5e, #8b5cf6)',
    borderGlow: 'rgba(244, 63, 94, 0.4)',
    shadowGlow: '0 0 20px rgba(244, 63, 94, 0.3)',
    badgeBg: 'rgba(244, 63, 94, 0.15)',
    badgeText: '#fda4af'
  },
  amber: {
    id: 'amber',
    name: 'Amber Flame',
    color: '#f59e0b',
    secondaryColor: '#f43f5e',
    sidebarOmbre: 'linear-gradient(180deg, #381d04 0%, #211002 45%, #080401 100%)',
    sidebarBorder: 'rgba(245, 158, 11, 0.3)',
    accentGradient: 'linear-gradient(135deg, #f59e0b, #f43f5e)',
    borderGlow: 'rgba(245, 158, 11, 0.4)',
    shadowGlow: '0 0 20px rgba(245, 158, 11, 0.3)',
    badgeBg: 'rgba(245, 158, 11, 0.15)',
    badgeText: '#fde047'
  },
  mono: {
    id: 'mono',
    name: 'Obsidian Mono',
    color: '#ffffff',
    secondaryColor: '#a1a1aa',
    sidebarOmbre: 'linear-gradient(180deg, #27272a 0%, #18181b 45%, #050508 100%)',
    sidebarBorder: 'rgba(255, 255, 255, 0.25)',
    accentGradient: 'linear-gradient(135deg, #ffffff, #a1a1aa)',
    borderGlow: 'rgba(255, 255, 255, 0.3)',
    shadowGlow: '0 0 20px rgba(255, 255, 255, 0.2)',
    badgeBg: 'rgba(255, 255, 255, 0.15)',
    badgeText: '#ffffff',
    activeText: '#18181b'
  }
};

const ThemeContext = createContext();

export function ThemeProvider({ children }) {
  const [themeMode, setThemeMode] = useState(() => {
    return localStorage.getItem('reteh_theme_mode') || 'dark';
  });

  const [accentId, setAccentId] = useState(() => {
    return localStorage.getItem('reteh_accent_id') || 'orange';
  });

  const [glassIntensity, setGlassIntensity] = useState(() => {
    return Number(localStorage.getItem('reteh_glass_intensity')) || 75;
  });

  const [uiScale, setUiScale] = useState(() => {
    return Number(localStorage.getItem('reteh_ui_scale')) || 100;
  });

  const [fontFamily, setFontFamily] = useState(() => {
    return localStorage.getItem('reteh_font_family') || 'Inter';
  });

  useEffect(() => {
    const root = document.documentElement;
    const preset = ACCENT_PRESETS[accentId] || ACCENT_PRESETS.purple;

    // Apply main monochrome theme variables
    if (themeMode === 'light') {
      root.style.setProperty('--bg-dark', '#f8fafc');
      root.style.setProperty('--bg-sidebar', '#ffffff');
      root.style.setProperty('--bg-card', '#ffffff');
      root.style.setProperty('--bg-card-hover', '#f1f5f9');
      root.style.setProperty('--bg-card-active', '#e2e8f0');
      root.style.setProperty('--bg-input', '#f1f5f9');
      root.style.setProperty('--text-primary', '#0f172a');
      root.style.setProperty('--text-secondary', '#475569');
      root.style.setProperty('--text-muted', '#94a3b8');
      root.style.setProperty('--border-color', 'rgba(0, 0, 0, 0.1)');
      root.style.setProperty('--border-color-hover', 'rgba(0, 0, 0, 0.2)');
    } else {
      // Dark Mode: Uniform High-Contrast Black & White
      root.style.setProperty('--bg-dark', '#000000');
      root.style.setProperty('--bg-sidebar', '#0a0a0c');
      root.style.setProperty('--bg-card', '#0a0a0c');
      root.style.setProperty('--bg-card-hover', '#121216');
      root.style.setProperty('--bg-card-active', '#18181f');
      root.style.setProperty('--bg-input', '#111114');
      root.style.setProperty('--text-primary', '#ffffff');
      root.style.setProperty('--text-secondary', '#a1a1aa');
      root.style.setProperty('--text-muted', '#71717a');
      root.style.setProperty('--border-color', 'rgba(255, 255, 255, 0.08)');
      root.style.setProperty('--border-color-hover', 'rgba(255, 255, 255, 0.16)');
    }

    // Sidebar text is always crisp white regardless of clean light / dark mode
    root.style.setProperty('--sidebar-text-primary', '#ffffff');
    root.style.setProperty('--sidebar-text-secondary', 'rgba(255, 255, 255, 0.85)');

    // Apply Sidebar Ombre Gradient and Accent variables
    root.style.setProperty('--sidebar-ombre', preset.sidebarOmbre);
    root.style.setProperty('--sidebar-border', preset.sidebarBorder);
    root.style.setProperty('--accent-primary', preset.color);
    root.style.setProperty('--accent-secondary', preset.secondaryColor);
    root.style.setProperty('--accent-indigo', preset.color);
    root.style.setProperty('--accent-purple', preset.secondaryColor);
    root.style.setProperty('--accent-gradient', preset.accentGradient);
    root.style.setProperty('--accent-active-text', preset.activeText || '#ffffff');
    root.style.setProperty('--border-glow', preset.borderGlow);
    root.style.setProperty('--shadow-glow', preset.shadowGlow);
    root.style.setProperty('--badge-bg', preset.badgeBg);
    root.style.setProperty('--badge-text', preset.badgeText);

    // Font & Scale
    let fontStr = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
    if (fontFamily === 'JetBrains Mono') fontStr = "'JetBrains Mono', monospace";
    if (fontFamily === 'Roboto') fontStr = "'Roboto', sans-serif";
    root.style.setProperty('--font-sans', fontStr);

    // Store in LocalStorage
    localStorage.setItem('reteh_theme_mode', themeMode);
    localStorage.setItem('reteh_accent_id', accentId);
    localStorage.setItem('reteh_glass_intensity', glassIntensity);
    localStorage.setItem('reteh_ui_scale', uiScale);
    localStorage.setItem('reteh_font_family', fontFamily);
  }, [themeMode, accentId, glassIntensity, uiScale, fontFamily]);

  return (
    <ThemeContext.Provider value={{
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
      currentPreset: ACCENT_PRESETS[accentId] || ACCENT_PRESETS.purple,
      ACCENT_PRESETS
    }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
