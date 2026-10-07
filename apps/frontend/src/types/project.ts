export type ProjectStatus = 'Planning' | 'In Progress' | 'Review' | 'Completed';
export type ProjectRole = 'owner' | 'admin' | 'editor' | 'viewer';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface ProjectTask {
  id: number;
  title: string;
  done: boolean;
  priority?: TaskPriority;
}

export interface ProjectMemberRole {
  email: string;
  role: ProjectRole;
}

export interface Project {
  id: number;
  name: string;
  description: string;
  desc?: string;
  status: ProjectStatus;
  progress: number;
  owner: string;
  created_at: string;
  updated_at: string;
  startDate?: string;
  updated?: string;
  dueDate?: string;
  tasks?: string;
  taskList?: ProjectTask[];
  members?: string[];
  memberRoles?: ProjectMemberRole[];
  notes?: string[];
  deliverables?: string[];
  brief?: string;
  attachments?: string[];
  workspacePath?: string;
  starred?: boolean;
  archived?: boolean;
}

export interface ProjectCreatePayload {
  name: string;
  description?: string;
  desc?: string;
  owner?: string;
  status?: ProjectStatus;
  progress?: number;
  dueDate?: string;
  members?: string[];
  memberRoles?: ProjectMemberRole[];
  taskList?: ProjectTask[];
  notes?: string[];
  deliverables?: string[];
  brief?: string;
  attachments?: string[];
  workspacePath?: string;
  starred?: boolean;
  archived?: boolean;
}

export interface ProjectUpdatePayload extends Partial<ProjectCreatePayload> {}

export interface ProjectStats {
  label: string;
  val: string;
  sub: string;
}

export interface ProjectActivity {
  id: string | number;
  project: string;
  action: string;
  detail: string;
  actor: string;
  time: string;
}
