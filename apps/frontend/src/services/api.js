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

export async function stopSandbox(sandboxId) {
  return fetchApi(`/system/sandboxes/${sandboxId}/stop`, {
    method: 'POST',
  });
}

export async function deleteSandbox(sandboxId) {
  return fetchApi(`/system/sandboxes/${sandboxId}`, {
    method: 'DELETE',
  });
}

export async function createEnvironment(name, tag = '', version = 'v1.0.0') {
  return fetchApi('/system/environments', {
    method: 'POST',
    body: JSON.stringify({ name, tag, version }),
  });
}

export async function fetchSystemLogs(limit = 100, level = null, search = null) {
  const params = new URLSearchParams();
  if (limit) params.set('limit', String(limit));
  if (level) params.set('level', level);
  if (search) params.set('search', search);
  const q = params.toString() ? `?${params.toString()}` : '';
  return fetchApi(`/system/logs${q}`);
}

export async function clearSystemLogs() {
  return fetchApi('/system/logs/clear', {
    method: 'POST',
  });
}

// Models API
export async function fetchModels() {
  return fetchApi('/models');
}

export async function fetchProviders() {
  return fetchApi('/models/providers');
}

export async function testProviderConnection(ollamaHost, model = null) {
  return fetchApi('/models/providers/test', {
    method: 'POST',
    body: JSON.stringify({ ollama_host: ollamaHost, model }),
  });
}

export async function fetchModelLatency(model = null, probe = false) {
  const query = new URLSearchParams();
  if (model) query.append('model', model);
  if (probe) query.append('probe', 'true');
  const qs = query.toString() ? `?${query.toString()}` : '';
  return fetchApi(`/models/latency${qs}`);
}

export async function updateModelSettings(settings) {
  return fetchApi('/models/settings', {
    method: 'POST',
    body: JSON.stringify(settings),
  });
}

export async function fetchRouterStatus() {
  return fetchApi('/models/router-status');
}

export async function addModel(modelData) {
  return fetchApi('/models', {
    method: 'POST',
    body: JSON.stringify(modelData),
  });
}

export async function updateModelStatus(tag, status) {
  return fetchApi('/models/status', {
    method: 'POST',
    body: JSON.stringify({ tag, status }),
  });
}

export async function fetchModelTokenMetrics(model = null) {
  const query = model ? `?model=${encodeURIComponent(model)}` : '';
  return fetchApi(`/models/token-metrics${query}`);
}

