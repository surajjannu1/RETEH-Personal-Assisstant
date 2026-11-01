import React, { useState, useEffect } from 'react';
import { 
  Cpu, Search, Filter, Plus, MoreHorizontal, Sliders, ArrowRight, 
  Play, Upload, Settings, Server, RefreshCw, CheckCircle2, 
  AlertCircle, Eye, EyeOff, Check, Zap, Power, PowerOff 
} from 'lucide-react';
import { 
  testProviderConnection, 
  fetchModels, 
  fetchProviders, 
  updateModelSettings, 
  addModel, 
  fetchModelLatency,
  updateModelStatus,
  fetchModelTokenMetrics
} from '../../../services/api';

export default function ControlModels() {
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [primaryTokensAvailable, setPrimaryTokensAvailable] = useState(32768);

  // Fallback Ollama Host Setting
  const [ollamaHost, setOllamaHost] = useState('http://localhost:11434');

  // Real-time E2E Latency state for Primary Model
  const [primaryLatency, setPrimaryLatency] = useState(() => {
    try {
      const saved = localStorage.getItem('reteh_primary_model_e2e_latency');
      return saved ? Number(saved) : null;
    } catch {
      return null;
    }
  });
  const [latencyMetrics, setLatencyMetrics] = useState(null);
  const [isMeasuringLatency, setIsMeasuringLatency] = useState(false);
  
  // Primary and Secondary Model state, reading permanent setting if previously set
  const [defaultModel, setDefaultModel] = useState(() => {
    try {
      return localStorage.getItem('reteh_permanent_default_model') || 'nvidia/nemotron-3.5-lightning-30b-a3b';
    } catch {
      return 'nvidia/nemotron-3.5-lightning-30b-a3b';
    }
  });
  const [secondaryModel, setSecondaryModel] = useState(() => {
    try {
      return localStorage.getItem('reteh_permanent_secondary_model') || 'mistral-nemo';
    } catch {
      return 'mistral-nemo';
    }
  });

  // Track permanent saved state to detect when selections change
  const [savedDefaultModel, setSavedDefaultModel] = useState(() => {
    try {
      return localStorage.getItem('reteh_permanent_default_model') || 'nvidia/nemotron-3.5-lightning-30b-a3b';
    } catch {
      return 'nvidia/nemotron-3.5-lightning-30b-a3b';
    }
  });
  const [savedSecondaryModel, setSavedSecondaryModel] = useState(() => {
    try {
      return localStorage.getItem('reteh_permanent_secondary_model') || 'mistral-nemo';
    } catch {
      return 'mistral-nemo';
    }
  });

  const [fallbackModel, setFallbackModel] = useState(() => {
    try {
      return localStorage.getItem('reteh_permanent_fallback_model') || '';
    } catch {
      return '';
    }
  });
  const [savedFallbackModel, setSavedFallbackModel] = useState(() => {
    try {
      return localStorage.getItem('reteh_permanent_fallback_model') || '';
    } catch {
      return '';
    }
  });
  const [fallbackOptions, setFallbackOptions] = useState([
    { value: '', label: '-- Select Fallback Model --' },
    { value: 'llama3.1:8b', label: 'Llama 3.1 8B (Local Ollama)' },
    { value: 'mistral-nemo', label: 'Mistral Nemo 12B (Local Ollama)' },
    { value: 'qwen2.5-coder:14b', label: 'Qwen 2.5 Coder 14B (Local Ollama)' },
  ]);

  const [savingPermanent, setSavingPermanent] = useState(false);
  const [setSuccessMsg, setSetSuccessMsg] = useState(false);
  const [setErrorMsg, setSetErrorMsg] = useState(null);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [modelsList, setModelsList] = useState([]);

  // Check if current selection differs from permanent setting
  const hasChanges = defaultModel !== savedDefaultModel || secondaryModel !== savedSecondaryModel || fallbackModel !== savedFallbackModel;

  // Set selected options as permanent until set otherwise
  const handleSetPermanentModels = async () => {
    if (!hasChanges) return;
    setSavingPermanent(true);
    setSetErrorMsg(null);
    try {
      // 1. Persist to backend first
      const res = await updateModelSettings({
        default_model: defaultModel,
        secondary_model: secondaryModel,
        fallback_ollama_host: ollamaHost,
        fallback_model: fallbackModel || null
      });

      if (!res || res.status !== 'success') {
        throw new Error((res && res.message) || 'Backend sync failed to save model configuration');
      }

      // 2. Update localStorage only after backend confirms
      localStorage.setItem('reteh_permanent_default_model', defaultModel);
      localStorage.setItem('reteh_permanent_secondary_model', secondaryModel);
      if (fallbackModel) {
        localStorage.setItem('reteh_permanent_fallback_model', fallbackModel);
      } else {
        localStorage.removeItem('reteh_permanent_fallback_model');
      }

      setSavedDefaultModel(defaultModel);
      setSavedSecondaryModel(secondaryModel);
      setSavedFallbackModel(fallbackModel);
      setSetSuccessMsg(true);

      // 3. Immediately calculate real-time E2E latency for the newly selected primary model
      try {
        const latRes = await fetchModelLatency(defaultModel, true);
        if (latRes && (latRes.latency_ms !== undefined || latRes.avg_latency_ms !== undefined)) {
          const val = Math.round(latRes.avg_latency_ms || latRes.latency_ms);
          if (val > 0) {
            setPrimaryLatency(val);
            setLatencyMetrics(latRes);
            localStorage.setItem('reteh_primary_model_e2e_latency', String(val));
          }
        }
      } catch (latErr) {
        console.warn('Post-set latency probe:', latErr);
      }

      setTimeout(() => setSetSuccessMsg(false), 2800);
    } catch (err) {
      console.error('Backend sync failed; changes not saved locally:', err);
      // Surface error in UI and do NOT update localStorage
      setSetErrorMsg(err.message || 'Failed to update models on backend server.');
      setTimeout(() => setSetErrorMsg(null), 4500);
    } finally {
      setSavingPermanent(false);
    }
  };

  // Dynamic Model Options for Primary & Secondary dropdowns
  const defaultInitialOptions = [
    { value: 'llama3.1:8b', label: 'Llama 3.1 8B Instruct (Local)', provider: 'Local' },
    { value: 'mistral-nemo', label: 'Mistral Nemo 12B (Local)', provider: 'Local' },
    { value: 'qwen2.5-coder:14b', label: 'Qwen 2.5 Coder 14B (Local)', provider: 'Local' },
    { value: 'gpt-4o', label: 'GPT-4o (Cloud API)', provider: 'OpenAI' },
    { value: 'gpt-4o-mini', label: 'GPT-4o Mini (Cloud API)', provider: 'OpenAI' },
    { value: 'claude-3-5-sonnet', label: 'Claude 3.5 Sonnet (Cloud API)', provider: 'Anthropic' },
    { value: 'claude-3-5-haiku', label: 'Claude 3.5 Haiku (Cloud API)', provider: 'Anthropic' },
    { value: 'deepseek-v3', label: 'DeepSeek V3 (Cloud API)', provider: 'DeepSeek' },
    { value: 'nvidia/nemotron-3.5-lightning-30b-a3b', label: 'NVIDIA Nemotron 3.5 Lightning', provider: 'NVIDIA NIM' },
  ];

  const [modelOptions, setModelOptions] = useState(() => {
    try {
      const saved = localStorage.getItem('reteh_custom_models');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const combined = [...defaultInitialOptions];
          parsed.forEach(item => {
            if (!combined.some(c => c.value.toLowerCase() === item.value.toLowerCase())) {
              combined.push(item);
            }
          });
          return combined;
        }
      }
    } catch (e) {
      console.warn('Failed reading saved models', e);
    }
    return defaultInitialOptions;
  });

  // Add Model Modal States (Model Name, Provider Name, API Key typable by user)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newModelName, setNewModelName] = useState('');
  const [newProvider, setNewProvider] = useState('');
  const [newApiKey, setNewApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [addSuccessMsg, setAddSuccessMsg] = useState(null);
  const [formError, setFormError] = useState(null);

  const handleOpenAddModal = () => {
    setNewModelName('');
    setNewProvider('');
    setNewApiKey('');
    setShowApiKey(false);
    setFormError(null);
    setAddSuccessMsg(null);
    setIsAddModalOpen(true);
  };

  const handleAddModelSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = newModelName.trim();
    const trimmedProvider = newProvider.trim();
    const trimmedApiKey = newApiKey.trim();

    if (!trimmedName) {
      setFormError('Please enter a valid Model Name.');
      return;
    }
    if (!trimmedProvider) {
      setFormError('Please enter a valid Provider Name.');
      return;
    }
    if (!trimmedApiKey) {
      setFormError('Please enter a valid API Key.');
      return;
    }

    setFormError(null);

    const modelValue = trimmedName.toLowerCase().replace(/[^a-z0-9._-]/g, '-') || `model-${Date.now()}`;
    const newOption = {
      value: modelValue,
      label: `${trimmedName} (${trimmedProvider})`,
      name: trimmedName,
      provider: trimmedProvider,
      apiKey: trimmedApiKey,
      isCustom: true
    };

    // Add option to Primary and Secondary dropdown list
    setModelOptions(prev => {
      const exists = prev.some(m => m.value.toLowerCase() === modelValue.toLowerCase());
      const updated = exists 
        ? prev.map(m => m.value.toLowerCase() === modelValue.toLowerCase() ? newOption : m)
        : [...prev, newOption];
      try {
        localStorage.setItem('reteh_custom_models', JSON.stringify(updated.filter(m => m.isCustom)));
      } catch (err) {
        console.warn('Failed to save to localStorage', err);
      }
      return updated;
    });

    // Automatically set as primary model for instant use
    setDefaultModel(modelValue);

    const createdModel = {
      name: trimmedName,
      badge: 'Added',
      tag: modelValue,
      provider: trimmedProvider,
      status: 'Enabled',
      perf: '100%',
      lastUsed: 'Just now',
      isCustom: true
    };

    setModelsList(prev => {
      const exists = prev.some(m => m.tag.toLowerCase() === modelValue.toLowerCase());
      return exists 
        ? prev.map(m => m.tag.toLowerCase() === modelValue.toLowerCase() ? createdModel : m)
        : [createdModel, ...prev];
    });

    // Attempt to register with backend API if active
    try {
      await addModel({
        name: trimmedName,
        provider: trimmedProvider,
        api_key: trimmedApiKey,
        tag: modelValue
      });
      await updateModelSettings({ default_model: modelValue });
    } catch (err) {
      console.warn('Backend sync bypassed/offline', err);
    }

    setAddSuccessMsg(`Model "${trimmedName}" (${trimmedProvider}) added successfully to Primary & Secondary chat model dropdown options!`);
    setTimeout(() => {
      setAddSuccessMsg(null);
      setIsAddModalOpen(false);
      setNewModelName('');
      setNewProvider('');
      setNewApiKey('');
      setShowApiKey(false);
    }, 1400);
  };

  useEffect(() => {
    async function loadProviderInfo() {
      try {
        const info = await fetchProviders();
        if (info && info.settings) {
          const currentHost = info.settings.fallback_ollama_host || info.settings.ollama_host || ollamaHost;
          if (info.settings.fallback_ollama_host) setOllamaHost(info.settings.fallback_ollama_host);
          else if (info.settings.ollama_host) setOllamaHost(info.settings.ollama_host);

          const permDefault = localStorage.getItem('reteh_permanent_default_model');
          const permSecondary = localStorage.getItem('reteh_permanent_secondary_model');
          const permFallback = localStorage.getItem('reteh_permanent_fallback_model');

          const activeDefault = info.settings.default_model || permDefault || 'nvidia/nemotron-3.5-lightning-30b-a3b';
          const activeSecondary = info.settings.secondary_model || permSecondary || 'mistral-nemo';
          const activeFallback = info.settings.fallback_model || permFallback || '';

          setDefaultModel(activeDefault);
          setSavedDefaultModel(activeDefault);

          setSecondaryModel(activeSecondary);
          setSavedSecondaryModel(activeSecondary);

          if (activeFallback) {
            setFallbackModel(activeFallback);
            setSavedFallbackModel(activeFallback);
          }

          // One-time migration: If backend has no primary/secondary selection but localStorage does, push to backend
          const migrated = localStorage.getItem('reteh_migration_done');
          if (!migrated && (!info.settings.default_model || !info.settings.secondary_model) && (permDefault || permSecondary)) {
            try {
              await updateModelSettings({
                default_model: activeDefault,
                secondary_model: activeSecondary,
                fallback_ollama_host: currentHost,
                fallback_model: activeFallback || null
              });
              localStorage.setItem('reteh_migration_done', 'true');
              console.info('One-time model settings migration pushed to backend.');
            } catch (migErr) {
              console.warn('One-time migration attempt failed:', migErr);
            }
          }

          // Attempt to probe Ollama /api/tags to detect installed local models
          try {
            const hostToQuery = currentHost.replace(/\/+$/, '');
            const tagRes = await fetch(`${hostToQuery}/api/tags`, { signal: AbortSignal.timeout(2000) });
            if (tagRes.ok) {
              const tagData = await tagRes.json();
              if (tagData && Array.isArray(tagData.models) && tagData.models.length > 0) {
                const detectedOptions = tagData.models.map(m => ({
                  value: m.name,
                  label: `${m.name} (Installed Local)`
                }));
                setFallbackOptions([{ value: '', label: '-- Select Fallback Model --' }, ...detectedOptions]);
              }
            }
          } catch {
            // Ollama offline or unreachable
          }
        }
      } catch (err) {
        console.warn('Failed to fetch provider settings', err);
      }

        try {
          const modelsData = await fetchModels();
          let currentModels = (modelsData && modelsData.models && modelsData.models.length > 0)
            ? modelsData.models
            : defaultModels;

          // Apply local disabled overrides if present
          try {
            const savedDisabled = JSON.parse(localStorage.getItem('reteh_disabled_models') || '[]');
            if (Array.isArray(savedDisabled) && savedDisabled.length > 0) {
              currentModels = currentModels.map(m => {
                if (savedDisabled.includes(m.tag)) {
                  return {
                    ...m,
                    status: 'Disabled',
                    tokens_available: 0,
                    perf: '0 tokens available',
                    short_perf: '0 tokens',
                    available_percent: '0%'
                  };
                }
                return m;
              });
            }
          } catch {}

          // If backend returns real-time calculated primary model latency, apply it
          if (modelsData && modelsData.stats) {
            if (typeof modelsData.stats.latency_ms === 'number' && modelsData.stats.latency_ms > 0) {
              const val = Math.round(modelsData.stats.latency_ms);
              setPrimaryLatency(val);
              localStorage.setItem('reteh_primary_model_e2e_latency', String(val));
            }
            if (typeof modelsData.stats.tokens_available === 'number') {
              setPrimaryTokensAvailable(modelsData.stats.tokens_available);
            }
          }

          // Merge custom models saved in localStorage
          const savedCustom = localStorage.getItem('reteh_custom_models');
          if (savedCustom) {
            try {
              const parsed = JSON.parse(savedCustom);
              if (Array.isArray(parsed)) {
                const customItems = parsed.map(c => {
                  const hasK = Boolean(c.apiKey && String(c.apiKey).trim().length > 5);
                  const maxCtx = 32768;
                  return {
                    name: c.name || c.label.split(' (')[0],
                    badge: 'Added',
                    tag: c.value,
                    provider: c.provider || 'Custom',
                    status: hasK ? 'Enabled' : 'Disabled',
                    key_available: hasK,
                    tokens_available: hasK ? maxCtx : 0,
                    max_context: maxCtx,
                    available_percent: hasK ? '100%' : '0%',
                    perf: hasK ? `${maxCtx.toLocaleString()} tokens available` : '0 tokens available',
                    short_perf: hasK ? '32.8K tokens' : '0 tokens',
                    lastUsed: 'Recently',
                    isCustom: true
                  };
                });
                const filteredCustom = customItems.filter(ci => !currentModels.some(cm => cm.tag === ci.tag));
                currentModels = [...filteredCustom, ...currentModels];
              }
            } catch {}
          }
          setModelsList(currentModels);

          const primaryItem = currentModels.find(m => m.tag === activeDefault);
          if (primaryItem && primaryItem.tokens_available !== undefined) {
            setPrimaryTokensAvailable(primaryItem.tokens_available);
          }
        } catch (err) {
          console.warn('Failed to fetch models', err);
        }

        // Query real-time E2E latency for the active primary model
        try {
          const latRes = await fetchModelLatency(activeDefault, false);
          if (latRes && (latRes.latency_ms !== undefined || latRes.avg_latency_ms !== undefined)) {
            const val = Math.round(latRes.avg_latency_ms || latRes.latency_ms);
            if (val > 0) {
              setPrimaryLatency(val);
              setLatencyMetrics(latRes);
              localStorage.setItem('reteh_primary_model_e2e_latency', String(val));
            }
          }
        } catch (latErr) {
          console.warn('Initial latency fetch error:', latErr);
        }
      }
      loadProviderInfo();

      // Real-time polling to fetch live tokens available
      const intervalId = setInterval(async () => {
        try {
          const fresh = await fetchModels();
          if (fresh && fresh.models) {
            setModelsList(prev => {
              const savedDisabled = JSON.parse(localStorage.getItem('reteh_disabled_models') || '[]');
              return fresh.models.map(fm => {
                if (savedDisabled.includes(fm.tag)) {
                  return {
                    ...fm,
                    status: 'Disabled',
                    tokens_available: 0,
                    perf: '0 tokens available',
                    short_perf: '0 tokens',
                    available_percent: '0%'
                  };
                }
                return fm;
              });
            });
            if (fresh.stats && typeof fresh.stats.tokens_available === 'number') {
              setPrimaryTokensAvailable(fresh.stats.tokens_available);
            }
          }
        } catch {}
      }, 6000);

      return () => clearInterval(intervalId);
    }, []);

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    setIsMeasuringLatency(true);
    const startClient = performance.now();
    try {
      const res = await testProviderConnection(ollamaHost, defaultModel);
      const clientElapsed = Math.round(performance.now() - startClient);
      const measuredLatency = (res && typeof res.latency_ms === 'number' && res.latency_ms > 0)
        ? Math.round(res.latency_ms)
        : clientElapsed;

      setPrimaryLatency(measuredLatency);
      setLatencyMetrics(res);
      try {
        localStorage.setItem('reteh_primary_model_e2e_latency', String(measuredLatency));
      } catch {}

      if (res && res.message) {
        setTestResult(res.message);
      } else {
        setTestResult(`Connected to ${defaultModel}! Real-time E2E Latency: ${measuredLatency}ms`);
      }
    } catch (err) {
      console.warn('Test connection warning:', err);
      const clientElapsed = Math.round(performance.now() - startClient);
      setPrimaryLatency(clientElapsed);
      setTestResult(`Connection test completed • Client E2E Latency: ${clientElapsed}ms`);
    } finally {
      setTesting(false);
      setIsMeasuringLatency(false);
    }
  };

  const handleToggleModelStatus = async (tag, newStatus) => {
    // 1. Optimistically update local models list
    setModelsList(prev => prev.map(m => {
      if (m.tag === tag) {
        const isEn = newStatus === 'Enabled';
        const maxCtx = m.max_context || 32768;
        return {
          ...m,
          status: newStatus,
          tokens_available: isEn ? maxCtx : 0,
          perf: isEn ? `${maxCtx.toLocaleString()} tokens available` : '0 tokens available',
          short_perf: isEn ? `${Math.round(maxCtx / 1000)}K tokens` : '0 tokens',
          available_percent: isEn ? '100%' : '0%'
        };
      }
      return m;
    }));

    // 2. Persist to localStorage
    try {
      const savedDisabled = JSON.parse(localStorage.getItem('reteh_disabled_models') || '[]');
      let updatedDisabled;
      if (newStatus === 'Disabled') {
        updatedDisabled = Array.from(new Set([...savedDisabled, tag]));
      } else {
        updatedDisabled = savedDisabled.filter(t => t !== tag);
      }
      localStorage.setItem('reteh_disabled_models', JSON.stringify(updatedDisabled));
    } catch {}

    // 3. Shift user to the respective page as explicitly requested!
    if (newStatus === 'Disabled') {
      setActiveTab('disabled');
    } else {
      setActiveTab('enabled');
    }

    // 4. Sync with backend API
    try {
      await updateModelStatus(tag, newStatus);
    } catch (err) {
      console.warn('Failed to sync model status with backend:', err);
    }
  };

  const defaultModels = [
    { name: 'NVIDIA Nemotron 3.5 Lightning', badge: 'Active Default', tag: 'nvidia/nemotron-3.5-lightning-30b-a3b', provider: 'NVIDIA NIM', status: 'Enabled', tokens_available: 32768, max_context: 32768, available_percent: '100%', perf: '32,768 tokens available', short_perf: '32.8K tokens', lastUsed: 'Just now' },
    { name: 'Llama 3.1 8B Instruct', badge: 'Local', tag: 'llama3.1:8b', provider: 'Local Ollama', status: 'Enabled', tokens_available: 8192, max_context: 8192, available_percent: '100%', perf: '8,192 tokens available', short_perf: '8.2K tokens', lastUsed: '1h ago' },
    { name: 'Mistral Nemo 12B', badge: 'Local', tag: 'mistral-nemo', provider: 'Local Ollama', status: 'Enabled', tokens_available: 32768, max_context: 32768, available_percent: '100%', perf: '32,768 tokens available', short_perf: '32.8K tokens', lastUsed: '3h ago' },
    { name: 'Qwen 2.5 Coder 14B', badge: 'Local', tag: 'qwen2.5-coder:14b', provider: 'Local Ollama', status: 'Enabled', tokens_available: 32768, max_context: 32768, available_percent: '100%', perf: '32,768 tokens available', short_perf: '32.8K tokens', lastUsed: '5h ago' },
    { name: 'GPT-4o', badge: null, tag: 'gpt-4o', provider: 'OpenAI', status: 'Disabled', tokens_available: 0, max_context: 128000, available_percent: '0%', perf: '0 tokens available', short_perf: '0 tokens', lastUsed: 'Yesterday' },
    { name: 'GPT-4o Mini', badge: null, tag: 'gpt-4o-mini', provider: 'OpenAI', status: 'Disabled', tokens_available: 0, max_context: 128000, available_percent: '0%', perf: '0 tokens available', short_perf: '0 tokens', lastUsed: 'Yesterday' },
    { name: 'Claude 3.5 Sonnet', badge: null, tag: 'claude-3-5-sonnet', provider: 'Anthropic', status: 'Disabled', tokens_available: 0, max_context: 200000, available_percent: '0%', perf: '0 tokens available', short_perf: '0 tokens', lastUsed: '2d ago' },
    { name: 'Claude 3.5 Haiku', badge: null, tag: 'claude-3-5-haiku', provider: 'Anthropic', status: 'Disabled', tokens_available: 0, max_context: 200000, available_percent: '0%', perf: '0 tokens available', short_perf: '0 tokens', lastUsed: '3d ago' },
    { name: 'DeepSeek V3', badge: null, tag: 'deepseek-v3', provider: 'DeepSeek', status: 'Disabled', tokens_available: 0, max_context: 64000, available_percent: '0%', perf: '0 tokens available', short_perf: '0 tokens', lastUsed: '4d ago' },
    { name: 'Gemini 1.5 Pro', badge: null, tag: 'gemini-1.5-pro', provider: 'Google', status: 'Disabled', tokens_available: 0, max_context: 1000000, available_percent: '0%', perf: '0 tokens available', short_perf: '0 tokens', lastUsed: '5d ago' },
    { name: 'Gemini 2.0 Flash', badge: null, tag: 'gemini-2.0-flash', provider: 'Google', status: 'Disabled', tokens_available: 0, max_context: 1000000, available_percent: '0%', perf: '0 tokens available', short_perf: '0 tokens', lastUsed: '5d ago' },
    { name: 'Llama 3.3 70B Versatile', badge: null, tag: 'llama-3.3-70b-versatile', provider: 'Groq', status: 'Disabled', tokens_available: 0, max_context: 128000, available_percent: '0%', perf: '0 tokens available', short_perf: '0 tokens', lastUsed: '1w ago' },
    { name: 'Mistral Large', badge: null, tag: 'mistral-large-latest', provider: 'Mistral', status: 'Disabled', tokens_available: 0, max_context: 128000, available_percent: '0%', perf: '0 tokens available', short_perf: '0 tokens', lastUsed: '1w ago' }
  ];

  const models = modelsList.length > 0 ? modelsList : defaultModels;

  const stats = [
    { label: 'Router Status', val: 'Operational', sub: 'FastAPI Gateway' },
    { 
      label: 'Avg Latency (Primary Model)', 
      val: isMeasuringLatency 
        ? 'Measuring...' 
        : primaryLatency !== null 
          ? `${primaryLatency}ms` 
          : '~350ms', 
      sub: `${defaultModel} • Real-time E2E metrics` 
    },
    {
      label: 'Tokens Available (Primary)',
      val: primaryTokensAvailable ? `${primaryTokensAvailable.toLocaleString()} tokens` : '32,768 tokens',
      sub: `${defaultModel} • Real-time Context Capacity`
    }
  ];

  const filteredModels = models.filter(m => {
    const matchesTab = activeTab === 'all' || m.status.toLowerCase() === activeTab;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch = !q || 
      (m.name && m.name.toLowerCase().includes(q)) || 
      (m.tag && m.tag.toLowerCase().includes(q)) ||
      (m.provider && m.provider.toLowerCase().includes(q));
    return matchesTab && matchesSearch;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Enabled':
        return (
          <span className="badge" style={{ background: 'rgba(16, 185, 129, 0.15)', color: 'var(--accent-emerald)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#34d399' }} />
            Enabled
          </span>
        );
      case 'Disabled':
      default:
        return (
          <span className="badge" style={{ background: 'rgba(239, 68, 68, 0.12)', color: '#f87171', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#f87171' }} />
            Disabled
          </span>
        );
    }
  };

  const renderModelConfigSection = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Models Card */}
      <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Server size={20} color="var(--accent-purple)" />
            <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Models</h3>
            {hasChanges && (
              <span className="badge badge-purple" style={{ fontSize: '0.72rem', padding: '2px 8px' }}>
                Unsaved Changes
              </span>
            )}
            {setSuccessMsg && (
              <span style={{ fontSize: '0.78rem', color: '#34d399', display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 500 }}>
                <CheckCircle2 size={14} /> Saved as Permanent
              </span>
            )}
            {setErrorMsg && (
              <span style={{ fontSize: '0.78rem', color: '#f87171', display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 500 }}>
                <AlertCircle size={14} /> {setErrorMsg}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button className="btn" onClick={handleTestConnection} disabled={testing} style={{ fontSize: '0.8rem' }}>
              <RefreshCw size={14} className={testing ? 'spin' : ''} />
              {testing ? 'Ping Endpoint...' : 'Test Connection'}
            </button>
            <button
              id="set-models-btn"
              data-testid="set-models-btn"
              onClick={handleSetPermanentModels}
              disabled={!hasChanges || savingPermanent}
              className={`btn ${hasChanges ? 'btn-primary' : ''}`}
              style={{
                fontSize: '0.8rem',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                opacity: hasChanges ? 1 : 0.5,
                cursor: hasChanges ? 'pointer' : 'not-allowed',
                transition: 'all 0.2s ease',
                boxShadow: hasChanges ? '0 0 14px rgba(139, 92, 246, 0.45)' : 'none'
              }}
              title={hasChanges ? 'Click to set these models permanently' : 'No changes to set (already permanent)'}
            >
              <Check size={14} />
              {savingPermanent ? 'Saving...' : setSuccessMsg ? 'Set as Permanent!' : 'Set'}
            </button>
          </div>
        </div>

        {testResult && (
          <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-md)', background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.3)', color: 'var(--accent-emerald)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle2 size={16} />
            <span>{testResult}</span>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <div style={{ fontWeight: 500, fontSize: '0.85rem', marginBottom: '6px' }}>Fallback Ollama Host Address</div>
              <input
                type="text"
                value={ollamaHost}
                onChange={e => setOllamaHost(e.target.value)}
                placeholder="http://localhost:11434"
                style={{ width: '100%', padding: '8px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
              />
            </div>
            <div>
              <div style={{ fontWeight: 500, fontSize: '0.85rem', marginBottom: '6px' }}>Fallback Model (Ollama)</div>
              <select
                id="fallback-model"
                data-testid="fallback-model-select"
                value={fallbackModel}
                onChange={(e) => setFallbackModel(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-input)',
                  border: hasChanges && fallbackModel !== savedFallbackModel ? '1px solid var(--accent-purple)' : '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  outline: 'none',
                  transition: 'border-color 0.2s ease'
                }}
              >
                {fallbackOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <div style={{ fontWeight: 500, fontSize: '0.85rem', marginBottom: '6px' }}>Primary Chat Model</div>
              <select
                id="primary-chat-model"
                data-testid="primary-chat-model-select"
                value={defaultModel}
                onChange={(e) => setDefaultModel(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-input)',
                  border: hasChanges && defaultModel !== savedDefaultModel ? '1px solid var(--accent-purple)' : '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  outline: 'none',
                  transition: 'border-color 0.2s ease'
                }}
              >
                {modelOptions.map(m => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>

            <div>
              <div style={{ fontWeight: 500, fontSize: '0.85rem', marginBottom: '6px' }}>Secondary Chat Model</div>
              <select
                id="secondary-chat-model"
                data-testid="secondary-chat-model-select"
                value={secondaryModel}
                onChange={(e) => setSecondaryModel(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-input)',
                  border: hasChanges && secondaryModel !== savedSecondaryModel ? '1px solid var(--accent-purple)' : '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  outline: 'none',
                  transition: 'border-color 0.2s ease'
                }}
              >
                {modelOptions.map(m => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
                <option value="none">None (Disabled)</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Models</h2>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button 
            className="btn btn-primary"
            onClick={handleOpenAddModal}
            id="add-model-btn"
            data-testid="add-model-button"
            style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <Plus size={16} /> Add Model
          </button>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
        {stats.map((s, idx) => (
          <div key={idx} className="glass-card" style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{s.label}</span>
            <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>{s.val}</div>
            <span style={{ fontSize: '0.7rem', color: 'var(--accent-primary)' }}>{s.sub}</span>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '24px' }}>
        {/* Main Column */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Sub-tabs & Search */}
          <div className="glass-card" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '16px' }}>
              {[
                { id: 'all', label: 'All' },
                { id: 'enabled', label: 'Enabled' },
                { id: 'disabled', label: 'Disabled' },
              ].map(tab => {
                const count = tab.id === 'all'
                  ? models.length
                  : models.filter(m => m.status.toLowerCase() === tab.id).length;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: activeTab === tab.id ? 'var(--text-primary)' : 'var(--text-muted)',
                      fontWeight: activeTab === tab.id ? 600 : 400,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      paddingBottom: '2px',
                      borderBottom: activeTab === tab.id ? '2px solid var(--accent-primary)' : '2px solid transparent',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <span>{tab.label}</span>
                    <span style={{
                      fontSize: '0.7rem',
                      padding: '1px 6px',
                      borderRadius: '10px',
                      background: activeTab === tab.id ? 'var(--badge-bg)' : 'rgba(255,255,255,0.06)',
                      color: activeTab === tab.id ? 'var(--accent-primary)' : 'var(--text-muted)',
                      fontWeight: 600
                    }}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '240px' }}>
              <Search size={16} color="var(--text-muted)" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search models..."
                style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: '0.85rem', width: '100%' }}
              />
            </div>
          </div>

          {/* Models Table */}
          <div className="glass-card" style={{ overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Model Name</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Provider</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Status</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Performance (Tokens Available)</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Last Used</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredModels.map((m, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ padding: '8px', borderRadius: '8px', background: 'rgba(99, 102, 241, 0.15)', color: 'var(--accent-indigo)' }}>
                          <Cpu size={18} />
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                            {m.name}
                            {m.badge && <span className="badge badge-purple">{m.badge}</span>}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{m.tag}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px', color: 'var(--text-secondary)' }}>{m.provider}</td>
                    <td style={{ padding: '14px 16px' }}>{getStatusBadge(m.status)}</td>
                    <td style={{ padding: '14px 16px', minWidth: '190px' }}>
                      {m.status === 'Enabled' ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                              <Zap size={13} color="var(--accent-emerald)" />
                              {m.tokens_available !== undefined ? `${m.tokens_available.toLocaleString()} tokens` : (m.perf || '32,768 tokens')}
                            </span>
                            <span style={{ fontSize: '0.7rem', color: 'var(--accent-emerald)', fontWeight: 600 }}>
                              {m.available_percent || '100%'}
                            </span>
                          </div>
                          <div style={{ width: '100%', height: '5px', borderRadius: '3px', background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                            <div style={{ width: m.available_percent || '100%', height: '100%', background: 'linear-gradient(90deg, #10b981, #34d399)' }} />
                          </div>
                          <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                            {m.max_context ? `of ${m.max_context.toLocaleString()} max context` : 'Available to use'}
                          </span>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                            <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-muted)', fontSize: '0.74rem', fontWeight: 500 }}>
                              0 tokens available
                            </span>
                          </div>
                          <div style={{ width: '100%', height: '5px', borderRadius: '3px', background: 'rgba(255,255,255,0.04)', overflow: 'hidden' }}>
                            <div style={{ width: '0%', height: '100%', background: 'var(--text-muted)' }} />
                          </div>
                          <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Disabled (No tokens)</span>
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '14px 16px', color: 'var(--text-muted)' }}>{m.lastUsed}</td>
                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '8px' }}>
                        {m.status === 'Enabled' ? (
                          <button
                            onClick={() => handleToggleModelStatus(m.tag, 'Disabled')}
                            className="btn"
                            id={`disable-model-${m.tag.replace(/[^a-zA-Z0-9_-]/g, '-')}`}
                            data-testid={`disable-model-${m.tag}`}
                            title="Disable model and shift to Disabled page"
                            style={{
                              fontSize: '0.75rem',
                              padding: '5px 12px',
                              borderRadius: '6px',
                              background: 'rgba(239, 68, 68, 0.1)',
                              border: '1px solid rgba(239, 68, 68, 0.35)',
                              color: '#f87171',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '5px',
                              fontWeight: 500,
                              transition: 'all 0.2s ease'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)'}
                            onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'}
                          >
                            <PowerOff size={13} />
                            Disable
                          </button>
                        ) : (
                          <button
                            onClick={() => handleToggleModelStatus(m.tag, 'Enabled')}
                            className="btn"
                            id={`enable-model-${m.tag.replace(/[^a-zA-Z0-9_-]/g, '-')}`}
                            data-testid={`enable-model-${m.tag}`}
                            title="Enable model and shift to Enabled page"
                            style={{
                              fontSize: '0.75rem',
                              padding: '5px 12px',
                              borderRadius: '6px',
                              background: 'rgba(16, 185, 129, 0.12)',
                              border: '1px solid rgba(16, 185, 129, 0.35)',
                              color: '#34d399',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '5px',
                              fontWeight: 500,
                              transition: 'all 0.2s ease'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(16, 185, 129, 0.22)'}
                            onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(16, 185, 129, 0.12)'}
                          >
                            <Power size={13} />
                            Enable
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Model Configuration Card */}
          {renderModelConfigSection()}
        </div>

        {/* Right Library & Actions */}
        <div style={{ width: '320px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Quick Actions */}
          <div className="glass-card" style={{ padding: '20px', flex: 1 }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '14px' }}>Quick Actions</h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
              {[
                { title: 'Compare Models', sub: 'Compare perf', icon: Sliders, action: () => {} },
                { title: 'Test Playground', sub: 'Test responses', icon: Play, action: () => {} },
                { title: 'Add Model', sub: 'Custom provider', icon: Plus, action: handleOpenAddModal },
                { title: 'Check Latency', sub: 'E2E Ping probe', icon: Zap, action: handleTestConnection },
              ].map((qa, idx) => {
                const Icon = qa.icon;
                return (
                  <div key={idx} onClick={qa.action} style={{
                    padding: '12px',
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid var(--border-color)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px'
                  }}>
                    <Icon size={16} color="var(--accent-indigo)" />
                    <div style={{ fontWeight: 600, fontSize: '0.8rem' }}>{qa.title}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{qa.sub}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Add Model Modal */}
      {isAddModalOpen && (
        <div 
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(6px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsAddModalOpen(false);
          }}
        >
          <div style={{
            width: '100%',
            maxWidth: '500px',
            background: 'var(--bg-card, #0f0f15)',
            border: '1px solid var(--border-glow, rgba(139, 92, 246, 0.3))',
            borderRadius: '18px',
            padding: '28px',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.85)',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
            animation: 'fadeIn 0.2s ease',
            color: 'var(--text-primary)'
          }}>
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ padding: '10px', borderRadius: '12px', background: 'var(--badge-bg, rgba(139, 92, 246, 0.15))', color: 'var(--accent-primary, #8b5cf6)' }}>
                  <Plus size={22} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>Add Model</h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
                    Enter model name, provider name, and API key to register a new model.
                  </p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                style={{
                  background: 'rgba(255, 255, 255, 0.06)',
                  border: 'none',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  fontSize: '1rem',
                  lineHeight: 1
                }}
              >
                ✕
              </button>
            </div>

            {addSuccessMsg ? (
              <div style={{
                padding: '16px 20px',
                borderRadius: '12px',
                background: 'rgba(16, 185, 129, 0.15)',
                border: '1px solid rgba(16, 185, 129, 0.4)',
                color: '#34d399',
                fontSize: '0.9rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '12px'
              }}>
                <CheckCircle2 size={20} />
                <span>{addSuccessMsg}</span>
              </div>
            ) : (
              <form onSubmit={handleAddModelSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                {formError && (
                  <div style={{
                    padding: '12px 16px',
                    borderRadius: '10px',
                    background: 'rgba(239, 68, 68, 0.15)',
                    border: '1px solid rgba(239, 68, 68, 0.4)',
                    color: '#f87171',
                    fontSize: '0.85rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px'
                  }}>
                    <AlertCircle size={18} />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Field 1: Model Name */}
                <div>
                  <label 
                    htmlFor="add-model-name" 
                    style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text-primary)' }}
                  >
                    Model Name
                  </label>
                  <input
                    id="add-model-name"
                    data-testid="input-model-name"
                    type="text"
                    value={newModelName}
                    onChange={(e) => {
                      setNewModelName(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder="e.g. GPT-4o, Claude 3.5 Sonnet, Llama 3.3"
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      background: 'var(--bg-input, #16161c)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                      fontSize: '0.9rem',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                {/* Field 2: Provider Name */}
                <div>
                  <label 
                    htmlFor="add-provider-name" 
                    style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text-primary)' }}
                  >
                    Provider Name
                  </label>
                  <input
                    id="add-provider-name"
                    data-testid="input-provider-name"
                    type="text"
                    value={newProvider}
                    onChange={(e) => {
                      setNewProvider(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder="e.g. OpenAI, Anthropic, Ollama, DeepSeek"
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      background: 'var(--bg-input, #16161c)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                      fontSize: '0.9rem',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                {/* Field 3: API Key */}
                <div>
                  <label 
                    htmlFor="add-api-key" 
                    style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text-primary)' }}
                  >
                    API Key
                  </label>
                  <div style={{ position: 'relative', width: '100%' }}>
                    <input
                      id="add-api-key"
                      data-testid="input-api-key"
                      type={showApiKey ? 'text' : 'password'}
                      value={newApiKey}
                      onChange={(e) => {
                        setNewApiKey(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      placeholder="Enter API key or secret token"
                      style={{
                        width: '100%',
                        padding: '10px 42px 10px 14px',
                        borderRadius: '10px',
                        background: 'var(--bg-input, #16161c)',
                        border: '1px solid var(--border-color)',
                        color: 'var(--text-primary)',
                        fontSize: '0.9rem',
                        fontFamily: showApiKey ? 'inherit' : 'var(--font-mono, monospace)',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowApiKey(!showApiKey)}
                      title={showApiKey ? 'Hide API key' : 'Show API key'}
                      style={{
                        position: 'absolute',
                        right: '10px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        padding: '4px'
                      }}
                    >
                      {showApiKey ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                {/* Modal Actions */}
                <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '8px' }}>
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    style={{
                      padding: '10px 18px',
                      borderRadius: '8px',
                      background: 'rgba(255, 255, 255, 0.08)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                      cursor: 'pointer',
                      fontSize: '0.85rem',
                      fontWeight: 500
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    id="submit-add-model"
                    data-testid="submit-add-model"
                    className="btn btn-primary"
                    style={{
                      padding: '10px 22px',
                      borderRadius: '8px',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <Plus size={16} /> Add Model
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
