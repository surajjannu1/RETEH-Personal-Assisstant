import React, { useState, useEffect, useRef } from 'react';
import { Cpu, HardDrive, Layers, ChevronDown, CheckCircle2, Server, Zap, Mic, MicOff, Sparkles } from 'lucide-react';
import { fetchSystemStatus, fetchMemory, fetchModels } from '../../services/api';
import { useVoiceAssistant } from '../../context/VoiceAssistantContext';

const SHOW_PLUGINS_FOOTER = false;

export default function FooterStatus() {
  const canvasRef = useRef(null);
  const footerRef = useRef(null);
  const voiceAssistant = useVoiceAssistant();
  const [activePill, setActivePill] = useState(null); // 'model' | 'plugins' | 'memory' | null
  const [activeModelInfo, setActiveModelInfo] = useState({
    name: 'NVIDIA NIM Active',
    modelTag: 'google/diffusiongemma-26b-a4b-it',
    provider: 'NVIDIA NIM',
    status: 'Operational'
  });
  const [sysStatus, setSysStatus] = useState({
    cpu: 15,
    ramPercent: 68,
    ramUsed: '10.8 GB',
    ramTotal: '16.0 GB',
    vectorItems: '4.2K'
  });

  useEffect(() => {
    let isMounted = true;
    const loadStats = async () => {
      const status = await fetchSystemStatus();
      const mem = await fetchMemory();
      const modelsData = await fetchModels();
      if (!isMounted) return;
      if (status && status.system_resources) {
        setSysStatus(prev => ({
          ...prev,
          cpu: Math.round(status.system_resources.cpu_usage_percent || 15),
          ramPercent: Math.round(status.system_resources.memory_percent || 68),
          ramUsed: `${status.system_resources.memory_used_gb || 10.8} GB`,
          ramTotal: `${status.system_resources.memory_total_gb || 16} GB`,
        }));
      }
      if (mem && mem.stats) {
        setSysStatus(prev => ({
          ...prev,
          vectorItems: `${mem.stats.vector_items || 4200}`
        }));
      }
      if (modelsData && modelsData.models && modelsData.models.length > 0) {
        const active = modelsData.models.find(m => m.badge === 'Active Default') || modelsData.models.find(m => m.status === 'Enabled') || modelsData.models[0];
        if (active) {
          setActiveModelInfo({
            name: active.name,
            modelTag: active.tag,
            provider: active.provider,
            status: active.status || 'Operational'
          });
        }
      }
    };

    loadStats();
    const interval = setInterval(loadStats, 5000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (footerRef.current && !footerRef.current.contains(e.target)) {
        setActivePill(null);
      }
    };
    if (activePill) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [activePill]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrameId;
    let step = 0;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      step += 0.04;

      ctx.beginPath();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#6366f1';

      const height = canvas.height;
      const width = canvas.width;

      for (let x = 0; x < width; x++) {
        const y = height / 2 + 
          Math.sin(x * 0.03 + step) * 4 + 
          Math.sin(x * 0.08 - step * 1.5) * 3;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <footer 
      ref={footerRef}
      style={{
        height: '36px',
        padding: '0 16px',
        backgroundColor: 'var(--bg-sidebar)',
        borderTop: '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        fontSize: '0.75rem',
        color: 'var(--text-secondary)',
        position: 'relative',
        zIndex: 10
      }}
    >
      {/* Left status: Always-visible Mic Indicator */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {voiceAssistant && (() => {
          const isOff = voiceAssistant.isMicMuted || !voiceAssistant.settings?.autoListen;
          const state = voiceAssistant.voiceState;
          let label = 'Listening for wake word';
          let textColor = '#c084fc';
          let bgColor = 'rgba(139, 92, 246, 0.12)';
          let borderColor = 'rgba(139, 92, 246, 0.3)';

          if (voiceAssistant.errorMessage) {
            label = 'Mic permission needed (click to grant)';
            textColor = '#f87171';
            bgColor = 'rgba(239, 68, 68, 0.18)';
            borderColor = 'rgba(239, 68, 68, 0.45)';
          } else if (isOff) {
            label = 'Mic off';
            textColor = 'var(--text-muted)';
            bgColor = 'rgba(255, 255, 255, 0.04)';
            borderColor = 'var(--border-color)';
          } else if (state === 'WAKE_DETECTED' || state === 'GREETING' || state === 'LISTENING') {
            label = 'Active';
            textColor = '#f472b6';
            bgColor = 'rgba(236, 72, 153, 0.22)';
            borderColor = 'rgba(236, 72, 153, 0.55)';
          } else if (state === 'TRANSCRIBING' || state === 'THINKING') {
            label = 'Thinking';
            textColor = '#a855f7';
            bgColor = 'rgba(168, 85, 247, 0.2)';
            borderColor = 'rgba(168, 85, 247, 0.5)';
          } else if (state === 'SPEAKING') {
            label = 'Speaking';
            textColor = '#38bdf8';
            bgColor = 'rgba(56, 189, 248, 0.18)';
            borderColor = 'rgba(56, 189, 248, 0.45)';
          }

          return (
            <div 
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '3px 10px',
                borderRadius: 'var(--radius-full)',
                background: bgColor,
                border: `1px solid ${borderColor}`,
                color: textColor,
                fontSize: '0.72rem',
                fontWeight: 500,
                transition: 'all 0.2s ease',
                userSelect: 'none'
              }}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (voiceAssistant.errorMessage) {
                    voiceAssistant.requestMicPermission?.();
                  } else {
                    voiceAssistant.toggleMicMute();
                  }
                }}
                title={
                  voiceAssistant.errorMessage ? "Microphone permission needed. Click to allow" :
                  isOff ? "Microphone muted. Click to un-mute" : "Microphone active. Click to mute"
                }
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'inherit',
                  display: 'flex',
                  alignItems: 'center',
                  cursor: 'pointer',
                  padding: 0
                }}
              >
                {voiceAssistant.errorMessage ? (
                  <MicOff size={12} color="#f87171" />
                ) : isOff ? (
                  <MicOff size={12} color="#ef4444" />
                ) : (
                  <span style={{ 
                    width: '6px', 
                    height: '6px', 
                    borderRadius: '50%', 
                    backgroundColor: textColor,
                    boxShadow: `0 0 8px ${textColor}`,
                    animation: state !== 'IDLE' ? 'pulse 1.2s infinite' : 'none' 
                  }} />
                )}
              </button>

              <span 
                onClick={() => {
                  if (voiceAssistant.errorMessage) {
                    voiceAssistant.requestMicPermission?.();
                  } else if (isOff) {
                    voiceAssistant.toggleMicMute();
                  } else {
                    voiceAssistant.triggerWakeWord();
                  }
                }}
                title={
                  voiceAssistant.errorMessage ? "Click to grant microphone permission" :
                  isOff ? "Click to turn mic on" : "Click to trigger voice activation"
                }
                style={{ cursor: 'pointer', fontWeight: 600 }}
              >
                {label}
              </span>
            </div>
          );
        })()}
      </div>

      {/* Audio Wave Visualizer Center */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <canvas ref={canvasRef} width={180} height={20} style={{ opacity: 0.8 }} />
      </div>

      {/* Right Stats Pills */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', position: 'relative' }}>
        {/* Active AI Model Pill */}
        <div style={{ position: 'relative' }}>
          <div 
            onClick={() => setActivePill(prev => prev === 'model' ? null : 'model')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '2px 8px',
              borderRadius: 'var(--radius-full)',
              background: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.25)',
              color: '#34d399',
              cursor: 'pointer'
            }}
          >
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#34d399' }} />
            <span>{activeModelInfo.provider ? `${activeModelInfo.provider} Connected` : `${activeModelInfo.name || 'AI Engine'} Active`}</span>
            <ChevronDown size={12} style={{ transform: activePill === 'model' ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
          </div>

          {activePill === 'model' && (
            <div className="glass-card" style={{
              position: 'absolute',
              bottom: 'calc(100% + 8px)',
              right: 0,
              width: '280px',
              padding: '14px',
              zIndex: 50,
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              boxShadow: 'var(--shadow-glow)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, color: 'var(--accent-emerald)' }}>
                <Server size={16} />
                <span>{activeModelInfo.provider} Engine Active</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                <strong>Active Model:</strong> {activeModelInfo.name}<br/>
                <strong>Model Tag:</strong> {activeModelInfo.modelTag}<br/>
                <strong>Provider:</strong> {activeModelInfo.provider}<br/>
                <strong>Status:</strong> <span style={{ color: '#34d399' }}>● Operational</span>
              </div>
            </div>
          )}
        </div>

        {/* Plugins Pill (Hidden while plugins feature is disabled) */}
        {SHOW_PLUGINS_FOOTER && (
          <div style={{ position: 'relative' }}>
            <div 
              onClick={() => setActivePill(prev => prev === 'plugins' ? null : 'plugins')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '2px 8px',
                borderRadius: 'var(--radius-full)',
                background: 'rgba(139, 92, 246, 0.1)',
                border: '1px solid rgba(139, 92, 246, 0.2)',
                color: '#c084fc',
                cursor: 'pointer'
              }}
            >
              <Layers size={12} />
              <span>3 Plugins Active</span>
              <ChevronDown size={12} style={{ transform: activePill === 'plugins' ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
            </div>

            {activePill === 'plugins' && (
              <div className="glass-card" style={{
                position: 'absolute',
                bottom: 'calc(100% + 8px)',
                right: 0,
                width: '240px',
                padding: '14px',
                zIndex: 50,
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                boxShadow: 'var(--shadow-glow)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, color: '#c084fc' }}>
                  <Zap size={16} />
                  <span>Active Plugins</span>
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div>• Web Search (v2.3.1)</div>
                  <div>• Code Interpreter (v1.8.0)</div>
                  <div>• PDF Reader (v1.4.2)</div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Memory Pill */}
        <div style={{ position: 'relative' }}>
          <div 
            onClick={() => setActivePill(prev => prev === 'memory' ? null : 'memory')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '2px 8px',
              borderRadius: 'var(--radius-full)',
              background: 'rgba(59, 130, 246, 0.1)',
              border: '1px solid rgba(59, 130, 246, 0.2)',
              color: '#60a5fa',
              cursor: 'pointer'
            }}
          >
            <HardDrive size={12} />
            <span>Memory {sysStatus.ramPercent}%</span>
            <ChevronDown size={12} style={{ transform: activePill === 'memory' ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
          </div>

          {activePill === 'memory' && (
            <div className="glass-card" style={{
              position: 'absolute',
              bottom: 'calc(100% + 8px)',
              right: 0,
              width: '240px',
              padding: '14px',
              zIndex: 50,
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              boxShadow: 'var(--shadow-glow)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, color: '#60a5fa' }}>
                <HardDrive size={16} />
                <span>System Memory Status</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                RAM Allocation: {sysStatus.ramUsed} / {sysStatus.ramTotal}<br/>
                Vector Index: {sysStatus.vectorItems} items synced
              </div>
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
