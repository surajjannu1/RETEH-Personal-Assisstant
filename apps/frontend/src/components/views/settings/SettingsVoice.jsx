import React, { useState, useEffect, useRef } from 'react';
import { 
  Mic, 
  Volume2, 
  Play, 
  Square, 
  RotateCcw, 
  Check, 
  Radio, 
  Sparkles, 
  Activity, 
  VolumeX, 
  Sliders, 
  HelpCircle,
  CheckCircle2,
  AlertTriangle,
  RefreshCw
} from 'lucide-react';
import { fetchVoices, generateSpeechUrl, updateSettings } from '../../../services/api';
import { useVoiceAssistant } from '../../../context/VoiceAssistantContext';

const FALLBACK_VOICES = [
  { id: 'en-US-ChristopherNeural', name: 'Christopher (Natural / Calm)', gender: 'Male', locale: 'en-US', recommended: true },
  { id: 'en-US-JennyNeural', name: 'Jenny (Conversational / Warm)', gender: 'Female', locale: 'en-US', recommended: true },
  { id: 'en-IN-NeerjaNeural', name: 'Neerja (Indian English / Expressive)', gender: 'Female', locale: 'en-IN', recommended: true },
  { id: 'en-IN-PrabhatNeural', name: 'Prabhat (Indian English / Confident)', gender: 'Male', locale: 'en-IN', recommended: false },
  { id: 'en-US-GuyNeural', name: 'Guy (Professional / Confident)', gender: 'Male', locale: 'en-US', recommended: false },
  { id: 'en-US-AriaNeural', name: 'Aria (Expressive / Bright)', gender: 'Female', locale: 'en-US', recommended: false },
  { id: 'en-US-AvaNeural', name: 'Ava (Dynamic / Clear)', gender: 'Female', locale: 'en-US', recommended: false },
  { id: 'en-GB-RyanNeural', name: 'Ryan (British / Executive)', gender: 'Male', locale: 'en-GB', recommended: false },
  { id: 'en-GB-SoniaNeural', name: 'Sonia (British / Clear)', gender: 'Female', locale: 'en-GB', recommended: false },
  { id: 'en-AU-NatashaNeural', name: 'Natasha (Australian / Friendly)', gender: 'Female', locale: 'en-AU', recommended: false }
];