// Streaming Chat API with [RESET] protocol support for mid-stream fallback
export async function streamChatMessage({
  message,
  sessionId = 'default_session',
  provider = null,
  model = null,
  onChunk,
  onReset,
  onDone,
  onError
}) {
  try {
    const response = await fetch(`${API_BASE}/chat/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, session_id: sessionId, provider, model })
    });
    if (!response.ok) {
      throw new Error(`Stream request failed: ${response.status}`);
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n\n');
      buffer = lines.pop() || '';

      for (const block of lines) {
        const blockLines = block.split('\n');
        let eventType = 'message';
        let dataPayload = '';

        for (const line of blockLines) {
          const trimmed = line.trim();
          if (trimmed.startsWith('event:')) {
            eventType = trimmed.replace(/^event:\s*/, '');
          } else if (trimmed.startsWith('data:')) {
            dataPayload += (dataPayload ? '\n' : '') + trimmed.replace(/^data:\s*/, '');
          }
        }

        if (eventType === 'reset' || dataPayload === '[RESET]') {
          // Typed reset event: clear partial accumulator in UI
          if (onReset) onReset();
        } else if (eventType === 'done' || dataPayload === '[DONE]') {
          if (onDone) onDone();
          return;
        } else if (eventType === 'error' || dataPayload.startsWith('[ERROR:')) {
          let errMsg = dataPayload;
          try {
            const parsed = JSON.parse(dataPayload);
            if (parsed.error) errMsg = parsed.error;
          } catch (e) {}
          if (onError) onError(new Error(errMsg));
          return;
        } else if (dataPayload) {
          if (onChunk) onChunk(dataPayload);
        }
      }
    }
    if (onDone) onDone();
  } catch (err) {
    if (onError) onError(err);
    else console.error('[API] Stream error:', err);
  }
}



export async function deleteModel(tag) {
  return fetchApi(/models/, {
    method: 'DELETE',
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

export async function generateSpeechUrl(text, voice = 'en-US-ChristopherNeural', rate = '+0%', pitch = '+0Hz') {
  try {
    const res = await fetch('/api/voice/speak', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voice, rate, pitch }),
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

export async function deleteProject(projectId, deleteGithubRepo = true) {
  return fetchApi(`/projects/${projectId}?delete_github_repo=${deleteGithubRepo}`, {
    method: 'DELETE',
  });
}

export async function syncProjectToGithub(projectId) {
  return fetchApi(`/projects/${projectId}/sync-github`, {
    method: 'POST',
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

export async function fetchKnowledgeBases() {
  return fetchApi('/memory/knowledge-bases');
}

export async function createKnowledgeBase(name, type, desc = '') {
  return fetchApi('/memory/knowledge-bases', {
    method: 'POST',
    body: JSON.stringify({ name, type, desc }),
  });
}

export async function deleteKnowledgeBase(kbId) {
  return fetchApi(`/memory/knowledge-bases/${kbId}`, {
    method: 'DELETE',
  });
}

export async function searchMemory(query) {
  const params = new URLSearchParams({ q: query });
  return fetchApi(`/memory/search?${params.toString()}`);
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

export async function deletePlugin(pluginId) {
  return fetchApi(`/plugins/${pluginId}`, {
    method: 'DELETE',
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

// Google Workspace API (Gmail, Calendar, Drive)
export async function fetchGoogleStatus() {
  return fetchApi('/integrations/google/status');
}

export async function connectGoogle(credentials) {
  return fetchApi('/integrations/google/connect', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
}

export async function disconnectGoogle() {
  return fetchApi('/integrations/google/disconnect', {
    method: 'POST',
  });
}

export async function fetchGmailMessages(query = 'is:unread', limit = 10) {
  return fetchApi(`/integrations/google/gmail/messages?q=${encodeURIComponent(query)}&limit=${limit}`);
}

export async function sendGmailMessage(to, subject, body, threadId = null) {
  return fetchApi('/integrations/google/gmail/send', {
    method: 'POST',
    body: JSON.stringify({ to, subject, body, thread_id: threadId }),
  });
}

export async function fetchCalendarEvents(timeMin = null, timeMax = null, limit = 10) {
  const params = new URLSearchParams({ limit });
  if (timeMin) params.set('time_min', timeMin);
  if (timeMax) params.set('time_max', timeMax);
  return fetchApi(`/integrations/google/calendar/events?${params.toString()}`);
}

export async function createCalendarEvent(eventData) {
  return fetchApi('/integrations/google/calendar/events', {
    method: 'POST',
    body: JSON.stringify(eventData),
  });
}

export async function fetchDriveFiles(query = '', limit = 15) {
  const params = new URLSearchParams({ limit });
  if (query) params.set('q', query);
  return fetchApi(`/integrations/google/drive/files?${params.toString()}`);
}

export async function fetchSettings(section = null) {
  const endpoint = section ? `/settings/${section}` : '/settings';
  return fetchApi(endpoint);
}

export async function updateSettings(settings) {
  return fetchApi('/settings', {
    method: 'POST',
    body: JSON.stringify(settings),
  });
}

export async function resetSettings() {
  return fetchApi('/settings/reset', {
    method: 'POST',
  });
}

// OmniRoute Channel Integrations API
export async function fetchChannelsStatus() {
  return fetchApi('/channels/status');
}

export async function configureChannel(channel, config) {
  return fetchApi('/channels/config', {
    method: 'POST',
    body: JSON.stringify({ channel, config }),
  });
}

export async function disconnectChannel(channel) {
  return fetchApi('/channels/disconnect', {
    method: 'POST',
    body: JSON.stringify({ channel }),
  });
}

export async function sendChannelBroadcast(message) {
  return fetchApi('/channels/broadcast', {
    method: 'POST',
    body: JSON.stringify({ message }),
  });
}

export async function sendChannelMessage(channel, recipientId, text) {
  return fetchApi('/channels/send', {
    method: 'POST',
    body: JSON.stringify({ channel, recipient_id: recipientId, text }),
  });
}

export async function simulateChannelMessage(channel, message, sender = 'user', contextId = 'sim_session') {
  return fetchApi('/channels/simulate', {
    method: 'POST',
    body: JSON.stringify({ channel, message, sender, context_id: contextId }),
  });
}

// Notifications API
export async function fetchNotifications(limit = 50, type = null, unreadOnly = false) {
  const params = new URLSearchParams();
  if (limit) params.set('limit', limit);
  if (type && type !== 'all') params.set('type', type);
  if (unreadOnly) params.set('unread_only', 'true');
  const query = params.toString();
  return fetchApi(`/notifications${query ? `?${query}` : ''}`);
}

export async function markNotificationRead(id) {
  return fetchApi(`/notifications/${id}/read`, {
    method: 'POST',
  });
}

export async function markAllNotificationsRead() {
  return fetchApi('/notifications/mark-all-read', {
    method: 'POST',
  });
}

export async function deleteNotification(id) {
  return fetchApi(`/notifications/${id}`, {
    method: 'DELETE',
  });
}

export async function clearNotifications(readOnly = true) {
  return fetchApi('/notifications/clear', {
    method: 'POST',
    body: JSON.stringify({ read_only: readOnly }),
  });
}

export async function triggerTestToast(title = 'RETEH AI Assistant', message = 'Native Windows desktop notification dispatched.') {
  return fetchApi('/notifications/test-toast', {
    method: 'POST',
    body: JSON.stringify({ title, message }),
  });
}
// Storage System API (Folder browse, explorer open, cache cleaner)


export async function browseFolder(initialDir = '', title = 'Select Folder', mode = 'folder') {
  return fetchApi('/settings/browse-folder', {
    method: 'POST',
    body: JSON.stringify({ initial_dir: initialDir, title, mode }),
  });
}

export async function openFolder(folderPath) {
  return fetchApi('/settings/open-folder', {
    method: 'POST',
    body: JSON.stringify({ path: folderPath }),
  });
}

export async function clearCache() {
  return fetchApi('/settings/clear-cache', {
    method: 'POST',
  });
}


