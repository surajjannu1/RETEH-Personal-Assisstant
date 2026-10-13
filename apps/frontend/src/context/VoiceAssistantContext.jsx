import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { Mic, MicOff, Volume2, Sparkles, X, Send, Loader2 } from 'lucide-react';
import { generateSpeechUrl } from '../services/api';

const VoiceAssistantContext = createContext(null);

// Flexible Phonetic Wake Word Pattern matching common STT variants of "Hey RETEH"
const WAKE_WORD_PATTERN = /\b(?:hey|hi|hello|ok|okay)?\s*(?:reteh|retech|retail|retel|retai|reta|rete|rethi|retha|retti|rety|ready|rateh|rate|radar|rita|ritha|written|writer|rotate|reader|reddit|peter|assistant)\b/i;

function extractCommandText(transcript, configuredWake) {
  if (!transcript) return '';
  let cleaned = transcript;
  // Strip wake word pattern
  cleaned = cleaned.replace(WAKE_WORD_PATTERN, ' ');
  // Strip configured wake phrase if different
  if (configuredWake) {
    const esc = configuredWake.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    cleaned = cleaned.replace(new RegExp(`\\b${esc}\\b`, 'gi'), ' ');
  }
  return cleaned.replace(/^[,.:;!?-]+/, '').replace(/[,.:;!?-]+$/, '').trim();
}

// Audio chime generator using Web Audio API
export function playChime(type = 'wake') {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    const now = ctx.currentTime;

    if (type === 'wake') {
      // Pleasant ascending two-tone chime (D5 -> A5)
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880.00, now + 0.08);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (type === 'done') {
      // Gentle confirmation tone
      osc.frequency.setValueAtTime(880.00, now);
      osc.frequency.setValueAtTime(1046.50, now + 0.08);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    }
  } catch {}
}

