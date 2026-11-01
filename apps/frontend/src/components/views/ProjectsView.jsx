import React, { useState, useEffect, useRef } from 'react';
import { 
  fetchProjects, 
  createProject, 
  updateProject, 
  deleteProject, 
  uploadProjectAttachment, 
  downloadProjectAttachment, 
  deleteProjectAttachment
} from '../../services/api';
import { getGitStatus } from '../../services/projectService';
import { exportProjectToPdf } from '../../utils/projectPdfExport';
import { 
  Folder, 
  Search, 
  Plus, 
  SlidersHorizontal, 
  LayoutGrid, 
  List, 
  Trash2, 
  X, 
  Check, 
  Star, 
  Archive, 
  RotateCcw, 
  Edit3, 
  Sparkles, 
  Download, 
  Kanban, 
  FileText, 
  Loader2, 
  ChevronRight, 
  ChevronLeft, 
  Activity,
  FolderGit2,
  GitBranch,
  Calendar
} from 'lucide-react';

const getDefaultDueDate = (offsetDays = 30) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
};

const formatDateForInput = (val) => {
  if (!val) return getDefaultDueDate();
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
  const parsed = new Date(val);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString().split('T')[0];
  }
  return getDefaultDueDate();
};

const formatDisplayDate = (val) => {
  if (!val) return 'Not set';
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
    try {
      const [y, m, d] = val.split('-').map(Number);
      const date = new Date(y, m - 1, d);
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return val;
    }
  }
  return val;
};

