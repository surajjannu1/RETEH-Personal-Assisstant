import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { Mic, MicOff, Volume2, Sparkles, X, Loader2, AlertCircle } from 'lucide-react';
import { generateSpeechUrl } from '../services/api';

const VoiceAssistantContext = createContext(null);

// Flexible Phonetic Wake Word Pattern matching common STT variants of "Hey RETEH" (including "rethe", "retesh", "retex", "retec", "reth", "rether", etc.)
const WAKE_WORD_PATTERN = /\b(?:hey|hi|hello|ok|okay)?\s*(?:reteh|rethe|retech|retesh|retex|retec|reth|rether|retail|retel|retai|reta|rete|rethi|retha|retti|rety|ready|rateh|rate|radar|rita|ritha|ruteh|rathi|ratey|written|writer|rotate|reader|reddit|peter|assistant)\b/i;

export function cleanTextForSpeech(text, format = 'Conversational') {
  if (!text) return '';
  let cleaned = text;
  // Omit code blocks
  cleaned = cleaned.replace(/```[\s\S]*?```/g, ' [Code omitted] ');
  cleaned = cleaned.replace(/`([^`]+)`/g, '$1');
  // Omit tables
  cleaned = cleaned.replace(/\|[^\n]+\|\n\|[-:| ]+\|\n(\|[^\n]+\|\n?)*/g, ' [Table details omitted] ');
  // Markdown links [text](url) -> text
  cleaned = cleaned.replace(/\[([^\]]+)\]\([^\)]+\)/g, '$1');
  // Raw URLs
  cleaned = cleaned.replace(/https?:\/\/\S+/g, 'link');
  // Headers, bullets, asterisks, brackets
  cleaned = cleaned.replace(/#+\s*/g, '');
  cleaned = cleaned.replace(/[*_]{1,3}([^*_]+)[*_]{1,3}/g, '$1');
  cleaned = cleaned.replace(/\[Explicitly Activated Skill:[^\]]+\]/g, '');
  cleaned = cleaned.replace(/⚡\s*\*\*Skill Activated:[^\*]+\*\*/g, '');
  cleaned = cleaned.replace(/<tool_call>[\s\S]*?<\/tool_call>/g, '');
  cleaned = cleaned.replace(/^[\s*\-•\d.]+/gm, '');
  cleaned = cleaned.replace(/\s+/g, ' ').trim();

  if (format === 'Conversational') {
    // Keep first 2-3 key sentences for natural spoken brevity
    const sentences = cleaned.match(/[^.!?]+[.!?]+/g);
    if (sentences && sentences.length > 3) {
      cleaned = sentences.slice(0, 3).join(' ');
    }
  }
  return cleaned || 'I have completed your request.';
}

export function extractCommandText(transcript, configuredWake) {
  if (!transcript) return '';
  let cleaned = transcript;
  cleaned = cleaned.replace(WAKE_WORD_PATTERN, ' ');
  if (configuredWake) {
    const esc = configuredWake.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    cleaned = cleaned.replace(new RegExp(`\\b${esc}\\b`, 'gi'), ' ');
  }
  return cleaned.replace(/^[,.:;!?-]+/, '').replace(/[,.:;!?-]+$/, '').trim();
}

// Pleasant Web Audio API audio chime generator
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
      // Ascending two-tone chime (D5 -> A5)
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880.00, now + 0.08);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.28);
    } else if (type === 'done') {
      // Confirmation tone (A5 -> C6)
      osc.frequency.setValueAtTime(880.00, now);
      osc.frequency.setValueAtTime(1046.50, now + 0.08);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (type === 'error') {
      // Low tone error alert
      osc.frequency.setValueAtTime(320.00, now);
      osc.frequency.setValueAtTime(240.00, now + 0.1);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    }
  } catch {}
}

export function VoiceAssistantProvider({ children }) {
  // Voice Settings State (Persisted in localStorage & server)
  const [settings, setSettings] = useState(() => {
    const defaults = {
      voiceProvider: 'Edge-TTS',
      selectedVoice: 'en-US-ChristopherNeural',
      speakingStyle: 'Natural',
      speechSpeed: 1.00,
      volume: 85,
      inputDevice: 'Default Microphone',
      inputSensitivity: 75,
      autoListen: true,
      noiseSuppression: true,
      wakeWordText: 'Hey RETEH',
      interruptReteh: true,
      autoStopResponse: true,
      activityTimeout: '5 seconds',
      preferredLanguage: 'English (US)',
      responseFormat: 'Conversational'
    };
    try {
      const stored = localStorage.getItem('reteh_voice_settings');
      if (stored) {
        return { ...defaults, ...JSON.parse(stored) };
      }
    } catch {}
    return defaults;
  });

  // State Machine: 'IDLE' | 'WAKE_DETECTED' | 'GREETING' | 'LISTENING' | 'TRANSCRIBING' | 'THINKING' | 'SPEAKING' | 'FOLLOW_UP'
  const [voiceState, setVoiceState] = useState('IDLE');
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [lastTranscript, setLastTranscript] = useState('');
  const [micAudioLevel, setMicAudioLevel] = useState(0); // 0 to 100 for visualizer
  const [errorMessage, setErrorMessage] = useState(null);
  const [debugLogs, setDebugLogs] = useState([]);
  const [testHotwordResult, setTestHotwordResult] = useState(null); // 'listening' | 'heard' | 'failed'

  // Refs for audio, speech recognition, silence detection, echo guard
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const voiceStateRef = useRef(voiceState);
  voiceStateRef.current = voiceState;

  const isMicMutedRef = useRef(isMicMuted);
  isMicMutedRef.current = isMicMuted;

  const recognitionRef = useRef(null);
  const activeAudioRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const followUpTimerRef = useRef(null);
  const testHotwordTimerRef = useRef(null);
  const retryCountRef = useRef(0);
  const lastSpokenTimestampRef = useRef(0);
  const animationFrameRef = useRef(null);

  const addDebugLog = useCallback((state, detail) => {
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setDebugLogs(prev => [
      { time: timeStr, state, detail },
      ...(prev.slice(0, 19))
    ]);
  }, []);

  // Update a single or multiple voice settings and persist
  const updateVoiceSettings = useCallback((newPartial) => {
    setSettings(prev => {
      const updated = { ...prev, ...newPartial };
      try {
        localStorage.setItem('reteh_voice_settings', JSON.stringify(updated));
        window.dispatchEvent(new CustomEvent('reteh-voice-updated', { detail: updated }));
      } catch {}
      return updated;
    });
  }, []);

  // Global Mute Toggle
  const toggleMicMute = useCallback(() => {
    setIsMicMuted(prev => {
      const next = !prev;
      addDebugLog(next ? 'MUTED' : 'UNMUTED', `Microphone ${next ? 'muted' : 'unmuted'}`);
      if (next) {
        if (voiceStateRef.current !== 'IDLE') {
          setVoiceState('IDLE');
        }
      }
      return next;
    });
  }, [addDebugLog]);

  // Audio stream & Analyser setup for live visualizer and noise filtering
  const setupAudioStream = useCallback(async () => {
    if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia) return;
    try {
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(t => t.stop());
      }

      const constraints = {
        audio: {
          noiseSuppression: settingsRef.current.noiseSuppression,
          echoCancellation: true,
          autoGainControl: true
        }
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      mediaStreamRef.current = stream;

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        audioContextRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);
        analyserRef.current = analyser;

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const updateLevel = () => {
          if (!analyserRef.current) return;
          analyserRef.current.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i];
          }
          const avg = sum / dataArray.length;
          // Scale 0-100
          const scaled = Math.min(100, Math.round((avg / 128) * 100));
          setMicAudioLevel(scaled);

          // Interrupt RETEH check: if speaking and user speaks loudly
          if (
            voiceStateRef.current === 'SPEAKING' &&
            settingsRef.current.interruptReteh &&
            scaled > (100 - settingsRef.current.inputSensitivity + 15) &&
            Date.now() - lastSpokenTimestampRef.current > 600
          ) {
            addDebugLog('INTERRUPT', 'User spoke while RETEH was talking. Muting speech.');
            cancelSpeaking();
            transitionToListening();
          }

          animationFrameRef.current = requestAnimationFrame(updateLevel);
        };
        updateLevel();
      }
    } catch (err) {
      console.warn("Could not initialize microphone analyser stream:", err);
    }
  }, [addDebugLog]);

  // Stop active speech synthesis immediately
  const cancelSpeaking = useCallback(() => {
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
    if (settingsRef.current.autoStopResponse && audioContextRef.current) {
      // Hardware released
    }
  }, []);

  // Speak text out loud using Edge-TTS or fallback SpeechSynthesis
  const speakText = useCallback(async (rawText, onDoneStatus = 'IDLE') => {
    if (!rawText || !rawText.trim()) {
      setVoiceState(onDoneStatus);
      return;
    }

    cancelSpeaking();
    lastSpokenTimestampRef.current = Date.now();
    setVoiceState('SPEAKING');
    addDebugLog('SPEAKING', rawText.slice(0, 60) + (rawText.length > 60 ? '...' : ''));

    const { selectedVoice, speechSpeed, volume } = settingsRef.current;
    const cleanSpeech = cleanTextForSpeech(rawText, settingsRef.current.responseFormat);
    const speedPct = Math.round((Number(speechSpeed || 1.0) - 1.0) * 100);
    const rateStr = `${speedPct >= 0 ? '+' : ''}${speedPct}%`;
    const volumeVal = Math.max(0.1, Number(volume || 85) / 100);

    const onFinished = () => {
      cancelSpeaking();
      addDebugLog(onDoneStatus, `Finished speaking. Moving to ${onDoneStatus}.`);
      setVoiceState(onDoneStatus);

      // If moving to FOLLOW_UP, start 8-second follow-up window timer
      if (onDoneStatus === 'FOLLOW_UP') {
        clearTimeout(followUpTimerRef.current);
        followUpTimerRef.current = setTimeout(() => {
          if (voiceStateRef.current === 'FOLLOW_UP') {
            addDebugLog('IDLE', 'Follow-up window expired (8s). Returning to IDLE.');
            setVoiceState('IDLE');
            setLiveTranscript('');
          }
        }, 8000);
      }
    };

    const fallbackBrowserSpeech = () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        try {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(cleanSpeech);
          utterance.rate = Number(speechSpeed || 1.0);
          utterance.volume = volumeVal;
          utterance.onend = onFinished;
          utterance.onerror = (e) => {
            console.warn("SpeechSynthesis error:", e);
            onFinished();
          };
          window.speechSynthesis.speak(utterance);
        } catch (e) {
          onFinished();
        }
      } else {
        onFinished();
      }
    };

    try {
      const audioUrl = await generateSpeechUrl(cleanSpeech, selectedVoice, rateStr);
      if (audioUrl) {
        const audio = new Audio(audioUrl);
        audio.volume = volumeVal;
        activeAudioRef.current = audio;

        audio.onended = () => {
          activeAudioRef.current = null;
          URL.revokeObjectURL(audioUrl);
          onFinished();
        };

        audio.onerror = () => {
          URL.revokeObjectURL(audioUrl);
          fallbackBrowserSpeech();
        };

        const playPromise = audio.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => fallbackBrowserSpeech());
        }
      } else {
        fallbackBrowserSpeech();
      }
    } catch (err) {
      fallbackBrowserSpeech();
    }
  }, [cancelSpeaking, addDebugLog]);

  // Transition to LISTENING state and start recording user's prompt
  const transitionToListening = useCallback(() => {
    clearTimeout(silenceTimerRef.current);
    clearTimeout(followUpTimerRef.current);
    setVoiceState('LISTENING');
    setLiveTranscript('');
    addDebugLog('LISTENING', 'Microphone recording user request.');

    // Parse timeout seconds (e.g. "5 seconds" -> 5000 ms)
    const timeoutMatch = settingsRef.current.activityTimeout.match(/\d+/);
    const silenceTimeoutMs = timeoutMatch ? Number(timeoutMatch[0]) * 1000 : 5000;

    // Safety timeout in case no speech arrives
    silenceTimerRef.current = setTimeout(() => {
      if (voiceStateRef.current === 'LISTENING') {
        handleSilenceTimeout();
      }
    }, silenceTimeoutMs);
  }, [addDebugLog]);

  // Handle Wake Detected -> Greeting -> Listening sequence
  const handleWakeWordDetected = useCallback(() => {
    clearTimeout(silenceTimerRef.current);
    clearTimeout(followUpTimerRef.current);
    retryCountRef.current = 0;

    playChime('wake');
    setVoiceState('WAKE_DETECTED');
    addDebugLog('WAKE_DETECTED', `Wake hotphrase recognized ("${settingsRef.current.wakeWordText}").`);

    // GREETING transition: say "How can I help you?" within ~200ms
    setTimeout(() => {
      setVoiceState('GREETING');
      addDebugLog('GREETING', 'Speaking greeting: "How can I help you?"');
      speakText("How can I help you?", 'LISTENING');
    }, 250);
  }, [addDebugLog, speakText]);

  // Dispatch transcript to LLM thinking pipeline & Chat view
  const dispatchToThinking = useCallback((promptText) => {
    if (!promptText || !promptText.trim()) return;

    clearTimeout(silenceTimerRef.current);
    setLastTranscript(promptText);
    setVoiceState('THINKING');
    addDebugLog('THINKING', `Sending to Ollama/Chat: "${promptText}"`);
    playChime('done');

    try {
      sessionStorage.setItem('reteh_pending_voice_task', promptText.trim());
    } catch {}

    window.dispatchEvent(new CustomEvent('reteh-voice-task', {
      detail: { task: promptText.trim(), source: 'voice' }
    }));
  }, [addDebugLog]);

  // Handle Silence Cutoff or Empty Transcription retry
  const handleSilenceTimeout = useCallback(() => {
    if (voiceStateRef.current !== 'LISTENING') return;

    if (retryCountRef.current === 0) {
      retryCountRef.current = 1;
      setVoiceState('TRANSCRIBING');
      addDebugLog('TRANSCRIBING', 'Empty input. Prompting user retry once.');
      speakText("Sorry, I didn't catch that. Please say it again.", 'LISTENING');
    } else {
      addDebugLog('IDLE', 'Silence timeout after retry. Returning to IDLE.');
      playChime('error');
      setVoiceState('IDLE');
      setLiveTranscript('');
      retryCountRef.current = 0;
    }
  }, [addDebugLog, speakText]);

  // Speech Recognition Engine initialization & loop
  const startRecognitionLoop = useCallback(() => {
    if (typeof window === 'undefined') return;
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setErrorMessage("Speech recognition requires Chrome, Edge, or Safari.");
      return;
    }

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
      const rec = new SpeechRec();
      recognitionRef.current = rec;
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = settingsRef.current.preferredLanguage.includes('UK') ? 'en-GB' :
                 settingsRef.current.preferredLanguage.includes('India') ? 'en-IN' :
                 settingsRef.current.preferredLanguage.includes('Spanish') ? 'es-ES' :
                 settingsRef.current.preferredLanguage.includes('French') ? 'fr-FR' :
                 settingsRef.current.preferredLanguage.includes('German') ? 'de-DE' :
                 settingsRef.current.preferredLanguage.includes('Japanese') ? 'ja-JP' : 'en-US';

      rec.onstart = () => {
        setErrorMessage(null);
      };

      rec.onresult = (evt) => {
        // Echo Guard: Do not process recognition while assistant is speaking (unless interrupt is on)
        if (voiceStateRef.current === 'SPEAKING' && !settingsRef.current.interruptReteh) {
          return;
        }

        let fullTranscript = '';
        for (let i = evt.resultIndex; i < evt.results.length; i++) {
          fullTranscript += evt.results[i][0].transcript + ' ';
        }
        fullTranscript = fullTranscript.trim();
        if (!fullTranscript) return;

        const isFinal = evt.results[evt.results.length - 1].isFinal;
        const currentState = voiceStateRef.current;
        const configuredWake = (settingsRef.current.wakeWordText || 'Hey RETEH').trim();

        // 1. In Test Hotword mode
        if (testHotwordTimerRef.current) {
          const lower = fullTranscript.toLowerCase();
          const targetLower = configuredWake.toLowerCase();
          if (lower.includes(targetLower) || WAKE_WORD_PATTERN.test(lower)) {
            clearTimeout(testHotwordTimerRef.current);
            testHotwordTimerRef.current = null;
            setTestHotwordResult('heard');
            playChime('done');
            addDebugLog('TEST_HOTWORD', `Test hotword verified: "${fullTranscript}"`);
            setTimeout(() => setTestHotwordResult(null), 3500);
            return;
          }
        }

        // 2. In LISTENING or FOLLOW_UP state: capturing the user request
        if (currentState === 'LISTENING' || currentState === 'FOLLOW_UP') {
          const commandText = extractCommandText(fullTranscript, configuredWake);
          if (commandText.length > 0) {
            setLiveTranscript(commandText);

            // Reset silence cutoff timer on speech detection
            clearTimeout(silenceTimerRef.current);
            const timeoutMatch = settingsRef.current.activityTimeout.match(/\d+/);
            const silenceTimeoutMs = timeoutMatch ? Number(timeoutMatch[0]) * 1000 : 5000;

            if (isFinal) {
              setVoiceState('TRANSCRIBING');
              addDebugLog('TRANSCRIBING', `Final transcript captured: "${commandText}"`);
              dispatchToThinking(commandText);
            } else {
              silenceTimerRef.current = setTimeout(() => {
                if (voiceStateRef.current === 'LISTENING' || voiceStateRef.current === 'FOLLOW_UP') {
                  setVoiceState('TRANSCRIBING');
                  addDebugLog('TRANSCRIBING', `Speech pause timeout reached. Transcribing: "${commandText}"`);
                  dispatchToThinking(commandText);
                }
              }, 1200);
            }
          }
          return;
        }

        // 3. In IDLE state: listening exclusively for configured wake word
        if (currentState === 'IDLE') {
          if (isMicMutedRef.current || !settingsRef.current.autoListen) return;

          const lower = fullTranscript.toLowerCase();
          const targetLower = configuredWake.toLowerCase();
          const matches = lower.includes(targetLower) || WAKE_WORD_PATTERN.test(lower);

          if (matches) {
            const trailingCommand = extractCommandText(fullTranscript, configuredWake);
            if (trailingCommand.length >= 3) {
              // One-Shot Command: "Hey RETEH what is the weather?"
              playChime('wake');
              addDebugLog('WAKE_DETECTED', `One-shot wake word + request: "${trailingCommand}"`);
              setLiveTranscript(trailingCommand);
              dispatchToThinking(trailingCommand);
            } else {
              // Standard Wake Word alone: "Hey RETEH"
              handleWakeWordDetected();
            }
          }
        }
      };

      rec.onerror = (evt) => {
        if (evt.error === 'not-allowed') {
          setErrorMessage("Microphone permission required for 'Hey RETEH'.");
        } else if (evt.error !== 'no-speech' && evt.error !== 'aborted') {
          console.warn("Speech recognition notice:", evt.error);
        }
      };

      rec.onend = () => {
        // Continuous auto-restart when active and unmuted
        if (!isMicMutedRef.current && settingsRef.current.autoListen) {
          setTimeout(() => {
            if (!isMicMutedRef.current && settingsRef.current.autoListen) {
              try { rec.start(); } catch {}
            }
          }, 250);
        }
      };

      rec.start();
    } catch (e) {
      console.warn("Speech recognition initialization error:", e);
    }
  }, [addDebugLog, dispatchToThinking, handleWakeWordDetected]);

  // Initialize Audio & Speech recognition on mount
  useEffect(() => {
    setupAudioStream();
    startRecognitionLoop();

    return () => {
      cancelSpeaking();
      clearTimeout(silenceTimerRef.current);
      clearTimeout(followUpTimerRef.current);
      clearTimeout(testHotwordTimerRef.current);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onend = null;
          recognitionRef.current.abort();
        } catch {}
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(t => t.stop());
      }
    };
  }, [setupAudioStream, startRecognitionLoop, cancelSpeaking]);

  // Test Hotword trigger
  const testHotword = useCallback(() => {
    setTestHotwordResult('listening');
    addDebugLog('TEST_HOTWORD', `Testing hotword detection for "${settingsRef.current.wakeWordText}"... Speak now.`);
    playChime('wake');

    clearTimeout(testHotwordTimerRef.current);
    testHotwordTimerRef.current = setTimeout(() => {
      setTestHotwordResult('failed');
      addDebugLog('TEST_HOTWORD', 'Test hotword timed out (5s). Try again.');
      playChime('error');
      setTimeout(() => setTestHotwordResult(null), 3000);
    }, 5000);
  }, [addDebugLog]);

  // Manual Trigger: simulates saying "Hey RETEH" from UI
  const triggerWakeWord = useCallback(() => {
    handleWakeWordDetected();
  }, [handleWakeWordDetected]);

  // Cancel voice interaction
  const cancelVoiceInteraction = useCallback(() => {
    cancelSpeaking();
    clearTimeout(silenceTimerRef.current);
    clearTimeout(followUpTimerRef.current);
    retryCountRef.current = 0;
    setVoiceState('IDLE');
    setLiveTranscript('');
    addDebugLog('IDLE', 'Voice interaction cancelled by user.');
  }, [cancelSpeaking, addDebugLog]);

  // Explicitly prompt or re-request mic permission
  const requestMicPermission = useCallback(async () => {
    setErrorMessage(null);
    await setupAudioStream();
    startRecognitionLoop();
  }, [setupAudioStream, startRecognitionLoop]);

  return (
    <VoiceAssistantContext.Provider value={{
      settings,
      updateVoiceSettings,
      voiceState,
      setVoiceState,
      isMicMuted,
      toggleMicMute,
      liveTranscript,
      lastTranscript,
      micAudioLevel,
      errorMessage,
      requestMicPermission,
      debugLogs,
      testHotwordResult,
      testHotword,
      triggerWakeWord,
      cancelVoiceInteraction,
      speakText,
      dispatchToThinking,
      cleanTextForSpeech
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

  const { voiceState, liveTranscript, cancelVoiceInteraction } = context;

  if (voiceState === 'IDLE') return null;

  const stateLabels = {
    WAKE_DETECTED: 'Hey RETEH: Active',
    GREETING: 'Greeting...',
    LISTENING: 'Listening for your request...',
    TRANSCRIBING: 'Transcribing speech...',
    THINKING: 'Thinking...',
    SPEAKING: 'Speaking response...',
    FOLLOW_UP: 'Listening for follow-up (8s)...'
  };

  return (
    <div style={{
      position: 'fixed',
      top: '20px',
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 9999,
      display: 'flex',
      alignItems: 'center',
      gap: '14px',
      padding: '12px 20px',
      borderRadius: 'var(--radius-full)',
      background: 'rgba(15, 12, 28, 0.92)',
      backdropFilter: 'blur(16px)',
      border: '1px solid rgba(139, 92, 246, 0.45)',
      boxShadow: '0 8px 32px rgba(139, 92, 246, 0.35)',
      color: '#ffffff',
      animation: 'fadeIn 0.2s ease',
      maxWidth: '540px',
      minWidth: '340px'
    }}>
      <div style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '36px',
        height: '36px',
        borderRadius: '50%',
        background: 'linear-gradient(135deg, #8b5cf6, #6366f1)',
        boxShadow: '0 0 16px rgba(139, 92, 246, 0.65)',
        flexShrink: 0
      }}>
        {voiceState === 'THINKING' || voiceState === 'TRANSCRIBING' ? (
          <Loader2 size={18} className="spin" color="#ffffff" />
        ) : voiceState === 'SPEAKING' ? (
          <Volume2 size={18} color="#ffffff" />
        ) : (
          <Mic size={18} color="#ffffff" />
        )}
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', fontWeight: 600, color: '#c084fc' }}>
          <Sparkles size={13} />
          <span>{stateLabels[voiceState] || 'Hey RETEH'}</span>
        </div>
        <div style={{
          fontSize: '0.85rem',
          color: '#f1f5f9',
          marginTop: '2px',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis'
        }}>
          {liveTranscript || (
            voiceState === 'LISTENING' ? 'Speak your command...' :
            voiceState === 'FOLLOW_UP' ? 'Ask a follow-up without wake word...' :
            'Processing...'
          )}
        </div>
      </div>

      <button
        type="button"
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
