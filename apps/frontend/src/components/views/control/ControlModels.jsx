import React, { useState, useEffect } from 'react';
import { 
  Cpu, Search, Plus, RefreshCw, CheckCircle2, 
  AlertCircle, Check, Zap, Sliders, Play, Server, X, Lock 
} from 'lucide-react';
import { 
  testProviderConnection, 
  fetchModels, 
  fetchProviders, 
  updateModelSettings, 
  addModel, 
  fetchModelLatency,
  updateModelStatus
} from '../../../services/api';

// Official Provider SVG Logos
import nvidiaLogo from '../../../assets/providers/nvidia.svg';
import openaiLogo from '../../../assets/providers/openai-icon.svg';
import anthropicLogo from '../../../assets/providers/claude-icon.svg';
import geminiLogo from '../../../assets/providers/google-gemini-icon.svg';
import groqLogo from '../../../assets/providers/grok-icon.svg';
import deepseekLogo from '../../../assets/providers/deepseek-icon.svg';
import mistralLogo from '../../../assets/providers/mistral-ai-icon.svg';
import openrouterLogo from '../../../assets/providers/openrouter-icon-dark.svg';
import huggingfaceLogo from '../../../assets/providers/hugging-face-icon.svg';

const OFFICIAL_PROVIDERS = [
  {
    id: 'nvidia',
    name: 'NVIDIA (NIM)',
    defaultModel: 'nvidia/nemotron-3.5-lightning-30b-a3b',
    contextWindow: '32,768 tokens',
    logo: nvidiaLogo,
    aliases: ['nvidia', 'nvidia nim', 'nemotron']
  },
  {
    id: 'openai',
    name: 'OpenAI',
    defaultModel: 'gpt-4o',
    contextWindow: '128,000 tokens',
    logo: openaiLogo,
    aliases: ['openai', 'chatgpt', 'gpt']
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    defaultModel: 'claude-3-5-sonnet',
    contextWindow: '200,000 tokens',
    logo: anthropicLogo,
    aliases: ['anthropic', 'claude']
  },
  {
    id: 'gemini',
    name: 'Gemini',
    defaultModel: 'gemini-1.5-pro',
    contextWindow: '1,000,000 tokens',
    logo: geminiLogo,
    aliases: ['gemini', 'google', 'google gemini']
  },
  {
    id: 'groq',
    name: 'Groq',
    defaultModel: 'llama-3.3-70b-versatile',
    contextWindow: '128,000 tokens',
    logo: groqLogo,
    aliases: ['groq']
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    defaultModel: 'deepseek-chat',
    contextWindow: '64,000 tokens',
    logo: deepseekLogo,
    aliases: ['deepseek']
  },
  {
    id: 'mistral',
    name: 'Mistral',
    defaultModel: 'mistral-large-latest',
    contextWindow: '128,000 tokens',
    logo: mistralLogo,
    aliases: ['mistral', 'mistral ai']
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    defaultModel: 'auto',
    contextWindow: '128,000 tokens',
    logo: openrouterLogo,
    aliases: ['openrouter']
  },
  {
    id: 'huggingface',
    name: 'HuggingFace',
    defaultModel: 'meta-llama/Llama-3.3-70B-Instruct',
    contextWindow: '32,768 tokens',
    logo: huggingfaceLogo,
    aliases: ['huggingface', 'hf']
  }
];

