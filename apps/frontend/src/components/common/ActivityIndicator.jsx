import React, { useState, useEffect } from 'react';
import { Loader2, Check, X, ChevronDown, Sparkles } from 'lucide-react';

/**
 * Reusable Activity Indicator component inspired by Claude's chat UI.
 * Renders real-time step events (running spinner, done checkmark, failed red x)
 * and collapses into a small "Show steps" toggle when the final response is ready.
 */
export default function ActivityIndicator({ steps = [], isStreaming = false }) {
  const [isExpanded, setIsExpanded] = useState(isStreaming);

  // While actively streaming new steps, keep expanded so user sees live progress.
  // Once streaming finishes, automatically collapse into a sleek pill.
  useEffect(() => {
    if (isStreaming) {
      setIsExpanded(true);
    } else {
      setIsExpanded(false);
    }
  }, [isStreaming]);

  if (!steps || steps.length === 0) return null;

  const completedCount = steps.filter(s => s.status === 'done').length;
  const hasError = steps.some(s => s.status === 'failed');
  const isRunning = steps.some(s => s.status === 'running') || isStreaming;

  return (
    <div style={{
      margin: '6px 0 10px 0',
      borderRadius: '10px',
      border: '1px solid rgba(255, 255, 255, 0.08)',
      background: 'rgba(18, 18, 26, 0.65)',
      backdropFilter: 'blur(8px)',
      overflow: 'hidden',
      maxWidth: '480px',
      transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)'
    }}>
      {/* Header Toggle */}
      <button
        type="button"
        onClick={() => setIsExpanded(prev => !prev)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '6px 12px',
          background: isExpanded ? 'rgba(255, 255, 255, 0.03)' : 'transparent',
          border: 'none',
          color: 'var(--text-secondary, #9ca3af)',
          cursor: 'pointer',
          fontSize: '0.78rem',
          fontWeight: 600,
          outline: 'none',
          gap: '8px',
          transition: 'background 0.2s ease'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {isRunning ? (
            <Loader2 size={13} style={{ color: '#a78bfa', animation: 'spin 1.2s linear infinite' }} />
          ) : hasError ? (
            <X size={13} color="#ef4444" />
          ) : (
            <Check size={13} color="#10b981" />
          )}
          <span style={{ color: isRunning ? '#c4b5fd' : 'var(--text-secondary, #9ca3af)' }}>
            {isRunning 
              ? 'Working on task…' 
              : `${completedCount} ${completedCount === 1 ? 'step' : 'steps'} completed`}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-muted, #6b7280)' }}>
          <span style={{ fontSize: '0.72rem' }}>
            {isExpanded ? 'Hide steps' : 'Show steps'}
          </span>
          <ChevronDown
            size={13}
            style={{
              transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.2s ease'
            }}
          />
        </div>
      </button>

      {/* Step List Body */}
      {isExpanded && (
        <div style={{
          padding: '8px 12px 10px 12px',
          borderTop: '1px solid rgba(255, 255, 255, 0.06)',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px'
        }}>
          {steps.map((step, idx) => {
            const isStepRunning = step.status === 'running';
            const isStepDone = step.status === 'done';
            const isStepFailed = step.status === 'failed';

            return (
              <div
                key={step.id || idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '0.8rem',
                  lineHeight: '1.4',
                  animation: 'fadeIn 0.25s ease-out',
                  color: isStepRunning 
                    ? '#e0e7ff' 
                    : isStepFailed 
                    ? '#fca5a5' 
                    : 'rgba(255, 255, 255, 0.65)'
                }}
              >
                {/* State Icon */}
                <div style={{ width: '16px', display: 'flex', justifyContent: 'center', flexShrink: 0 }}>
                  {isStepRunning && (
                    <Loader2 size={12} style={{ color: '#a78bfa', animation: 'spin 1.2s linear infinite' }} />
                  )}
                  {isStepDone && (
                    <Check size={12} color="#10b981" />
                  )}
                  {isStepFailed && (
                    <X size={12} color="#ef4444" />
                  )}
                </div>

                {/* Step Label */}
                <span style={{
                  flex: 1,
                  fontFamily: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
                  fontWeight: isStepRunning ? 500 : 400
                }}>
                  {step.label}
                </span>

                {/* Timestamp / Elapsed */}
                {step.duration && (
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted, #6b7280)' }}>
                    {step.duration}s
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Spin Animation Helper */}
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-4px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