export default function SettingsVoice() {
  const voiceAssistant = useVoiceAssistant();

  // Settings local state initialized from context or defaults
  const [voiceProvider, setVoiceProvider] = useState(() => voiceAssistant?.settings?.voiceProvider || 'Edge-TTS');
  const [availableVoices, setAvailableVoices] = useState(FALLBACK_VOICES);
  const [selectedVoice, setSelectedVoice] = useState(() => voiceAssistant?.settings?.selectedVoice || 'en-US-ChristopherNeural');
  const [speakingStyle, setSpeakingStyle] = useState(() => voiceAssistant?.settings?.speakingStyle || 'Natural');
  const [speechSpeed, setSpeechSpeed] = useState(() => voiceAssistant?.settings?.speechSpeed || 1.00);
  const [volume, setVolume] = useState(() => voiceAssistant?.settings?.volume || 85);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);

  // Voice Input local state
  const [inputDevice, setInputDevice] = useState(() => voiceAssistant?.settings?.inputDevice || 'Default Microphone');
  const [availableDevices, setAvailableDevices] = useState(['Default Microphone (Realtek(R) Audio)']);
  const [inputSensitivity, setInputSensitivity] = useState(() => voiceAssistant?.settings?.inputSensitivity || 75);
  const [autoListen, setAutoListen] = useState(() => voiceAssistant?.settings?.autoListen ?? true);
  const [noiseSuppression, setNoiseSuppression] = useState(() => voiceAssistant?.settings?.noiseSuppression ?? true);
  const [wakeWordText, setWakeWordText] = useState(() => voiceAssistant?.settings?.wakeWordText || 'Hey RETEH');

  // Voice Behavior local state
  const [interruptReteh, setInterruptReteh] = useState(() => voiceAssistant?.settings?.interruptReteh ?? true);
  const [autoStopResponse, setAutoStopResponse] = useState(() => voiceAssistant?.settings?.autoStopResponse ?? true);
  const [activityTimeout, setActivityTimeout] = useState(() => voiceAssistant?.settings?.activityTimeout || '5 seconds');
  const [preferredLanguage, setPreferredLanguage] = useState(() => voiceAssistant?.settings?.preferredLanguage || 'English (US)');
  const [responseFormat, setResponseFormat] = useState(() => voiceAssistant?.settings?.responseFormat || 'Conversational');

  // UI state
  const [showSavedIndicator, setShowSavedIndicator] = useState(false);
  const [showDebugPanel, setShowDebugPanel] = useState(false);

  const canvasRef = useRef(null);
  const previewAudioRef = useRef(null);

  // Sync from context when settings update
  useEffect(() => {
    if (voiceAssistant?.settings) {
      const s = voiceAssistant.settings;
      if (s.voiceProvider) setVoiceProvider(s.voiceProvider);
      if (s.selectedVoice) setSelectedVoice(s.selectedVoice);
      if (s.speakingStyle) setSpeakingStyle(s.speakingStyle);
      if (s.speechSpeed !== undefined) setSpeechSpeed(Number(s.speechSpeed));
      if (s.volume !== undefined) setVolume(Number(s.volume));
      if (s.inputDevice) setInputDevice(s.inputDevice);
      if (s.inputSensitivity !== undefined) setInputSensitivity(Number(s.inputSensitivity));
      if (typeof s.autoListen === 'boolean') setAutoListen(s.autoListen);
      if (typeof s.noiseSuppression === 'boolean') setNoiseSuppression(s.noiseSuppression);
      if (s.wakeWordText) setWakeWordText(s.wakeWordText);
      if (typeof s.interruptReteh === 'boolean') setInterruptReteh(s.interruptReteh);
      if (typeof s.autoStopResponse === 'boolean') setAutoStopResponse(s.autoStopResponse);
      if (s.activityTimeout) setActivityTimeout(s.activityTimeout);
      if (s.preferredLanguage) setPreferredLanguage(s.preferredLanguage);
      if (s.responseFormat) setResponseFormat(s.responseFormat);
    }
  }, [voiceAssistant?.settings]);

  // Load backend voices & hardware devices
  useEffect(() => {
    async function initData() {
      try {
        const res = await fetchVoices();
        if (res?.voices && Array.isArray(res.voices) && res.voices.length > 0) {
          setAvailableVoices(res.voices);
        }
      } catch (e) {
        console.warn('Failed to load voice list:', e);
      }

      try {
        if (navigator.mediaDevices?.enumerateDevices) {
          const devs = await navigator.mediaDevices.enumerateDevices();
          const mics = devs
            .filter(d => d.kind === 'audioinput')
            .map(d => d.label || `Microphone ${d.deviceId ? d.deviceId.slice(0, 6) : 'Input'}`);
          if (mics.length > 0) {
            setAvailableDevices(mics);
            if (!mics.includes(inputDevice)) {
              setInputDevice(mics[0]);
            }
          }
        }
      } catch (e) {}
    }
    initData();
  }, []);

  // Auto-persist and notify
  const persistChanges = (partial) => {
    if (voiceAssistant?.updateVoiceSettings) {
      voiceAssistant.updateVoiceSettings(partial);
    }
    setShowSavedIndicator(true);
    setTimeout(() => setShowSavedIndicator(false), 2200);

    // Save to backend settings store
    updateSettings({
      voice: {
        voiceProvider: partial.voiceProvider ?? voiceProvider,
        selectedVoice: partial.selectedVoice ?? selectedVoice,
        speakingStyle: partial.speakingStyle ?? speakingStyle,
        speechSpeed: partial.speechSpeed ?? speechSpeed,
        volume: partial.volume ?? volume,
        inputDevice: partial.inputDevice ?? inputDevice,
        inputSensitivity: partial.inputSensitivity ?? inputSensitivity,
        autoListen: partial.autoListen ?? autoListen,
        noiseSuppression: partial.noiseSuppression ?? noiseSuppression,
        wakeWordText: partial.wakeWordText ?? wakeWordText,
        interruptReteh: partial.interruptReteh ?? interruptReteh,
        autoStopResponse: partial.autoStopResponse ?? autoStopResponse,
        activityTimeout: partial.activityTimeout ?? activityTimeout,
        preferredLanguage: partial.preferredLanguage ?? preferredLanguage,
        responseFormat: partial.responseFormat ?? responseFormat
      }
    }).catch(() => {});
  };

  // Preview Voice utterance
  const handlePreviewVoice = async () => {
    if (isPlayingPreview) {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current = null;
      }
      setIsPlayingPreview(false);
      return;
    }

    setIsPlayingPreview(true);
    const speedPct = Math.round((speechSpeed - 1.0) * 100);
    const rateStr = `${speedPct >= 0 ? '+' : ''}${speedPct}%`;
    const vol = Math.max(0.1, volume / 100);

    try {
      const audioUrl = await generateSpeechUrl(
        "Hello! I am RETEH, your personal AI assistant. How can I assist you with your projects today?",
        selectedVoice,
        rateStr
      );

      if (audioUrl) {
        const audio = new Audio(audioUrl);
        audio.volume = vol;
        previewAudioRef.current = audio;
        audio.onended = () => {
          setIsPlayingPreview(false);
          previewAudioRef.current = null;
          URL.revokeObjectURL(audioUrl);
        };
        audio.onerror = () => {
          setIsPlayingPreview(false);
          previewAudioRef.current = null;
        };
        await audio.play();
      } else {
        setIsPlayingPreview(false);
      }
    } catch {
      setIsPlayingPreview(false);
    }
  };

  // Live Canvas Waveform driven from mic level
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;
    let phase = 0;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const isLive = voiceAssistant?.voiceState === 'LISTENING' || voiceAssistant?.voiceState === 'WAKE_DETECTED';
      const level = voiceAssistant?.micAudioLevel || (isLive ? 35 : 8);

      phase += 0.08;
      ctx.beginPath();
      ctx.lineWidth = 2;
      ctx.strokeStyle = isLive ? '#a855f7' : 'rgba(168, 85, 247, 0.45)';

      const h = canvas.height;
      const w = canvas.width;
      const amp = (level / 100) * (h / 2.5) + 2;

      for (let x = 0; x < w; x++) {
        const y = h / 2 + Math.sin(x * 0.05 + phase) * amp * Math.sin(x * 0.02 + phase * 0.5);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      animId = requestAnimationFrame(render);
    };
    render();
    return () => cancelAnimationFrame(animId);
  }, [voiceAssistant?.micAudioLevel, voiceAssistant?.voiceState]);

  // Accessible Switch Component with 16px gap, On/Off label, WCAG compliance
  const AccessibleSwitch = ({ checked, onChange, label, id }) => (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', minHeight: '44px' }}>
      <div>
        <label htmlFor={id} style={{ fontWeight: 600, fontSize: '0.9rem', color: '#f1f5f9', cursor: 'pointer', display: 'block' }}>
          {label}
        </label>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        style={{
          width: '56px',
          height: '30px',
          borderRadius: '9999px',
          backgroundColor: checked ? '#8b5cf6' : '#27272a',
          position: 'relative',
          cursor: 'pointer',
          border: checked ? '1px solid #a855f7' : '1px solid rgba(255, 255, 255, 0.15)',
          transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: checked ? 'flex-start' : 'flex-end',
          padding: '0 8px',
          boxShadow: checked ? '0 0 12px rgba(139, 92, 246, 0.45)' : 'none'
        }}
      >
        <span style={{
          fontSize: '0.68rem',
          fontWeight: 700,
          color: checked ? '#ffffff' : '#94a3b8',
          letterSpacing: '0.5px',
          userSelect: 'none'
        }}>
          {checked ? 'ON' : 'OFF'}
        </span>
        <div style={{
          width: '22px',
          height: '22px',
          borderRadius: '50%',
          backgroundColor: '#ffffff',
          position: 'absolute',
          top: '3px',
          left: checked ? '29px' : '3px',
          transition: 'left 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          boxShadow: '0 2px 5px rgba(0, 0, 0, 0.4)'
        }} />
      </button>
    </div>
  );

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '24px',
      width: '100%',
      maxWidth: '1200px',
      paddingBottom: '70px' // Equal to status bar height so visualizer is never hidden
    }}>

      {/* Header Banner with Persist indicator & Debug trigger */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#ffffff', margin: 0 }}>
            Voice & Speech
          </h2>
          <p style={{ fontSize: '0.85rem', color: '#cbd5e1', margin: '3px 0 0 0' }}>
            Configure neural speech synthesis, hands-free hotword activation, and interaction behavior.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {showSavedIndicator && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              borderRadius: '9999px',
              background: 'rgba(16, 185, 129, 0.15)',
              border: '1px solid rgba(16, 185, 129, 0.4)',
              color: '#34d399',
              fontSize: '0.8125rem',
              fontWeight: 600,
              animation: 'fadeIn 0.2s ease'
            }}>
              <CheckCircle2 size={15} />
              <span>All changes saved</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowDebugPanel(!showDebugPanel)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              borderRadius: '8px',
              background: showDebugPanel ? 'rgba(139, 92, 246, 0.2)' : 'rgba(255, 255, 255, 0.05)',
              border: showDebugPanel ? '1px solid #8b5cf6' : '1px solid rgba(255, 255, 255, 0.12)',
              color: showDebugPanel ? '#c084fc' : '#cbd5e1',
              fontSize: '0.8125rem',
              fontWeight: 500,
              cursor: 'pointer',
              minHeight: '38px'
            }}
          >
            <Activity size={14} />
            <span>State Inspector ({voiceAssistant?.voiceState || 'IDLE'})</span>
          </button>
        </div>
      </div>

      {/* State Inspector / Debug Panel */}
      {showDebugPanel && (
        <div style={{
          background: '#0d1017',
          border: '1px solid rgba(139, 92, 246, 0.35)',
          borderRadius: '12px',
          padding: '18px 22px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          animation: 'fadeIn 0.2s ease'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.9rem', fontWeight: 700, color: '#c084fc' }}>
              Hands-Free Voice State Machine Monitor
            </span>
            <span style={{
              fontSize: '0.75rem',
              padding: '3px 10px',
              borderRadius: '9999px',
              background: 'rgba(139, 92, 246, 0.25)',
              color: '#ffffff',
              fontWeight: 700
            }}>
              CURRENT: {voiceAssistant?.voiceState || 'IDLE'}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
            <div style={{ background: '#121622', padding: '10px 14px', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Wake Hotphrase</div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#ffffff', marginTop: '2px' }}>
                "{voiceAssistant?.settings?.wakeWordText || 'Hey RETEH'}"
              </div>
            </div>
            <div style={{ background: '#121622', padding: '10px 14px', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Mic Status</div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: voiceAssistant?.isMicMuted ? '#f87171' : '#34d399', marginTop: '2px' }}>
                {voiceAssistant?.isMicMuted ? 'Muted (Off)' : 'Active Listening'}
              </div>
            </div>
            <div style={{ background: '#121622', padding: '10px 14px', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Last Transcribed Speech</div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#f1f5f9', marginTop: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {voiceAssistant?.lastTranscript || '(None yet)'}
              </div>
            </div>
          </div>

          {/* Recent Events Log */}
          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#94a3b8', marginBottom: '6px' }}>
              State Transition Activity Log:
            </div>
            <div style={{
              background: '#090c12',
              border: '1px solid rgba(255, 255, 255, 0.06)',
              borderRadius: '8px',
              padding: '8px 12px',
              maxHeight: '110px',
              overflowY: 'auto',
              fontFamily: 'monospace',
              fontSize: '0.78rem'
            }}>
              {voiceAssistant?.debugLogs?.length > 0 ? (
                voiceAssistant.debugLogs.map((log, idx) => (
                  <div key={idx} style={{ padding: '2px 0', color: '#cbd5e1' }}>
                    <span style={{ color: '#8b5cf6' }}>[{log.time}]</span>{' '}
                    <strong style={{ color: '#c084fc' }}>{log.state}</strong>:{' '}
                    <span>{log.detail}</span>
                  </div>
                ))
              ) : (
                <div style={{ color: '#64748b' }}>Waiting for voice events...</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CARD 1: VOICE OUTPUT (Full-width card stacked) */}
      <div style={{
        background: '#11141c',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: '14px',
        padding: '24px 28px',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
        gap: '24px 32px'
      }}>
        {/* Full-width Title & Description */}
        <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255, 255, 255, 0.06)', paddingBottom: '14px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Volume2 size={20} color="#8b5cf6" />
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#ffffff', margin: 0 }}>Voice Output</h3>
            </div>
            <p style={{ fontSize: '0.8125rem', color: '#cbd5e1', margin: '4px 0 0 0' }}>
              Configure speech synthesis engine, neural voice persona, speed, and playback volume.
            </p>
          </div>
          <span style={{
            fontSize: '0.75rem',
            padding: '4px 10px',
            borderRadius: '9999px',
            background: 'rgba(139, 92, 246, 0.15)',
            border: '1px solid rgba(139, 92, 246, 0.35)',
            color: '#c084fc',
            fontWeight: 600
          }}>
            Edge-TTS Active
          </span>
        </div>

        {/* Control 1: Voice Synthesis Engine (No truncated dropdown text) */}
        <div style={{ minWidth: 0 }}>
          <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#f1f5f9', marginBottom: '8px', display: 'block' }}>
            Voice Synthesis Engine
          </label>
          <div style={{
            background: '#0d1017',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            borderRadius: '10px',
            padding: '8px 12px',
            minHeight: '44px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center'
          }}>
            <div style={{ fontWeight: 600, fontSize: '0.875rem', color: '#ffffff' }}>
              Microsoft Edge-TTS
            </div>
            <div style={{ fontSize: '0.8125rem', color: '#cbd5e1', marginTop: '2px' }}>
              Neural · Free · High quality
            </div>
          </div>
          <div style={{ fontSize: '0.8125rem', color: '#a1a1aa', marginTop: '6px' }}>
            Streams real-time natural neural speech sentence-by-sentence.
          </div>
        </div>

        {/* Control 2: Active Neural Voice */}
        <div style={{ minWidth: 0 }}>
          <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#f1f5f9', marginBottom: '8px', display: 'block' }}>
            Active Neural Voice
          </label>
          <select
            value={selectedVoice}
            onChange={e => {
              const val = e.target.value;
              setSelectedVoice(val);
              persistChanges({ selectedVoice: val });
            }}
            style={{
              width: '100%',
              minHeight: '44px',
              padding: '0 12px',
              borderRadius: '8px',
              background: '#0d1017',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              color: '#ffffff',
              fontSize: '0.875rem',
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            {availableVoices.map(v => (
              <option key={v.id} value={v.id}>
                {v.name} ({v.locale}) {v.recommended ? '★' : ''}
              </option>
            ))}
          </select>
          <div style={{ fontSize: '0.8125rem', color: '#a1a1aa', marginTop: '6px' }}>
            Select from high-definition natural expressive voice models.
          </div>
        </div>

        {/* Control 3: Voice Preview & Playback Banner */}
        <div style={{ minWidth: 0 }}>
          <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#f1f5f9', marginBottom: '8px', display: 'block' }}>
            Voice Audition Sample
          </label>
          <button
            type="button"
            onClick={handlePreviewVoice}
            style={{
              width: '100%',
              minHeight: '44px',
              padding: '0 16px',
              borderRadius: '8px',
              background: isPlayingPreview ? 'rgba(239, 68, 68, 0.18)' : 'rgba(139, 92, 246, 0.15)',
              border: isPlayingPreview ? '1px solid rgba(239, 68, 68, 0.4)' : '1px solid #8b5cf6',
              color: isPlayingPreview ? '#f87171' : '#c084fc',
              fontSize: '0.875rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              transition: 'all 0.2s ease'
            }}
          >
            {isPlayingPreview ? (
              <>
                <Square size={16} color="#ef4444" />
                <span>Stop Playing Sample</span>
              </>
            ) : (
              <>
                <Play size={16} />
                <span>Play Test Utterance</span>
              </>
            )}
          </button>
          <div style={{ fontSize: '0.8125rem', color: '#a1a1aa', marginTop: '6px' }}>
            Audition selected voice at current speed and volume.
          </div>
        </div>

        {/* Control 4: Speaking Style */}
        <div style={{ minWidth: 0 }}>
          <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#f1f5f9', marginBottom: '8px', display: 'block' }}>
            Speaking Style
          </label>
          <select
            value={speakingStyle}
            onChange={e => {
              const val = e.target.value;
              setSpeakingStyle(val);
              persistChanges({ speakingStyle: val });
            }}
            style={{
              width: '100%',
              minHeight: '44px',
              padding: '0 12px',
              borderRadius: '8px',
              background: '#0d1017',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              color: '#ffffff',
              fontSize: '0.875rem',
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            <option value="Natural">Natural & Expressive</option>
            <option value="Professional">Professional & Formal</option>
            <option value="Energetic">Energetic & Dynamic</option>
            <option value="Calm">Calm & Thoughtful</option>
          </select>
          <div style={{ fontSize: '0.8125rem', color: '#a1a1aa', marginTop: '6px' }}>
            Emotional inflection and cadence applied to speech.
          </div>
        </div>

        {/* Control 5: Speech Speed (with Min/Max labels & Reset to 1.0x link) */}
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#f1f5f9' }}>
              Speech Speed: <strong style={{ color: '#c084fc' }}>{speechSpeed.toFixed(2)}x</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                setSpeechSpeed(1.00);
                persistChanges({ speechSpeed: 1.00 });
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#8b5cf6',
                fontSize: '0.8125rem',
                fontWeight: 600,
                cursor: 'pointer',
                textDecoration: 'underline',
                padding: 0
              }}
            >
              Reset to 1.0x (normal)
            </button>
          </div>
          <input
            type="range"
            min="0.70"
            max="1.50"
            step="0.05"
            value={speechSpeed}
            onChange={e => {
              const val = Number(e.target.value);
              setSpeechSpeed(val);
              persistChanges({ speechSpeed: val });
            }}
            style={{
              width: '100%',
              accentColor: '#8b5cf6',
              cursor: 'pointer',
              height: '6px',
              borderRadius: '4px'
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', color: '#a1a1aa', marginTop: '4px' }}>
            <span>0.70x (Slow)</span>
            <span>1.50x (Fast)</span>
          </div>
        </div>

        {/* Control 6: Playback Volume (with Min/Max labels) */}
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#f1f5f9' }}>
              Playback Volume: <strong style={{ color: '#c084fc' }}>{volume}%</strong>
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            step="1"
            value={volume}
            onChange={e => {
              const val = Number(e.target.value);
              setVolume(val);
              persistChanges({ volume: val });
            }}
            style={{
              width: '100%',
              accentColor: '#8b5cf6',
              cursor: 'pointer',
              height: '6px',
              borderRadius: '4px'
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', color: '#a1a1aa', marginTop: '4px' }}>
            <span>0% (Mute)</span>
            <span>100% (Maximum)</span>
          </div>
        </div>
      </div>

      {/* CARD 2: VOICE INPUT (Full-width card stacked) */}
      <div style={{
        background: '#11141c',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: '14px',
        padding: '24px 28px',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
        gap: '24px 32px'
      }}>
        {/* Full-width Title & Description */}
        <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255, 255, 255, 0.06)', paddingBottom: '14px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Mic size={20} color="#8b5cf6" />
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#ffffff', margin: 0 }}>Voice Input</h3>
            </div>
            <p style={{ fontSize: '0.8125rem', color: '#cbd5e1', margin: '4px 0 0 0' }}>
              Manage microphone hardware, hands-free hotword detection, sensitivity, and real-time audio streams.
            </p>
          </div>
        </div>

        {/* Control 1: Input Audio Device (Full Device Name, no truncation) */}
        <div style={{ minWidth: 0 }}>
          <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#f1f5f9', marginBottom: '8px', display: 'block' }}>
            Input Audio Device
          </label>
          <select
            value={inputDevice}
            onChange={e => {
              const val = e.target.value;
              setInputDevice(val);
              persistChanges({ inputDevice: val });
            }}
            style={{
              width: '100%',
              minHeight: '44px',
              padding: '0 12px',
              borderRadius: '8px',
              background: '#0d1017',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              color: '#ffffff',
              fontSize: '0.875rem',
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            {availableDevices.map((d, idx) => (
              <option key={idx} value={d}>
                {d}
              </option>
            ))}
          </select>
          <div style={{ fontSize: '0.8125rem', color: '#a1a1aa', marginTop: '6px' }}>
            Active capture device for hands-free wake word and queries.
          </div>
        </div>

        {/* Control 2: Wake Word Hotphrase & Test Hotword Button */}
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', minHeight: '28px', gap: '8px', flexWrap: 'wrap' }}>
            <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#f1f5f9' }}>
              Wake Word Hotphrase
            </label>
            <button
              type="button"
              onClick={voiceAssistant?.testHotword}
              style={{
                height: '28px',
                padding: '0 10px',
                borderRadius: '6px',
                background: voiceAssistant?.testHotwordResult === 'heard' ? 'rgba(16, 185, 129, 0.2)' :
                            voiceAssistant?.testHotwordResult === 'failed' ? 'rgba(239, 68, 68, 0.2)' :
                            'rgba(139, 92, 246, 0.15)',
                border: voiceAssistant?.testHotwordResult === 'heard' ? '1px solid #10b981' :
                        voiceAssistant?.testHotwordResult === 'failed' ? '1px solid #ef4444' :
                        '1px solid #8b5cf6',
                color: voiceAssistant?.testHotwordResult === 'heard' ? '#34d399' :
                       voiceAssistant?.testHotwordResult === 'failed' ? '#f87171' :
                       '#c084fc',
                fontWeight: 600,
                fontSize: '0.78rem',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px'
              }}
            >
              {voiceAssistant?.testHotwordResult === 'listening' ? (
                <>
                  <Sparkles size={13} className="spin" />
                  <span>Listening...</span>
                </>
              ) : voiceAssistant?.testHotwordResult === 'heard' ? (
                <>
                  <Check size={13} />
                  <span>Heard it ✓</span>
                </>
              ) : voiceAssistant?.testHotwordResult === 'failed' ? (
                <>
                  <AlertTriangle size={13} />
                  <span>Try again</span>
                </>
              ) : (
                <>
                  <Sparkles size={13} />
                  <span>Test hotword</span>
                </>
              )}
            </button>
          </div>
          <input
            type="text"
            value={wakeWordText}
            onChange={e => {
              const val = e.target.value;
              setWakeWordText(val);
              persistChanges({ wakeWordText: val });
            }}
            style={{
              width: '100%',
              minHeight: '44px',
              padding: '0 14px',
              borderRadius: '8px',
              background: '#0d1017',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              color: '#ffffff',
              fontSize: '0.875rem',
              outline: 'none',
              fontFamily: 'monospace',
              boxSizing: 'border-box'
            }}
          />
          <div style={{ fontSize: '0.8125rem', color: '#a1a1aa', marginTop: '6px' }}>
            Say this out loud to awaken RETEH automatically from idle.
          </div>
        </div>

        {/* Control 3: Input Sensitivity Slider (with Min/Max labels) */}
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#f1f5f9' }}>
              Input Sensitivity: <strong style={{ color: '#c084fc' }}>{inputSensitivity}%</strong>
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            step="1"
            value={inputSensitivity}
            onChange={e => {
              const val = Number(e.target.value);
              setInputSensitivity(val);
              persistChanges({ inputSensitivity: val });
            }}
            style={{
              width: '100%',
              accentColor: '#8b5cf6',
              cursor: 'pointer',
              height: '6px',
              borderRadius: '4px'
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', color: '#a1a1aa', marginTop: '4px' }}>
            <span>0% (Low sensitivity)</span>
            <span>100% (High sensitivity)</span>
          </div>
        </div>

        {/* Control 4: Auto Listen Accessible Toggle */}
        <div style={{ minWidth: 0 }}>
          <AccessibleSwitch
            id="switch-auto-listen"
            label="Auto Listen on Wake"
            checked={autoListen}
            onChange={val => {
              setAutoListen(val);
              persistChanges({ autoListen: val });
            }}
          />
          <div style={{ fontSize: '0.8125rem', color: '#a1a1aa', marginTop: '4px' }}>
            Automatically start recording request after wake detection.
          </div>
        </div>

        {/* Control 5: Noise Suppression Accessible Toggle */}
        <div style={{ minWidth: 0 }}>
          <AccessibleSwitch
            id="switch-noise-suppression"
            label="Noise Suppression"
            checked={noiseSuppression}
            onChange={val => {
              setNoiseSuppression(val);
              persistChanges({ noiseSuppression: val });
            }}
          />
          <div style={{ fontSize: '0.8125rem', color: '#a1a1aa', marginTop: '4px' }}>
            Filters out keyboard clicks, AC hum, and ambient background room noise.
          </div>
        </div>

        {/* Control 6: Mic Stream Visualizer (Full-width in grid row) */}
        <div style={{ gridColumn: '1 / -1', minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#f1f5f9' }}>
              Mic Stream Visualizer
            </span>
            <span style={{ fontSize: '0.8125rem', color: '#c084fc', fontWeight: 600 }}>
              Live Level: {voiceAssistant?.micAudioLevel || 0}%
            </span>
          </div>
          <div style={{
            height: '48px',
            width: '100%',
            borderRadius: '10px',
            background: '#0d1017',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            display: 'flex',
            alignItems: 'center',
            padding: '0 12px'
          }}>
            <canvas ref={canvasRef} width={800} height={40} style={{ width: '100%', height: '100%' }} />
          </div>
          <div style={{ fontSize: '0.8125rem', color: '#a1a1aa', marginTop: '4px' }}>
            Real-time audio input level and frequency activity visualizer.
          </div>
        </div>
      </div>

      {/* CARD 3: VOICE BEHAVIOR (Full-width card stacked) */}
      <div style={{
        background: '#11141c',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: '14px',
        padding: '24px 28px',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
        gap: '24px 32px'
      }}>
        {/* Full-width Title & Description */}
        <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255, 255, 255, 0.06)', paddingBottom: '14px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={20} color="#8b5cf6" />
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#ffffff', margin: 0 }}>Voice Behavior</h3>
            </div>
            <p style={{ fontSize: '0.8125rem', color: '#cbd5e1', margin: '4px 0 0 0' }}>
              Control flow during conversations, interruption policies, silence cutoffs, and conversational formatting.
            </p>
          </div>
        </div>

        {/* Control 1: Interrupt RETEH Accessible Toggle */}
        <div style={{ minWidth: 0 }}>
          <AccessibleSwitch
            id="switch-interrupt-reteh"
            label="Interrupt RETEH"
            checked={interruptReteh}
            onChange={val => {
              setInterruptReteh(val);
              persistChanges({ interruptReteh: val });
            }}
          />
          <div style={{ fontSize: '0.8125rem', color: '#a1a1aa', marginTop: '4px' }}>
            Instantly stops AI speech synthesis when you begin speaking.
          </div>
        </div>

        {/* Control 2: Auto Stop Response Accessible Toggle */}
        <div style={{ minWidth: 0 }}>
          <AccessibleSwitch
            id="switch-auto-stop"
            label="Auto Stop Response"
            checked={autoStopResponse}
            onChange={val => {
              setAutoStopResponse(val);
              persistChanges({ autoStopResponse: val });
            }}
          />
          <div style={{ fontSize: '0.8125rem', color: '#a1a1aa', marginTop: '4px' }}>
            Release audio hardware as soon as reading ends.
          </div>
        </div>

        {/* Control 3: Silence Cutoff Timeout */}
        <div style={{ minWidth: 0 }}>
          <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#f1f5f9', marginBottom: '8px', display: 'block' }}>
            Silence Cutoff Timeout
          </label>
          <select
            value={activityTimeout}
            onChange={e => {
              const val = e.target.value;
              setActivityTimeout(val);
              persistChanges({ activityTimeout: val });
            }}
            style={{
              width: '100%',
              minHeight: '44px',
              padding: '0 12px',
              borderRadius: '8px',
              background: '#0d1017',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              color: '#ffffff',
              fontSize: '0.875rem',
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            <option value="3 seconds">3 seconds of silence</option>
            <option value="5 seconds">5 seconds of silence (Default)</option>
            <option value="8 seconds">8 seconds of silence</option>
            <option value="10 seconds">10 seconds of silence</option>
          </select>
          <div style={{ fontSize: '0.8125rem', color: '#a1a1aa', marginTop: '6px' }}>
            Duration of silence before speech is automatically finalized.
          </div>
        </div>

        {/* Control 4: Preferred Language */}
        <div style={{ minWidth: 0 }}>
          <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#f1f5f9', marginBottom: '8px', display: 'block' }}>
            Preferred Language
          </label>
          <select
            value={preferredLanguage}
            onChange={e => {
              const val = e.target.value;
              setPreferredLanguage(val);
              persistChanges({ preferredLanguage: val });
            }}
            style={{
              width: '100%',
              minHeight: '44px',
              padding: '0 12px',
              borderRadius: '8px',
              background: '#0d1017',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              color: '#ffffff',
              fontSize: '0.875rem',
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            <option value="English (US)">English (US)</option>
            <option value="English (UK)">English (UK)</option>
            <option value="English (India)">English (India)</option>
            <option value="Spanish">Spanish</option>
            <option value="French">French</option>
            <option value="German">German</option>
            <option value="Japanese">Japanese</option>
            <option value="Mandarin">Mandarin Chinese</option>
          </select>
          <div style={{ fontSize: '0.8125rem', color: '#a1a1aa', marginTop: '6px' }}>
            Primary language for recognition and voice replies.
          </div>
        </div>

        {/* Control 5: Response Format */}
        <div style={{ minWidth: 0 }}>
          <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#f1f5f9', marginBottom: '8px', display: 'block' }}>
            Spoken Response Format
          </label>
          <select
            value={responseFormat}
            onChange={e => {
              const val = e.target.value;
              setResponseFormat(val);
              persistChanges({ responseFormat: val });
            }}
            style={{
              width: '100%',
              minHeight: '44px',
              padding: '0 12px',
              borderRadius: '8px',
              background: '#0d1017',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              color: '#ffffff',
              fontSize: '0.875rem',
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            <option value="Conversational">Conversational (Short, spoken-friendly, no markdown)</option>
            <option value="Detailed">Detailed (Full technical response read aloud)</option>
          </select>
          <div style={{ fontSize: '0.8125rem', color: '#a1a1aa', marginTop: '6px' }}>
            Conversational mode trims markdown, code, and tables for speech.
          </div>
        </div>
      </div>

    </div>
  );
}