export function VoiceAssistantProvider({ children }) {
  // Voice settings loaded from localStorage
  const [wakeWordPhrase, setWakeWordPhrase] = useState(() => {
    try {
      const stored = localStorage.getItem('reteh_voice_settings');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.wakeWordText) return parsed.wakeWordText;
      }
    } catch {}
    return 'Hey RETEH';
  });

  const [isListening, setIsListening] = useState(() => {
    try {
      const stored = localStorage.getItem('reteh_voice_settings');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (typeof parsed.autoListen === 'boolean') return parsed.autoListen;
      }
    } catch {}
    return true;
  });

  // Voice Interaction state: 'idle' | 'wake_detected' | 'listening_task' | 'processing' | 'speaking'
  const [voiceStatus, setVoiceStatus] = useState('idle');
  const [liveTranscript, setLiveTranscript] = useState('');
  const [taskPrompt, setTaskPrompt] = useState('');
  const [errorMsg, setErrorMsg] = useState(null);

  const recognitionRef = useRef(null);
  const isListeningRef = useRef(isListening);
  const voiceStatusRef = useRef(voiceStatus);
  const isSpeakingRef = useRef(false);
  const activeAudioRef = useRef(null);
  const taskTimeoutRef = useRef(null);
  const isStartingRef = useRef(false);
  const lastWakeTimestampRef = useRef(0);

  isListeningRef.current = isListening;
  voiceStatusRef.current = voiceStatus;

  // Sync voice settings when localStorage updates
  useEffect(() => {
    const handleStorageChange = () => {
      try {
        const stored = localStorage.getItem('reteh_voice_settings');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed.wakeWordText) setWakeWordPhrase(parsed.wakeWordText);
          if (typeof parsed.autoListen === 'boolean') {
            setIsListening(parsed.autoListen);
          }
        }
      } catch {}
    };
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('reteh-voice-settings-updated', handleStorageChange);
    window.addEventListener('reteh-voice-updated', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('reteh-voice-settings-updated', handleStorageChange);
      window.removeEventListener('reteh-voice-updated', handleStorageChange);
    };
  }, []);

  // Helper: Speak text out loud using Edge-TTS neural voice or browser SpeechSynthesis
  const speakText = useCallback(async (text, returnStatus = 'idle') => {
    if (!text || !text.trim()) return;

    // Pre-cleanup any playing audio or speechSynthesis
    if (activeAudioRef.current) {
      try {
        activeAudioRef.current.pause();
        activeAudioRef.current = null;
      } catch {}
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }

    // Get preferred voice from settings
    let voiceName = 'en-US-AvaNeural';
    let rate = '+0%';
    let volume = 0.85;
    try {
      const stored = localStorage.getItem('reteh_voice_settings');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.selectedVoice) voiceName = parsed.selectedVoice;
        if (parsed.speechSpeed) {
          const pct = Math.round((Number(parsed.speechSpeed) - 1.0) * 100);
          rate = `${pct >= 0 ? '+' : ''}${pct}%`;
        }
        if (parsed.volume !== undefined) volume = Math.max(0.1, Number(parsed.volume) / 100);
      }
    } catch {}

    isSpeakingRef.current = true;
    setVoiceStatus('speaking');

    const onSpeechFinished = () => {
      isSpeakingRef.current = false;
      setVoiceStatus(returnStatus);
    };

    const fallbackBrowserSpeech = () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.rate = 1.0;
          utterance.volume = volume;
          utterance.onend = onSpeechFinished;
          utterance.onerror = (e) => {
            console.warn("SpeechSynthesis error:", e);
            onSpeechFinished();
          };
          window.speechSynthesis.speak(utterance);
        } catch (err) {
          console.warn("SpeechSynthesis exception:", err);
          onSpeechFinished();
        }
      } else {
        onSpeechFinished();
      }
    };

    try {
      const audioUrl = await generateSpeechUrl(text, voiceName, rate);
      if (audioUrl) {
        const audio = new Audio(audioUrl);
        audio.volume = volume;
        activeAudioRef.current = audio;

        audio.onended = () => {
          activeAudioRef.current = null;
          URL.revokeObjectURL(audioUrl);
          onSpeechFinished();
        };

        audio.onerror = (err) => {
          console.warn("Audio playback error, falling back to Web Speech:", err);
          URL.revokeObjectURL(audioUrl);
          fallbackBrowserSpeech();
        };

        const playPromise = audio.play();
        if (playPromise !== undefined) {
          playPromise.catch((err) => {
            console.warn("Audio play() blocked by browser policy, falling back:", err);
            fallbackBrowserSpeech();
          });
        }
      } else {
        fallbackBrowserSpeech();
      }
    } catch {
      fallbackBrowserSpeech();
    }
  }, []);

  // Dispatch task to RETEH assistant
  const executeVoiceTask = useCallback((task) => {
    if (!task || !task.trim()) {
      setVoiceStatus('idle');
      return;
    }

    playChime('done');
    setTaskPrompt(task);
    setVoiceStatus('processing');

    try {
      sessionStorage.setItem('reteh_pending_voice_task', task);
    } catch {}

    // Dispatch global event so ChatView and App handle navigation & execution
    window.dispatchEvent(new CustomEvent('reteh-voice-task', { 
      detail: { task: task.trim(), source: 'voice' } 
    }));
  }, []);

  // Safe SpeechRecognition instantiation & restart
  const startRecognition = useCallback(() => {
    if (!isListeningRef.current) return;
    if (isStartingRef.current) return;

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setErrorMsg("Voice recognition requires Chrome, Edge, or Safari.");
      return;
    }

    // Stop existing instance if any
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.abort();
      } catch {}
      recognitionRef.current = null;
    }

    try {
      isStartingRef.current = true;
      const rec = new SpeechRec();
      recognitionRef.current = rec;
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';

      rec.onstart = () => {
        isStartingRef.current = false;
        setErrorMsg(null);
      };

      rec.onresult = (evt) => {
        // While RETEH is speaking out loud, ignore audio to avoid feedback
        if (isSpeakingRef.current) return;

        let currentTranscript = '';
        for (let i = evt.resultIndex; i < evt.results.length; i++) {
          currentTranscript += evt.results[i][0].transcript + ' ';
        }
        currentTranscript = currentTranscript.trim();
        if (!currentTranscript) return;

        const isFinal = evt.results[evt.results.length - 1].isFinal;
        const status = voiceStatusRef.current;
        const configuredWake = (wakeWordPhrase || 'Hey RETEH').trim();

        // 1. If currently waiting for user's command
        if (status === 'listening_task') {
          const commandText = extractCommandText(currentTranscript, configuredWake);
          const msSinceWake = Date.now() - lastWakeTimestampRef.current;

          // Ignore trailing speech recognition events of the wake word itself
          if (msSinceWake < 2000 && commandText.length < 2) {
            return;
          }

          if (commandText.length >= 2) {
            setLiveTranscript(commandText);
            clearTimeout(taskTimeoutRef.current);
            if (isFinal) {
              executeVoiceTask(commandText);
            } else {
              taskTimeoutRef.current = setTimeout(() => {
                executeVoiceTask(commandText);
              }, 1300);
            }
          }
          return;
        }

        // 2. Wake Word Pattern Matching
        const lower = currentTranscript.toLowerCase();
        const configuredLower = configuredWake.toLowerCase();
        const matchesHotword = WAKE_WORD_PATTERN.test(lower) || lower.includes(configuredLower);

        if (matchesHotword) {
          const commandText = extractCommandText(currentTranscript, configuredWake);

          if (commandText.length >= 3) {
            // One-Shot Command: "Hey RETEH, explain quantum computing"
            lastWakeTimestampRef.current = Date.now();
            playChime('wake');
            setVoiceStatus('processing');
            setLiveTranscript(commandText);
            executeVoiceTask(commandText);
          } else {
            // Wake Word alone: "Hey RETEH"
            lastWakeTimestampRef.current = Date.now();
            playChime('wake');
            setVoiceStatus('listening_task');
            setLiveTranscript('Listening for your task...');

            // Respond aloud: "Hey! How can I help you?"
            speakText("Hey! How can I help you?", 'listening_task');

            // Timeout after 10 seconds if no command is spoken
            clearTimeout(taskTimeoutRef.current);
            taskTimeoutRef.current = setTimeout(() => {
              if (voiceStatusRef.current === 'listening_task') {
                setVoiceStatus('idle');
                setLiveTranscript('');
              }
            }, 10000);
          }
        }
      };

      rec.onerror = (evt) => {
        isStartingRef.current = false;
        if (evt.error === 'not-allowed') {
          setErrorMsg("Microphone permission required for 'Hey RETEH'.");
          setIsListening(false);
        } else if (evt.error !== 'no-speech' && evt.error !== 'aborted') {
          console.warn("Speech recognition notice:", evt.error);
        }
      };

      rec.onend = () => {
        isStartingRef.current = false;
        // Chrome stops continuous recognition on prolonged silence; automatically restart
        if (isListeningRef.current) {
          setTimeout(() => {
            if (isListeningRef.current) {
              startRecognition();
            }
          }, 300);
        }
      };

      rec.start();
    } catch (e) {
      isStartingRef.current = false;
      console.warn("Error starting speech recognition:", e);
    }
  }, [wakeWordPhrase, executeVoiceTask, speakText]);

  // Manage recognition lifecycle
  useEffect(() => {
    if (isListening) {
      startRecognition();
    } else {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onend = null;
          recognitionRef.current.stop();
        } catch {}
        recognitionRef.current = null;
      }
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onend = null;
          recognitionRef.current.stop();
        } catch {}
      }
    };
  }, [isListening, startRecognition]);

  // Toggle listening state
  const toggleListening = () => {
    setIsListening(prev => {
      const next = !prev;
      // Save to localStorage
      try {
        const stored = localStorage.getItem('reteh_voice_settings');
        const parsed = stored ? JSON.parse(stored) : {};
        parsed.autoListen = next;
        localStorage.setItem('reteh_voice_settings', JSON.stringify(parsed));
        window.dispatchEvent(new Event('reteh-voice-settings-updated'));
      } catch {}
      return next;
    });
  };

  // Manual Trigger: simulates saying "Hey RETEH"
  const triggerWakeWord = () => {
    lastWakeTimestampRef.current = Date.now();
    playChime('wake');
    setVoiceStatus('listening_task');
    setLiveTranscript('Listening for your task...');
    speakText("Hey! How can I help you?", 'listening_task');

    clearTimeout(taskTimeoutRef.current);
    taskTimeoutRef.current = setTimeout(() => {
      if (voiceStatusRef.current === 'listening_task') {
        setVoiceStatus('idle');
        setLiveTranscript('');
      }
    }, 10000);
  };

  const cancelVoiceInteraction = () => {
    clearTimeout(taskTimeoutRef.current);
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    isSpeakingRef.current = false;
    setVoiceStatus('idle');
    setLiveTranscript('');
  };

  return (
    <VoiceAssistantContext.Provider value={{
      wakeWordPhrase,
      setWakeWordPhrase,
      isListening,
      setIsListening,
      toggleListening,
      triggerWakeWord,
      voiceStatus,
      setVoiceStatus,
      liveTranscript,
      taskPrompt,
      errorMsg,
      cancelVoiceInteraction,
      speakText,
      executeVoiceTask
    }}>
      {children}
    </VoiceAssistantContext.Provider>
  );
}

