import { fetchApi } from './api';

export async function getProjectById(projectId) {
  return fetchApi(`/projects/${projectId}`);
}

export async function updateProject(projectId, project) {
  return fetchApi(`/projects/${projectId}`, {
    method: 'PUT',
    body: JSON.stringify(project),
  });
}

export async function executeProjectTask(projectId, taskId) {
  return fetchApi(`/projects/${projectId}/tasks/${taskId}/execute`, {
    method: 'POST',
  });
}

export async function bindProjectWorkspace(projectId, workspacePath, createIfMissing = true) {
  return fetchApi(`/projects/${projectId}/bind-workspace`, {
    method: 'POST',
    body: JSON.stringify({ workspacePath, create_if_missing: createIfMissing }),
  });
}

export async function fetchProjectWorkspaceFiles(projectId) {
  return fetchApi(`/projects/${projectId}/workspace-files`);
}

export async function fetchWorkspaceFileContent(projectId, filePath) {
  return fetchApi(`/projects/${projectId}/workspace-file-content?file_path=${encodeURIComponent(filePath)}`);
}

let _gitStatusCache = null;
let _gitStatusCacheTime = 0;

export async function getGitStatus(force = false) {
  const now = Date.now();
  if (!force && _gitStatusCache && (now - _gitStatusCacheTime < 60000)) {
    return _gitStatusCache;
  }
  const res = await fetchApi('/projects/git-status');
  if (res) {
    _gitStatusCache = res;
    _gitStatusCacheTime = now;
  }
  return res;
}