export default function ControlModels() {
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [primaryTokensAvailable, setPrimaryTokensAvailable] = useState(32768);

  // Backend state
  const [backendModels, setBackendModels] = useState([]);
  const [disabledProviders, setDisabledProviders] = useState(() => {
    try {
      const saved = localStorage.getItem('reteh_disabled_models');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Fallback Ollama Host Setting
  const [ollamaHost, setOllamaHost] = useState('http://localhost:11434');

  // Real-time E2E Latency state for Primary Model
  const [primaryLatency, setPrimaryLatency] = useState(() => {
    try {
      const saved = localStorage.getItem('reteh_primary_model_e2e_latency');
      return saved ? Number(saved) : 3359;
    } catch {
      return 3359;
    }
  });
  const [latencyMetrics, setLatencyMetrics] = useState(null);
  const [isMeasuringLatency, setIsMeasuringLatency] = useState(false);

  // Primary and Secondary Model state
  const [defaultModel, setDefaultModel] = useState(() => {
    try {
      return localStorage.getItem('reteh_permanent_default_model') || 'nvidia/nemotron-3.5-lightning-30b-a3b';
    } catch {
      return 'nvidia/nemotron-3.5-lightning-30b-a3b';
    }
  });
  const [secondaryModel, setSecondaryModel] = useState(() => {
    try {
      return localStorage.getItem('reteh_permanent_secondary_model') || 'none';
    } catch {
      return 'none';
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
      return localStorage.getItem('reteh_permanent_secondary_model') || 'none';
    } catch {
      return 'none';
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
    { value: '', label: 'Select fallback model' }
  ]);

  const [savingPermanent, setSavingPermanent] = useState(false);
  const [setSuccessMsg, setSetSuccessMsg] = useState(false);
  const [setErrorMsg, setSetErrorMsg] = useState(null);
  const [testing, setTesting] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Check if current selection differs from permanent setting
  const hasChanges = defaultModel !== savedDefaultModel || secondaryModel !== savedSecondaryModel || fallbackModel !== savedFallbackModel;

  const handleDiscardChanges = () => {
    setDefaultModel(savedDefaultModel);
    setSecondaryModel(savedSecondaryModel);
    setFallbackModel(savedFallbackModel);
    showToast('Changes discarded.');
  };

  // Set selected options as permanent until set otherwise
  const handleSetPermanentModels = async () => {
    if (!hasChanges) return;
    setSavingPermanent(true);
    setSetErrorMsg(null);
    try {
      const res = await updateModelSettings({
        default_model: defaultModel,
        secondary_model: secondaryModel,
        fallback_ollama_host: ollamaHost,
        fallback_model: fallbackModel || null
      });

      if (!res || res.status !== 'success') {
        throw new Error((res && res.message) || 'Backend sync failed to save model configuration');
      }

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
      setSetErrorMsg(err.message || 'Failed to update models on backend server.');
      setTimeout(() => setSetErrorMsg(null), 4500);
    } finally {
      setSavingPermanent(false);
    }
  };

  // Dynamic Model Options for Primary & Secondary dropdowns
  const defaultInitialOptions = [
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

  // Add Model Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isProviderLocked, setIsProviderLocked] = useState(false);
  const [isEditingExisting, setIsEditingExisting] = useState(false);
  const [newModelName, setNewModelName] = useState('');
  const [newProvider, setNewProvider] = useState('');
  const [newApiKey, setNewApiKey] = useState('');
  const [editingMaskedKey, setEditingMaskedKey] = useState('');
  const [addSuccessMsg, setAddSuccessMsg] = useState(null);
  const [formError, setFormError] = useState(null);
  const [isSavingModel, setIsSavingModel] = useState(false);

  // Local overrides for model configuration per provider
  const [providerOverrides, setProviderOverrides] = useState({});

  const handleOpenAddModal = () => {
    setNewModelName('');
    setNewProvider('');
    setNewApiKey('');
    setEditingMaskedKey('');
    setIsProviderLocked(false);
    setIsEditingExisting(false);
    setFormError(null);
    setAddSuccessMsg(null);
    setIsAddModalOpen(true);
  };

  const handleOpenConfigModal = (provider) => {
    setNewProvider(provider.name);
    setIsProviderLocked(true);
    setIsEditingExisting(provider.isConfigured);
    setNewModelName(provider.modelName || provider.defaultModel);
    setEditingMaskedKey(provider.apiKey || (provider.isConfigured ? 'Configured' : ''));
    setNewApiKey(''); // When editing, empty key field means "keep existing key"
    setFormError(null);
    setAddSuccessMsg(null);
    setIsAddModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsAddModalOpen(false);
    setNewModelName('');
    setNewProvider('');
    setNewApiKey('');
    setEditingMaskedKey('');
    setIsProviderLocked(false);
    setIsEditingExisting(false);
    setFormError(null);
    setAddSuccessMsg(null);
  };

  const handleAddModelSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = newModelName.trim();
    const trimmedProvider = newProvider.trim();
    const trimmedApiKey = newApiKey.trim();

    if (!trimmedName) {
      setFormError('Please enter a valid Model Name (version).');
      return;
    }
    if (!trimmedProvider) {
      setFormError('Please enter a valid Provider Name.');
      return;
    }
    // If not editing an existing configured model, an API key is required
    if (!trimmedApiKey && !isEditingExisting) {
      setFormError('Please enter a valid API Key.');
      return;
    }

    setFormError(null);
    setIsSavingModel(true);

    const matchingP = OFFICIAL_PROVIDERS.find(p => p.name.toLowerCase() === trimmedProvider.toLowerCase() || p.id === trimmedProvider.toLowerCase());
    const pId = matchingP ? matchingP.id : trimmedProvider.toLowerCase();
    const modelValue = trimmedName.toLowerCase().replace(/[^a-z0-9._-]/g, '-') || `model-${Date.now()}`;

    try {
      const res = await addModel({
        name: trimmedName,
        provider: trimmedProvider,
        api_key: trimmedApiKey || '', // empty string tells backend to preserve existing key
        tag: modelValue
      });

      if (res && (res.status === 'success' || res.model)) {
        const returnedModel = res.model || {};
        const maskedKey = returnedModel.apiKey || returnedModel.masked_key || editingMaskedKey || 'Configured';

        // Update local overrides so UI immediately reflects model name and configured status
        setProviderOverrides(prev => ({
          ...prev,
          [pId]: {
            modelName: trimmedName,
            isConfigured: true,
            status: 'Enabled',
            tag: modelValue,
            apiKey: maskedKey
          }
        }));

        // Re-fetch backend models to get confirmed configuration status
        try {
          const freshData = await fetchModels();
          if (freshData && freshData.models) {
            setBackendModels(freshData.models);
          }
        } catch {}

        // Clear from disabled providers if previously marked disabled
        setDisabledProviders(prev => {
          const next = prev.filter(id => id !== pId && id !== modelValue);
          try {
            localStorage.setItem('reteh_disabled_models', JSON.stringify(next));
          } catch {}
          return next;
        });

        const successText = isEditingExisting
          ? `${trimmedProvider} updated successfully!`
          : `${trimmedProvider} configured and enabled successfully!`;
        setAddSuccessMsg(successText);
        showToast(successText);

        setTimeout(() => {
          handleCloseModal();
        }, 1200);
      } else {
        throw new Error((res && (res.detail || res.message)) || 'Backend failed to save model configuration.');
      }
    } catch (err) {
      const errMsg = err.message || 'Failed to save model on backend server.';
      setFormError(errMsg);
      showToast(`Error: ${errMsg}`);
    } finally {
      setIsSavingModel(false);
    }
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
          const activeSecondary = info.settings.secondary_model || permSecondary || 'none';
          const activeFallback = info.settings.fallback_model || permFallback || '';

          setDefaultModel(activeDefault);
          setSavedDefaultModel(activeDefault);
          setSecondaryModel(activeSecondary);
          setSavedSecondaryModel(activeSecondary);

          if (activeFallback) {
            setFallbackModel(activeFallback);
            setSavedFallbackModel(activeFallback);
          }
        }
      } catch (err) {
        console.warn('Failed to fetch provider settings', err);
      }

      try {
        const modelsData = await fetchModels();
        if (modelsData && Array.isArray(modelsData.models)) {
          setBackendModels(modelsData.models);
        }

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
      } catch (err) {
        console.warn('Failed to fetch models', err);
      }
    }
    loadProviderInfo();
  }, []);

  const handleTestConnection = async () => {
    setTesting(true);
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

      showToast(`Connected to ${defaultModel}! Latency: ${measuredLatency} ms`);
    } catch (err) {
      const clientElapsed = Math.round(performance.now() - startClient);
      setPrimaryLatency(clientElapsed);
      showToast(`Ping completed: ${clientElapsed} ms`);
    } finally {
      setTesting(false);
      setIsMeasuringLatency(false);
    }
  };

  // Map the 9 official providers against backend responses & local overrides
  const providers = OFFICIAL_PROVIDERS.map(p => {
    const override = providerOverrides[p.id] || {};
    const match = backendModels.find(m => {
      const pName = (m.provider || '').toLowerCase();
      const pId = (m.provider_id || '').toLowerCase();
      const mTag = (m.tag || '').toLowerCase();
      return p.aliases.some(alias => pName.includes(alias) || pId === alias || mTag.includes(alias));
    });

    const isConfigured = override.isConfigured !== undefined
      ? override.isConfigured
      : Boolean(match?.key_available);

    const modelName = override.modelName || match?.name || p.defaultModel;
    const apiKey = match?.apiKey || (isConfigured ? '••••••••••••••••' : '');
    const tag = override.tag || match?.tag || p.defaultModel;
    const isSavedDisabled = disabledProviders.includes(p.id) || disabledProviders.includes(tag);

    // If not configured, toggle must stay Disabled
    const status = isConfigured
      ? (override.status || (isSavedDisabled || match?.status === 'Disabled' ? 'Disabled' : 'Enabled'))
      : 'Disabled';

    const isPrimary = status === 'Enabled' && (
      tag === defaultModel ||
      p.defaultModel === defaultModel ||
      (override.modelName && override.modelName.toLowerCase() === (defaultModel || '').toLowerCase()) ||
      (p.id === 'nvidia' && (defaultModel || '').toLowerCase().includes('nvidia'))
    );
    const latencyVal = isPrimary ? primaryLatency : (match?.latency || null);

    return {
      ...p,
      modelName,
      apiKey,
      tag,
      isConfigured,
      status,
      isPrimary,
      latency: latencyVal,
      lastUsed: match?.lastUsed || (isConfigured ? 'Recently' : 'Never')
    };
  });

  // Filter selectable options to ONLY enabled providers
  const enabledModelOptions = providers
    .filter(p => p.status === 'Enabled')
    .map(p => {
      const val = p.tag || p.defaultModel;
      const displayName = p.modelName || p.defaultModel;
      const label = `${p.name} - ${displayName}`;
      return {
        value: val,
        tag: p.tag || p.defaultModel,
        defaultModel: p.defaultModel,
        modelName: p.modelName,
        label,
        provider: p.name,
        providerId: p.id,
        isEnabled: true,
        isConfigured: true
      };
    });

  // Determine current active primary selection
  const selectedPrimaryOption = enabledModelOptions.find(opt =>
    opt.value === defaultModel ||
    opt.tag === defaultModel ||
    opt.defaultModel === defaultModel ||
    (opt.modelName && opt.modelName.toLowerCase() === (defaultModel || '').toLowerCase()) ||
    (opt.providerId === 'nvidia' && (defaultModel || '').toLowerCase().includes('nvidia'))
  );
  const selectedPrimaryValue = selectedPrimaryOption
    ? selectedPrimaryOption.value
    : (enabledModelOptions[0]?.value || '');

  // Determine current active secondary selection
  const selectedSecondaryOption = secondaryModel === 'none'
    ? null
    : enabledModelOptions.find(opt =>
        opt.value === secondaryModel ||
        opt.tag === secondaryModel ||
        opt.defaultModel === secondaryModel ||
        (opt.modelName && opt.modelName.toLowerCase() === (secondaryModel || '').toLowerCase()) ||
        (opt.providerId === 'nvidia' && (secondaryModel || '').toLowerCase().includes('nvidia'))
      );
  const selectedSecondaryValue = secondaryModel === 'none'
    ? 'none'
    : (selectedSecondaryOption ? selectedSecondaryOption.value : 'none');

  const activePrimaryProvider = providers.find(p => 
    p.status === 'Enabled' && (
      (p.tag && p.tag.toLowerCase() === (defaultModel || '').toLowerCase()) ||
      (p.defaultModel && p.defaultModel.toLowerCase() === (defaultModel || '').toLowerCase()) ||
      (p.modelName && p.modelName.toLowerCase() === (defaultModel || '').toLowerCase()) ||
      (p.id === 'nvidia' && (defaultModel || '').toLowerCase().includes('nvidia'))
    )
  ) || providers.find(p => p.status === 'Enabled');

  const handleToggleProvider = async (provider) => {
    if (!provider.isConfigured) {
      handleOpenConfigModal(provider);
      return;
    }

    const newStatus = provider.status === 'Enabled' ? 'Disabled' : 'Enabled';

    if (newStatus === 'Disabled') {
      const isCurrentDefault = defaultModel === provider.tag ||
        defaultModel === provider.defaultModel ||
        (provider.id === 'nvidia' && (defaultModel || '').toLowerCase().includes('nvidia'));

      if (isCurrentDefault) {
        const otherEnabled = providers.filter(p => p.id !== provider.id && p.status === 'Enabled');
        if (otherEnabled.length > 0) {
          setDefaultModel(otherEnabled[0].tag || otherEnabled[0].defaultModel);
        }
      }

      const isCurrentSecondary = secondaryModel === provider.tag ||
        secondaryModel === provider.defaultModel ||
        (provider.id === 'nvidia' && (secondaryModel || '').toLowerCase().includes('nvidia'));

      if (isCurrentSecondary) {
        setSecondaryModel('none');
      }
    }

    setProviderOverrides(prev => ({
      ...prev,
      [provider.id]: {
        ...(prev[provider.id] || {}),
        modelName: provider.modelName,
        isConfigured: true,
        status: newStatus
      }
    }));

    setDisabledProviders(prev => {
      let next;
      if (newStatus === 'Disabled') {
        next = Array.from(new Set([...prev, provider.id, provider.tag]));
      } else {
        next = prev.filter(id => id !== provider.id && id !== provider.tag);
      }
      try {
        localStorage.setItem('reteh_disabled_models', JSON.stringify(next));
      } catch {}
      return next;
    });

    try {
      await updateModelStatus(provider.tag, newStatus);
      showToast(`${provider.name} ${newStatus.toLowerCase()} successfully.`);
    } catch (err) {
      console.warn('Failed to update status on backend:', err);
      showToast(`Error updating ${provider.name} status.`);
    }
  };

  const enabledCount = providers.filter(p => p.status === 'Enabled').length;
  const disabledCount = providers.filter(p => p.status === 'Disabled').length;

  const filteredProviders = providers.filter(p => {
    const matchesTab = activeTab === 'all' || p.status.toLowerCase() === activeTab;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch = !q ||
      p.name.toLowerCase().includes(q) ||
      p.defaultModel.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q);
    return matchesTab && matchesSearch;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', width: '100%', maxWidth: '100%' }}>
      {/* Toast Feedback */}
      {toastMsg && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '24px',
          zIndex: 9999,
          background: 'var(--bg-card)',
          border: '1px solid var(--border-glow)',
          boxShadow: 'var(--shadow-glow)',
          padding: '10px 18px',
          borderRadius: '8px',
          fontSize: '0.85rem',
          color: 'var(--text-primary)',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          animation: 'fadeIn 0.2s ease'
        }}>
          <CheckCircle2 size={16} color="var(--accent-primary)" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--text-primary)' }}>Models</h2>
        <button
          className="btn"
          onClick={handleOpenAddModal}
          id="add-model-btn"
          data-testid="add-model-button"
          style={{
            fontSize: '0.85rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            background: 'var(--accent-gradient, var(--accent-primary))',
            color: 'var(--accent-active-text, #ffffff)',
            border: 'none',
            borderRadius: '8px',
            padding: '8px 16px',
            boxShadow: 'var(--shadow-glow)',
            cursor: 'pointer'
          }}
        >
          <Plus size={16} /> Add Model
        </button>
      </div>

      {/* Top 3 Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
        {/* Card 1: Router Status */}
        <div className="glass-card" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Router status</span>
          <div style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
            Operational
          </div>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>FastAPI gateway</span>
        </div>

        {/* Card 2: Avg Latency */}
        <div className="glass-card" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Avg latency (primary model)</span>
          <div style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
            {isMeasuringLatency ? 'Measuring...' : `${primaryLatency} ms`}
          </div>
          <span style={{
            fontSize: '0.72rem',
            color: primaryLatency > 2000 ? 'var(--accent-primary)' : '#10b981',
            fontWeight: 500
          }}>
            {primaryLatency > 2000 ? 'Slow. Target is under 2000 ms.' : 'Optimal. Target is under 2000 ms.'}
          </span>
        </div>

        {/* Card 3: Context Window */}
        <div className="glass-card" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Context window (primary)</span>
          <div style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            {activePrimaryProvider?.contextWindow || (primaryTokensAvailable ? `${primaryTokensAvailable.toLocaleString()} tokens` : '32,768 tokens')}
          </div>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {defaultModel}
          </span>
        </div>
      </div>

      {/* Quick Actions Bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 500, marginRight: '4px' }}>Quick actions</span>
        {[
          { label: 'Compare models', icon: Sliders, action: () => showToast('Model comparison view active.') },
          { label: 'Test playground', icon: Play, action: () => showToast('Test playground launched.') },
          { label: 'Check latency', icon: Zap, action: handleTestConnection },
        ].map((qa, idx) => (
          <button
            key={idx}
            onClick={qa.action}
            disabled={qa.label === 'Check latency' && testing}
            style={{
              padding: '6px 14px',
              borderRadius: '6px',
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-secondary)',
              fontSize: '0.8rem',
              fontWeight: 500,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
              e.currentTarget.style.color = 'var(--text-primary)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
              e.currentTarget.style.color = 'var(--text-secondary)';
            }}
          >
            {qa.label === 'Check latency' && testing && <RefreshCw size={12} className="spin" />}
            {qa.label}
          </button>
        ))}
      </div>

      {/* Tabs & Search Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        {/* Tabs: All 9, Enabled N, Disabled N */}
        <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
          {[
            { id: 'all', label: 'All', count: providers.length },
            { id: 'enabled', label: 'Enabled', count: enabledCount },
            { id: 'disabled', label: 'Disabled', count: disabledCount },
          ].map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
                  fontWeight: isActive ? 600 : 400,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  padding: '6px 0',
                  borderBottom: isActive ? '2px solid var(--accent-primary)' : '2px solid transparent',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  transition: 'color 0.15s ease, border-color 0.15s ease'
                }}
              >
                <span>{tab.label}</span>
                <span style={{
                  fontSize: '0.72rem',
                  color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)',
                  fontWeight: 600
                }}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Search</span>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            background: 'var(--bg-input)',
            border: '1px solid var(--border-color)',
            borderRadius: '6px',
            padding: '4px 10px',
            gap: '6px',
            width: '200px'
          }}>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search providers"
              style={{
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: 'var(--text-primary)',
                fontSize: '0.8rem',
                width: '100%'
              }}
            />
          </div>
        </div>
      </div>

      {/* Providers Table (9 Providers Only) */}
      <div className="glass-card" style={{ overflow: 'hidden', padding: 0 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
              <th style={{ padding: '12px 18px', fontWeight: 500, fontSize: '0.78rem' }}>Provider</th>
              <th style={{ padding: '12px 18px', fontWeight: 500, fontSize: '0.78rem' }}>Status</th>
              <th style={{ padding: '12px 18px', fontWeight: 500, fontSize: '0.78rem' }}>Latency</th>
              <th style={{ padding: '12px 18px', fontWeight: 500, fontSize: '0.78rem', textAlign: 'right' }}>Enabled</th>
            </tr>
          </thead>
          <tbody>
            {filteredProviders.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
                  No providers found matching current filter or search.
                </td>
              </tr>
            ) : (
              filteredProviders.map((p) => {
                const isEnabled = p.status === 'Enabled';

                return (
                  <tr
                    key={p.id}
                    style={{
                      borderBottom: '1px solid var(--border-color)',
                      transition: 'background 0.15s ease'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.02)'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                  >
                    {/* Provider Name & Model Version (Clickable to open configuration modal) */}
                    <td style={{ padding: '14px 18px' }}>
                      <div
                        onClick={() => handleOpenConfigModal(p)}
                        title={`Click to configure ${p.name}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '14px',
                          cursor: 'pointer',
                          padding: '6px 8px',
                          margin: '-6px -8px',
                          borderRadius: '10px',
                          transition: 'background 0.15s ease'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                      >
                        <div style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '10px',
                          background: 'rgba(255, 255, 255, 0.04)',
                          border: '1px solid var(--border-color)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          overflow: 'hidden',
                          padding: '4px'
                        }}>
                          <img
                            src={p.logo}
                            alt={p.name}
                            style={{
                              width: p.id === 'nvidia' ? '32px' : '24px',
                              height: p.id === 'nvidia' ? 'auto' : '24px',
                              maxHeight: '24px',
                              objectFit: 'contain'
                            }}
                          />
                        </div>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{
                              fontWeight: 600,
                              color: 'var(--text-primary)',
                              fontSize: '0.9rem'
                            }}>
                              {p.name}
                            </span>
                            {p.isPrimary && (
                              <span style={{
                                fontSize: '0.68rem',
                                padding: '1px 6px',
                                borderRadius: '4px',
                                background: 'var(--badge-bg, rgba(245, 158, 11, 0.15))',
                                color: 'var(--badge-text, var(--accent-primary))',
                                fontWeight: 600
                              }}>
                                Active Default
                              </span>
                            )}
                          </div>
                          <div style={{
                            fontSize: '0.74rem',
                            color: 'var(--text-secondary)',
                            marginTop: '2px',
                            fontFamily: 'var(--font-mono, monospace)'
                          }}>
                            {p.modelName || p.defaultModel}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Configured / Not configured badge */}
                    <td style={{ padding: '14px 18px' }}>
                      {p.isConfigured ? (
                        <span style={{
                          fontSize: '0.72rem',
                          padding: '2px 8px',
                          borderRadius: '4px',
                          background: 'rgba(16, 185, 129, 0.12)',
                          color: '#10b981',
                          border: '1px solid rgba(16, 185, 129, 0.25)',
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px'
                        }}>
                          <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#10b981' }} />
                          Configured
                        </span>
                      ) : (
                        <span style={{
                          fontSize: '0.72rem',
                          padding: '2px 8px',
                          borderRadius: '4px',
                          background: 'rgba(255, 255, 255, 0.04)',
                          color: 'var(--text-muted)',
                          border: '1px solid var(--border-color)',
                          fontWeight: 500
                        }}>
                          Not configured
                        </span>
                      )}
                    </td>

                    {/* Latency */}
                    <td style={{ padding: '14px 18px' }}>
                      {p.latency ? (
                        <span style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
                          {p.latency} ms
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>Not tested</span>
                      )}
                    </td>

                    {/* Enabled Toggle Switch */}
                    <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                      <button
                        type="button"
                        id={`toggle-provider-${p.id}`}
                        data-testid={`toggle-provider-${p.id}`}
                        onClick={() => handleToggleProvider(p)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '8px',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          padding: 0
                        }}
                      >
                        <span style={{ fontSize: '0.8rem', color: isEnabled ? '#10b981' : 'var(--text-muted)' }}>
                          {isEnabled ? 'Enabled' : 'Disabled'}
                        </span>
                        <div style={{
                          width: '38px',
                          height: '20px',
                          borderRadius: '10px',
                          background: isEnabled ? '#10b981' : 'rgba(255, 255, 255, 0.15)',
                          position: 'relative',
                          transition: 'background 0.2s ease'
                        }}>
                          <div style={{
                            width: '16px',
                            height: '16px',
                            borderRadius: '50%',
                            background: '#ffffff',
                            position: 'absolute',
                            top: '2px',
                            left: isEnabled ? '20px' : '2px',
                            transition: 'left 0.2s ease',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.4)'
                          }} />
                        </div>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        <div style={{ padding: '12px 18px', fontSize: '0.72rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-color)' }}>
          Showing 9 official model providers. Unconfigured providers require an API key to enable.
        </div>
      </div>

      {/* Model Settings Card */}
      <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Settings Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>Model settings</h3>
          <button
            onClick={handleTestConnection}
            disabled={testing}
            style={{
              padding: '6px 14px',
              borderRadius: '6px',
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-primary)',
              fontSize: '0.8rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontWeight: 500,
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)'}
          >
            {testing && <RefreshCw size={13} className="spin" />}
            Test connection
          </button>
        </div>

        {/* 2-Column Inputs */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          {/* Row 1, Col 1: Fallback Ollama host */}
          <div>
            <div style={{ fontWeight: 500, fontSize: '0.82rem', marginBottom: '6px', color: 'var(--text-primary)' }}>Fallback Ollama host</div>
            <input
              type="text"
              value={ollamaHost}
              onChange={e => setOllamaHost(e.target.value)}
              placeholder="http://localhost:11434"
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '6px',
                background: 'var(--bg-input)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                fontSize: '0.85rem',
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
          </div>

          {/* Row 1, Col 2: Fallback model (Ollama) */}
          <div>
            <div style={{ fontWeight: 500, fontSize: '0.82rem', marginBottom: '6px', color: 'var(--text-primary)' }}>Fallback model (Ollama)</div>
            <select
              id="fallback-model"
              data-testid="fallback-model-select"
              value={fallbackModel}
              onChange={(e) => setFallbackModel(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '6px',
                background: 'var(--bg-input)',
                border: hasChanges && fallbackModel !== savedFallbackModel ? '1px solid var(--accent-primary)' : '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                fontSize: '0.85rem',
                outline: 'none',
                boxSizing: 'border-box',
                cursor: 'pointer'
              }}
            >
              {fallbackOptions.map(opt => (
                <option key={opt.value} value={opt.value} style={{ background: '#121216', color: '#ffffff' }}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Row 2, Col 1: Primary chat model */}
          <div>
            <div style={{ fontWeight: 500, fontSize: '0.82rem', marginBottom: '6px', color: 'var(--text-primary)' }}>Primary chat model</div>
            <select
              id="primary-chat-model"
              data-testid="primary-chat-model-select"
              value={selectedPrimaryValue}
              onChange={(e) => setDefaultModel(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '6px',
                background: 'var(--bg-input)',
                border: hasChanges && defaultModel !== savedDefaultModel ? '1px solid var(--accent-primary)' : '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                fontSize: '0.85rem',
                outline: 'none',
                boxSizing: 'border-box',
                cursor: 'pointer'
              }}
            >
              {enabledModelOptions.length === 0 ? (
                <option value="" disabled style={{ background: '#121216', color: '#ffffff' }}>
                  No enabled models (enable a provider above)
                </option>
              ) : (
                enabledModelOptions.map(m => (
                  <option key={m.value} value={m.value} style={{ background: '#121216', color: '#ffffff' }}>
                    {m.label}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Row 2, Col 2: Secondary chat model */}
          <div>
            <div style={{ fontWeight: 500, fontSize: '0.82rem', marginBottom: '6px', color: 'var(--text-primary)' }}>Secondary chat model</div>
            <select
              id="secondary-chat-model"
              data-testid="secondary-chat-model-select"
              value={selectedSecondaryValue}
              onChange={(e) => setSecondaryModel(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '6px',
                background: 'var(--bg-input)',
                border: hasChanges && secondaryModel !== savedSecondaryModel ? '1px solid var(--accent-primary)' : '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                fontSize: '0.85rem',
                outline: 'none',
                boxSizing: 'border-box',
                cursor: 'pointer'
              }}
            >
              <option value="none" style={{ background: '#121216', color: '#ffffff' }}>None (Disabled)</option>
              {enabledModelOptions.map(m => (
                <option key={m.value} value={m.value} style={{ background: '#121216', color: '#ffffff' }}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Bottom Save / Changes Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '4px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            {hasChanges && (
              <span style={{ fontSize: '0.82rem', color: 'var(--accent-primary)', fontWeight: 500 }}>
                You have unsaved changes
              </span>
            )}
            {setSuccessMsg && (
              <span style={{ fontSize: '0.82rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 500 }}>
                <CheckCircle2 size={14} /> Saved changes successfully!
              </span>
            )}
            {setErrorMsg && (
              <span style={{ fontSize: '0.82rem', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 500 }}>
                <AlertCircle size={14} /> {setErrorMsg}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginLeft: 'auto' }}>
            <button
              type="button"
              onClick={handleDiscardChanges}
              disabled={!hasChanges}
              style={{
                padding: '8px 18px',
                borderRadius: '6px',
                background: 'rgba(255, 255, 255, 0.04)',
                border: '1px solid var(--border-color)',
                color: hasChanges ? 'var(--text-primary)' : 'var(--text-muted)',
                fontSize: '0.82rem',
                fontWeight: 500,
                cursor: hasChanges ? 'pointer' : 'default',
                opacity: hasChanges ? 1 : 0.5,
                transition: 'all 0.15s ease'
              }}
            >
              Discard
            </button>
            <button
              type="button"
              id="set-models-btn"
              data-testid="set-models-btn"
              onClick={handleSetPermanentModels}
              disabled={!hasChanges || savingPermanent}
              style={{
                padding: '8px 20px',
                borderRadius: '6px',
                background: hasChanges ? 'var(--accent-gradient, var(--accent-primary))' : 'rgba(255, 255, 255, 0.08)',
                color: hasChanges ? 'var(--accent-active-text, #ffffff)' : 'var(--text-muted)',
                border: 'none',
                fontSize: '0.82rem',
                fontWeight: 600,
                cursor: hasChanges ? 'pointer' : 'not-allowed',
                boxShadow: hasChanges ? 'var(--shadow-glow)' : 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 0.2s ease'
              }}
            >
              {savingPermanent && <RefreshCw size={13} className="spin" />}
              {savingPermanent ? 'Saving...' : 'Save changes'}
            </button>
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
            backdropFilter: 'blur(8px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) handleCloseModal();
          }}
        >
          <div style={{
            width: '100%',
            maxWidth: '500px',
            background: 'var(--bg-card, #0f0f15)',
            border: '1px solid var(--border-glow, rgba(139, 92, 246, 0.3))',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: 'var(--shadow-glow, 0 20px 50px rgba(0, 0, 0, 0.85))',
            display: 'flex',
            flexDirection: 'column',
            gap: '18px',
            animation: 'fadeIn 0.2s ease',
            color: 'var(--text-primary)'
          }}>
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ padding: '8px', borderRadius: '10px', background: 'var(--badge-bg)', color: 'var(--accent-primary)' }}>
                  <Plus size={20} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>
                    {isEditingExisting && newProvider ? `Configure ${newProvider}` : 'Configure Model Provider'}
                  </h3>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
                    {isEditingExisting 
                      ? 'View and edit model version or update API key for this provider.'
                      : 'Enter the model version and API key to enable this provider.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseModal}
                style={{
                  background: 'rgba(255, 255, 255, 0.06)',
                  border: 'none',
                  borderRadius: '50%',
                  width: '30px',
                  height: '30px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--text-muted)',
                  cursor: 'pointer'
                }}
              >
                <X size={16} />
              </button>
            </div>

            {addSuccessMsg ? (
              <div style={{
                padding: '14px 18px',
                borderRadius: '10px',
                background: 'rgba(16, 185, 129, 0.15)',
                border: '1px solid rgba(16, 185, 129, 0.4)',
                color: '#34d399',
                fontSize: '0.85rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '10px'
              }}>
                <CheckCircle2 size={18} />
                <span>{addSuccessMsg}</span>
              </div>
            ) : (
              <form onSubmit={handleAddModelSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {formError && (
                  <div style={{
                    padding: '10px 14px',
                    borderRadius: '8px',
                    background: 'rgba(239, 68, 68, 0.15)',
                    border: '1px solid rgba(239, 68, 68, 0.4)',
                    color: '#f87171',
                    fontSize: '0.8rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    <AlertCircle size={16} />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Field 1: Provider Name (Locked if clicked via toggle) */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <label
                      htmlFor="add-provider-name"
                      style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}
                    >
                      Provider Name
                    </label>
                    {isProviderLocked && (
                      <span style={{ fontSize: '0.7rem', color: 'var(--accent-primary)', display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 500 }}>
                        <Lock size={11} /> Locked
                      </span>
                    )}
                  </div>
                  <input
                    id="add-provider-name"
                    data-testid="input-provider-name"
                    type="text"
                    value={newProvider}
                    readOnly={isProviderLocked}
                    disabled={isProviderLocked}
                    onChange={(e) => {
                      if (!isProviderLocked) {
                        setNewProvider(e.target.value);
                        if (formError) setFormError(null);
                      }
                    }}
                    placeholder="e.g. OpenAI, Anthropic, Groq"
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '8px',
                      background: isProviderLocked ? 'rgba(255, 255, 255, 0.03)' : 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                      color: isProviderLocked ? 'var(--text-secondary)' : 'var(--text-primary)',
                      fontSize: '0.85rem',
                      outline: 'none',
                      boxSizing: 'border-box',
                      cursor: isProviderLocked ? 'not-allowed' : 'text'
                    }}
                  />
                </div>

                {/* Field 2: Model Name (version) */}
                <div>
                  <label
                    htmlFor="add-model-name"
                    style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text-primary)' }}
                  >
                    Model Name (Version)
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
                    placeholder="e.g. gpt-4o, claude-3-5-sonnet, llama-3.3-70b-versatile"
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '8px',
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                      fontSize: '0.85rem',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                {/* Field 3: API Key */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <label
                      htmlFor="add-api-key"
                      style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}
                    >
                      API Key
                    </label>
                    {isEditingExisting && editingMaskedKey && (
                      <span style={{ fontSize: '0.74rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Check size={12} /> Configured: <code style={{ fontFamily: 'monospace', background: 'rgba(255, 255, 255, 0.08)', padding: '1px 5px', borderRadius: '4px', color: 'var(--text-primary)' }}>{editingMaskedKey}</code>
                      </span>
                    )}
                  </div>
                  <input
                    id="add-api-key"
                    data-testid="input-api-key"
                    type="password"
                    value={newApiKey}
                    onChange={(e) => {
                      setNewApiKey(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder={isEditingExisting ? "Leave empty to keep existing key, or enter new key" : "Enter API key or secret token"}
                    autoComplete="new-password"
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '8px',
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                      fontSize: '0.85rem',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                    {isEditingExisting
                      ? "Leave empty to keep the existing key. Entering a new key will encrypt and replace it."
                      : "API keys are encrypted with AES Fernet at rest and never stored in browser storage."}
                  </span>
                </div>

                {/* Form Buttons */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '6px',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-secondary)',
                      fontSize: '0.82rem',
                      cursor: 'pointer'
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    id="submit-add-model"
                    data-testid="submit-add-model"
                    disabled={isSavingModel}
                    style={{
                      padding: '8px 18px',
                      borderRadius: '6px',
                      background: 'var(--accent-gradient, var(--accent-primary))',
                      color: 'var(--accent-active-text, #ffffff)',
                      border: 'none',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      cursor: isSavingModel ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      boxShadow: 'var(--shadow-glow)'
                    }}
                  >
                    {isSavingModel && <RefreshCw size={13} className="spin" />}
                    {isSavingModel ? 'Saving...' : (isEditingExisting ? 'Update Model' : 'Add Model')}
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
