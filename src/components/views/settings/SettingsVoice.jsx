import React, { useState, useEffect, useRef } from 'react';
import { 
  Mic, 
  Volume2, 
  Play, 
  Square, 
  Edit3, 
  Clock, 
  RotateCcw, 
  Check, 
  Download, 
  Trash2, 
  ArrowRight, 
  Activity, 
  Sparkles, 
  Radio, 
  Globe, 
  User 
} from 'lucide-react';

export default function SettingsVoice() {
  // Voice Output states
  const [voiceProvider, setVoiceProvider] = useState('ElevenLabs');
  const [selectedVoice, setSelectedVoice] = useState('Alloy');
  const [speakingStyle, setSpeakingStyle] = useState('Natural');
  const [speechSpeed, setSpeechSpeed] = useState(1.00);
  const [volume, setVolume] = useState(80);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);

  // Voice Input states
  const [inputDevice, setInputDevice] = useState('Default Microphone (Realtek(R) Audio)');
  const [inputSensitivity, setInputSensitivity] = useState(75);
  const [autoListen, setAutoListen] = useState(true);
  const [noiseSuppression, setNoiseSuppression] = useState(true);
  const [wakeWordText, setWakeWordText] = useState('Hey RETEH');

  // Voice Behavior states
  const [interruptReteh, setInterruptReteh] = useState(true);
  const [autoStopResponse, setAutoStopResponse] = useState(true);
  const [activityTimeout, setActivityTimeout] = useState('5 seconds');
  const [preferredLanguage, setPreferredLanguage] = useState('English (US)');
  const [responseFormat, setResponseFormat] = useState('Conversational');

  const [savedMessage, setSavedMessage] = useState(false);

  const [voiceHistory, setVoiceHistory] = useState([
    { id: 1, title: 'Explained the deployment workflow', time: 'Today, 10:42 AM • 00:48', category: 'Conversation' },
    { id: 2, title: 'Summarized project notes', time: 'Yesterday, 9:15 PM • 01:12', category: 'Conversation' },
    { id: 3, title: 'Asked about memory system', time: 'May 22, 2025 • 00:36', category: 'Question' },
    { id: 4, title: 'Creation of automation workflow', time: 'May 21, 2025 • 02:05', category: 'Command' },
  ]);

  const canvasRef = useRef(null);

  // Audio wave animation for Voice Input card
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationId;
    let step = 0;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      step += 0.08;
      ctx.fillStyle = '#6366f1';
      const width = canvas.width;
      const height = canvas.height;
      const barCount = 36;
      const barWidth = 3;
      const gap = (width - barCount * barWidth) / (barCount - 1);

      for (let i = 0; i < barCount; i++) {
        const barHeight = Math.abs(Math.sin(step + i * 0.3)) * (height * 0.7) + 4;
        const x = i * (barWidth + gap);
        const y = (height - barHeight) / 2;
        ctx.fillStyle = i % 3 === 0 ? 'var(--accent-primary, #6366f1)' : 'rgba(139, 92, 246, 0.5)';
        ctx.fillRect(x, y, barWidth, barHeight);
      }
      animationId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animationId);
  }, []);

  const handlePreviewVoice = () => {
    setIsPlayingPreview(true);
    setTimeout(() => setIsPlayingPreview(false), 2500);
  };

  const handleReset = () => {
    setVoiceProvider('ElevenLabs');
    setSelectedVoice('Alloy');
    setSpeakingStyle('Natural');
    setSpeechSpeed(1.00);
    setVolume(80);
    setInputDevice('Default Microphone (Realtek(R) Audio)');
    setInputSensitivity(75);
    setAutoListen(true);
    setNoiseSuppression(true);
    setWakeWordText('Hey RETEH');
    setInterruptReteh(true);
    setAutoStopResponse(true);
    setActivityTimeout('5 seconds');
    setPreferredLanguage('English (US)');
    setResponseFormat('Conversational');
  };

  const handleSave = () => {
    setSavedMessage(true);
    setTimeout(() => setSavedMessage(false), 3000);
  };

  const handleDeleteHistory = (id) => {
    setVoiceHistory(voiceHistory.filter(item => item.id !== id));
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
          <Check size={16} /> Voice settings saved successfully!
        </div>
      )}

      {/* Header section */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{ padding: '10px', borderRadius: '10px', background: 'var(--badge-bg)', color: 'var(--accent-primary)' }}>
          <Mic size={22} />
        </div>
        <div>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)' }}>Voice</h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>
            Configure RETEH's voice, speech, and listening preferences.
          </p>
        </div>
      </div>

      {/* Top Grid: 3 Equal Columns */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px' }}>
        {/* Column 1: Voice Output */}
        <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Voice Output</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Choose how RETEH speaks to you.</p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px', display: 'block' }}>Voice Provider</label>
              <select
                value={voiceProvider}
                onChange={e => setVoiceProvider(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="ElevenLabs">ElevenLabs</option>
                <option value="System (TTS)">System (TTS)</option>
                <option value="OpenAI Realtime">OpenAI Realtime</option>
                <option value="Web Speech API">Web Speech API</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px', display: 'block' }}>Voice</label>
              <div style={{
                padding: '8px 12px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-input)',
                border: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: 'var(--accent-gradient)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '0.7rem', fontWeight: 700 }}>
                    A
                  </div>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>{selectedVoice}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Activity size={14} color="var(--accent-primary)" />
                  <button className="btn-icon" onClick={handlePreviewVoice}>
                    {isPlayingPreview ? <Square size={13} color="var(--accent-rose)" /> : <Play size={13} />}
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px', display: 'block' }}>Speaking Style</label>
              <select
                value={speakingStyle}
                onChange={e => setSpeakingStyle(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="Natural">Natural</option>
                <option value="Formal">Formal</option>
                <option value="Energetic">Energetic</option>
                <option value="Calm">Calm</option>
              </select>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '4px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Speech Speed</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{speechSpeed.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="2.0"
                step="0.05"
                value={speechSpeed}
                onChange={e => setSpeechSpeed(Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--accent-primary)', cursor: 'pointer' }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '4px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Volume</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{volume}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={volume}
                onChange={e => setVolume(Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--accent-primary)', cursor: 'pointer' }}
              />
            </div>

            <button className="btn" onClick={handlePreviewVoice} style={{ width: '100%', fontSize: '0.82rem', marginTop: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
              <Play size={14} /> Preview Voice
            </button>
          </div>
        </div>

        {/* Column 2: Voice Input */}
        <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Voice Input</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Configure how RETEH listens to you.</p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px', display: 'block' }}>Input Device</label>
              <select
                value={inputDevice}
                onChange={e => setInputDevice(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="Default Microphone (Realtek(R) Audio)">Default Microphone (Realtek(R) Audio)</option>
                <option value="External USB Mic">External USB Mic</option>
                <option value="Headset Microphone">Headset Microphone</option>
              </select>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '4px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Input Sensitivity</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{inputSensitivity}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={inputSensitivity}
                onChange={e => setInputSensitivity(Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--accent-primary)', cursor: 'pointer' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>Auto Listen</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>Automatically start listening when you speak.</div>
              </div>
              <ToggleSwitch checked={autoListen} onChange={setAutoListen} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>Noise Suppression</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>Filter background noise for clearer input.</div>
              </div>
              <ToggleSwitch checked={noiseSuppression} onChange={setNoiseSuppression} />
            </div>

            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px', display: 'block' }}>Wake Word</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)' }}>
                <input
                  type="text"
                  value={wakeWordText}
                  onChange={e => setWakeWordText(e.target.value)}
                  style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: '0.85rem' }}
                />
                <Edit3 size={14} color="var(--text-muted)" />
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px' }}>Use a word to activate voice input.</div>
            </div>

            {/* Audio Waveform visualizer canvas */}
            <div style={{ height: '36px', width: '100%', marginTop: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <canvas ref={canvasRef} width={260} height={32} style={{ width: '100%', height: '100%' }} />
            </div>
          </div>
        </div>

        {/* Column 3: Voice Behavior */}
        <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Voice Behavior</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Control how RETEH behaves during voice chats.</p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>Interrupt RETEH</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>Allow me to speak while RETEH is talking.</div>
              </div>
              <ToggleSwitch checked={interruptReteh} onChange={setInterruptReteh} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>Auto Stop Response</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>Stop speaking after response is complete.</div>
              </div>
              <ToggleSwitch checked={autoStopResponse} onChange={setAutoStopResponse} />
            </div>

            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px', display: 'block' }}>Voice Activity Timeout</label>
              <select
                value={activityTimeout}
                onChange={e => setActivityTimeout(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="3 seconds">3 seconds</option>
                <option value="5 seconds">5 seconds</option>
                <option value="10 seconds">10 seconds</option>
                <option value="Disabled">Disabled</option>
              </select>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>Stop listening after a period of silence.</div>
            </div>

            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px', display: 'block' }}>Preferred Language</label>
              <select
                value={preferredLanguage}
                onChange={e => setPreferredLanguage(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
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
              </select>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>The language RETEH should speak.</div>
            </div>

            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px', display: 'block' }}>Response Format</label>
              <select
                value={responseFormat}
                onChange={e => setResponseFormat(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="Conversational">Conversational</option>
                <option value="Concise Summaries">Concise Summaries</option>
                <option value="Full Transcripts">Full Transcripts</option>
              </select>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>How RETEH should respond via voice.</div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section: Voice History */}
      <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>Voice History</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Review and manage your voice interactions.</p>
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--accent-primary)', cursor: 'pointer' }}>View All History</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {voiceHistory.map(vh => (
            <div key={vh.id} style={{
              padding: '10px 14px',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(255, 255, 255, 0.02)',
              border: '1px solid var(--border-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ padding: '8px', borderRadius: '8px', background: 'var(--badge-bg)', color: 'var(--accent-purple)' }}>
                  <Activity size={16} />
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>{vh.title}</div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>{vh.time}</span>
                    <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.06)', color: 'var(--text-secondary)', fontSize: '0.68rem', padding: '1px 6px' }}>{vh.category}</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button className="btn-icon" title="Play Voice Recording"><Play size={14} /></button>
                <button className="btn-icon" title="Download Recording"><Download size={14} /></button>
                <button className="btn-icon" title="Delete Recording" onClick={() => handleDeleteHistory(vh.id)}><Trash2 size={14} color="var(--accent-rose)" /></button>
              </div>
            </div>
          ))}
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
