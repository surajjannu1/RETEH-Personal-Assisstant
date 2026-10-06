// Central API Service Client for RETEH Personal Assistant Frontend

const API_BASE = '/api';

export async function fetchApi(endpoint, options = {}) {
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });
    if (!res.ok) {
      throw new Error(`HTTP error! status: ${res.status}`);
    }
    return await res.json();
  } catch (err) {
    console.warn(`[API] Fetch failed for ${endpoint}:`, err);
    return null;
  }
}

// Chat API
export async function sendChatMessage(message, sessionId = 'default_session', provider, model, imageData = null) {
  return fetchApi('/chat', {
    method: 'POST',
    body: JSON.stringify({ message, session_id: sessionId, provider, model, image_data: imageData }),
  });
}

export async function analyzeDocument(docId = 'doc-1', fileName = 'Suraj_Resume.pdf') {
  return fetchApi('/chat/documents/analyze', {
    method: 'POST',
    body: JSON.stringify({ doc_id: docId, file_name: fileName }),
  });
}

export async function fetchConversations() {
  return fetchApi('/chat/conversations');
}

export async function fetchSessionMessages(sessionId) {
  return fetchApi(`/chat/messages/${sessionId}`);
}

export async function deleteConversation(sessionId) {
  return fetchApi(`/chat/conversations/${sessionId}`, {
    method: 'DELETE',
  });
}

export async function fetchSkills() {
  return fetchApi('/skills');
}


export async function uploadAndParseDocument(file) {
  try {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch('/api/chat/parse-document', {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn('[API] Parse document failed:', err);
    return null;
  }
}

export async function fetchProjects() {
  return fetchApi('/projects');
}

// System API
export async function fetchSystemStatus() {
  return fetchApi('/system/status');
}

export async function fetchEnvironments() {
  return fetchApi('/system/environments');
}

export async function fetchSandboxes() {
  return fetchApi('/system/sandboxes');
}

export async function createSandbox(description, environment = 'Production') {
  return fetchApi('/system/sandboxes', {
    method: 'POST',
    body: JSON.stringify({ description, environment }),
  });
}

// Models API
export async function fetchModels() {
  return fetchApi('/models');
}

export async function fetchProviders() {
  return fetchApi('/models/providers');
}

export async function testProviderConnection(ollamaHost, openAiKey, anthropicKey) {
  return fetchApi('/models/providers/test', {
    method: 'POST',
    body: JSON.stringify({ ollama_host: ollamaHost, openai_key: openAiKey, anthropic_key: anthropicKey }),
  });
}

export async function updateModelSettings(settings) {
  return fetchApi('/models/settings', {
    method: 'POST',
    body: JSON.stringify(settings),
  });
}

// Workflows API
export async function fetchWorkflows() {
  return fetchApi('/workflows');
}

export async function createWorkflow(workflow) {
  return fetchApi('/workflows', {
    method: 'POST',
    body: JSON.stringify(workflow),
  });
}

export async function runWorkflow(workflowId) {
  return fetchApi(`/workflows/${workflowId}/run`, {
    method: 'POST',
  });
}

export async function deleteWorkflow(workflowId) {
  return fetchApi(`/workflows/${workflowId}`, {
    method: 'DELETE',
  });
}

// Voice Engine API
export async function fetchVoices() {
  return fetchApi('/voice/voices');
}

export async function generateSpeechUrl(text, voice = 'en-US-ChristopherNeural') {
  try {
    const res = await fetch('/api/voice/speak', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voice }),
    });
    if (!res.ok) throw new Error('Speech synthesis error');
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  } catch (err) {
    console.warn('[API] Voice synthesis failed:', err);
    return null;
  }
}

export async function uploadVoiceAudio(audioBlob) {
  try {
    const formData = new FormData();
    formData.append('file', audioBlob, 'voice_input.wav');
    const res = await fetch('/api/voice/transcribe', {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) throw new Error('Transcription error');
    return await res.json();
  } catch (err) {
    console.warn('[API] Voice transcription failed:', err);
    return null;
  }
}

// Projects API
export async function createProject(project) {
  return fetchApi('/projects', {
    method: 'POST',
    body: JSON.stringify(project),
  });
}

// Memory API
export async function fetchMemory() {
  return fetchApi('/memory');
}

export async function addMemoryEntry(title, category, content) {
  return fetchApi('/memory/entries', {
    method: 'POST',
    body: JSON.stringify({ title, category, content }),
  });
}

export async function deleteMemoryEntry(entryId) {
  return fetchApi(`/memory/entries/${entryId}`, {
    method: 'DELETE',
  });
}

export async function clearMemoryCache() {
  return fetchApi('/memory/clear', {
    method: 'POST',
  });
}

// Plugins API
export async function fetchPlugins() {
  return fetchApi('/plugins');
}

export async function togglePlugin(pluginId) {
  return fetchApi(`/plugins/${pluginId}/toggle`, {
    method: 'POST',
  });
}

// Integrations API
export async function fetchIntegrations() {
  return fetchApi('/integrations');
}

export async function toggleIntegration(integrationId) {
  return fetchApi(`/integrations/${integrationId}/toggle`, {
    method: 'POST',
  });
}

export async function sendBroadcastAlert(message) {
  return fetchApi('/integrations/broadcast', {
    method: 'POST',
    body: JSON.stringify({ message }),
  });
}

// Settings API
export async function fetchSettings() {
  return fetchApi('/settings');
}

export async function updateSettings(settings) {
  return fetchApi('/settings', {
    method: 'POST',
    body: JSON.stringify(settings),
  });
}
