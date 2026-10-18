import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Folder,
  CheckCircle2,
  Clock,
  Calendar,
  User,
  Users,
  Sparkles,
  Download,
  Plus,
  Check,
  X,
  Trash2,
  Edit3,
  FileText,
  ListTodo,
  Paperclip,
  Activity,
  Loader2,
  Upload,
  AlertCircle,
  Eye,
  Code2,
  FolderGit2,
  ChevronDown
} from 'lucide-react';
import {
  getProjectById,
  updateProject,
  executeProjectTask,
  bindProjectWorkspace,
  fetchProjectWorkspaceFiles,
  fetchWorkspaceFileContent
} from '../../services/projectService';
import {
  uploadProjectAttachment,
  downloadProjectAttachment,
  openProjectAttachment,
  deleteProjectAttachment
} from '../../services/api';
import { exportProjectToPdf } from '../../utils/projectPdfExport';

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

export default function ProjectDetailsView({ projectId, onBack, currentUser }) {
  const [project, setProject] = useState(null);
  const [activeTab, setActiveTab] = useState('tasks'); // 'info' | 'tasks' | 'files' | 'activity'
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  // Collaborator drafts
  const [newCollaboratorEmail, setNewCollaboratorEmail] = useState('');
  const [newCollaboratorRole, setNewCollaboratorRole] = useState('editor');
  const [isUpdatingCollaborator, setIsUpdatingCollaborator] = useState(false);

  // Task drafts
  const [taskDraft, setTaskDraft] = useState('');
  const [taskPriority, setTaskPriority] = useState('medium');
  const [taskFilter, setTaskFilter] = useState('all'); // 'all' | 'pending' | 'completed'
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [editingTaskTitle, setEditingTaskTitle] = useState('');
  const [executingTaskId, setExecutingTaskId] = useState(null);
  const [executionResultModal, setExecutionResultModal] = useState(null);

  // Info drafts
  const [briefDraft, setBriefDraft] = useState('');
  const [noteDraft, setNoteDraft] = useState('');
  const [deliverableDraft, setDeliverableDraft] = useState('');

  // Editing state for deliverables and notes
  const [editingDeliverableIndex, setEditingDeliverableIndex] = useState(null);
  const [editingDeliverableText, setEditingDeliverableText] = useState('');
  const [editingNoteIndex, setEditingNoteIndex] = useState(null);
  const [editingNoteText, setEditingNoteText] = useState('');

  // File upload drafts
  const [selectedFile, setSelectedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  // Workspace Codebase Binding drafts
  const [workspaceDraft, setWorkspaceDraft] = useState('');
  const [isBindingWorkspace, setIsBindingWorkspace] = useState(false);
  const [workspaceFiles, setWorkspaceFiles] = useState([]);
  const [filesActiveSection, setFilesActiveSection] = useState('attachments'); // 'attachments' | 'codebase'
  const [viewingFileModal, setViewingFileModal] = useState(null);
  const [isLoadingFileContent, setIsLoadingFileContent] = useState(false);

  useEffect(() => {
    async function loadProject() {
      if (!projectId) return;
      setIsLoading(true);
      setErrorMessage('');
      const res = await getProjectById(Number(projectId));
      if (res && res.project) {
        setProject(res.project);
        setBriefDraft(res.project.brief || '');

        if (res.project.workspacePath) {
          setWorkspaceDraft(res.project.workspacePath);
          fetchProjectWorkspaceFiles(res.project.id).then((wsRes) => {
            if (wsRes?.files) setWorkspaceFiles(wsRes.files);
          });
        } else {
          setWorkspaceDraft(`workspace/projects/${res.project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`);
        }
      } else {
        setErrorMessage('Project not found or could not be loaded.');
      }
      setIsLoading(false);
    }
    loadProject();
  }, [projectId]);

  const canManage = () => true;

  const normalizeProjectStatus = (status) => {
    if (!status) return 'Planning';
    const s = String(status).trim().toLowerCase();
    if (s === 'completed' || s === 'done') return 'Completed';
    if (s === 'in progress' || s === 'in-progress' || s === 'progress') return 'In Progress';
    if (s === 'review' || s === 'in review') return 'Review';
    if (s === 'planning' || s === 'plan') return 'Planning';
    return status;
  };

  const handleStatusChange = async (newStatus) => {
    if (!project || !canManage()) return;
    const normalized = normalizeProjectStatus(newStatus);
    const updatedPayload = {
      ...project,
      status: normalized,
      ...(normalized === 'Completed' && (project.progress || 0) < 100 ? { progress: 100 } : {})
    };
    const res = await updateProject(project.id, updatedPayload);
    if (res?.project) {
      setProject(res.project);
    }
  };

  const handleToggleTask = async (taskId) => {
    if (!project || !canManage()) return;
    const currentTasks = project.taskList || [];
    const nextTasks = currentTasks.map((t) =>
      t.id === taskId ? { ...t, done: !t.done } : t
    );

    const completed = nextTasks.filter((t) => t.done).length;
    const total = nextTasks.length;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
    const tasksSummary = `${completed} / ${total}`;

    let nextStatus = project.status;
    if (total > 0 && completed === total) {
      nextStatus = 'Completed';
    } else if (completed > 0 && completed < total) {
      nextStatus = 'In Progress';
    } else if (completed === 0 && total > 0 && normalizeProjectStatus(project.status) === 'Completed') {
      nextStatus = 'Planning';
    }

    const res = await updateProject(project.id, {
      ...project,
      status: nextStatus,
      taskList: nextTasks,
      progress,
      tasks: tasksSummary
    });

    if (res?.project) {
      setProject(res.project);
    }
  };

  const handleAddTask = async (e) => {
    e?.preventDefault();
    if (!project || !canManage()) return;
    const title = taskDraft.trim();
    if (!title) return;

    const currentTasks = project.taskList || [];
    const nextTasks = [
      ...currentTasks,
      { id: Date.now(), title, done: false, priority: taskPriority }
    ];

    const completed = nextTasks.filter((t) => t.done).length;
    const total = nextTasks.length;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
    const tasksSummary = `${completed} / ${total}`;

    const res = await updateProject(project.id, {
      ...project,
      taskList: nextTasks,
      progress,
      tasks: tasksSummary
    });

    if (res?.project) {
      setProject(res.project);
      setTaskDraft('');
    }
  };

  const handleSaveEditedTask = async (taskId) => {
    if (!project || !canManage()) return;
    const title = editingTaskTitle.trim();
    if (!title) return;

    const currentTasks = project.taskList || [];
    const nextTasks = currentTasks.map((t) =>
      t.id === taskId ? { ...t, title } : t
    );

    const res = await updateProject(project.id, {
      ...project,
      taskList: nextTasks
    });

    if (res?.project) {
      setProject(res.project);
      setEditingTaskId(null);
      setEditingTaskTitle('');
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!project || !canManage()) return;
    const currentTasks = project.taskList || [];
    const nextTasks = currentTasks.filter((t) => t.id !== taskId);

    const completed = nextTasks.filter((t) => t.done).length;
    const total = nextTasks.length;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
    const tasksSummary = `${completed} / ${total}`;

    const res = await updateProject(project.id, {
      ...project,
      taskList: nextTasks,
      progress,
      tasks: tasksSummary
    });

    if (res?.project) {
      setProject(res.project);
    }
  };

  const handleExecuteTask = async (taskId) => {
    if (!project || executingTaskId || !canManage()) return;
    const target = (project.taskList || []).find((t) => t.id === taskId);
    setExecutingTaskId(taskId);
    try {
      const res = await executeProjectTask(project.id, taskId);
      if (res?.project) {
        setProject(res.project);
        setExecutionResultModal({
          taskTitle: target?.title || `Task #${taskId}`,
          output: res.execution_result || 'Task executed successfully.'
        });
      }
    } finally {
      setExecutingTaskId(null);
    }
  };

  const handleBindWorkspace = async (customPath) => {
    if (!project || !canManage()) return;
    const targetPath = (customPath || workspaceDraft).trim();
    if (!targetPath) return;

    setIsBindingWorkspace(true);
    try {
      const res = await bindProjectWorkspace(project.id, targetPath, true);
      if (res?.project) {
        setProject(res.project);
        setWorkspaceDraft(res.workspacePath);
        const filesRes = await fetchProjectWorkspaceFiles(project.id);
        if (filesRes?.files) {
          setWorkspaceFiles(filesRes.files);
        }
      }
    } finally {
      setIsBindingWorkspace(false);
    }
  };

  const handleViewWorkspaceFile = async (filePath) => {
    if (!project) return;
    setIsLoadingFileContent(true);
    try {
      const res = await fetchWorkspaceFileContent(project.id, filePath);
      if (res) {
        setViewingFileModal(res);
      }
    } finally {
      setIsLoadingFileContent(false);
    }
  };

  const handleSaveBrief = async () => {
    if (!project || !canManage()) return;
    const res = await updateProject(project.id, {
      ...project,
      brief: briefDraft.trim()
    });
    if (res?.project) setProject(res.project);
  };

  const handleAddNote = async (e) => {
    e?.preventDefault();
    if (!project || !canManage()) return;
    const note = noteDraft.trim();
    if (!note) return;

    const nextNotes = [...(project.notes || []), note];
    const res = await updateProject(project.id, {
      ...project,
      notes: nextNotes
    });
    if (res?.project) {
      setProject(res.project);
      setNoteDraft('');
    }
  };

  const handleAddDeliverable = async (e) => {
    e?.preventDefault();
    if (!project || !canManage()) return;
    const deliverable = deliverableDraft.trim();
    if (!deliverable) return;

    const nextDeliverables = [...(project.deliverables || []), deliverable];
    const res = await updateProject(project.id, {
      ...project,
      deliverables: nextDeliverables
    });
    if (res?.project) {
      setProject(res.project);
      setDeliverableDraft('');
    }
  };

  const handleSaveEditedDeliverable = async (index) => {
    if (!project || !canManage()) return;
    const text = editingDeliverableText.trim();
    if (!text) return;
    const nextDeliverables = (project.deliverables || []).map((d, i) => (i === index ? text : d));
    const res = await updateProject(project.id, {
      ...project,
      deliverables: nextDeliverables
    });
    if (res?.project) {
      setProject(res.project);
      setEditingDeliverableIndex(null);
      setEditingDeliverableText('');
    }
  };

  const handleDeleteDeliverable = async (index) => {
    if (!project || !canManage()) return;
    const nextDeliverables = (project.deliverables || []).filter((_, i) => i !== index);
    const res = await updateProject(project.id, {
      ...project,
      deliverables: nextDeliverables
    });
    if (res?.project) {
      setProject(res.project);
    }
  };

  const handleSaveEditedNote = async (index) => {
    if (!project || !canManage()) return;
    const text = editingNoteText.trim();
    if (!text) return;
    const nextNotes = (project.notes || []).map((n, i) => (i === index ? text : n));
    const res = await updateProject(project.id, {
      ...project,
      notes: nextNotes
    });
    if (res?.project) {
      setProject(res.project);
      setEditingNoteIndex(null);
      setEditingNoteText('');
    }
  };

  const handleDeleteNote = async (index) => {
    if (!project || !canManage()) return;
    const nextNotes = (project.notes || []).filter((_, i) => i !== index);
    const res = await updateProject(project.id, {
      ...project,
      notes: nextNotes
    });
    if (res?.project) {
      setProject(res.project);
    }
  };

  const handleUploadFile = async () => {
    if (!project || !selectedFile || !canManage()) return;
    setIsUploading(true);
    const res = await uploadProjectAttachment(project.id, selectedFile);
    if (res?.project) {
      setProject(res.project);
      setSelectedFile(null);
    }
    setIsUploading(false);
  };

  const handleDeleteAttachment = async (fileName) => {
    if (!project || !canManage()) return;
    const res = await deleteProjectAttachment(project.id, fileName);
    if (res?.project) setProject(res.project);
  };

  const handleDeleteCollaborator = async (emailToRemove) => {
    if (!project || !canManage()) return;
    setIsUpdatingCollaborator(true);
    try {
      const currentMemberRoles = Array.isArray(project.memberRoles) ? project.memberRoles : [];
      const nextMemberRoles = currentMemberRoles.filter(
        (m) => (m.email || m.username || '').toLowerCase() !== (emailToRemove || '').toLowerCase()
      );

      const currentMembers = Array.isArray(project.members) ? project.members : [];
      const nextMembers = currentMembers.filter(
        (em) => (em || '').toLowerCase() !== (emailToRemove || '').toLowerCase()
      );

      const rawOwner = (project.owner || '').toLowerCase() === (emailToRemove || '').toLowerCase()
        ? (nextMembers[0] || '')
        : project.owner;
      const nextOwner = rawOwner && rawOwner.toLowerCase() !== 'user' ? rawOwner : '';

      const res = await updateProject(project.id, {
        ...project,
        owner: nextOwner,
        memberRoles: nextMemberRoles,
        members: nextMembers
      });

      if (res?.project) {
        setProject(res.project);
      }
    } finally {
      setIsUpdatingCollaborator(false);
    }
  };

  const handleUpdateCollaboratorRole = async (emailToUpdate, newRole) => {
    if (!project || !canManage()) return;
    setIsUpdatingCollaborator(true);
    try {
      const currentMemberRoles = Array.isArray(project.memberRoles) ? project.memberRoles : [];
      const nextMemberRoles = currentMemberRoles.map(m =>
        (m.email || m.username || '').toLowerCase() === (emailToUpdate || '').toLowerCase()
          ? { ...m, role: newRole }
          : m
      );

      const res = await updateProject(project.id, {
        ...project,
        memberRoles: nextMemberRoles
      });

      if (res?.project) {
        setProject(res.project);
      }
    } finally {
      setIsUpdatingCollaborator(false);
    }
  };

  const handleAddCollaborator = async (e) => {
    e?.preventDefault();
    if (!project || !canManage()) return;
    const raw = newCollaboratorEmail.trim();
    if (!raw) return;

    let email = raw;
    let role = newCollaboratorRole || 'editor';

    // Support flexible "email:role" or "name:role" (e.g. "reeja@gmail.com:viewer")
    if (raw.includes(':')) {
      const parts = raw.split(':');
      email = parts[0].trim().replace(/^@+/, '');
      const parsedRole = (parts[1] || '').trim().toLowerCase();
      if (['admin', 'editor', 'viewer'].includes(parsedRole)) {
        role = parsedRole;
      }
    } else {
      email = email.replace(/^@+/, '');
    }
    if (!email) return;

    setIsUpdatingCollaborator(true);
    try {
      const currentMemberRoles = Array.isArray(project.memberRoles) ? [...project.memberRoles] : [];

      const exists = currentMemberRoles.some(m => ((m.email || m.username || '').toLowerCase() === email.toLowerCase()));
      let nextMemberRoles;
      if (exists) {
        nextMemberRoles = currentMemberRoles.map(m =>
          ((m.email || m.username || '').toLowerCase() === email.toLowerCase() ? { ...m, email, username: email, role } : m)
        );
      } else {
        nextMemberRoles = [...currentMemberRoles, { email, username: email, role }];
      }

      const currentMembers = Array.isArray(project.members) ? [...project.members] : [];
      const nextMembers = Array.from(new Set([...currentMembers.map(m => m.toLowerCase()), email.toLowerCase()]));

      const res = await updateProject(project.id, {
        ...project,
        memberRoles: nextMemberRoles,
        members: nextMembers
      });

      if (res?.project) {
        setProject(res.project);
        setNewCollaboratorEmail('');
      }
    } finally {
      setIsUpdatingCollaborator(false);
    }
  };

  const handleExportSummary = () => {
    if (!project) return;
    exportProjectToPdf(project, project.taskList || []);
  };

  if (isLoading) {
    return (
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
        <Loader2 size={24} className="spin" style={{ marginRight: '8px' }} /> Loading project details...
      </div>
    );
  }

  if (errorMessage || !project) {
    return (
      <div style={{ padding: '32px', flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <button onClick={onBack} className="btn btn-secondary" style={{ width: 'fit-content', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <ArrowLeft size={16} /> Back to Projects
        </button>
        <div className="glass-card" style={{ padding: '24px', color: '#f87171', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <AlertCircle size={20} /> {errorMessage || 'Project could not be found.'}
        </div>
      </div>
    );
  }

  const tasksList = project.taskList || [];
  const filteredTasks = tasksList.filter((t) => {
    if (taskFilter === 'pending') return !t.done;
    if (taskFilter === 'completed') return t.done;
    return true;
  });

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto', padding: '24px 32px', gap: '20px' }}>
      {/* Top Header Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button onClick={onBack} className="btn btn-secondary" style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', gap: '6px' }} title="Back to Projects list">
            <ArrowLeft size={16} /> Back
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ padding: '10px', borderRadius: '12px', background: 'rgba(99, 102, 241, 0.2)', color: 'var(--accent-indigo)' }}>
              <Folder size={24} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 700 }}>{project.name}</h1>
                {(() => {
                  const currentStatus = normalizeProjectStatus(project.status);
                  const palette = {
                    'In Progress': { bg: 'rgba(99, 102, 241, 0.15)', text: '#818cf8', border: 'rgba(99, 102, 241, 0.35)' },
                    'Review': { bg: 'rgba(245, 158, 11, 0.15)', text: '#fbbf24', border: 'rgba(245, 158, 11, 0.35)' },
                    'Planning': { bg: 'rgba(148, 163, 184, 0.15)', text: '#cbd5e1', border: 'rgba(148, 163, 184, 0.35)' },
                    'Completed': { bg: 'rgba(16, 185, 129, 0.15)', text: '#34d399', border: 'rgba(16, 185, 129, 0.35)' },
                  };
                  const statusStyle = palette[currentStatus] || palette['Planning'];
                  return (
                    <div style={{ display: 'inline-flex', alignItems: 'center', position: 'relative' }} title="Click to change project status">
                      <select
                        value={currentStatus}
                        onChange={(e) => handleStatusChange(e.target.value)}
                        aria-label="Change project status"
                        style={{
                          appearance: 'none',
                          WebkitAppearance: 'none',
                          MozAppearance: 'none',
                          background: statusStyle.bg,
                          color: statusStyle.text,
                          border: `1px solid ${statusStyle.border}`,
                          padding: '4px 26px 4px 12px',
                          borderRadius: '999px',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          outline: 'none',
                          transition: 'all 0.2s ease',
                        }}
                      >
                        <option value="Planning" style={{ background: '#0f172a', color: '#cbd5e1' }}>• Planning</option>
                        <option value="In Progress" style={{ background: '#0f172a', color: '#818cf8' }}>• In Progress</option>
                        <option value="Review" style={{ background: '#0f172a', color: '#fbbf24' }}>• Review</option>
                        <option value="Completed" style={{ background: '#0f172a', color: '#34d399' }}>• Completed</option>
                      </select>
                      <ChevronDown 
                        size={12} 
                        style={{ 
                          position: 'absolute', 
                          right: '8px', 
                          pointerEvents: 'none', 
                          color: statusStyle.text,
                          opacity: 0.85
                        }} 
                      />
                    </div>
                  );
                })()}
              </div>
              <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                {project.description || project.desc || 'No description provided.'}
              </p>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {project.githubRepoUrl && (
            <a
              href={project.githubRepoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
              style={{ display: 'flex', alignItems: 'center', gap: '6px', textDecoration: 'none' }}
              title={`View repository on GitHub: ${project.githubRepoUrl}`}
            >
              <FolderGit2 size={14} color="var(--accent-indigo)" /> GitHub Repo ↗
            </a>
          )}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleExportSummary}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            title="Download full project summary report as PDF"
          >
            <Download size={14} /> Export PDF 📥
          </button>
        </div>
      </div>

      {/* Progress Metric Bar */}
      <div className="glass-card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '24px' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem' }}>
            <span style={{ color: 'var(--text-muted)' }}>Project Progress</span>
            <span style={{ fontWeight: 600, color: 'var(--accent-primary)' }}>{project.progress || 0}% ({tasksList.filter((t) => t.done).length} of {tasksList.length} Tasks)</span>
          </div>
          <div style={{ width: '100%', height: '8px', borderRadius: '4px', background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
            <div style={{ width: `${project.progress || 0}%`, height: '100%', background: (project.progress || 0) === 100 ? 'var(--accent-emerald)' : 'var(--accent-indigo)', transition: 'width 0.3s ease' }} />
          </div>
        </div>
        <div style={{ display: 'flex', gap: '16px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          <div><Calendar size={13} style={{ display: 'inline', marginRight: 4 }} /> Due: <strong style={{ color: 'var(--text-primary)' }}>{formatDisplayDate(project.dueDate)}</strong></div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div style={{ display: 'flex', gap: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '4px' }}>
        {[
          { id: 'tasks', label: 'Tasks', icon: ListTodo, count: tasksList.length },
          { id: 'info', label: 'Project Info', icon: FileText },
          { id: 'files', label: 'Files', icon: Paperclip, count: (project.attachments || []).length },
          { id: 'activity', label: 'Activity Feed', icon: Activity }
        ].map((tab) => {
          const Icon = tab.icon;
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
                fontSize: '0.9rem',
                cursor: 'pointer',
                padding: '8px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                borderBottom: isActive ? '2px solid var(--accent-indigo)' : '2px solid transparent'
              }}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span style={{ fontSize: '0.72rem', background: 'rgba(255,255,255,0.08)', padding: '2px 6px', borderRadius: '999px' }}>
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* 1. TASKS TAB */}
        {activeTab === 'tasks' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Task Controls */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', gap: '8px' }}>
                {['all', 'pending', 'completed'].map((f) => (
                  <button
                    key={f}
                    onClick={() => setTaskFilter(f)}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '6px',
                      fontSize: '0.8rem',
                      border: '1px solid var(--border-color)',
                      background: taskFilter === f ? 'rgba(99, 102, 241, 0.2)' : 'transparent',
                      color: taskFilter === f ? 'var(--accent-indigo)' : 'var(--text-muted)',
                      cursor: 'pointer',
                      textTransform: 'capitalize'
                    }}
                  >
                    {f}
                  </button>
                ))}
              </div>

              {canManage() && (
                <form onSubmit={handleAddTask} style={{ display: 'flex', gap: '8px', flex: 1, maxWidth: '520px', marginLeft: '20px' }}>
                  <input
                    type="text"
                    value={taskDraft}
                    onChange={(e) => setTaskDraft(e.target.value)}
                    placeholder="Add a new task..."
                    style={{ flex: 1, padding: '8px 12px', borderRadius: '8px', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none', fontSize: '0.85rem' }}
                  />
                  <select
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value)}
                    style={{ padding: '8px', borderRadius: '8px', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', fontSize: '0.8rem', outline: 'none' }}
                  >
                    <option value="low">Low Priority</option>
                    <option value="medium">Medium</option>
                    <option value="high">High Priority</option>
                  </select>
                  <button type="submit" className="btn btn-primary" style={{ padding: '8px 12px' }}>
                    <Plus size={16} /> Add
                  </button>
                </form>
              )}
            </div>

            {/* Task Checklist */}
            <div className="glass-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {filteredTasks.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  No tasks matching this filter.
                </div>
              ) : (
                filteredTasks.map((task) => (
                  <div
                    key={task.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      background: 'rgba(255,255,255,0.02)',
                      border: '1px solid var(--border-color)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
                      <input
                        type="checkbox"
                        checked={task.done}
                        disabled={!canManage()}
                        onChange={() => handleToggleTask(task.id)}
                        style={{ width: '18px', height: '18px', cursor: canManage() ? 'pointer' : 'default', accentColor: 'var(--accent-indigo)' }}
                      />

                      {editingTaskId === task.id ? (
                        <input
                          type="text"
                          value={editingTaskTitle}
                          onChange={(e) => setEditingTaskTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveEditedTask(task.id);
                            if (e.key === 'Escape') setEditingTaskId(null);
                          }}
                          autoFocus
                          style={{ flex: 1, padding: '4px 8px', borderRadius: '4px', background: 'var(--bg-input)', border: '1px solid var(--accent-indigo)', color: 'white' }}
                        />
                      ) : (
                        <span style={{ fontSize: '0.9rem', textDecoration: task.done ? 'line-through' : 'none', color: task.done ? 'var(--text-muted)' : 'var(--text-primary)' }}>
                          {task.title}
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: '999px',
                          background:
                            task.priority === 'high'
                              ? 'rgba(239, 68, 68, 0.15)'
                              : task.priority === 'low'
                              ? 'rgba(16, 185, 129, 0.15)'
                              : 'rgba(245, 158, 11, 0.15)',
                          color:
                            task.priority === 'high'
                              ? '#f87171'
                              : task.priority === 'low'
                              ? '#34d399'
                              : '#fbbf24',
                          textTransform: 'uppercase'
                        }}
                      >
                        {task.priority || 'medium'}
                      </span>

                      {canManage() && !task.done && editingTaskId !== task.id && (
                        <button
                          type="button"
                          disabled={executingTaskId === task.id}
                          onClick={() => handleExecuteTask(task.id)}
                          style={{
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontSize: '0.72rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px',
                            background: executingTaskId === task.id ? 'rgba(99, 102, 241, 0.25)' : 'rgba(99, 102, 241, 0.12)',
                            border: '1px solid rgba(99, 102, 241, 0.35)',
                            color: '#a5b4fc',
                            cursor: executingTaskId === task.id ? 'wait' : 'pointer'
                          }}
                          title="Run autonomous AI execution on this task"
                        >
                          {executingTaskId === task.id ? (
                            <>
                              <Loader2 size={12} className="spin" /> Executing...
                            </>
                          ) : (
                            <>
                              <Sparkles size={12} /> Execute 🤖
                            </>
                          )}
                        </button>
                      )}

                      {canManage() && (
                        editingTaskId === task.id ? (
                          <>
                            <button type="button" className="btn-icon" onClick={() => handleSaveEditedTask(task.id)}><Check size={14} /></button>
                            <button type="button" className="btn-icon" onClick={() => setEditingTaskId(null)}><X size={14} /></button>
                          </>
                        ) : (
                          <>
                            <button type="button" className="btn-icon" onClick={() => { setEditingTaskId(task.id); setEditingTaskTitle(task.title); }}><Edit3 size={14} /></button>
                            <button type="button" className="btn-icon" onClick={() => handleDeleteTask(task.id)}><Trash2 size={14} /></button>
                          </>
                        )
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* 2. PROJECT INFO TAB */}
        {activeTab === 'info' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>Project Brief & Charter</h3>
              <textarea
                value={briefDraft}
                onChange={(e) => setBriefDraft(e.target.value)}
                readOnly={!canManage()}
                rows={8}
                placeholder="Write the detailed project brief, architectural goals, and deliverables..."
                style={{ width: '100%', padding: '12px', borderRadius: '8px', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none', resize: 'vertical' }}
              />
              {canManage() && (
                <button onClick={handleSaveBrief} className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
                  Save Brief
                </button>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '14px' }}>
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Users size={18} color="var(--accent-indigo)" /> Collaborators & Roles
                </h3>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {(project.memberRoles || []).length || 1} team members
                </span>
              </div>

              {/* Add Collaborator Form */}
              {canManage() && (
                <form onSubmit={handleAddCollaborator} style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                  <input
                    type="text"
                    value={newCollaboratorEmail}
                    onChange={(e) => setNewCollaboratorEmail(e.target.value)}
                    placeholder="Add member (e.g. Reena-2005 or username:role)..."
                    style={{ flex: 1, padding: '7px 10px', borderRadius: '6px', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', fontSize: '0.82rem' }}
                  />
                  <select
                    value={newCollaboratorRole}
                    onChange={(e) => setNewCollaboratorRole(e.target.value)}
                    style={{ padding: '7px 10px', borderRadius: '6px', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', fontSize: '0.82rem' }}
                  >
                    <option value="admin">Admin</option>
                    <option value="editor">Editor</option>
                    <option value="viewer">Viewer</option>
                  </select>
                  <button
                    type="submit"
                    disabled={isUpdatingCollaborator || !newCollaboratorEmail.trim()}
                    className="btn btn-secondary"
                    style={{ padding: '7px 14px', fontSize: '0.8rem', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '4px' }}
                  >
                    <Plus size={14} /> Add
                  </button>
                </form>
              )}

              {/* Collaborators List Grouped by Role (Admin, Editor, Viewer) */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '6px' }}>
                {[
                  {
                    id: 'admin',
                    label: 'Admin',
                    tagBg: 'rgba(99, 102, 241, 0.15)',
                    tagColor: '#818cf8',
                    desc: 'Full project management and task execution'
                  },
                  {
                    id: 'editor',
                    label: 'Editor',
                    tagBg: 'rgba(16, 185, 129, 0.15)',
                    tagColor: '#34d399',
                    desc: 'Can edit brief, deliverables, notes, and tasks'
                  },
                  {
                    id: 'viewer',
                    label: 'Viewer',
                    tagBg: 'rgba(148, 163, 184, 0.15)',
                    tagColor: '#cbd5e1',
                    desc: 'Read-only access to project data and files'
                  }
                ].map((roleGroup) => {
                  const membersUnderRole = (Array.isArray(project.memberRoles) ? project.memberRoles : [])
                    .filter((m) => m.email && m.email.toLowerCase() !== 'user')
                    .filter((m) => (m.role || 'viewer').toLowerCase() === roleGroup.id);

                  return (
                    <div
                      key={roleGroup.id}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '8px',
                        background: 'rgba(255, 255, 255, 0.02)',
                        border: '1px solid var(--border-color)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span
                            style={{
                              fontSize: '0.7rem',
                              padding: '2px 8px',
                              borderRadius: '999px',
                              background: roleGroup.tagBg,
                              color: roleGroup.tagColor,
                              fontWeight: 600,
                              textTransform: 'uppercase'
                            }}
                          >
                            {roleGroup.label}
                          </span>
                          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                            {roleGroup.desc}
                          </span>
                        </div>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                          {membersUnderRole.length}
                        </span>
                      </div>

                      {membersUnderRole.length === 0 ? (
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontStyle: 'italic', padding: '4px 2px' }}>
                          No members assigned under {roleGroup.label}.
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          {membersUnderRole.map((m, mIdx) => (
                            <div
                              key={mIdx}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '6px 10px',
                                borderRadius: '6px',
                                background: 'rgba(255, 255, 255, 0.03)',
                                border: '1px solid rgba(255, 255, 255, 0.05)',
                                fontSize: '0.82rem'
                              }}
                            >
                              <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{m.username || m.email}</span>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <select
                                  value={(m.role || 'viewer').toLowerCase()}
                                  onChange={(e) => handleUpdateCollaboratorRole(m.username || m.email, e.target.value)}
                                  disabled={isUpdatingCollaborator}
                                  style={{
                                    padding: '3px 8px',
                                    borderRadius: '6px',
                                    background: 'var(--bg-input)',
                                    border: '1px solid var(--border-color)',
                                    color: 'var(--text-primary)',
                                    fontSize: '0.74rem',
                                    cursor: 'pointer'
                                  }}
                                  title="Change role"
                                >
                                  <option value="admin">Admin</option>
                                  <option value="editor">Editor</option>
                                  <option value="viewer">Viewer</option>
                                </select>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCollaborator(m.username || m.email)}
                                  disabled={isUpdatingCollaborator}
                                  className="btn-icon"
                                  title={`Remove ${m.username || m.email}`}
                                  aria-label={`Remove ${m.username || m.email}`}
                                  style={{
                                    padding: '4px 6px',
                                    color: '#ef4444',
                                    background: 'rgba(239, 68, 68, 0.12)',
                                    borderRadius: '6px',
                                    border: '1px solid rgba(239, 68, 68, 0.25)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    cursor: 'pointer'
                                  }}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Workspace Codebase Binding Card */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '14px' }}>
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FolderGit2 size={18} color="var(--accent-indigo)" /> Workspace & Codebase Folder
                </h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', background: 'rgba(255,255,255,0.02)', padding: '14px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Status:</span>
                  {project.workspacePath ? (
                    <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: '6px', background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', fontWeight: 600 }}>
                      ● Bound ({workspaceFiles.length} files detected)
                    </span>
                  ) : (
                    <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: '6px', background: 'rgba(148, 163, 184, 0.15)', color: '#94a3b8' }}>
                      Not Bound
                    </span>
                  )}
                </div>

                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Bind this project to a local directory so the AI Task Runner and Chat can inspect code and write files directly.
                </div>

                {canManage() && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        type="text"
                        value={workspaceDraft}
                        onChange={(e) => setWorkspaceDraft(e.target.value)}
                        placeholder="e.g. workspace/projects/my-app"
                        style={{ flex: 1, padding: '7px 10px', borderRadius: '6px', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', fontSize: '0.82rem' }}
                      />
                      <button
                        type="button"
                        disabled={isBindingWorkspace || !workspaceDraft.trim()}
                        onClick={() => handleBindWorkspace()}
                        className="btn btn-primary"
                        style={{ padding: '7px 12px', fontSize: '0.8rem', whiteSpace: 'nowrap' }}
                      >
                        {isBindingWorkspace ? <Loader2 size={13} className="spin" /> : 'Bind Folder'}
                      </button>
                    </div>

                    {!project.workspacePath && (
                      <button
                        type="button"
                        onClick={() => handleBindWorkspace(`workspace/projects/${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`)}
                        className="btn btn-secondary"
                        style={{ alignSelf: 'flex-start', fontSize: '0.75rem', padding: '4px 10px' }}
                      >
                        ✨ Auto-Create Standard Folder
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Deliverables */}
              <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>Key Deliverables & Milestones</h3>
                {canManage() && (
                  <form onSubmit={handleAddDeliverable} style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      value={deliverableDraft}
                      onChange={(e) => setDeliverableDraft(e.target.value)}
                      placeholder="Add milestone / deliverable..."
                      style={{ flex: 1, padding: '8px 12px', borderRadius: '8px', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', fontSize: '0.85rem' }}
                    />
                    <button type="submit" className="btn btn-primary" title="Add milestone / deliverable"><Plus size={16} /></button>
                  </form>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {(project.deliverables || []).length === 0 ? (
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontStyle: 'italic', padding: '8px 0' }}>
                      No deliverables defined yet.
                    </div>
                  ) : (
                    (project.deliverables || []).map((d, i) => (
                      <div
                        key={i}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          background: 'rgba(255, 255, 255, 0.02)',
                          border: '1px solid var(--border-color)',
                          gap: '10px'
                        }}
                      >
                        {editingDeliverableIndex === i ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
                            <input
                              type="text"
                              value={editingDeliverableText}
                              onChange={(e) => setEditingDeliverableText(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveEditedDeliverable(i);
                                if (e.key === 'Escape') setEditingDeliverableIndex(null);
                              }}
                              autoFocus
                              style={{
                                flex: 1,
                                padding: '4px 8px',
                                borderRadius: '4px',
                                background: 'var(--bg-input)',
                                border: '1px solid var(--accent-indigo)',
                                color: 'var(--text-primary)',
                                fontSize: '0.85rem'
                              }}
                            />
                            <button type="button" className="btn-icon" title="Save" onClick={() => handleSaveEditedDeliverable(i)}>
                              <Check size={14} />
                            </button>
                            <button type="button" className="btn-icon" title="Cancel" onClick={() => setEditingDeliverableIndex(null)}>
                              <X size={14} />
                            </button>
                          </div>
                        ) : (
                          <>
                            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', wordBreak: 'break-word', flex: 1 }}>
                              • {d}
                            </span>
                            {canManage() && (
                              <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                                <button
                                  type="button"
                                  className="btn-icon"
                                  title="Edit deliverable"
                                  onClick={() => {
                                    setEditingDeliverableIndex(i);
                                    setEditingDeliverableText(d);
                                  }}
                                >
                                  <Edit3 size={14} />
                                </button>
                                <button
                                  type="button"
                                  className="btn-icon"
                                  title="Delete deliverable"
                                  onClick={() => handleDeleteDeliverable(i)}
                                  style={{ color: '#f87171' }}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Notes */}
              <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>Project Notes Log</h3>
                {canManage() && (
                  <form onSubmit={handleAddNote} style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="Add meeting note or decision..."
                      style={{ flex: 1, padding: '8px 12px', borderRadius: '8px', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', fontSize: '0.85rem' }}
                    />
                    <button type="submit" className="btn btn-primary" title="Add note"><Plus size={16} /></button>
                  </form>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {(project.notes || []).length === 0 ? (
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontStyle: 'italic', padding: '8px 0' }}>
                      No notes recorded yet.
                    </div>
                  ) : (
                    (project.notes || []).map((n, i) => (
                      <div
                        key={i}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          background: 'rgba(255, 255, 255, 0.02)',
                          border: '1px solid var(--border-color)',
                          gap: '10px'
                        }}
                      >
                        {editingNoteIndex === i ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
                            <input
                              type="text"
                              value={editingNoteText}
                              onChange={(e) => setEditingNoteText(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveEditedNote(i);
                                if (e.key === 'Escape') setEditingNoteIndex(null);
                              }}
                              autoFocus
                              style={{
                                flex: 1,
                                padding: '4px 8px',
                                borderRadius: '4px',
                                background: 'var(--bg-input)',
                                border: '1px solid var(--accent-indigo)',
                                color: 'var(--text-primary)',
                                fontSize: '0.85rem'
                              }}
                            />
                            <button type="button" className="btn-icon" title="Save" onClick={() => handleSaveEditedNote(i)}>
                              <Check size={14} />
                            </button>
                            <button type="button" className="btn-icon" title="Cancel" onClick={() => setEditingNoteIndex(null)}>
                              <X size={14} />
                            </button>
                          </div>
                        ) : (
                          <>
                            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', wordBreak: 'break-word', flex: 1 }}>
                              • {n}
                            </span>
                            {canManage() && (
                              <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                                <button
                                  type="button"
                                  className="btn-icon"
                                  title="Edit note"
                                  onClick={() => {
                                    setEditingNoteIndex(i);
                                    setEditingNoteText(n);
                                  }}
                                >
                                  <Edit3 size={14} />
                                </button>
                                <button
                                  type="button"
                                  className="btn-icon"
                                  title="Delete note"
                                  onClick={() => handleDeleteNote(i)}
                                  style={{ color: '#f87171' }}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 3. FILES TAB */}
        {activeTab === 'files' && (
          <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setFilesActiveSection('attachments')}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '6px',
                    fontSize: '0.85rem',
                    fontWeight: 500,
                    border: '1px solid var(--border-color)',
                    background: filesActiveSection === 'attachments' ? 'rgba(99, 102, 241, 0.2)' : 'transparent',
                    color: filesActiveSection === 'attachments' ? 'var(--accent-indigo)' : 'var(--text-muted)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <Paperclip size={14} /> Uploaded Documents ({project.attachments?.length || 0})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFilesActiveSection('codebase');
                    if (project.id) {
                      fetchProjectWorkspaceFiles(project.id).then((wsRes) => {
                        if (wsRes?.files) setWorkspaceFiles(wsRes.files);
                      });
                    }
                  }}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '6px',
                    fontSize: '0.85rem',
                    fontWeight: 500,
                    border: '1px solid var(--border-color)',
                    background: filesActiveSection === 'codebase' ? 'rgba(99, 102, 241, 0.2)' : 'transparent',
                    color: filesActiveSection === 'codebase' ? 'var(--accent-indigo)' : 'var(--text-muted)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <Code2 size={14} /> Bound Codebase Files ({workspaceFiles.length})
                </button>
              </div>

              {filesActiveSection === 'attachments' && canManage() && (
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <label className="btn btn-secondary" style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <input
                      type="file"
                      onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                      style={{ display: 'none' }}
                    />
                    <Upload size={14} /> {selectedFile ? selectedFile.name : 'Select File'}
                  </label>
                  {selectedFile && (
                    <button
                      onClick={handleUploadFile}
                      disabled={isUploading}
                      className="btn btn-primary"
                      style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                    >
                      {isUploading ? <Loader2 size={14} className="spin" /> : <Check size={14} />}
                      Upload
                    </button>
                  )}
                </div>
              )}
            </div>

            {filesActiveSection === 'attachments' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {(project.attachments || []).length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
                    No documents uploaded for this project yet. Click "Select File" to upload specifications, diagrams, or assets.
                  </div>
                ) : (
                  (project.attachments || []).map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '12px 16px',
                        borderRadius: '8px',
                        background: 'rgba(255,255,255,0.02)',
                        border: '1px solid var(--border-color)'
                      }}
                    >
                      <div 
                        onClick={() => openProjectAttachment(project.id, item)}
                        style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          gap: '10px',
                          cursor: 'pointer',
                          flex: 1
                        }}
                        title="Click to open file"
                      >
                        <Paperclip size={18} color="#818cf8" />
                        <span 
                          style={{ 
                            fontWeight: 500, 
                            fontSize: '0.9rem',
                            color: 'var(--text-primary)',
                            transition: 'all 0.15s ease'
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.color = '#818cf8'; e.currentTarget.style.textDecoration = 'underline'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-primary)'; e.currentTarget.style.textDecoration = 'none'; }}
                        >
                          {item}
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <button
                          type="button"
                          onClick={() => downloadProjectAttachment(project.id, item)}
                          className="btn btn-secondary"
                          style={{ padding: '6px 12px', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                          title="Download file"
                        >
                          <Download size={13} /> Download
                        </button>
                        {canManage() && (
                          <button
                            onClick={() => handleDeleteAttachment(item)}
                            className="btn-icon"
                            style={{ padding: '6px' }}
                            title="Delete attachment"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    <strong>Root Folder:</strong>{' '}
                    <code style={{ background: 'rgba(0,0,0,0.3)', padding: '2px 6px', borderRadius: '4px', color: '#a5b4fc' }}>
                      {project.workspacePath || 'None'}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      fetchProjectWorkspaceFiles(project.id).then((wsRes) => {
                        if (wsRes?.files) setWorkspaceFiles(wsRes.files);
                      });
                    }}
                    className="btn btn-secondary"
                    style={{ fontSize: '0.75rem', padding: '4px 10px' }}
                  >
                    Refresh Files
                  </button>
                </div>

                {!project.workspacePath ? (
                  <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
                    No workspace folder bound yet. Go to <strong>Project Info</strong> to bind a local directory.
                  </div>
                ) : workspaceFiles.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
                    The linked directory is currently empty.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {workspaceFiles.map((file, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '10px 14px',
                          borderRadius: '8px',
                          background: 'rgba(255,255,255,0.02)',
                          border: '1px solid var(--border-color)'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <Code2 size={16} color="var(--accent-indigo)" />
                          <span style={{ fontWeight: 500, fontSize: '0.86rem', fontFamily: 'monospace' }}>
                            {file.name}
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {(file.size / 1024).toFixed(1)} KB · {file.modified}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleViewWorkspaceFile(file.name)}
                            className="btn btn-secondary"
                            style={{ padding: '4px 10px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                          >
                            <Eye size={12} /> Preview
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}


        {/* 5. ACTIVITY TAB */}
        {activeTab === 'activity' && (
          <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600 }}>Project Activity Timeline</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '6px' }}>
              <div style={{ borderLeft: '2px solid var(--accent-indigo)', paddingLeft: '12px' }}>
                <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{project.name}</div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: '2px' }}>Status: {project.status} · Progress: {project.progress}%</div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '2px' }}>Last updated: {project.updated || 'Recent'}</div>
              </div>
              {(project.notes || []).map((n, idx) => (
                <div key={idx} style={{ borderLeft: '2px solid var(--accent-emerald)', paddingLeft: '12px' }}>
                  <div style={{ fontWeight: 500, fontSize: '0.85rem' }}>Note Logged</div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: '2px' }}>{n}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* AI Execution Result Modal */}
      {executionResultModal && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px'
          }}
          onClick={() => setExecutionResultModal(null)}
        >
          <div
            className="glass-card"
            style={{
              width: '100%',
              maxWidth: '680px',
              maxHeight: '85vh',
              display: 'flex',
              flexDirection: 'column',
              padding: '24px',
              gap: '16px',
              border: '1px solid var(--accent-indigo)',
              boxShadow: '0 20px 40px rgba(0,0,0,0.5)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CheckCircle2 size={20} color="#34d399" />
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600 }}>Task Executed with AI 🤖</h3>
              </div>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setExecutionResultModal(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <strong>Task:</strong> {executionResultModal.taskTitle}
            </div>

            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '14px',
                borderRadius: '8px',
                background: 'rgba(0, 0, 0, 0.4)',
                border: '1px solid var(--border-color)',
                fontSize: '0.85rem',
                lineHeight: 1.6,
                color: 'var(--text-primary)',
                whiteSpace: 'pre-wrap',
                fontFamily: 'monospace'
              }}
            >
              {executionResultModal.output}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  navigator.clipboard.writeText(executionResultModal.output);
                }}
              >
                Copy Output
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setExecutionResultModal(null)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Codebase File Preview Modal */}
      {viewingFileModal && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px'
          }}
          onClick={() => setViewingFileModal(null)}
        >
          <div
            className="glass-card"
            style={{
              width: '100%',
              maxWidth: '820px',
              maxHeight: '85vh',
              display: 'flex',
              flexDirection: 'column',
              padding: '24px',
              gap: '16px',
              border: '1px solid var(--accent-indigo)',
              boxShadow: '0 20px 40px rgba(0,0,0,0.5)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Code2 size={20} color="var(--accent-indigo)" />
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, fontFamily: 'monospace' }}>
                  {viewingFileModal.name}
                </h3>
              </div>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setViewingFileModal(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '14px',
                borderRadius: '8px',
                background: 'rgba(0, 0, 0, 0.5)',
                border: '1px solid var(--border-color)',
                fontSize: '0.82rem',
                lineHeight: 1.6,
                color: 'var(--text-primary)',
                whiteSpace: 'pre-wrap',
                fontFamily: 'monospace'
              }}
            >
              {viewingFileModal.content}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  navigator.clipboard.writeText(viewingFileModal.content);
                }}
              >
                Copy Content
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setViewingFileModal(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
