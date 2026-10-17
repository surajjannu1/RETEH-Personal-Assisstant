import React, { useState, useEffect, useRef } from 'react';
import { 
  Mic, 
  Volume2, 
  Play, 
  Square, 
  Edit3, 
  RotateCcw, 
  Check, 
  Download, 
  Trash2, 
  Activity, 
  Sparkles, 
  Radio, 
  Globe, 
  User,
  VolumeX,
  AudioWaveform,
  Loader2
} from 'lucide-react';
import { fetchSettings, updateSettings, fetchVoices, generateSpeechUrl } from '../../../services/api';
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

  // Voice Output states
  const [voiceProvider, setVoiceProvider] = useState('Edge-TTS');
  const [availableVoices, setAvailableVoices] = useState(FALLBACK_VOICES);
  const [selectedVoice, setSelectedVoice] = useState('en-US-ChristopherNeural');
  const [speakingStyle, setSpeakingStyle] = useState('Natural');
  const [speechSpeed, setSpeechSpeed] = useState(1.00);
  const [volume, setVolume] = useState(85);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [playingHistoryId, setPlayingHistoryId] = useState(null);

  // Voice Input states
  const [inputDevice, setInputDevice] = useState('Default Microphone');
  const [availableDevices, setAvailableDevices] = useState(['Default Microphone (Realtek(R) Audio)']);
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

  // Status & Feedback states
  const [savedMessage, setSavedMessage] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [voiceHistory, setVoiceHistory] = useState([
    { id: 1, title: 'Explained the deployment workflow', text: 'The deployment workflow has completed successfully with zero build warnings.', time: 'Today, 10:42 AM • 00:48', category: 'Conversation' },
    { id: 2, title: 'Summarized project notes', text: 'All active architectural documents have been summarized and cataloged into workspace memory.', time: 'Yesterday, 9:15 PM • 01:12', category: 'Conversation' },
    { id: 3, title: 'Asked about memory system', text: 'RETEH utilizes dual persistent storage combining SQLite vector stores and atomic configurations.', time: 'May 22, 2025 • 00:36', category: 'Question' },
    { id: 4, title: 'Creation of automation workflow', text: 'Scheduled automated task routine has been initiated in background runner.', time: 'May 21, 2025 • 02:05', category: 'Command' },
  ]);

  const canvasRef = useRef(null);
  const previewAudioRef = useRef(null);
  const currentObjectUrlRef = useRef(null);

  // Stop any active preview or synthesized audio
  const stopAudio = () => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
    }
    if (currentObjectUrlRef.current) {
      try {
        URL.revokeObjectURL(currentObjectUrlRef.current);
      } catch {}
      currentObjectUrlRef.current = null;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsPlayingPreview(false);
    setPlayingHistoryId(null);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, []);

  // Load available neural voices and saved settings
  useEffect(() => {
    async function initVoiceData() {
      // 1. Load backend curated voices
      try {
        const res = await fetchVoices();
        if (res && res.voices && Array.isArray(res.voices) && res.voices.length > 0) {
          setAvailableVoices(res.voices);
          if (res.default && !selectedVoice) {
            setSelectedVoice(res.default);
          }
        }
      } catch (err) {
        console.warn('Failed to fetch voices list:', err);
      }

      // 2. Load audio input devices if permission exists
      try {
        if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const audioInputs = devices
            .filter(d => d.kind === 'audioinput')
            .map(d => d.label || `Microphone ${d.deviceId.slice(0, 5)}`);
          if (audioInputs.length > 0) {
            setAvailableDevices(audioInputs);
            setInputDevice(audioInputs[0]);
          }
        }
      } catch {}

      // 3. Load saved voice settings from localStorage
      let localLoaded = false;
      try {
        const stored = localStorage.getItem('reteh_voice_settings');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed.voiceProvider) setVoiceProvider(parsed.voiceProvider);
          if (parsed.selectedVoice) setSelectedVoice(parsed.selectedVoice);
          if (parsed.speakingStyle) setSpeakingStyle(parsed.speakingStyle);
          if (parsed.speechSpeed) setSpeechSpeed(Number(parsed.speechSpeed));
          if (parsed.volume !== undefined) setVolume(Number(parsed.volume));
          if (parsed.inputDevice) setInputDevice(parsed.inputDevice);
          if (parsed.inputSensitivity !== undefined) setInputSensitivity(Number(parsed.inputSensitivity));
          if (typeof parsed.autoListen === 'boolean') setAutoListen(parsed.autoListen);
          if (typeof parsed.noiseSuppression === 'boolean') setNoiseSuppression(parsed.noiseSuppression);
          if (parsed.wakeWordText) setWakeWordText(parsed.wakeWordText);
          if (typeof parsed.interruptReteh === 'boolean') setInterruptReteh(parsed.interruptReteh);
          if (typeof parsed.autoStopResponse === 'boolean') setAutoStopResponse(parsed.autoStopResponse);
          if (parsed.activityTimeout) setActivityTimeout(parsed.activityTimeout);
          if (parsed.preferredLanguage) setPreferredLanguage(parsed.preferredLanguage);
          if (parsed.responseFormat) setResponseFormat(parsed.responseFormat);
          localLoaded = true;
        }
      } catch {}

      // 4. Fetch persistent settings from backend
      try {
        const backendSettings = await fetchSettings();
        if (backendSettings && backendSettings.voice) {
          const v = backendSettings.voice;
          if (v.voiceProvider && !localLoaded) setVoiceProvider(v.voiceProvider);
          if (v.selectedVoice) setSelectedVoice(v.selectedVoice);
          if (v.speechSpeed && !localLoaded) setSpeechSpeed(Number(v.speechSpeed));
          if (v.volume !== undefined && !localLoaded) setVolume(Number(v.volume));
        }
      } catch {}
    }

    initVoiceData();
  }, []);

  // Audio wave animation for Voice Input card
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationId;
    let step = 0;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      step += isPlayingPreview ? 0.16 : 0.05;
      const width = canvas.width;
      const height = canvas.height;
      const barCount = 34;
      const barWidth = 3;
      const gap = (width - barCount * barWidth) / (barCount - 1);

      for (let i = 0; i < barCount; i++) {
        const multiplier = isPlayingPreview ? 0.95 : 0.35;
        const barHeight = Math.abs(Math.sin(step + i * 0.28)) * (height * multiplier) + 4;
        const x = i * (barWidth + gap);
        const y = (height - barHeight) / 2;
        ctx.fillStyle = isPlayingPreview
          ? (i % 2 === 0 ? 'var(--accent-primary, #6366f1)' : 'var(--accent-cyan, #06b6d4)')
          : (i % 3 === 0 ? 'rgba(99, 102, 241, 0.6)' : 'rgba(139, 92, 246, 0.25)');
        ctx.fillRect(x, y, barWidth, barHeight);
      }
      animationId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animationId);
  }, [isPlayingPreview]);

  // Voice Preview synthesis & playback
  const handlePreviewVoice = async (customText = null, historyId = null) => {
    if (isPlayingPreview || playingHistoryId !== null) {
      stopAudio();
      return;
    }

    const textToSpeak = customText || `Hello! I am RETEH, your personal AI assistant. All speech synthesis systems are active and ready.`;
    
    // Calculate rate percentage string for edge-tts
    const pct = Math.round((speechSpeed - 1) * 100);
    const rateStr = pct >= 0 ? `+${pct}%` : `${pct}%`;

    setIsPlayingPreview(true);
    if (historyId) setPlayingHistoryId(historyId);

    const fallbackBrowserSpeech = () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(textToSpeak);
        utterance.rate = Math.max(0.5, Math.min(2.0, speechSpeed));
        utterance.volume = Math.max(0, Math.min(1.0, volume / 100));
        utterance.onend = () => {
          setIsPlayingPreview(false);
          setPlayingHistoryId(null);
        };
        utterance.onerror = () => {
          setIsPlayingPreview(false);
          setPlayingHistoryId(null);
        };
        window.speechSynthesis.speak(utterance);
      } else {
        setIsPlayingPreview(false);
        setPlayingHistoryId(null);
      }
    };

    if (voiceProvider === 'Web Speech API') {
      fallbackBrowserSpeech();
      return;
    }

    try {
      const audioUrl = await generateSpeechUrl(textToSpeak, selectedVoice, rateStr);
      if (audioUrl) {
        currentObjectUrlRef.current = audioUrl;
        const audio = new Audio(audioUrl);
        audio.volume = Math.max(0, Math.min(1.0, volume / 100));
        previewAudioRef.current = audio;

        audio.onended = () => {
          setIsPlayingPreview(false);
          setPlayingHistoryId(null);
          previewAudioRef.current = null;
          if (currentObjectUrlRef.current) {
            URL.revokeObjectURL(currentObjectUrlRef.current);
            currentObjectUrlRef.current = null;
          }
        };

        audio.onerror = () => {
          fallbackBrowserSpeech();
        };

        await audio.play();
      } else {
        fallbackBrowserSpeech();
      }
    } catch {
      fallbackBrowserSpeech();
    }
  };

  const handleReset = () => {
    stopAudio();
    setVoiceProvider('Edge-TTS');
    setSelectedVoice('en-US-ChristopherNeural');
    setSpeakingStyle('Natural');
    setSpeechSpeed(1.00);
    setVolume(85);
    setInputDevice(availableDevices[0] || 'Default Microphone');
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

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const settingsPayload = {
        voiceProvider,
        selectedVoice,
        speakingStyle,
        speechSpeed,
        volume,
        inputDevice,
        inputSensitivity,
        autoListen,
        noiseSuppression,
        wakeWordText,
        interruptReteh,
        autoStopResponse,
        activityTimeout,
        preferredLanguage,
        responseFormat
      };

      // 1. Cache to localStorage for instant client-side retrieval across all views
      try {
        localStorage.setItem('reteh_voice_settings', JSON.stringify(settingsPayload));
        window.dispatchEvent(new CustomEvent('reteh-voice-updated', { detail: settingsPayload }));
      } catch (e) {
        console.warn('LocalStorage save error:', e);
      }

      // 2. Persist to backend storage
      try {
        await updateSettings({
          voice: {
            voiceProvider,
            selectedVoice,
            speechSpeed,
            volume,
            speakingStyle,
            wakeWord: wakeWordText,
            voiceInputEnabled: autoListen,
            ttsEnabled: true
          }
        });
      } catch (err) {
        console.warn('Backend settings update warning:', err);
      }

      setSavedMessage(true);
      setTimeout(() => setSavedMessage(false), 3500);
    } catch (err) {
      console.error('Save voice preferences error:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteHistory = (id) => {
    if (playingHistoryId === id) stopAudio();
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
        padding: '2px',
        flexShrink: 0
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

  const selectedVoiceObj = availableVoices.find(v => v.id === selectedVoice) || availableVoices[0] || FALLBACK_VOICES[0];

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {savedMessage && (
        <div 
          className="glass-card" 
          style={{ 
            padding: '12px 18px', 
            background: 'rgba(16, 185, 129, 0.15)', 
            border: '1px solid rgba(16, 185, 129, 0.35)', 
            color: '#34d399', 
            borderRadius: 'var(--radius-md)', 
            fontSize: '0.875rem', 
            display: 'flex', 
            alignItems: 'center', 
            gap: '10px',
            boxShadow: '0 4px 12px rgba(16, 185, 129, 0.15)'
          }}
        >
          <Check size={18} />
          <span>Voice & speech preferences successfully saved and applied to RETEH assistant!</span>
        </div>
      )}

      {/* Header section */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ padding: '10px', borderRadius: '10px', background: 'var(--badge-bg)', color: 'var(--accent-primary)' }}>
            <Mic size={22} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>Voice & Speech</h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '2px 0 0 0' }}>
              Configure neural speech synthesis, voice recognition, and real-time audio playback.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="badge" style={{ background: 'rgba(99, 102, 241, 0.12)', color: 'var(--accent-primary)', border: '1px solid rgba(99, 102, 241, 0.3)', padding: '4px 10px', borderRadius: '14px', fontSize: '0.75rem', fontWeight: 600 }}>
            <Radio size={12} style={{ marginRight: '5px', display: 'inline', verticalAlign: '-1px' }} />
            Active TTS: Microsoft Edge Neural
          </span>
        </div>
      </div>

      {/* Top Grid: 3 Equal Columns */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
        
        {/* Column 1: Voice Output (TTS) */}
        <div className="glass-card" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Voice Output</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '2px 0 0 0' }}>Choose how RETEH speaks to you.</p>
            </div>
            <Volume2 size={18} color="var(--accent-primary)" />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {/* Voice Provider */}
            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '5px', display: 'block', fontWeight: 500 }}>
                Voice Synthesis Engine
              </label>
              <select
                value={voiceProvider}
                onChange={e => setVoiceProvider(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="Edge-TTS">Microsoft Edge-TTS (Neural, Free, High-Def)</option>
                <option value="Web Speech API">Web Speech API (Browser Native Fallback)</option>
                <option value="ElevenLabs">ElevenLabs (External API Key)</option>
              </select>
            </div>

            {/* Neural Voice Selection Dropdown */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                  Active Neural Voice
                </label>
                {selectedVoiceObj?.gender && (
                  <span style={{ fontSize: '0.72rem', color: 'var(--accent-primary)' }}>
                    {selectedVoiceObj.gender} • {selectedVoiceObj.locale}
                  </span>
                )}
              </div>
              
              <select
                value={selectedVoice}
                onChange={e => {
                  stopAudio();
                  const newVoice = e.target.value;
                  setSelectedVoice(newVoice);
                  try {
                    const stored = localStorage.getItem('reteh_voice_settings');
                    const parsed = stored ? JSON.parse(stored) : {};
                    parsed.selectedVoice = newVoice;
                    localStorage.setItem('reteh_voice_settings', JSON.stringify(parsed));
                    window.dispatchEvent(new CustomEvent('reteh-voice-updated', { detail: parsed }));
                  } catch {}
                }}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                {availableVoices.map(v => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.locale}) {v.recommended ? '★ Recommended' : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Voice Preview Card Banner */}
            <div style={{
              padding: '12px 14px',
              borderRadius: 'var(--radius-md)',
              background: isPlayingPreview ? 'rgba(99, 102, 241, 0.12)' : 'var(--bg-input)',
              border: isPlayingPreview ? '1px solid var(--accent-primary)' : '1px solid var(--border-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              transition: 'all 0.2s ease'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ 
                  width: '32px', 
                  height: '32px', 
                  borderRadius: '50%', 
                  background: isPlayingPreview ? 'var(--accent-gradient)' : 'rgba(255, 255, 255, 0.08)', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  color: '#fff', 
                  fontSize: '0.8rem', 
                  fontWeight: 700 
                }}>
                  {selectedVoiceObj?.name?.charAt(0) || 'V'}
                </div>
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {selectedVoiceObj?.name?.split('(')[0]?.trim() || selectedVoice}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: isPlayingPreview ? 'var(--accent-primary)' : 'var(--text-muted)' }}>
                    {isPlayingPreview ? 'Synthesizing voice playback...' : 'Ready for test utterance'}
                  </div>
                </div>
              </div>

              <button 
                type="button"
                className="btn-icon" 
                onClick={() => handlePreviewVoice()}
                title={isPlayingPreview ? "Stop Voice Playback" : "Listen to Voice Preview"}
                style={{ 
                  background: isPlayingPreview ? 'rgba(239, 68, 68, 0.2)' : 'var(--badge-bg)',
                  borderColor: isPlayingPreview ? 'rgba(239, 68, 68, 0.4)' : 'transparent',
                  padding: '8px'
                }}
              >
                {isPlayingPreview ? <Square size={15} color="#ef4444" /> : <Play size={15} color="var(--accent-primary)" />}
              </button>
            </div>

            {/* Speaking Style */}
            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '5px', display: 'block', fontWeight: 500 }}>
                Speaking Style
              </label>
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
                <option value="Natural">Natural & Expressive</option>
                <option value="Formal">Professional & Formal</option>
                <option value="Energetic">Energetic & Fast</option>
                <option value="Calm">Calm & Relaxed</option>
              </select>
            </div>

            {/* Speech Speed Slider */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '4px' }}>
                <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Speech Speed</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{speechSpeed.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min="0.70"
                max="1.50"
                step="0.05"
                value={speechSpeed}
                onChange={e => setSpeechSpeed(Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--accent-primary)', cursor: 'pointer' }}
              />
            </div>

            {/* Volume Slider */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '4px' }}>
                <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Playback Volume</span>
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

            {/* Big Action Preview Button */}
            <button 
              type="button"
              className={isPlayingPreview ? "btn" : "btn btn-primary"}
              onClick={() => handlePreviewVoice()} 
              style={{ 
                width: '100%', 
                fontSize: '0.85rem', 
                marginTop: '4px', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                gap: '8px',
                padding: '9px 14px'
              }}
            >
              {isPlayingPreview ? (
                <>
                  <Square size={15} color="#ef4444" />
                  <span>Stop Preview</span>
                </>
              ) : (
                <>
                  <Play size={15} />
                  <span>Preview Audio ({selectedVoiceObj?.name?.split('(')[0]?.trim()})</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Column 2: Voice Input */}
        <div className="glass-card" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Voice Input</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '2px 0 0 0' }}>Configure microphone capture and hotwords.</p>
            </div>
            <Mic size={18} color="var(--accent-primary)" />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '5px', display: 'block', fontWeight: 500 }}>
                Input Audio Device
              </label>
              <select
                value={inputDevice}
                onChange={e => setInputDevice(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                {availableDevices.map((dev, idx) => (
                  <option key={idx} value={dev}>{dev}</option>
                ))}
              </select>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '4px' }}>
                <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Input Sensitivity</span>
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
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>Automatically start recording when voice is detected.</div>
              </div>
              <ToggleSwitch checked={autoListen} onChange={setAutoListen} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>Noise Suppression</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>Filter background noise and keyboard clicks.</div>
              </div>
              <ToggleSwitch checked={noiseSuppression} onChange={setNoiseSuppression} />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0, fontWeight: 500 }}>
                  Wake Word Hotphrase
                </label>
                {voiceAssistant && (
                  <button
                    type="button"
                    onClick={voiceAssistant.triggerWakeWord}
                    style={{
                      background: 'rgba(139, 92, 246, 0.15)',
                      border: '1px solid rgba(139, 92, 246, 0.35)',
                      color: '#c084fc',
                      padding: '2px 8px',
                      borderRadius: 'var(--radius-full)',
                      fontSize: '0.7rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                    title="Simulate saying the hotword to activate RETEH"
                  >
                    <Sparkles size={11} /> Test Hotword
                  </button>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '7px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)' }}>
                <input
                  type="text"
                  value={wakeWordText}
                  onChange={e => {
                    setWakeWordText(e.target.value);
                    if (voiceAssistant) voiceAssistant.setWakeWordPhrase(e.target.value);
                  }}
                  style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: '0.85rem' }}
                />
                <Edit3 size={14} color="var(--text-muted)" />
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '3px' }}>
                Keyword phrase to automatically awaken RETEH (e.g. "Hey RETEH").
              </div>
            </div>

            {/* Audio Waveform visualizer canvas */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
                <span>Mic Stream Visualizer</span>
                <span style={{ color: voiceAssistant?.isListening ? 'var(--accent-primary)' : 'var(--text-muted)', fontWeight: 500 }}>
                  {voiceAssistant?.isListening 
                    ? (voiceAssistant.voiceStatus === 'idle' ? `Listening for "${wakeWordText}"` : 'Voice Active') 
                    : 'Idle Listening (Paused)'}
                </span>
              </div>
              <div style={{ height: '38px', width: '100%', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 8px' }}>
                <canvas ref={canvasRef} width={280} height={32} style={{ width: '100%', height: '100%' }} />
              </div>
            </div>
          </div>
        </div>

        {/* Column 3: Voice Behavior */}
        <div className="glass-card" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Voice Behavior</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '2px 0 0 0' }}>Control interaction flow during conversations.</p>
            </div>
            <Sparkles size={18} color="var(--accent-primary)" />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>Interrupt RETEH</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>Instantly mute AI speech when you speak.</div>
              </div>
              <ToggleSwitch checked={interruptReteh} onChange={setInterruptReteh} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>Auto Stop Response</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>Release audio hardware as soon as reading ends.</div>
              </div>
              <ToggleSwitch checked={autoStopResponse} onChange={setAutoStopResponse} />
            </div>

            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '5px', display: 'block', fontWeight: 500 }}>
                Silence Cutoff Timeout
              </label>
              <select
                value={activityTimeout}
                onChange={e => setActivityTimeout(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="3 seconds">3 seconds of silence</option>
                <option value="5 seconds">5 seconds of silence (Default)</option>
                <option value="10 seconds">10 seconds of silence</option>
                <option value="Disabled">Manual Click to Stop</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '5px', display: 'block', fontWeight: 500 }}>
                Preferred Language
              </label>
              <select
                value={preferredLanguage}
                onChange={e => setPreferredLanguage(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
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
                <option value="English (India)">English (India)</option>
                <option value="English (UK)">English (UK)</option>
                <option value="English (Australia)">English (Australia)</option>
                <option value="Spanish">Spanish</option>
                <option value="French">French</option>
                <option value="German">German</option>
                <option value="Japanese">Japanese</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '5px', display: 'block', fontWeight: 500 }}>
                Response Format
              </label>
              <select
                value={responseFormat}
                onChange={e => setResponseFormat(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="Conversational">Conversational (Optimized for Voice)</option>
                <option value="Concise Summaries">Concise Summaries Only</option>
                <option value="Full Transcripts">Full Transcripts (Verbatim)</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section: Voice History & Samples */}
      <div className="glass-card" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Recent Voice Interactions & Samples</h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '2px 0 0 0' }}>
              Click the Play icon on any row to test speech synthesis directly with your chosen neural voice.
            </p>
          </div>
          <button 
            type="button"
            className="btn" 
            onClick={() => handlePreviewVoice()}
            style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <Play size={12} /> Test Selected Voice
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {voiceHistory.map(vh => {
            const isThisRowPlaying = playingHistoryId === vh.id;
            return (
              <div 
                key={vh.id} 
                style={{
                  padding: '12px 16px',
                  borderRadius: 'var(--radius-md)',
                  background: isThisRowPlaying ? 'rgba(99, 102, 241, 0.1)' : 'rgba(255, 255, 255, 0.02)',
                  border: isThisRowPlaying ? '1px solid var(--accent-primary)' : '1px solid var(--border-color)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  transition: 'all 0.15s ease'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: 1, minWidth: 0, marginRight: '16px' }}>
                  <div style={{ 
                    padding: '8px', 
                    borderRadius: '8px', 
                    background: isThisRowPlaying ? 'var(--accent-gradient)' : 'var(--badge-bg)', 
                    color: isThisRowPlaying ? '#fff' : 'var(--accent-purple)',
                    flexShrink: 0
                  }}>
                    <Activity size={16} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {vh.title}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      "{vh.text}"
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span>{vh.time}</span>
                      <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.06)', color: 'var(--text-secondary)', fontSize: '0.68rem', padding: '1px 6px' }}>
                        {vh.category}
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                  <button 
                    type="button"
                    className="btn-icon" 
                    title={isThisRowPlaying ? "Stop Audio" : "Listen via Neural TTS"} 
                    onClick={() => handlePreviewVoice(vh.text, vh.id)}
                    style={{
                      background: isThisRowPlaying ? 'rgba(239, 68, 68, 0.2)' : undefined,
                      borderColor: isThisRowPlaying ? 'rgba(239, 68, 68, 0.4)' : undefined
                    }}
                  >
                    {isThisRowPlaying ? <Square size={14} color="#ef4444" /> : <Play size={14} color="var(--accent-primary)" />}
                  </button>
                  <button 
                    type="button"
                    className="btn-icon" 
                    title="Delete Entry" 
                    onClick={() => handleDeleteHistory(vh.id)}
                  >
                    <Trash2 size={14} color="var(--accent-rose)" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Actions Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px' }}>
        <button 
          type="button"
          className="btn" 
          onClick={handleReset}
          style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem' }}
        >
          <RotateCcw size={15} />
          Reset to Defaults
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {savedMessage && (
            <span style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '6px', 
              fontSize: '0.82rem', 
              color: '#34d399', 
              fontWeight: 500,
              padding: '4px 10px',
              borderRadius: '6px',
              background: 'rgba(52, 211, 153, 0.1)',
              border: '1px solid rgba(52, 211, 153, 0.25)',
              animation: 'fadeIn 0.2s ease'
            }}>
              <Check size={14} color="#34d399" />
              Preferences Saved Successfully
            </span>
          )}
          <button type="button" className="btn" onClick={handleReset} style={{ fontSize: '0.85rem' }}>
            Discard Changes
          </button>
          <button 
            type="button"
            className="btn btn-primary" 
            onClick={handleSave} 
            disabled={isSaving}
            style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
            {isSaving ? 'Saving...' : 'Save Voice Preferences'}
          </button>
        </div>
      </div>
    </div>
  );
}
