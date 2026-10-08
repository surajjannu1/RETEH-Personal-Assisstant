// Central API Service Client for RETEH Personal Assistant Frontend

const API_BASE = '/api';

export async function fetchApi(endpoint, options = {}) {
  try {
    const authToken = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
    const headers = {
      'Content-Type': 'application/json',
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      ...options.headers,
    };

    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });
    if (res.status === 401) {
      if (typeof window !== 'undefined') localStorage.removeItem('auth_token');
    }
    if (!res.ok) {
      throw new Error(`HTTP error! status: ${res.status}`);
    }
    return await res.json();
  } catch (err) {
    console.warn(`[API] Fetch failed for ${endpoint}:`, err);
    return null;
  }
}

// Auth API
export async function loginUser(email, password) {
  const result = await fetchApi('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

  if (result && result.access_token) {
    localStorage.setItem('auth_token', result.access_token);
  }

  return result;
}

export function logoutUser() {
  localStorage.removeItem('auth_token');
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

// Projects API
export async function fetchProjects(owner = null, member = null) {
  const params = new URLSearchParams();
  if (owner && owner !== 'All') params.set('owner', owner);
  if (member && member !== 'All') params.set('member', member);
  const query = params.toString();
  return fetchApi(`/projects${query ? `?${query}` : ''}`);
}

export async function getProject(projectId) {
  return fetchApi(`/projects/${projectId}`);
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

export async function updateProject(projectId, project) {
  return fetchApi(`/projects/${projectId}`, {
    method: 'PUT',
    body: JSON.stringify(project),
  });
}

export async function deleteProject(projectId) {
  return fetchApi(`/projects/${projectId}`, {
    method: 'DELETE',
  });
}

export async function generateProjectPlan(projectId) {
  return fetchApi(`/projects/${projectId}/generate-plan`, {
    method: 'POST',
  });
}

export async function uploadProjectAttachment(projectId, file) {
  if (!file) return null;

  const formData = new FormData();
  formData.append('file', file);

  try {
    const authToken = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
    const res = await fetch(`${API_BASE}/projects/${projectId}/attachments`, {
      method: 'POST',
      body: formData,
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
    });
    if (!res.ok) {
      throw new Error(`HTTP error! status: ${res.status}`);
    }
    return await res.json();
  } catch (err) {
    console.warn(`[API] Upload failed for project ${projectId}:`, err);
    return null;
  }
}

export function openProjectAttachment(projectId, fileName) {
  const fileUrl = `${API_BASE}/projects/${projectId}/attachments/${encodeURIComponent(fileName)}`;
  window.open(fileUrl, '_blank', 'noopener,noreferrer');
  return true;
}

export async function downloadProjectAttachment(projectId, fileName) {
  try {
    const authToken = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
    const res = await fetch(`${API_BASE}/projects/${projectId}/attachments/${encodeURIComponent(fileName)}?download=true`, {
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
    });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch (err) {
    console.warn(`[API] Download failed for project ${projectId}:`, err);
    return false;
  }
}

export async function deleteProjectAttachment(projectId, fileName) {
  return fetchApi(`/projects/${projectId}/attachments/${encodeURIComponent(fileName)}`, { method: 'DELETE' });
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

// GitHub Integration API
export async function fetchGithubStatus() {
  return fetchApi('/integrations/github/status');
}

export async function connectGithub(token = null, useCli = false) {
  return fetchApi('/integrations/github/connect', {
    method: 'POST',
    body: JSON.stringify({ token, use_cli: useCli }),
  });
}

export async function disconnectGithub() {
  return fetchApi('/integrations/github/disconnect', {
    method: 'POST',
  });
}

export async function fetchGithubRepos(limit = 30) {
  return fetchApi(`/integrations/github/repos?limit=${limit}`);
}

export async function fetchGithubIssues(repo, state = 'open') {
  return fetchApi(`/integrations/github/issues?repo=${encodeURIComponent(repo)}&state=${state}`);
}

export async function createGithubIssue(repo, title, body = '') {
  return fetchApi('/integrations/github/issues', {
    method: 'POST',
    body: JSON.stringify({ repo, title, body }),
  });
}

export async function fetchGithubPulls(repo, state = 'open') {
  return fetchApi(`/integrations/github/pulls?repo=${encodeURIComponent(repo)}&state=${state}`);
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
