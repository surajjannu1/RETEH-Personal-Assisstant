import { 
  Project, 
  ProjectCreatePayload, 
  ProjectUpdatePayload, 
  ProjectStats, 
  ProjectActivity 
} from '../types/project';

const API_BASE = '/api';

function getAuthHeaders(): HeadersInit {
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

export async function fetchProjects(owner?: string | null, member?: string | null): Promise<{
  projects: Project[];
  stats: ProjectStats[];
  activity: ProjectActivity[];
} | null> {
  try {
    const params = new URLSearchParams();
    if (owner && owner !== 'All') params.append('owner', owner);
    if (member && member !== 'All') params.append('member', member);

    const url = `${API_BASE}/projects${params.toString() ? `?${params.toString()}` : ''}`;
    const res = await fetch(url, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error('[ProjectService] fetchProjects error:', err);
    return null;
  }
}

export async function getProjectById(projectId: number): Promise<{ project: Project } | null> {
  try {
    const res = await fetch(`${API_BASE}/projects/${projectId}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error(`[ProjectService] getProjectById ${projectId} error:`, err);
    return null;
  }
}

export async function createProject(payload: ProjectCreatePayload): Promise<{ status: string; project: Project } | null> {
  try {
    const res = await fetch(`${API_BASE}/projects`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error('[ProjectService] createProject error:', err);
    return null;
  }
}

export async function updateProject(projectId: number, payload: ProjectUpdatePayload): Promise<{ status: string; project: Project } | null> {
  try {
    const res = await fetch(`${API_BASE}/projects/${projectId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error(`[ProjectService] updateProject ${projectId} error:`, err);
    return null;
  }
}

export async function deleteProject(projectId: number): Promise<{ status: string; deleted: boolean; id: number } | null> {
  try {
    const res = await fetch(`${API_BASE}/projects/${projectId}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error(`[ProjectService] deleteProject ${projectId} error:`, err);
    return null;
  }
}

export async function generateProjectPlan(projectId: number): Promise<{ status: string; project: Project } | null> {
  try {
    const res = await fetch(`${API_BASE}/projects/${projectId}/generate-plan`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error(`[ProjectService] generateProjectPlan ${projectId} error:`, err);
    return null;
  }
}

export async function executeProjectTask(projectId: number, taskId: number): Promise<{ status: string; project: Project; task_id: number; execution_result: string } | null> {
  try {
    const res = await fetch(`${API_BASE}/projects/${projectId}/tasks/${taskId}/execute`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error(`[ProjectService] executeProjectTask ${projectId} task ${taskId} error:`, err);
    return null;
  }
}

export async function bindProjectWorkspace(projectId: number, workspacePath: string, createIfMissing: boolean = true): Promise<{ status: string; workspacePath: string; project: Project } | null> {
  try {
    const res = await fetch(`${API_BASE}/projects/${projectId}/bind-workspace`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ workspacePath, create_if_missing: createIfMissing })
    });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error(`[ProjectService] bindProjectWorkspace ${projectId} error:`, err);
    return null;
  }
}

export async function fetchProjectWorkspaceFiles(projectId: number): Promise<{ bound: boolean; workspacePath: string; files: Array<{ name: string; filename: string; size: number; modified: string; extension: string }>; message?: string } | null> {
  try {
    const res = await fetch(`${API_BASE}/projects/${projectId}/workspace-files`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error(`[ProjectService] fetchProjectWorkspaceFiles ${projectId} error:`, err);
    return null;
  }
}

export async function fetchWorkspaceFileContent(projectId: number, filePath: string): Promise<{ name: string; filename: string; size: number; content: string } | null> {
  try {
    const res = await fetch(`${API_BASE}/projects/${projectId}/workspace-file-content?file_path=${encodeURIComponent(filePath)}`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error(`[ProjectService] fetchWorkspaceFileContent ${projectId} error:`, err);
    return null;
  }
}