export default function ProjectsView({ currentUser, onOpenProject }) {
  const [activeSubTab, setActiveSubTab] = useState('all');
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [ownerFilter, setOwnerFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [viewMode, setViewMode] = useState('list');
  const [projects, setProjects] = useState([]);
  const [projectTaskMap, setProjectTaskMap] = useState({});
  const [projectTaskDraft, setProjectTaskDraft] = useState('');
  const [taskPriorityDraft, setTaskPriorityDraft] = useState('medium');
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [editingTaskTitle, setEditingTaskTitle] = useState('');
  const [projectNoteDraft, setProjectNoteDraft] = useState('');
  const [projectDeliverableDraft, setProjectDeliverableDraft] = useState('');
  const [projectBriefDraft, setProjectBriefDraft] = useState('');
  const [projectAttachmentDraft, setProjectAttachmentDraft] = useState('');
  const [projectAttachmentFile, setProjectAttachmentFile] = useState(null);
  const [operationError, setOperationError] = useState('');
  const [activityFeed, setActivityFeed] = useState([]);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState(null);
  const [deletingProjectId, setDeletingProjectId] = useState(null);
  const [deleteRemoteRepo, setDeleteRemoteRepo] = useState(true);
  const [gitStatus, setGitStatus] = useState({ hostGitUsername: 'Reena-2005', hostGitEmail: '', githubConnected: false });
  const [projectForm, setProjectForm] = useState({
    name: '',
    desc: '',
    owner: 'Reena-2005',
    gitUsername: 'Reena-2005',
    createGithubRepo: true,
    githubToken: '',
    isPrivateRepo: false,
    dueDate: getDefaultDueDate(),
    status: 'In Progress',
    progress: '0',
    tasks: '0 / 5',
    members: 'Reena-2005',
    memberRoles: 'Reena-2005:admin'
  });
  const [editForm, setEditForm] = useState({
    name: '',
    desc: '',
    owner: 'Reena-2005',
    gitUsername: 'Reena-2005',
    githubRepoUrl: '',
    dueDate: getDefaultDueDate(),
    status: 'In Progress',
    progress: '0',
    tasks: '0 / 5',
    members: 'Reena-2005',
    memberRoles: 'Reena-2005:admin'
  });
  const [stats, setStats] = useState([
    { label: 'Total Projects', val: '0', sub: 'Active' },
    { label: 'Active Tasks', val: '0', sub: 'Pending' },
    { label: 'In Progress', val: '0', sub: 'Current' },
    { label: 'Completed', val: '0', sub: 'Total' },
  ]);

  useEffect(() => {
    getGitStatus().then(res => {
      if (res && res.hostGitUsername) {
        setGitStatus(res);
        setProjectForm(prev => ({
          ...prev,
          owner: prev.owner === 'Reena-2005' ? res.hostGitUsername : prev.owner,
          gitUsername: prev.gitUsername === 'Reena-2005' ? res.hostGitUsername : prev.gitUsername,
          members: prev.members === 'Reena-2005' ? res.hostGitUsername : prev.members,
          memberRoles: prev.memberRoles === 'Reena-2005:admin' ? `${res.hostGitUsername}:admin` : prev.memberRoles
        }));
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    async function loadData() {
      const userFilter = ownerFilter === 'All' ? null : ownerFilter;
      const res = await fetchProjects(userFilter, userFilter);
      if (res) {
        if (res.projects) {
          setProjects(res.projects);
          setProjectTaskMap(Object.fromEntries(res.projects.map(project => [project.id, Array.isArray(project.taskList) ? project.taskList : []])));
          setSelectedProjectId(previous => res.projects.some(project => project.id === previous) ? previous : (res.projects[0]?.id ?? null));
        }
        if (res.stats) setStats(res.stats);
        if (Array.isArray(res.activity)) {
          const deduped = [];
          res.activity.forEach(item => {
            const last = deduped[deduped.length - 1];
            if (!last || last.project !== item.project || last.detail !== item.detail) {
              deduped.push(item);
            }
          });
          setActivityFeed(deduped.slice(0, 5));
        }
      }
    }
    loadData();
  }, [ownerFilter, currentUser?.email]);

  const normalizeProjectStatus = (status) => {
    if (!status) return 'Planning';
    const s = String(status).trim().toLowerCase();
    if (s === 'completed' || s === 'done') return 'Completed';
    if (s === 'in progress' || s === 'in-progress' || s === 'progress') return 'In Progress';
    if (s === 'review' || s === 'in review') return 'Review';
    if (s === 'planning' || s === 'plan') return 'Planning';
    return status;
  };

  const isProjectArchived = (p) => p.archived === true || p.archived === 1 || p.archived === '1' || String(p.archived).toLowerCase() === 'true';

  useEffect(() => {
    // Dynamic stats update (counting active, non-archived projects)
    const activeProjects = projects.filter(p => !isProjectArchived(p));
    setStats([
      { label: 'Total Projects', val: `${activeProjects.length}`, sub: 'Active' },
      { label: 'Active Tasks', val: `${activeProjects.reduce((count, project) => count + (projectTaskMap[project.id] || []).filter(task => !task.done).length, 0)}`, sub: 'Pending' },
      { label: 'In Progress', val: `${activeProjects.filter(p => normalizeProjectStatus(p.status) === 'In Progress').length}`, sub: 'Current' },
      { label: 'Completed', val: `${activeProjects.filter(p => normalizeProjectStatus(p.status) === 'Completed').length}`, sub: 'Total' },
    ]);
  }, [projects, projectTaskMap]);

  const normalizeRole = (role) => {
    const normalized = (role || 'viewer').toLowerCase();
    return ['admin', 'editor', 'viewer'].includes(normalized) ? normalized : 'viewer';
  };

  const USERNAME_OR_EMAIL_REGEX = /^[a-zA-Z0-9_.-]+(@[a-zA-Z0-9_.-]+\.[a-zA-Z0-9_-]+)?$/;

  const parseMemberRoleInput = (rawInput, fallbackOwner = '') => {
    const entries = [];
    const values = String(rawInput || '')
      .split(',')
      .map(part => part.trim())
      .filter(Boolean);

    values.forEach((entry) => {
      const [userPart, rolePart] = entry.split(':').map(part => part.trim());
      const username = userPart || entry;
      if (!username || !USERNAME_OR_EMAIL_REGEX.test(username)) return;
      const role = rolePart ? normalizeRole(rolePart) : 'viewer';
      entries.push({ email: username, username, role });
    });

    if (fallbackOwner && USERNAME_OR_EMAIL_REGEX.test(fallbackOwner)) {
      const ownerEntry = entries.find(item => (item.username || item.email).toLowerCase() === fallbackOwner.toLowerCase());
      if (ownerEntry) ownerEntry.role = 'admin';
      else entries.push({ email: fallbackOwner, username: fallbackOwner, role: 'admin' });
    }

    const memberList = entries.map(item => item.username || item.email);
    const uniqueMembers = memberList.filter((m, index) => memberList.findIndex(item => item.toLowerCase() === m.toLowerCase()) === index);
    const uniqueRoles = uniqueMembers.map((m) => {
      const match = entries.find(item => (item.username || item.email).toLowerCase() === m.toLowerCase());
      return { email: m, username: m, role: match ? match.role : 'viewer' };
    });

    return {
      members: uniqueMembers,
      memberRoles: uniqueRoles,
    };
  };

  const memberRoleInputIsValid = (rawInput) => {
    const values = String(rawInput || '').split(',').map(value => value.trim()).filter(Boolean);
    if (values.length === 0) return true;
    return values.every((entry) => {
      const [username, role, extra] = entry.split(':').map(part => part.trim());
      return !extra && Boolean(username) && USERNAME_OR_EMAIL_REGEX.test(username) && (!role || ['admin', 'editor', 'viewer'].includes(role.toLowerCase()));
    });
  };

  const formatMemberRoleInput = (project) => {
    const rawRoles = Array.isArray(project?.memberRoles) ? project.memberRoles : [];
    if (rawRoles.length > 0) {
      return rawRoles.map(item => `${item.username || item.email}:${item.role || 'viewer'}`).join(', ');
    }

    const members = Array.isArray(project?.members) ? project.members : [];
    return members.map(member => `${member}:viewer`).join(', ');
  };

  const getProjectRoleForUser = (project, user) => {
    if (!project) return 'viewer';
    if (!user) return 'viewer';
    const normalizedUser = String(user.email || user.username || '').toLowerCase();
    const ownerName = String(project.gitUsername || project.owner || '').toLowerCase();
    if (ownerName === normalizedUser) return 'owner';

    const roleEntries = Array.isArray(project.memberRoles) ? project.memberRoles : [];
    const match = roleEntries.find(entry => String(entry.username || entry.email || '').toLowerCase() === normalizedUser);
    if (match && match.role) return String(match.role).toLowerCase();

    if (user.role === 'admin') return 'admin';

    return 'viewer';
  };

  const canManageProject = (project) => {
    if (!project) return false;
    if (!currentUser) return true;
    if (currentUser.role === 'admin') return true;
    const role = getProjectRoleForUser(project, currentUser);
    return ['owner', 'admin', 'editor'].includes(role);
  };

  const getRoleBadge = (role) => {
    const normalized = String(role || 'viewer').toLowerCase();
    const palette = {
      owner: { bg: 'rgba(99, 102, 241, 0.15)', text: '#b4c0ff' },
      admin: { bg: 'rgba(52, 211, 153, 0.12)', text: '#a7f3d0' },
      editor: { bg: 'rgba(250, 204, 21, 0.12)', text: '#fcd34d' },
      viewer: { bg: 'rgba(148, 163, 184, 0.12)', text: '#cbd5e1' },
    };
    const style = palette[normalized] || palette.viewer;
    return <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '999px', fontSize: '0.68rem', fontWeight: 600, background: style.bg, color: style.text }}>{normalized}</span>;
  };

  const resetProjectForm = () => {
    const defaultUser = gitStatus.hostGitUsername || 'Reena-2005';
    setProjectForm({
      name: '',
      desc: '',
      owner: defaultUser,
      gitUsername: defaultUser,
      createGithubRepo: true,
      githubToken: '',
      isPrivateRepo: false,
      dueDate: getDefaultDueDate(),
      status: 'In Progress',
      progress: '0',
      tasks: '0 / 5',
      members: defaultUser,
      memberRoles: `${defaultUser}:admin`
    });
  };

  const handleOpenCreateProjectModal = () => {
    resetProjectForm();
    setIsCreateModalOpen(true);
  };

  const handleCreateProjectSubmit = async (e) => {
    e.preventDefault();
    const name = projectForm.name.trim();
    if (!name) return;

    const gitUser = (projectForm.gitUsername || projectForm.owner || gitStatus.hostGitUsername || 'Reena-2005').trim();
    const collaboratorInput = projectForm.memberRoles || projectForm.members || '';
    const parsedMembers = parseMemberRoleInput(collaboratorInput, gitUser);
    if (collaboratorInput && !memberRoleInputIsValid(collaboratorInput)) {
      setOperationError('Enter collaborators as valid username:role entries (admin, editor, or viewer).');
      return;
    }
    const payload = {
      name,
      desc: projectForm.desc.trim() || 'New project',
      owner: gitUser,
      gitUsername: gitUser,
      createGithubRepo: Boolean(projectForm.createGithubRepo),
      githubToken: projectForm.githubToken ? projectForm.githubToken.trim() : null,
      isPrivateRepo: Boolean(projectForm.isPrivateRepo),
      dueDate: projectForm.dueDate || getDefaultDueDate(),
      status: projectForm.status || 'In Progress',
      members: parsedMembers.members,
      memberRoles: parsedMembers.memberRoles,
      taskList: []
    };

    const res = await createProject(payload);
    if (!res?.project) { setOperationError('Project could not be created. Check your connection and try again.'); return; }
    setProjects(prev => [res.project, ...prev]);
    setProjectTaskMap(prev => ({ ...prev, [res.project.id]: res.project.taskList || [] }));
    setSelectedProjectId(res.project.id);
    const repoText = res.project.githubRepoUrl ? ` linked to GitHub (${res.project.githubRepoUrl})` : '';
    pushActivity(res.project.name, 'created', `Project created${repoText} and ready for planning`);

    setIsCreateModalOpen(false);
    resetProjectForm();
  };

  const openEditProjectModal = (projectId) => {
    const project = projects.find(p => p.id === projectId);
    if (!project) return;

    const defaultOwner = project.gitUsername || project.owner || 'Reena-2005';
    setEditingProjectId(projectId);
    setEditForm({
      name: project.name || '',
      desc: project.desc || '',
      owner: defaultOwner,
      gitUsername: defaultOwner,
      githubRepoUrl: project.githubRepoUrl || '',
      dueDate: formatDateForInput(project.dueDate),
      status: project.status || 'In Progress',
      progress: String(project.progress || 0),
      tasks: project.tasks || '0 / 5',
      members: Array.isArray(project.members) ? project.members.join(', ') : defaultOwner,
      memberRoles: formatMemberRoleInput(project)
    });
    setIsEditModalOpen(true);
  };

  const handleSaveProjectEdit = async (e) => {
    e.preventDefault();
    if (!editingProjectId || !canManageProject(projects.find(p => p.id === editingProjectId))) return;

    const currentProj = projects.find(p => p.id === editingProjectId);
    const gitUser = (editForm.gitUsername || editForm.owner || currentProj?.gitUsername || currentProj?.owner || 'Reena-2005').trim();
    const parsedMembers = parseMemberRoleInput(editForm.memberRoles || editForm.members || gitUser, gitUser);
    if (!memberRoleInputIsValid(editForm.memberRoles || editForm.members || gitUser)) {
      setOperationError('Enter collaborators as valid username:role entries (admin, editor, or viewer).');
      return;
    }
    const payload = {
      name: editForm.name.trim() || 'Untitled Project',
      desc: editForm.desc.trim() || 'Updated project',
      owner: gitUser,
      gitUsername: gitUser,
      githubRepoUrl: editForm.githubRepoUrl || '',
      dueDate: editForm.dueDate || getDefaultDueDate(),
      status: editForm.status || 'In Progress',
      members: parsedMembers.members,
      memberRoles: parsedMembers.memberRoles,
      taskList: projectTaskMap[editingProjectId] || []
    };

    const res = await updateProject(editingProjectId, payload);
    if (!res?.project) { setOperationError('Project could not be saved. Check your connection and try again.'); return; }
    setProjects(prev => prev.map(p => p.id === editingProjectId ? res.project : p));
    setProjectTaskMap(prev => ({ ...prev, [editingProjectId]: res.project.taskList || [] }));
    pushActivity(res.project.name, 'updated', 'Project details were refreshed');

    setIsEditModalOpen(false);
    setEditingProjectId(null);
    setEditForm({
      name: '',
      desc: '',
      owner: '',
      gitUsername: '',
      githubRepoUrl: '',
      dueDate: getDefaultDueDate(),
      status: 'In Progress',
      progress: '0',
      tasks: '0 / 5',
      members: '',
      memberRoles: ''
    });
  };

  const handleDeleteProject = async (projectId, event) => {
    event?.stopPropagation();
    const project = projects.find(p => p.id === projectId);
    if (!project || !canManageProject(project)) return;

    setDeletingProjectId(projectId);
    setIsDeleteModalOpen(true);
  };

  const confirmDeleteProject = async () => {
    if (!deletingProjectId) return;

    const project = projects.find(p => p.id === deletingProjectId);
    const projectName = project?.name || 'Project';

    const res = await deleteProject(deletingProjectId, deleteRemoteRepo);
    if (res && res.deleted) {
      setProjects(prev => prev.filter(p => p.id !== deletingProjectId));
      setProjectTaskMap(prev => {
        const next = { ...prev };
        delete next[deletingProjectId];
        return next;
      });
      if (selectedProjectId === deletingProjectId) {
        setSelectedProjectId(null);
      }
      const remoteNote = res.githubRepoDeleted ? ' and remote GitHub repository' : '';
      pushActivity(projectName, 'deleted', `Project${remoteNote} was removed`);
      if (res.githubMessage) {
        setOperationError(res.githubMessage);
      }
    } else {
      setOperationError('Project could not be deleted. Check your connection and try again.');
    }

    setIsDeleteModalOpen(false);
    setDeletingProjectId(null);
  };

  const updateProjectFlag = async (project, flag, value) => {
    if (!canManageProject(project)) return;
    const res = await updateProject(project.id, { [flag]: value });
    if (!res?.project) {
      setOperationError(`Could not ${value ? 'update' : 'clear'} ${flag === 'starred' ? 'star' : 'archive'} status.`);
      return;
    }
    setProjects(prev => prev.map(item => item.id === project.id ? res.project : item));
  };

  const removeProjectItem = async (projectId, field, itemIdOrValue) => {
    const project = projects.find(item => item.id === projectId);
    if (!project || !canManageProject(project)) return;
    const values = field === 'taskList' ? (projectTaskMap[projectId] || []) : (project[field] || []);
    const nextItems = values.filter((item, index) => field === 'taskList' ? item.id !== itemIdOrValue : index !== itemIdOrValue);
    
    let extraFields = {};
    if (field === 'taskList') {
      const completedCount = nextItems.filter(t => t.done).length;
      const totalCount = nextItems.length;
      const computedProgress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
      extraFields = {
        progress: computedProgress,
        tasks: `${completedCount} / ${totalCount}`
      };
    }

    const res = await updateProject(projectId, { ...project, [field]: nextItems, ...extraFields });
    if (!res?.project) { setOperationError('Could not remove this project item.'); return; }
    setProjects(prev => prev.map(item => item.id === projectId ? res.project : item));
    if (field === 'taskList') setProjectTaskMap(prev => ({ ...prev, [projectId]: res.project.taskList || [] }));
  };

  const removeAttachment = async (projectId, fileName) => {
    const res = await deleteProjectAttachment(projectId, fileName);
    if (!res?.project) { setOperationError('Could not remove this attachment.'); return; }
    setProjects(prev => prev.map(item => item.id === projectId ? res.project : item));
  };

  const downloadAttachment = async (projectId, fileName) => {
    const downloaded = await downloadProjectAttachment(projectId, fileName);
    if (!downloaded) setOperationError('Attachment download failed. Check that the file still exists and try again.');
  };

  const pushActivity = (projectName, action, detail) => {
    setActivityFeed(prev => {
      if (prev.length > 0 && prev[0].project === projectName && prev[0].detail === detail) {
        return prev;
      }
      return [
        {
          id: `${projectName}-${action}-${Date.now()}`,
          project: projectName,
          action,
          detail,
          actor: currentUser?.email || 'You',
          time: 'just now',
        },
        ...prev,
      ].slice(0, 5);
    });
  };

  useEffect(() => {
    setProjectTaskMap(prev => {
      const next = { ...prev };
      projects.forEach(project => {
        if (!next[project.id]) {
          next[project.id] = Array.isArray(project.taskList) ? project.taskList : [];
        }
      });
      return next;
    });
  }, [projects]);

  const toggleProjectTask = async (projectId, taskId) => {
    const project = projects.find(p => p.id === projectId);
    if (!project || !canManageProject(project)) return;

    const nextTasks = (projectTaskMap[projectId] || []).map(task =>
      task.id === taskId ? { ...task, done: !task.done } : task
    );

    const completedCount = nextTasks.filter(task => task.done).length;
    const totalCount = nextTasks.length;
    const computedProgress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    let nextStatus = project.status;
    if (totalCount > 0 && completedCount === totalCount) {
      nextStatus = 'Completed';
    } else if (completedCount > 0 && completedCount < totalCount) {
      nextStatus = 'In Progress';
    } else if (completedCount === 0 && totalCount > 0 && normalizeProjectStatus(project.status) === 'Completed') {
      nextStatus = 'Planning';
    }

    const res = await updateProject(projectId, {
      ...project,
      status: nextStatus,
      taskList: nextTasks,
      members: Array.isArray(project.members) ? project.members : [project.owner || 'User'],
      progress: computedProgress,
      tasks: `${completedCount} / ${totalCount}`
    });
    if (!res?.project) { setOperationError('Task update failed.'); return; }
    setProjects(prev => prev.map(item => item.id === projectId ? res.project : item));
    setProjectTaskMap(prev => ({ ...prev, [projectId]: res.project.taskList || [] }));
    pushActivity(project.name, 'task updated', `${completedCount} of ${totalCount} tasks complete (${computedProgress}%)`);
  };

  const addProjectTask = async (projectId) => {
    const project = projects.find(p => p.id === projectId);
    if (!project || !canManageProject(project)) return;
    const title = projectTaskDraft.trim();
    if (!title) return;

    const nextTasks = [
      ...(projectTaskMap[projectId] || []),
      { id: Date.now(), title, done: false, priority: taskPriorityDraft || 'medium' }
    ];

    const completedCount = nextTasks.filter(task => task.done).length;
    const totalCount = nextTasks.length;
    const computedProgress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    let nextStatus = project.status;
    if (normalizeProjectStatus(project.status) === 'Completed' && completedCount < totalCount) {
      nextStatus = 'In Progress';
    }

    const res = await updateProject(projectId, {
      ...project,
      status: nextStatus,
      taskList: nextTasks,
      members: Array.isArray(project.members) ? project.members : [project.owner || 'User'],
      progress: computedProgress,
      tasks: `${completedCount} / ${totalCount}`
    });
    if (!res?.project) { setOperationError('Task could not be added.'); return; }
    setProjects(prev => prev.map(item => item.id === projectId ? res.project : item));
    setProjectTaskMap(prev => ({ ...prev, [projectId]: res.project.taskList || [] }));
    setProjectTaskDraft('');
    setEditingTaskId(null);
    setEditingTaskTitle('');
    pushActivity(project.name, 'task added', `Added task: ${title}`);
  };

  const cycleTaskPriority = async (projectId, taskId) => {
    const project = projects.find(p => p.id === projectId);
    if (!project || !canManageProject(project)) return;
    const priorityOrder = ['low', 'medium', 'high'];
    const nextTasks = (projectTaskMap[projectId] || []).map(task => {
      if (task.id === taskId) {
        const currentIdx = priorityOrder.indexOf(task.priority || 'medium');
        const nextPriority = priorityOrder[(currentIdx + 1) % priorityOrder.length];
        return { ...task, priority: nextPriority };
      }
      return task;
    });

    const res = await updateProject(projectId, { ...project, taskList: nextTasks });
    if (!res?.project) { setOperationError('Could not update task priority.'); return; }
    setProjects(prev => prev.map(item => item.id === projectId ? res.project : item));
    setProjectTaskMap(prev => ({ ...prev, [projectId]: res.project.taskList || [] }));
  };

  const changeProjectStatus = async (projectId, newStatus) => {
    const project = projects.find(p => p.id === projectId);
    if (!project || !canManageProject(project)) return;
    const normalized = normalizeProjectStatus(newStatus);
    const updatedPayload = {
      ...project,
      status: normalized,
      ...(normalized === 'Completed' && (project.progress || 0) < 100 ? { progress: 100 } : {})
    };
    const res = await updateProject(projectId, updatedPayload);
    if (!res?.project) { setOperationError(`Could not update project status to ${newStatus}.`); return; }
    setProjects(prev => prev.map(p => p.id === projectId ? res.project : p));
    if (res.project.taskList) {
      setProjectTaskMap(prev => ({ ...prev, [projectId]: res.project.taskList }));
    }
    pushActivity(project.name, 'status updated', `Status changed to ${normalized}`);
  };

  const handleExportProjectSummary = (project) => {
    if (!project) return;
    const tasks = projectTaskMap[project.id] || project.taskList || [];
    exportProjectToPdf(project, tasks);
  };

  const saveTaskTitle = async (projectId) => {
    const project = projects.find(item => item.id === projectId);
    const title = editingTaskTitle.trim();
    if (!project || !canManageProject(project) || !title) return;
    const nextTasks = (projectTaskMap[projectId] || []).map(task => task.id === editingTaskId ? { ...task, title } : task);
    const res = await updateProject(projectId, { ...project, taskList: nextTasks });
    if (!res?.project) { setOperationError('Task could not be updated.'); return; }
    setProjects(prev => prev.map(item => item.id === projectId ? res.project : item));
    setProjectTaskMap(prev => ({ ...prev, [projectId]: res.project.taskList || [] }));
    setEditingTaskId(null);
    setEditingTaskTitle('');
  };

  const addProjectNote = async (projectId) => {
    const project = projects.find(p => p.id === projectId);
    if (!project || !canManageProject(project)) return;
    const note = projectNoteDraft.trim();
    if (!note) return;

    const nextNotes = [...(Array.isArray(project.notes) ? project.notes : []), note];
    const res = await updateProject(projectId, {
      ...project,
      notes: nextNotes,
      deliverables: Array.isArray(project.deliverables) ? project.deliverables : [],
      members: Array.isArray(project.members) ? project.members : [project.owner || 'User'],
      taskList: projectTaskMap[projectId] || []
    });
    if (!res?.project) { setOperationError('Note could not be saved.'); return; }
    setProjects(prev => prev.map(p => p.id === projectId ? res.project : p));
    setProjectNoteDraft('');
    pushActivity(project.name, 'note added', `Added note: ${note}`);
  };

  const addProjectDeliverable = async (projectId) => {
    const project = projects.find(p => p.id === projectId);
    if (!project || !canManageProject(project)) return;
    const deliverable = projectDeliverableDraft.trim();
    if (!deliverable) return;

    const nextDeliverables = [...(Array.isArray(project.deliverables) ? project.deliverables : []), deliverable];
    const res = await updateProject(projectId, {
      ...project,
      deliverables: nextDeliverables,
      notes: Array.isArray(project.notes) ? project.notes : [],
      members: Array.isArray(project.members) ? project.members : [project.owner || 'User'],
      taskList: projectTaskMap[projectId] || []
    });
    if (!res?.project) { setOperationError('Deliverable could not be saved.'); return; }
    setProjects(prev => prev.map(p => p.id === projectId ? res.project : p));
    setProjectDeliverableDraft('');
    pushActivity(project.name, 'deliverable added', `Added deliverable: ${deliverable}`);
  };

  const saveProjectBrief = async (projectId) => {
    const project = projects.find(p => p.id === projectId);
    if (!project || !canManageProject(project)) return;

    const nextBrief = projectBriefDraft.trim();
    const res = await updateProject(projectId, {
      ...project,
      brief: nextBrief,
      notes: Array.isArray(project.notes) ? project.notes : [],
      deliverables: Array.isArray(project.deliverables) ? project.deliverables : [],
      attachments: Array.isArray(project.attachments) ? project.attachments : [],
      members: Array.isArray(project.members) ? project.members : [project.owner || 'User'],
      taskList: projectTaskMap[projectId] || []
    });
    if (!res?.project) { setOperationError('Brief could not be saved.'); return; }
    setProjects(prev => prev.map(p => p.id === projectId ? res.project : p));
    pushActivity(project.name, 'brief updated', 'Project brief was refreshed');
  };

  const addProjectAttachment = async (projectId) => {
    const project = projects.find(p => p.id === projectId);
    if (!project || !canManageProject(project)) return;
    if (!projectAttachmentFile) { setOperationError('Choose a file to upload first.'); return; }
    const fileName = projectAttachmentFile.name;
    const uploaded = await uploadProjectAttachment(projectId, projectAttachmentFile);
    if (!uploaded?.project) { setOperationError('File upload failed. Check your connection and try again.'); return; }
    setProjects(prev => prev.map(p => p.id === projectId ? uploaded.project : p));
    setProjectAttachmentDraft('');
    setProjectAttachmentFile(null);
    pushActivity(project.name, 'attachment added', `Uploaded file: ${fileName}`);
  };

  const handleProjectAttachmentFileSelect = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setProjectAttachmentFile(file);
    setProjectAttachmentDraft(file.name);
  };

  const ownerOptions = ['All', ...new Set(projects.map(project => project.owner || 'User'))];
  const filteredProjects = projects.filter(p => {
    const isArchived = p.archived === true || p.archived === 1 || p.archived === '1' || String(p.archived).toLowerCase() === 'true';
    const isStarred = p.starred === true || p.starred === 1 || p.starred === '1' || String(p.starred).toLowerCase() === 'true';
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesOwner = ownerFilter === 'All' || (p.owner || 'User') === ownerFilter;
    const matchesStatus = statusFilter === 'All' || normalizeProjectStatus(p.status).toLowerCase() === statusFilter.toLowerCase();
    const matchesTab = activeSubTab === 'all' ? !isArchived
      : activeSubTab === 'starred' ? isStarred && !isArchived
      : activeSubTab === 'archived' ? isArchived
      : !isArchived;
    return matchesSearch && matchesOwner && matchesStatus && matchesTab;
  }).sort((a, b) => activeSubTab === 'recent'
    ? (Date.parse(b.updated) || b.id) - (Date.parse(a.updated) || a.id)
    : b.id - a.id);

  const selectedProject = filteredProjects.find(p => p.id === selectedProjectId) || (filteredProjects.length > 0 ? filteredProjects[0] : null);
  const selectedProjectBriefRef = useRef(selectedProject?.brief || '');
  selectedProjectBriefRef.current = selectedProject?.brief || '';
  const currentUserProjectRole = selectedProject ? getProjectRoleForUser(selectedProject, currentUser) : 'viewer';
  const canEditSelectedProject = selectedProject ? canManageProject(selectedProject) : false;
  const selectedProjectTasks = selectedProject ? (projectTaskMap[selectedProject.id] || []) : [];
  const selectedProjectNotes = selectedProject && Array.isArray(selectedProject.notes) ? selectedProject.notes : [];
  const selectedProjectDeliverables = selectedProject && Array.isArray(selectedProject.deliverables) ? selectedProject.deliverables : [];
  const selectedProjectAttachments = selectedProject && Array.isArray(selectedProject.attachments) ? selectedProject.attachments : [];
  useEffect(() => {
    setProjectBriefDraft(selectedProjectBriefRef.current);
    setProjectTaskDraft('');
    setEditingTaskId(null);
    setEditingTaskTitle('');
    setProjectNoteDraft('');
    setProjectDeliverableDraft('');
    setProjectAttachmentDraft('');
    setProjectAttachmentFile(null);
  }, [selectedProjectId, selectedProject?.id]);

  const renderStatusBadge = (project) => {
    const currentStatus = normalizeProjectStatus(project?.status);
    const palette = {
      'In Progress': { bg: 'rgba(99, 102, 241, 0.15)', text: '#818cf8', border: 'rgba(99, 102, 241, 0.35)' },
      'Review': { bg: 'rgba(245, 158, 11, 0.15)', text: '#fbbf24', border: 'rgba(245, 158, 11, 0.35)' },
      'Planning': { bg: 'rgba(148, 163, 184, 0.15)', text: '#cbd5e1', border: 'rgba(148, 163, 184, 0.35)' },
      'Completed': { bg: 'rgba(16, 185, 129, 0.15)', text: '#34d399', border: 'rgba(16, 185, 129, 0.35)' },
    };
    const style = palette[currentStatus] || palette['Planning'];

    return (
      <span 
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          background: style.bg,
          color: style.text,
          border: `1px solid ${style.border}`,
          padding: '4px 12px',
          borderRadius: '999px',
          fontSize: '0.75rem',
          fontWeight: 600,
          userSelect: 'none'
        }}
        title={`Status: ${currentStatus}`}
      >
        <span style={{ fontSize: '0.8rem', lineHeight: 1 }}>•</span>
        <span>{currentStatus}</span>
      </span>
    );
  };

  const getStatusBadge = (status) => {
    const currentStatus = normalizeProjectStatus(status);
    const palette = {
      'In Progress': { bg: 'rgba(99, 102, 241, 0.15)', text: '#818cf8', border: 'rgba(99, 102, 241, 0.35)' },
      'Review': { bg: 'rgba(245, 158, 11, 0.15)', text: '#fbbf24', border: 'rgba(245, 158, 11, 0.35)' },
      'Planning': { bg: 'rgba(148, 163, 184, 0.15)', text: '#cbd5e1', border: 'rgba(148, 163, 184, 0.35)' },
      'Completed': { bg: 'rgba(16, 185, 129, 0.15)', text: '#34d399', border: 'rgba(16, 185, 129, 0.35)' },
    };
    const style = palette[currentStatus] || palette['Planning'];
    return (
      <span className="badge" style={{ background: style.bg, color: style.text, border: `1px solid ${style.border}` }}>
        • {currentStatus}
      </span>
    );
  };

  return (
    <div style={{ padding: '24px', flex: 1, display: 'flex', gap: '24px', overflowY: 'auto', minHeight: 0, height: '100%' }}>
      {/* Main Table Column */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px', minHeight: 0 }}>
        {/* Top Header & New Button */}
        {operationError && <div role="alert" style={{ color: '#fca5a5', fontSize: '0.85rem' }}>{operationError}<button type="button" onClick={() => setOperationError('')} style={{ marginLeft: 10 }}>Dismiss</button></div>}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
            {['all', 'starred', 'recent', 'archived'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveSubTab(tab)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: activeSubTab === tab ? 'var(--text-primary)' : 'var(--text-muted)',
                  fontWeight: activeSubTab === tab ? 600 : 400,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  paddingBottom: '4px',
                  borderBottom: activeSubTab === tab ? '2px solid var(--accent-indigo)' : '2px solid transparent'
                }}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)} Projects
              </button>
            ))}
          </div>

          <button className="btn btn-primary" onClick={handleOpenCreateProjectModal}>
            <Plus size={16} /> New Project
          </button>
        </div>

        {/* 4 Stat Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px' }}>
          {stats.map((s, idx) => (
            <div key={idx} className="glass-card" style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{s.label}</span>
              <div style={{ fontSize: '1.45rem', fontWeight: 700 }}>{s.val}</div>
              <span style={{ fontSize: '0.72rem', color: 'var(--accent-primary)' }}>• {s.sub}</span>
            </div>
          ))}
        </div>

        {/* Filter Controls Bar */}
        <div className="glass-card" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '300px' }}>
            <Search size={16} color="var(--text-muted)" />
            <input
              type="text"
              placeholder="Search projects..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: '0.85rem', width: '100%' }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
              <span>Owner</span>
              <select
                value={ownerFilter}
                onChange={(e) => setOwnerFilter(e.target.value)}
                style={{ background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', borderRadius: '8px', padding: '6px 8px' }}
              >
                {ownerOptions.map((owner) => (
                  <option key={owner} value={owner}>{owner}</option>
                ))}
              </select>
            </label>
            <label style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
              <span className="sr-only">Filter by status</span>
              <select aria-label="Filter by status" value={statusFilter} onChange={event => setStatusFilter(event.target.value)} style={{ background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', borderRadius: '8px', padding: '6px 8px' }}>
                {['All', 'Planning', 'In Progress', 'Review', 'Completed'].map(status => <option key={status} value={status}>{status === 'All' ? 'All statuses' : status}</option>)}
              </select>
            </label>
            <button className="btn-icon" aria-label="Kanban view" title="Kanban view" onClick={() => setViewMode('kanban')} style={{ color: viewMode === 'kanban' ? 'var(--accent-indigo)' : 'var(--text-secondary)' }}><Kanban size={16} /></button>
            <button className="btn-icon" aria-label="Grid view" title="Grid view" onClick={() => setViewMode('grid')} style={{ color: viewMode === 'grid' ? 'var(--accent-indigo)' : 'var(--text-secondary)' }}><LayoutGrid size={16} /></button>
            <button className="btn-icon" aria-label="List view" title="List view" onClick={() => setViewMode('list')} style={{ color: viewMode === 'list' ? 'var(--accent-indigo)' : 'var(--text-secondary)' }}><List size={16} /></button>
          </div>
        </div>

        {/* Projects View Renderers: List, Grid, or Kanban */}
        {viewMode === 'list' && (
          <div className="glass-card" style={{ overflowX: 'auto', overflowY: 'auto', maxHeight: 'calc(100vh - 310px)', minHeight: '200px', borderRadius: '12px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead style={{ position: 'sticky', top: 0, background: 'rgba(15, 23, 42, 0.95)', backdropFilter: 'blur(8px)', zIndex: 2 }}>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Project Name</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Status</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Progress</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Tasks</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500 }}>Updated</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProjects.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                      No projects found. Click <strong>+ New Project</strong> to create your first project.
                    </td>
                  </tr>
                ) : (
                  filteredProjects.map(p => {
                    const isSelected = selectedProjectId === p.id;
                    return (
                      <tr 
                        key={p.id}
                        onClick={() => setSelectedProjectId(p.id)}
                        style={{
                          borderBottom: '1px solid var(--border-color)',
                          background: isSelected ? 'rgba(99, 102, 241, 0.08)' : 'transparent',
                          cursor: 'pointer',
                          transition: 'background 0.15s ease'
                        }}
                      >
                        <td style={{ padding: '11px 16px' }}>
                          <div 
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onOpenProject) onOpenProject(p.id);
                            }}
                            style={{ 
                              display: 'flex', 
                              alignItems: 'center', 
                              gap: '12px',
                              cursor: 'pointer',
                              width: 'fit-content'
                            }}
                            title="Open project details"
                          >
                            <div style={{ padding: '7px', borderRadius: '8px', background: 'rgba(99, 102, 241, 0.15)', color: 'var(--accent-indigo)' }}>
                              <Folder size={18} />
                            </div>
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <div 
                                  style={{ 
                                    fontWeight: 600, 
                                    color: 'var(--text-primary)',
                                    transition: 'color 0.15s ease'
                                  }}
                                  onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--accent-indigo)'; }}
                                  onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-primary)'; }}
                                >
                                  {p.name}
                                </div>
                              </div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                {p.gitUsername ? <span style={{ color: 'var(--text-secondary)' }}>@{p.gitUsername}</span> : null}
                                <span>{p.desc}</span>
                                {p.githubRepoUrl && (
                                  <a
                                    href={p.githubRepoUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '3px',
                                      fontSize: '0.7rem',
                                      color: 'var(--accent-indigo)',
                                      textDecoration: 'none',
                                      padding: '1px 6px',
                                      borderRadius: '4px',
                                      background: 'rgba(99, 102, 241, 0.1)',
                                      border: '1px solid rgba(99, 102, 241, 0.25)'
                                    }}
                                    title={`GitHub: ${p.githubRepoUrl}`}
                                  >
                                    <FolderGit2 size={11} /> GitHub ↗
                                  </a>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: '11px 16px' }}>{renderStatusBadge(p)}</td>
                        <td style={{ padding: '11px 16px', width: '160px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div style={{ flex: 1, height: '6px', borderRadius: '3px', background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                              <div style={{ width: `${p.progress || 0}%`, height: '100%', background: (p.progress || 0) === 100 ? 'var(--accent-emerald)' : 'var(--accent-indigo)' }} />
                            </div>
                            <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>{p.progress || 0}%</span>
                          </div>
                        </td>
                        <td style={{ padding: '11px 16px', color: 'var(--text-secondary)' }}>{p.tasks || '0 / 0'}</td>
                        <td style={{ padding: '11px 16px', color: 'var(--text-muted)' }}>{p.updated || 'Recently'}</td>
                        <td style={{ padding: '11px 16px', textAlign: 'right' }}>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                            <button
                              className="btn-icon"
                              onClick={(e) => { e.stopPropagation(); if (canManageProject(p)) openEditProjectModal(p.id); }}
                              title={canManageProject(p) ? 'Edit project' : 'Read-only access'}
                              disabled={!canManageProject(p)}
                              style={{ opacity: canManageProject(p) ? 1 : 0.5, cursor: canManageProject(p) ? 'pointer' : 'not-allowed' }}
                            >
                              <SlidersHorizontal size={16} />
                            </button>
                            <button
                              className="btn-icon"
                              onClick={(e) => handleDeleteProject(p.id, e)}
                              title={canManageProject(p) ? 'Delete project' : 'Read-only access'}
                              disabled={!canManageProject(p)}
                              style={{ opacity: canManageProject(p) ? 1 : 0.5, cursor: canManageProject(p) ? 'pointer' : 'not-allowed' }}
                            >
                              <Trash2 size={16} />
                            </button>
                            <button className="btn-icon" aria-label={p.starred ? 'Unstar project' : 'Star project'} title={p.starred ? 'Unstar project' : 'Star project'} disabled={!canManageProject(p)} onClick={event => { event.stopPropagation(); updateProjectFlag(p, 'starred', !p.starred); }}>
                              <Star size={16} fill={p.starred ? 'currentColor' : 'none'} />
                            </button>
                            <button className="btn-icon" aria-label={p.archived ? 'Restore project' : 'Archive project'} title={p.archived ? 'Restore project' : 'Archive project'} disabled={!canManageProject(p)} onClick={event => { event.stopPropagation(); updateProjectFlag(p, 'archived', !p.archived); }}>
                              {p.archived ? <RotateCcw size={16} /> : <Archive size={16} />}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {viewMode === 'grid' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '14px' }}>
            {filteredProjects.length === 0 ? (
              <div className="glass-card" style={{ padding: 24, color: 'var(--text-muted)' }}>No projects match these filters.</div>
            ) : (
              filteredProjects.map(project => (
                <article key={project.id} className="glass-card" onClick={() => setSelectedProjectId(project.id)} style={{ padding: 16, cursor: 'pointer', border: selectedProjectId === project.id ? '1px solid var(--accent-indigo)' : '1px solid var(--border-color)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: 8 }}>
                    <div 
                      onClick={(event) => {
                        event.stopPropagation();
                        if (onOpenProject) onOpenProject(project.id);
                      }}
                      style={{ cursor: 'pointer' }}
                      title="Open project details"
                    >
                      <h3 
                        style={{ margin: 0, fontSize: '0.95rem', transition: 'color 0.15s ease' }}
                        onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--accent-indigo)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-primary)'; }}
                      >
                        {project.name}
                      </h3>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', margin: '4px 0 0 0' }}>{project.desc}</p>
                      {project.githubRepoUrl && (
                        <div style={{ marginTop: '6px' }}>
                          <a
                            href={project.githubRepoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontSize: '0.7rem',
                              color: 'var(--accent-indigo)',
                              textDecoration: 'none',
                              padding: '2px 7px',
                              borderRadius: '4px',
                              background: 'rgba(99, 102, 241, 0.1)',
                              border: '1px solid rgba(99, 102, 241, 0.25)'
                            }}
                            title={`GitHub: ${project.githubRepoUrl}`}
                          >
                            <FolderGit2 size={11} /> GitHub Repo ↗
                          </a>
                        </div>
                      )}
                    </div>
                    {project.starred && <Star size={15} fill="currentColor" color="var(--accent-indigo)" />}
                  </div>
                  <div style={{ marginTop: 8 }}>{renderStatusBadge(project)}</div>
                  <div style={{ marginTop: 12, color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{project.tasks} tasks · {project.progress || 0}% complete</div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 12 }}>
                    {canManageProject(project) && <>
                      <button className="btn-icon" aria-label="Edit project" title="Edit project" onClick={event => { event.stopPropagation(); openEditProjectModal(project.id); }}><SlidersHorizontal size={15} /></button>
                      <button className="btn-icon" aria-label={project.starred ? 'Unstar project' : 'Star project'} title={project.starred ? 'Unstar project' : 'Star project'} onClick={event => { event.stopPropagation(); updateProjectFlag(project, 'starred', !project.starred); }}><Star size={15} fill={project.starred ? 'currentColor' : 'none'} /></button>
                      <button className="btn-icon" aria-label={project.archived ? 'Restore project' : 'Archive project'} title={project.archived ? 'Restore project' : 'Archive project'} onClick={event => { event.stopPropagation(); updateProjectFlag(project, 'archived', !project.archived); }}>{project.archived ? <RotateCcw size={15} /> : <Archive size={15} />}</button>
                      <button className="btn-icon" aria-label="Delete project" title="Delete project" onClick={event => handleDeleteProject(project.id, event)}><Trash2 size={15} /></button>
                    </>}
                  </div>
                </article>
              ))
            )}
          </div>
        )}

        {viewMode === 'kanban' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px', alignItems: 'start' }}>
            {['Planning', 'In Progress', 'Review', 'Completed'].map((columnStatus) => {
              const columnProjects = filteredProjects.filter(p => p.status === columnStatus);
              const statusOrder = ['Planning', 'In Progress', 'Review', 'Completed'];
              const colIdx = statusOrder.indexOf(columnStatus);

              return (
                <div key={columnStatus} className="glass-card" style={{ padding: '14px', minHeight: '380px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{columnStatus}</span>
                      <span style={{ fontSize: '0.7rem', padding: '1px 7px', borderRadius: '10px', background: 'rgba(255,255,255,0.06)', color: 'var(--text-secondary)' }}>
                        {columnProjects.length}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                    {columnProjects.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '24px 8px', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                        No projects in {columnStatus}
                      </div>
                    ) : (
                      columnProjects.map((p) => {
                        const isSelected = selectedProjectId === p.id;
                        return (
                          <div
                            key={p.id}
                            onClick={() => setSelectedProjectId(p.id)}
                            style={{
                              padding: '12px',
                              borderRadius: '8px',
                              background: isSelected ? 'rgba(99, 102, 241, 0.12)' : 'rgba(255, 255, 255, 0.03)',
                              border: isSelected ? '1px solid var(--accent-indigo)' : '1px solid var(--border-color)',
                              cursor: 'pointer',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '8px',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                              <div 
                                style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)', cursor: 'pointer', transition: 'color 0.15s ease' }}
                                onClick={(e) => { e.stopPropagation(); if (onOpenProject) onOpenProject(p.id); }}
                                onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--accent-indigo)'; }}
                                onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-primary)'; }}
                                title="Open project details"
                              >
                                {p.name}
                              </div>
                              {p.starred && <Star size={13} fill="currentColor" color="var(--accent-indigo)" />}
                            </div>
                            <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--text-muted)', lineClamp: 2, display: '-webkit-box', WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                              {p.desc || 'No description'}
                            </p>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                              <div style={{ flex: 1, height: '4px', borderRadius: '2px', background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                                <div style={{ width: `${p.progress || 0}%`, height: '100%', background: (p.progress || 0) === 100 ? 'var(--accent-emerald)' : 'var(--accent-indigo)' }} />
                              </div>
                              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{p.progress || 0}%</span>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px', paddingTop: '6px', borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                              <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{p.tasks || '0 / 0'} tasks</span>
                              
                              <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                                {canManageProject(p) && (
                                  <>
                                    {colIdx > 0 && (
                                      <button
                                        type="button"
                                        className="btn-icon"
                                        style={{ padding: '3px' }}
                                        title={`Move back to ${statusOrder[colIdx - 1]}`}
                                        onClick={(e) => { e.stopPropagation(); changeProjectStatus(p.id, statusOrder[colIdx - 1]); }}
                                      >
                                        <ChevronLeft size={13} />
                                      </button>
                                    )}
                                    {colIdx < statusOrder.length - 1 && (
                                      <button
                                        type="button"
                                        className="btn-icon"
                                        style={{ padding: '3px' }}
                                        title={`Move forward to ${statusOrder[colIdx + 1]}`}
                                        onClick={(e) => { e.stopPropagation(); changeProjectStatus(p.id, statusOrder[colIdx + 1]); }}
                                      >
                                        <ChevronRight size={13} />
                                      </button>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Column: Clean Recent Activity */}
      <div style={{ width: '320px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div className="glass-card" style={{ padding: '20px', flex: 1 }}>
          <h4 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Activity size={16} color="var(--accent-indigo)" /> Recent Activity
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.8rem' }}>
            {activityFeed.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>No recent project activity yet.</div>
            ) : (
              activityFeed.slice(0, 5).map(item => (
                <div key={item.id} style={{ borderLeft: '2px solid var(--accent-emerald)', paddingLeft: '10px' }}>
                  <div style={{ fontWeight: 500 }}>{item.project}</div>
                  <div style={{ color: 'var(--text-secondary)', marginTop: '2px' }}>{item.action}</div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '2px' }}>{item.detail} · {item.actor || 'You'} · {item.time}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {isDeleteModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0, 0, 0, 0.75)', backdropFilter: 'blur(8px)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', overflowY: 'auto' }} onClick={() => { setIsDeleteModalOpen(false); setDeletingProjectId(null); }}>
          <div className="glass-card" style={{ width: '100%', maxWidth: '420px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px', border: '1px solid rgba(239, 68, 68, 0.4)', boxSizing: 'border-box' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ padding: '8px', borderRadius: '8px', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171' }}>
                  <Trash2 size={20} />
                </div>
                <h2 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Delete Project</h2>
              </div>
              <button type="button" className="btn-icon" onClick={() => { setIsDeleteModalOpen(false); setDeletingProjectId(null); }}><X size={18} /></button>
            </div>

            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
              Are you sure you want to delete <strong>{projects.find(p => p.id === deletingProjectId)?.name || 'this project'}</strong>? This action cannot be undone.
            </p>

            {Boolean(projects.find(p => p.id === deletingProjectId)?.githubRepoUrl) && (
              <label style={{ display: 'flex', alignItems: 'center', gap: '9px', fontSize: '0.8rem', color: 'var(--text-primary)', background: 'rgba(239, 68, 68, 0.08)', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.25)', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={deleteRemoteRepo}
                  onChange={(e) => setDeleteRemoteRepo(e.target.checked)}
                  style={{ width: '15px', height: '15px', accentColor: '#ef4444' }}
                />
                <span>Also delete repository from GitHub (<strong>{projects.find(p => p.id === deletingProjectId)?.name}</strong>)</span>
              </label>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
              <button type="button" className="btn" onClick={() => { setIsDeleteModalOpen(false); setDeletingProjectId(null); }}>Cancel</button>
              <button type="button" className="btn btn-primary" style={{ background: 'linear-gradient(135deg, #ef4444, #b91c1c)' }} onClick={confirmDeleteProject}>
                <Trash2 size={16} /> Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {isCreateModalOpen && (
        <div 
          style={{ 
            position: 'fixed', 
            inset: 0, 
            background: 'rgba(0, 0, 0, 0.75)', 
            backdropFilter: 'blur(8px)', 
            zIndex: 100, 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            padding: '16px',
            overflowY: 'auto'
          }} 
          onClick={() => setIsCreateModalOpen(false)}
        >
          <div 
            className="glass-card" 
            style={{ 
              width: '100%',
              maxWidth: '520px', 
              maxHeight: 'min(92vh, 680px)',
              padding: '20px 24px', 
              display: 'flex', 
              flexDirection: 'column', 
              gap: '12px', 
              border: '1px solid rgba(99, 102, 241, 0.4)',
              boxSizing: 'border-box'
            }} 
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ padding: '7px', borderRadius: '8px', background: 'rgba(99, 102, 241, 0.2)', color: 'var(--accent-indigo)' }}>
                  <Folder size={18} />
                </div>
                <h2 style={{ fontSize: '1.05rem', fontWeight: 600, margin: 0 }}>Create Project</h2>
              </div>
              <button type="button" className="btn-icon" onClick={() => setIsCreateModalOpen(false)}><X size={18} /></button>
            </div>

            {/* Modal Form with Scrollable Body & Sticky Footer */}
            <form onSubmit={handleCreateProjectSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, overflowY: 'auto', paddingRight: '4px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Project Name</label>
                  <input
                    type="text"
                    value={projectForm.name}
                    onChange={(e) => setProjectForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g. Mobile App Redesign"
                    required
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Description</label>
                  <textarea
                    value={projectForm.desc}
                    onChange={(e) => setProjectForm(prev => ({ ...prev, desc: e.target.value }))}
                    placeholder="Describe the project goals and scope"
                    rows={2}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none', resize: 'vertical' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Git / GitHub Username</label>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <input
                        type="text"
                        value={projectForm.gitUsername || projectForm.owner}
                        onChange={(e) => setProjectForm(prev => ({ ...prev, gitUsername: e.target.value, owner: e.target.value }))}
                        placeholder="e.g. Reena-2005"
                        required
                        style={{ width: '100%', padding: '8px 12px 8px 32px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none' }}
                      />
                      <FolderGit2 size={15} style={{ position: 'absolute', left: '10px', color: 'var(--accent-indigo)' }} />
                    </div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                      <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Due Date</label>
                      {projectForm.dueDate && (
                        <span style={{ fontSize: '0.7rem', color: 'var(--accent-indigo)', fontWeight: 500 }}>
                          {formatDisplayDate(projectForm.dueDate)}
                        </span>
                      )}
                    </div>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <input
                        type="date"
                        value={formatDateForInput(projectForm.dueDate)}
                        onChange={(e) => setProjectForm(prev => ({ ...prev, dueDate: e.target.value }))}
                        onClick={(e) => { try { e.target.showPicker?.(); } catch (_) {} }}
                        min={new Date().toISOString().split('T')[0]}
                        style={{
                          width: '100%',
                          padding: '8px 12px 8px 32px',
                          borderRadius: 'var(--radius-md)',
                          background: 'var(--bg-input)',
                          border: '1px solid var(--border-color)',
                          color: 'var(--text-primary)',
                          colorScheme: 'dark',
                          outline: 'none',
                          cursor: 'pointer'
                        }}
                      />
                      <Calendar size={15} style={{ position: 'absolute', left: '10px', color: 'var(--accent-indigo)', pointerEvents: 'none' }} />
                    </div>
                    <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                      {[
                        { label: '+1W', days: 7 },
                        { label: '+2W', days: 14 },
                        { label: '+1M', days: 30 },
                        { label: '+3M', days: 90 }
                      ].map(p => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => setProjectForm(prev => ({ ...prev, dueDate: getDefaultDueDate(p.days) }))}
                          title={`Set deadline to ${p.days} days from today`}
                          style={{
                            padding: '2px 8px',
                            fontSize: '0.68rem',
                            borderRadius: '4px',
                            border: '1px solid rgba(255, 255, 255, 0.08)',
                            background: 'rgba(255, 255, 255, 0.04)',
                            color: 'var(--text-secondary)',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease'
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(99, 102, 241, 0.2)'; e.currentTarget.style.color = '#fff'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* GitHub Repository Creation Box */}
                <div style={{ padding: '10px 12px', borderRadius: '8px', background: 'rgba(99, 102, 241, 0.08)', border: '1px solid rgba(99, 102, 241, 0.25)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '9px', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    <input
                      type="checkbox"
                      checked={projectForm.createGithubRepo}
                      onChange={(e) => setProjectForm(prev => ({ ...prev, createGithubRepo: e.target.checked }))}
                      style={{ width: '15px', height: '15px', accentColor: 'var(--accent-indigo)' }}
                    />
                    <span>Create repository on GitHub for this project</span>
                  </label>
                  {projectForm.createGithubRepo && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', paddingLeft: '24px' }}>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                        Target: <strong style={{ color: 'var(--accent-indigo)' }}>github.com/{projectForm.gitUsername || projectForm.owner || 'Reena-2005'}/{projectForm.name ? projectForm.name.toLowerCase().replace(/[^a-z0-9_-]+/g, '-') : 'project-name'}</strong>
                      </div>
                      <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.76rem', color: 'var(--text-muted)', cursor: 'pointer' }}>
                          <input
                            type="radio"
                            name="repoVisibility"
                            checked={!projectForm.isPrivateRepo}
                            onChange={() => setProjectForm(prev => ({ ...prev, isPrivateRepo: false }))}
                          />
                          Public
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.76rem', color: 'var(--text-muted)', cursor: 'pointer' }}>
                          <input
                            type="radio"
                            name="repoVisibility"
                            checked={Boolean(projectForm.isPrivateRepo)}
                            onChange={() => setProjectForm(prev => ({ ...prev, isPrivateRepo: true }))}
                          />
                          Private
                        </label>
                      </div>
                      <input
                        type="password"
                        value={projectForm.githubToken}
                        onChange={(e) => setProjectForm(prev => ({ ...prev, githubToken: e.target.value }))}
                        placeholder="GitHub Personal Access Token (optional if already connected)"
                        style={{ width: '100%', padding: '6px 10px', borderRadius: '6px', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', fontSize: '0.76rem', outline: 'none' }}
                      />
                    </div>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Status</label>
                    <select
                      value={projectForm.status}
                      onChange={(e) => setProjectForm(prev => ({ ...prev, status: e.target.value }))}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none' }}
                    >
                      <option value="In Progress">In Progress</option>
                      <option value="Review">Review</option>
                      <option value="Planning">Planning</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>

                  <div style={{ alignSelf: 'center', color: 'var(--text-muted)', fontSize: '0.74rem' }}>Progress follows completed tasks.</div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Collaborators (username:role)</label>
                  <input
                    type="text"
                    value={projectForm.memberRoles || projectForm.members}
                    onChange={(e) => setProjectForm(prev => ({ ...prev, memberRoles: e.target.value, members: e.target.value }))}
                    placeholder="Reena-2005:admin, contributor:editor, reviewer:viewer"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none' }}
                  />
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '4px' }}>Format: username:role or username (roles: admin, editor, or viewer)</div>
                </div>
              </div>

              {/* Pinned Footer */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px', paddingTop: '10px', borderTop: '1px solid rgba(255,255,255,0.06)', flexShrink: 0 }}>
                <button type="button" className="btn" onClick={() => setIsCreateModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">
                  <Check size={16} /> Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isEditModalOpen && (
        <div 
          style={{ 
            position: 'fixed', 
            inset: 0, 
            background: 'rgba(0, 0, 0, 0.75)', 
            backdropFilter: 'blur(8px)', 
            zIndex: 100, 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            padding: '16px',
            overflowY: 'auto'
          }} 
          onClick={() => { setIsEditModalOpen(false); setEditingProjectId(null); }}
        >
          <div 
            className="glass-card" 
            style={{ 
              width: '100%',
              maxWidth: '520px', 
              maxHeight: 'min(92vh, 680px)',
              padding: '20px 24px', 
              display: 'flex', 
              flexDirection: 'column', 
              gap: '12px', 
              border: '1px solid rgba(99, 102, 241, 0.4)',
              boxSizing: 'border-box'
            }} 
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ padding: '7px', borderRadius: '8px', background: 'rgba(99, 102, 241, 0.2)', color: 'var(--accent-indigo)' }}>
                  <Folder size={18} />
                </div>
                <h2 style={{ fontSize: '1.05rem', fontWeight: 600, margin: 0 }}>Edit Project</h2>
              </div>
              <button type="button" className="btn-icon" onClick={() => { setIsEditModalOpen(false); setEditingProjectId(null); }}><X size={18} /></button>
            </div>

            {/* Modal Form with Scrollable Body & Sticky Footer */}
            <form onSubmit={handleSaveProjectEdit} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, overflowY: 'auto', paddingRight: '4px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Project Name</label>
                  <input
                    type="text"
                    value={editForm.name}
                    onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                    required
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Description</label>
                  <textarea
                    value={editForm.desc}
                    onChange={(e) => setEditForm(prev => ({ ...prev, desc: e.target.value }))}
                    rows={2}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none', resize: 'vertical' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Git / GitHub Username</label>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <input
                        type="text"
                        value={editForm.gitUsername || editForm.owner}
                        onChange={(e) => setEditForm(prev => ({ ...prev, gitUsername: e.target.value, owner: e.target.value }))}
                        style={{ width: '100%', padding: '8px 12px 8px 32px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none' }}
                      />
                      <FolderGit2 size={15} style={{ position: 'absolute', left: '10px', color: 'var(--accent-indigo)' }} />
                    </div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                      <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Due Date</label>
                      {editForm.dueDate && (
                        <span style={{ fontSize: '0.7rem', color: 'var(--accent-indigo)', fontWeight: 500 }}>
                          {formatDisplayDate(editForm.dueDate)}
                        </span>
                      )}
                    </div>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <input
                        type="date"
                        value={formatDateForInput(editForm.dueDate)}
                        onChange={(e) => setEditForm(prev => ({ ...prev, dueDate: e.target.value }))}
                        onClick={(e) => { try { e.target.showPicker?.(); } catch (_) {} }}
                        style={{
                          width: '100%',
                          padding: '8px 12px 8px 32px',
                          borderRadius: 'var(--radius-md)',
                          background: 'var(--bg-input)',
                          border: '1px solid var(--border-color)',
                          color: 'var(--text-primary)',
                          colorScheme: 'dark',
                          outline: 'none',
                          cursor: 'pointer'
                        }}
                      />
                      <Calendar size={15} style={{ position: 'absolute', left: '10px', color: 'var(--accent-indigo)', pointerEvents: 'none' }} />
                    </div>
                    <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                      {[
                        { label: '+1W', days: 7 },
                        { label: '+2W', days: 14 },
                        { label: '+1M', days: 30 },
                        { label: '+3M', days: 90 }
                      ].map(p => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => setEditForm(prev => ({ ...prev, dueDate: getDefaultDueDate(p.days) }))}
                          title={`Set deadline to ${p.days} days from today`}
                          style={{
                            padding: '2px 8px',
                            fontSize: '0.68rem',
                            borderRadius: '4px',
                            border: '1px solid rgba(255, 255, 255, 0.08)',
                            background: 'rgba(255, 255, 255, 0.04)',
                            color: 'var(--text-secondary)',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease'
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(99, 102, 241, 0.2)'; e.currentTarget.style.color = '#fff'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px' }}>GitHub Repository URL</label>
                  <input
                    type="text"
                    value={editForm.githubRepoUrl || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, githubRepoUrl: e.target.value }))}
                    placeholder="https://github.com/username/repository"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Status</label>
                    <select
                      value={editForm.status}
                      onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value }))}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none' }}
                    >
                      <option value="In Progress">In Progress</option>
                      <option value="Review">Review</option>
                      <option value="Planning">Planning</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>

                  <div style={{ alignSelf: 'center', color: 'var(--text-muted)', fontSize: '0.74rem' }}>Progress follows completed tasks.</div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Collaborators (username:role)</label>
                  <input
                    type="text"
                    value={editForm.memberRoles || editForm.members}
                    onChange={(e) => setEditForm(prev => ({ ...prev, memberRoles: e.target.value, members: e.target.value }))}
                    placeholder="Reena-2005:admin, contributor:editor, reviewer:viewer"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none' }}
                  />
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '4px' }}>Format: username:role or username (roles: admin, editor, or viewer)</div>
                </div>
              </div>

              {/* Pinned Footer */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px', paddingTop: '10px', borderTop: '1px solid rgba(255,255,255,0.06)', flexShrink: 0 }}>
                <button type="button" className="btn" onClick={() => { setIsEditModalOpen(false); setEditingProjectId(null); }}>Cancel</button>
                <button type="submit" className="btn btn-primary">
                  <Check size={16} /> Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
