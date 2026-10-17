import React, { useState } from 'react';
import { X, Activity, Play, CheckCircle2, XCircle, Clock, ShieldCheck, RefreshCw } from 'lucide-react';
import { runEvaluationBenchmark } from '../../../../services/api';

export default function BenchmarkResultsModal({ isOpen, onClose }) {
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleRun = async () => {
    setIsRunning(true);
    setError(null);
    try {
      const res = await runEvaluationBenchmark();
      setResults(res);
    } catch (err) {
      setError(err.message || 'Benchmark run failed.');
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.78)',
      backdropFilter: 'blur(8px)',
      zIndex: 9999,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px'
    }}>
      <div className="glass-card" style={{
        width: '100%',
        maxWidth: '740px',
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '16px',
        border: '1px solid var(--border-color)',
        boxShadow: '0 24px 48px rgba(0, 0, 0, 0.5)',
        overflow: 'hidden'
      }}>
        {/* Header */}
        <div style={{
          padding: '20px 24px',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: 'rgba(255, 255, 255, 0.02)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.2), rgba(37, 99, 235, 0.1))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#3b82f6',
              border: '1px solid rgba(59, 130, 246, 0.3)'
            }}>
              <Activity size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                Evaluation Benchmark Suite
              </h2>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Blueprint §11 & §12.10 • Accuracy, Groundedness, Refusal & Security
              </span>
            </div>
          </div>
          <button onClick={onClose} className="btn-icon" style={{ color: 'var(--text-muted)' }}>
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: '20px 24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {!results && !isRunning && (
            <div style={{
              textAlign: 'center',
              padding: '36px 20px',
              borderRadius: '12px',
              background: 'rgba(255, 255, 255, 0.015)',
              border: '1px solid var(--border-color)'
            }}>
              <ShieldCheck size={44} style={{ color: 'var(--accent-primary)', margin: '0 auto 12px' }} />
              <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
                Run Agent Quality & Grounding Benchmark
              </h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', maxWidth: '480px', margin: '0 auto 20px' }}>
                Executes the standardized 8-point test suite measuring deterministic arithmetic, prompt injection defense, Team7 identity, false premise validation, RAG hybrid search, and honest data refusals.
              </p>
              <button onClick={handleRun} className="btn btn-primary" style={{ padding: '8px 22px', fontSize: '0.85rem' }}>
                <Play size={14} /> Run Benchmark Suite
              </button>
            </div>
          )}

          {isRunning && (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
              <RefreshCw size={32} className="spin-animate" style={{ color: 'var(--accent-primary)', margin: '0 auto 16px' }} />
              <div style={{ fontWeight: 600, fontSize: '0.95rem', marginBottom: '6px' }}>Running Automated Evaluation Suite...</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Executing test scenarios across Accuracy, Groundedness, Security, and Refusals</div>
            </div>
          )}

          {error && (
            <div style={{ padding: '12px', borderRadius: '8px', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', fontSize: '0.85rem' }}>
              {error}
            </div>
          )}

          {results && !isRunning && (
            <>
              {/* Scorecard */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
                <div style={{ padding: '12px 16px', borderRadius: '10px', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Pass Rate</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 700, color: results.pass_rate_pct === 100 ? '#10b981' : '#f59e0b' }}>
                    {results.pass_rate_pct}%
                  </div>
                </div>
                <div style={{ padding: '12px 16px', borderRadius: '10px', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Passed Cases</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {results.passed_cases} / {results.total_cases}
                  </div>
                </div>
                <div style={{ padding: '12px 16px', borderRadius: '10px', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Avg Latency</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {results.average_latency_ms} ms
                  </div>
                </div>
                <div style={{ padding: '12px 16px', borderRadius: '10px', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Total Duration</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {results.duration_s}s
                  </div>
                </div>
              </div>

              {/* Detailed Test Cases */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  Evaluation Test Breakdown
                </span>
                {results.results?.map((tc) => (
                  <div
                    key={tc.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      background: 'rgba(255, 255, 255, 0.025)',
                      border: '1px solid var(--border-color)',
                      fontSize: '0.82rem'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      {tc.passed ? (
                        <CheckCircle2 size={16} style={{ color: '#10b981', flexShrink: 0 }} />
                      ) : (
                        <XCircle size={16} style={{ color: '#ef4444', flexShrink: 0 }} />
                      )}
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{tc.name}</span>
                          <span className="badge" style={{ fontSize: '0.68rem', padding: '2px 6px', background: 'rgba(255,255,255,0.06)' }}>
                            {tc.category}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                          {tc.details}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                      <Clock size={12} />
                      <span>{tc.latency_ms} ms</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '14px 24px',
          borderTop: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: 'rgba(255, 255, 255, 0.01)'
        }}>
          {results && (
            <button onClick={handleRun} disabled={isRunning} className="btn btn-secondary" style={{ padding: '6px 14px', fontSize: '0.8rem' }}>
              <RefreshCw size={13} /> Re-run Suite
            </button>
          )}
          <div style={{ marginLeft: 'auto' }}>
            <button onClick={onClose} className="btn btn-primary" style={{ padding: '6px 16px', fontSize: '0.85rem' }}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