export function useVoiceAssistant() {
  return useContext(VoiceAssistantContext);
}

// Global Voice Assistant HUD Floating Component
export function VoiceAssistantHUD() {
  const context = useContext(VoiceAssistantContext);
  if (!context) return null;

  const { voiceStatus, liveTranscript, cancelVoiceInteraction } = context;

  if (voiceStatus === 'idle') return null;

  return (
    <div style={{
      position: 'fixed',
      top: '24px',
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 9999,
      display: 'flex',
      alignItems: 'center',
      gap: '14px',
      padding: '12px 22px',
      borderRadius: 'var(--radius-full)',
      background: 'rgba(17, 10, 35, 0.88)',
      backdropFilter: 'blur(16px)',
      border: '1px solid rgba(139, 92, 246, 0.4)',
      boxShadow: '0 8px 32px rgba(139, 92, 246, 0.35)',
      color: '#ffffff',
      animation: 'fadeIn 0.25s ease',
      maxWidth: '520px',
      minWidth: '320px'
    }}>
      {/* Animated Glowing Mic Orb */}
      <div style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '36px',
        height: '36px',
        borderRadius: '50%',
        background: 'var(--accent-gradient)',
        boxShadow: '0 0 16px rgba(139, 92, 246, 0.6)',
        flexShrink: 0
      }}>
        {voiceStatus === 'processing' ? (
          <Loader2 size={18} className="spin" color="#ffffff" />
        ) : voiceStatus === 'speaking' ? (
          <Volume2 size={18} color="#ffffff" />
        ) : (
          <Mic size={18} color="#ffffff" />
        )}
      </div>

      {/* Status Details */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', fontWeight: 600, color: '#c084fc' }}>
          <Sparkles size={13} />
          {voiceStatus === 'wake_detected' && "Hey RETEH Awakened"}
          {voiceStatus === 'listening_task' && "Listening for your task..."}
          {voiceStatus === 'processing' && "RETEH is working on your task..."}
          {voiceStatus === 'speaking' && "RETEH Speaking Response..."}
        </div>
        <div style={{
          fontSize: '0.85rem',
          color: '#f1f5f9',
          marginTop: '2px',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis'
        }}>
          {liveTranscript || (voiceStatus === 'listening_task' ? 'Say what you want RETEH to do...' : 'Processing...')}
        </div>
      </div>

      {/* Dismiss / Cancel Button */}
      <button
        onClick={cancelVoiceInteraction}
        style={{
          background: 'rgba(255, 255, 255, 0.08)',
          border: 'none',
          color: 'var(--text-muted)',
          borderRadius: '50%',
          width: '26px',
          height: '26px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          transition: 'all 0.15s ease'
        }}
        title="Cancel voice prompt"
      >
        <X size={15} />
      </button>
    </div>
  );
}
