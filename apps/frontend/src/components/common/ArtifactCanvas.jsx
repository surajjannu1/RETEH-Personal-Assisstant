import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Copy, 
  Check, 
  Download, 
  Code2, 
  Eye, 
  Maximize2, 
  Minimize2, 
  Sparkles, 
  Play,
  RotateCw,
  Layers,
  Terminal
} from 'lucide-react';

/**
 * ArtifactCanvas Component (Claude Chat Style)
 * Displays generated code, HTML, SVG, or JavaScript in an interactive right-hand split view.
 * Supports:
 * - Code tab (with line numbers and live editable code)
 * - Live Preview tab (sandboxed HTML/SVG/JavaScript rendering with interactive DOM & console)
 * - Draggable width divider to resize canvas
 * - One-click Copy & Download
 * - Expand / Fullscreen mode
 */
export default function ArtifactCanvas({
  isOpen = false,
  artifact = null, // { id, title, language, code, type }
  onClose,
  onUpdateCode
}) {
  const [activeTab, setActiveTab] = useState('code'); // 'code' | 'preview'
  const [currentCode, setCurrentCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [width, setWidth] = useState(540);
  const [isResizing, setIsResizing] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);

  useEffect(() => {
    if (artifact && artifact.code !== undefined) {
      setCurrentCode(artifact.code);
      const lang = (artifact.language || '').toLowerCase();
      // Default to Preview tab for interactive formats
      if (['html', 'svg', 'xml'].includes(lang)) {
        setActiveTab('preview');
      } else {
        setActiveTab('code');
      }
    }
  }, [artifact]);

  // Resizing mouse handlers
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isResizing) return;
      const newWidth = window.innerWidth - e.clientX;
      if (newWidth >= 360 && newWidth <= window.innerWidth * 0.85) {
        setWidth(newWidth);
      }
    };

    const handleMouseUp = () => {
      if (isResizing) {
        setIsResizing(false);
      }
    };

    if (isResizing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  if (!isOpen || !artifact) return null;

  const title = artifact.title || `Snippet.${artifact.language || 'txt'}`;
  const lang = (artifact.language || 'text').toLowerCase();
  const canPreview = ['html', 'svg', 'xml', 'markdown', 'md', 'javascript', 'js', 'css'].includes(lang);

  const handleCopy = () => {
    navigator.clipboard.writeText(currentCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([currentCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = title.includes('.') ? title : `${title}.${lang === 'javascript' ? 'js' : lang === 'python' ? 'py' : lang}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCodeChange = (e) => {
    const val = e.target.value;
    setCurrentCode(val);
    if (onUpdateCode) {
      onUpdateCode(val);
    }
  };

  const handleRefreshPreview = () => {
    setPreviewKey(prev => prev + 1);
  };

  // Build the sandboxed HTML source for live preview
  const buildPreviewSrcDoc = () => {
    // If the code is already a complete HTML document (even if marked as JS/other), render directly
    if (
      lang === 'html' || 
      currentCode.trim().toLowerCase().startsWith('<!doctype html') || 
      currentCode.trim().toLowerCase().startsWith('<html')
    ) {
      return currentCode;
    }
    if (lang === 'svg') {
      return `<!DOCTYPE html><html><head><style>body{margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#0d0d12;}</style></head><body>${currentCode}</body></html>`;
    }
    if (lang === 'javascript' || lang === 'js') {
      return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      margin: 0;
      padding: 20px;
      background: #09090f;
      color: #e2e8f0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 90vh;
    }
    #app {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      width: 100%;
    }
    canvas {
      background: #050508;
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 12px;
      box-shadow: 0 12px 40px rgba(0, 0, 0, 0.7);
      max-width: 100%;
      height: auto;
    }
    .console-pane {
      margin-top: 24px;
      width: 100%;
      max-width: 540px;
      background: rgba(0, 0, 0, 0.65);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      padding: 10px 14px;
      font-family: ui-monospace, SFMono-Regular, monospace;
      font-size: 12px;
      color: #a78bfa;
      max-height: 140px;
      overflow-y: auto;
    }
    .console-line { margin: 3px 0; }
  </style>
</head>
<body>
  <div id="app">
    <!-- Default canvas element for 2D/WebGL scripts -->
    <canvas id="canvas" width="600" height="600"></canvas>
    <div id="output"></div>
  </div>
  
  <div id="console-box" class="console-pane">
    <div style="font-weight: 700; color: #9ca3af; margin-bottom: 4px; font-size: 11px;">LIVE EXECUTION CONSOLE:</div>
  </div>

  <script>
    const box = document.getElementById('console-box');
    const logOrig = console.log;
    console.log = function(...args) {
      logOrig.apply(console, args);
      const row = document.createElement('div');
      row.className = 'console-line';
      row.textContent = '› ' + args.map(a => typeof a === 'object' ? JSON.stringify(a) : a).join(' ');
      box.appendChild(row);
      box.scrollTop = box.scrollHeight;
    };
    window.onerror = function(msg, url, line) {
      const errRow = document.createElement('div');
      errRow.className = 'console-line';
      errRow.style.color = '#ef4444';
      errRow.textContent = '❌ Error [L' + line + ']: ' + msg;
      box.appendChild(errRow);
    };

    // Resilient element interceptor:
    // If a script calls document.getElementById('spiderWeb') or any custom ID that is missing,
    // automatically generate and append a styled canvas so the script executes without errors.
    const origGetElem = document.getElementById.bind(document);
    document.getElementById = function(id) {
      let el = origGetElem(id);
      if (!el && id) {
        const isCanvasReq = /canvas|web|draw|game|stage|board/i.test(id);
        const newEl = document.createElement(isCanvasReq ? 'canvas' : 'div');
        newEl.id = id;
        if (isCanvasReq) {
          newEl.width = 600;
          newEl.height = 600;
          newEl.style.background = '#050508';
          newEl.style.borderRadius = '12px';
          newEl.style.maxWidth = '100%';
          newEl.style.height = 'auto';
        }
        (origGetElem('app') || document.body).appendChild(newEl);
        return newEl;
      }
      return el;
    };

    try {
      ${currentCode}
      if (typeof window.onload === 'function') {
        window.onload();
      }
    } catch(err) {
      console.error(err);
      const errRow = document.createElement('div');
      errRow.className = 'console-line';
      errRow.style.color = '#ef4444';
      errRow.textContent = '❌ Runtime Error: ' + err.message;
      box.appendChild(errRow);
    }
  </script>
</body>
</html>`;
    }
    // Fallback text/markdown
    return `<!DOCTYPE html><html><head><style>body{padding:24px;font-family:sans-serif;background:#0d0d12;color:#e2e8f0;white-space:pre-wrap;}</style></head><body>${currentCode}</body></html>`;
  };

  const lines = currentCode.split('\n');

  return (
    <div
      style={{
        position: isFullscreen ? 'fixed' : 'relative',
        top: isFullscreen ? 0 : 'auto',
        left: isFullscreen ? 0 : 'auto',
        right: 0,
        bottom: isFullscreen ? 0 : 'auto',
        width: isFullscreen ? '100vw' : `${width}px`,
        maxWidth: isFullscreen ? '100vw' : '75vw',
        height: isFullscreen ? '100vh' : '100%',
        zIndex: isFullscreen ? 9999 : 50,
        background: 'rgba(15, 15, 23, 0.98)',
        backdropFilter: 'blur(24px)',
        borderLeft: '1px solid rgba(255, 255, 255, 0.1)',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '-8px 0 36px rgba(0, 0, 0, 0.75)',
        transition: isResizing ? 'none' : 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
        flexShrink: 0
      }}
    >
      {/* Draggable Divider Handle on Left Edge */}
      {!isFullscreen && (
        <div
          onMouseDown={() => setIsResizing(true)}
          style={{
            position: 'absolute',
            left: '-4px',
            top: 0,
            bottom: 0,
            width: '8px',
            cursor: 'ew-resize',
            zIndex: 100,
            background: isResizing ? 'rgba(168, 85, 247, 0.6)' : 'transparent',
            transition: 'background 0.2s ease'
          }}
          title="Drag to resize Canvas"
        />
      )}

      {/* Top Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 18px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'rgba(255, 255, 255, 0.02)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.25), rgba(59, 130, 246, 0.25))',
              border: '1px solid rgba(168, 85, 247, 0.4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#c084fc',
              flexShrink: 0
            }}
          >
            <Layers size={16} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <span
              style={{
                fontWeight: 700,
                fontSize: '0.94rem',
                color: 'var(--text-primary, #ffffff)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                fontFamily: 'var(--font-mono, monospace)'
              }}
            >
              {title}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span
                style={{
                  fontSize: '0.68rem',
                  padding: '1px 6px',
                  borderRadius: '4px',
                  background: 'rgba(168, 85, 247, 0.18)',
                  color: '#c084fc',
                  fontWeight: 600,
                  textTransform: 'uppercase'
                }}
              >
                {lang}
              </span>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted, #9ca3af)' }}>
                {lines.length} lines • {currentCode.length} chars
              </span>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {/* Tab Switcher */}
          {canPreview && (
            <div
              style={{
                display: 'flex',
                background: 'rgba(255, 255, 255, 0.06)',
                borderRadius: '8px',
                padding: '2px',
                marginRight: '6px',
                border: '1px solid rgba(255, 255, 255, 0.08)'
              }}
            >
              <button
                type="button"
                onClick={() => setActiveTab('code')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '4px 10px',
                  borderRadius: '6px',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer',
                  background: activeTab === 'code' ? 'rgba(168, 85, 247, 0.35)' : 'transparent',
                  color: activeTab === 'code' ? '#ffffff' : 'var(--text-secondary, #9ca3af)',
                  transition: 'all 0.15s ease'
                }}
              >
                <Code2 size={13} />
                <span>Code</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('preview')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '4px 10px',
                  borderRadius: '6px',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer',
                  background: activeTab === 'preview' ? 'rgba(168, 85, 247, 0.35)' : 'transparent',
                  color: activeTab === 'preview' ? '#ffffff' : 'var(--text-secondary, #9ca3af)',
                  transition: 'all 0.15s ease'
                }}
              >
                <Eye size={13} />
                <span>Live Preview</span>
              </button>
            </div>
          )}

          {/* Re-run button when on preview tab */}
          {activeTab === 'preview' && (
            <button
              type="button"
              onClick={handleRefreshPreview}
              className="capsule-icon-btn"
              title="Re-run code"
              style={{
                padding: '6px',
                borderRadius: '8px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                color: 'var(--text-secondary, #9ca3af)',
                cursor: 'pointer'
              }}
            >
              <RotateCw size={13} />
            </button>
          )}

          {/* Copy Button */}
          <button
            type="button"
            onClick={handleCopy}
            className="capsule-icon-btn"
            title="Copy Code"
            style={{
              padding: '6px 10px',
              borderRadius: '8px',
              fontSize: '0.78rem',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: copied ? '#34d399' : 'var(--text-secondary, #9ca3af)',
              cursor: 'pointer'
            }}
          >
            {copied ? <Check size={14} color="#34d399" /> : <Copy size={14} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          {/* Download Button */}
          <button
            type="button"
            onClick={handleDownload}
            className="capsule-icon-btn"
            title="Download file"
            style={{
              padding: '6px',
              borderRadius: '8px',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: 'var(--text-secondary, #9ca3af)',
              cursor: 'pointer'
            }}
          >
            <Download size={14} />
          </button>

          {/* Fullscreen Button */}
          <button
            type="button"
            onClick={() => setIsFullscreen(prev => !prev)}
            className="capsule-icon-btn"
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            style={{
              padding: '6px',
              borderRadius: '8px',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: 'var(--text-secondary, #9ca3af)',
              cursor: 'pointer'
            }}
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>

          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            className="capsule-icon-btn"
            title="Close Canvas"
            style={{
              padding: '6px',
              borderRadius: '8px',
              background: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#f87171',
              cursor: 'pointer'
            }}
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Canvas Body */}
      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', position: 'relative' }}>
        {activeTab === 'code' ? (
          <div style={{ display: 'flex', flex: 1, height: '100%', overflow: 'hidden' }}>
            {/* Line numbers gutter */}
            <div
              style={{
                width: '44px',
                padding: '16px 8px',
                background: 'rgba(0, 0, 0, 0.3)',
                borderRight: '1px solid rgba(255, 255, 255, 0.06)',
                color: 'rgba(255, 255, 255, 0.25)',
                fontFamily: 'var(--font-mono, monospace)',
                fontSize: '0.82rem',
                lineHeight: '1.6',
                textAlign: 'right',
                userSelect: 'none',
                overflowY: 'hidden'
              }}
            >
              {lines.map((_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>

            {/* Editable code area */}
            <textarea
              value={currentCode}
              onChange={handleCodeChange}
              spellCheck={false}
              style={{
                flex: 1,
                height: '100%',
                padding: '16px 14px',
                background: 'transparent',
                border: 'none',
                outline: 'none',
                resize: 'none',
                color: '#e2e8f0',
                fontFamily: 'var(--font-mono, monospace)',
                fontSize: '0.84rem',
                lineHeight: '1.6',
                whiteSpace: 'pre',
                overflowWrap: 'normal',
                overflowX: 'auto',
                tabSize: 2
              }}
            />
          </div>
        ) : (
          /* Live Preview Mode */
          <div style={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', background: '#0d0d12' }}>
            <iframe
              key={previewKey}
              title="Artifact Live Preview"
              srcDoc={buildPreviewSrcDoc()}
              sandbox="allow-scripts allow-modals"
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                background: '#0d0d12'
              }}
            />
          </div>
        )}
      </div>

      {/* Footer Status Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 16px',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'rgba(0, 0, 0, 0.35)',
          fontSize: '0.74rem',
          color: 'var(--text-muted, #9ca3af)'
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Sparkles size={12} color="#a78bfa" />
          <span>RETEH Interactive Canvas • Live Sync</span>
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span>{width}px</span>
          <span>UTF-8</span>
        </span>
      </div>
    </div>
  );
}
