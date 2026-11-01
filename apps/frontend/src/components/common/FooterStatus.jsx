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
      {/* Left status: Hey RETEH Voice Pill */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {voiceAssistant && (
          <div 
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '2px 9px',
              borderRadius: 'var(--radius-full)',
              background: voiceAssistant.isListening 
                ? (voiceAssistant.voiceStatus === 'idle' ? 'rgba(139, 92, 246, 0.12)' : 'rgba(236, 72, 153, 0.22)') 
                : 'rgba(255, 255, 255, 0.04)',
              border: voiceAssistant.isListening 
                ? (voiceAssistant.voiceStatus === 'idle' ? '1px solid rgba(139, 92, 246, 0.3)' : '1px solid rgba(236, 72, 153, 0.55)')
                : '1px solid var(--border-color)',
              color: voiceAssistant.isListening 
                ? (voiceAssistant.voiceStatus === 'idle' ? '#c084fc' : '#f472b6') 
                : 'var(--text-muted)',
              fontSize: '0.72rem',
              fontWeight: 500,
              transition: 'all 0.2s ease',
              userSelect: 'none'
            }}
          >
            <span 
              onClick={(e) => {
                e.stopPropagation();
                voiceAssistant.toggleListening();
              }}
              title={voiceAssistant.isListening ? 'Click dot to pause listening' : 'Click to enable listening'}
              style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', padding: '2px' }}
            >
              {voiceAssistant.isListening ? (
                <span style={{ 
                  width: '6px', 
                  height: '6px', 
                  borderRadius: '50%', 
                  backgroundColor: voiceAssistant.voiceStatus === 'idle' ? '#a855f7' : '#ec4899',
                  boxShadow: voiceAssistant.voiceStatus === 'idle' ? '0 0 6px #a855f7' : '0 0 10px #ec4899',
                  animation: 'pulse 1.5s infinite' 
                }} />
              ) : (
                <MicOff size={11} />
              )}
            </span>
            <span 
              onClick={() => {
                if (!voiceAssistant.isListening) {
                  voiceAssistant.toggleListening();
                } else {
                  voiceAssistant.triggerWakeWord();
                }
              }}
              title="Click to awaken RETEH & test hotword"
              style={{ cursor: 'pointer' }}
            >
              {voiceAssistant.wakeWordPhrase || 'Hey RETEH'}: {voiceAssistant.isListening ? (voiceAssistant.voiceStatus === 'idle' ? 'Listening' : 'Active') : 'Off'}
            </span>
          </div>
        )}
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
            <span>{activeModelInfo.provider === 'NVIDIA NIM' ? 'NVIDIA NIM Connected' : `${activeModelInfo.name || 'AI Engine'} Active`}</span>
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
