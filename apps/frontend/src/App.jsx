import React, { useState, useEffect } from 'react';
import Sidebar from './components/common/Sidebar';
import FooterStatus from './components/common/FooterStatus';
import CommandPaletteModal from './components/common/CommandPaletteModal';
import NewWorkflowModal from './components/common/NewWorkflowModal';
import { Menu } from 'lucide-react';
import ErrorBoundary from './components/common/ErrorBoundary';
import { ThemeProvider } from './context/ThemeContext';
import { VoiceAssistantProvider, VoiceAssistantHUD } from './context/VoiceAssistantContext';
import { createWorkflow } from './services/api';

import HomeView from './components/views/HomeView';
import ChatView from './components/views/ChatView';
import ProjectsView from './components/views/ProjectsView';
import ProjectDetailsView from './components/views/ProjectDetailsView';
import WorkflowsView from './components/views/WorkflowsView';
import ControlCenterView from './components/views/ControlCenterView';
import SettingsView from './components/views/SettingsView';
import NotificationsCenterView from './components/views/NotificationsCenterView';

export default function App() {
  const [activeTab, setActiveTab] = useState(() => {
    return localStorage.getItem('reteh_active_tab') || 'home';
  });
  const [subTab, setSubTab] = useState(() => {
    return localStorage.getItem('reteh_sub_tab') || 'overview';
  });
  const [activeProjectId, setActiveProjectId] = useState(() => {
    return localStorage.getItem('reteh_active_project_id') || null;
  });
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    return localStorage.getItem('reteh_sidebar_collapsed') === 'true';
  });
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isWorkflowOpen, setIsWorkflowOpen] = useState(false);
  const [workflowModalData, setWorkflowModalData] = useState(null);

  const handleOpenWorkflowModal = (data = null) => {
    setWorkflowModalData(data);
    setIsWorkflowOpen(true);
  };
  const [authUser] = useState({
    role: 'admin'
  });

  // Sync state to localStorage for persistence across browser refresh
  useEffect(() => {
    localStorage.setItem('reteh_active_tab', activeTab);
  }, [activeTab]);

  useEffect(() => {
    localStorage.setItem('reteh_sub_tab', subTab);
  }, [subTab]);

  useEffect(() => {
    if (activeProjectId) {
      localStorage.setItem('reteh_active_project_id', activeProjectId);
    } else {
      localStorage.removeItem('reteh_active_project_id');
    }
  }, [activeProjectId]);

  useEffect(() => {
    localStorage.setItem('reteh_sidebar_collapsed', isSidebarCollapsed);
  }, [isSidebarCollapsed]);

  // Global hotkeys (Cmd+K / Ctrl+K, Cmd+J)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandOpen(prev => !prev);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setActiveTab('chat');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Automatically switch to chat view when a voice task is triggered via "Hey RETEH"
  useEffect(() => {
    const handleVoiceTask = (e) => {
      if (e.detail && e.detail.task) {
        setActiveTab('chat');
      }
    };
    window.addEventListener('reteh-voice-task', handleVoiceTask);
    return () => window.removeEventListener('reteh-voice-task', handleVoiceTask);
  }, []);

  const navigateTo = (tab, sub = 'overview', actionState = null) => {
    setActiveTab(tab);
    setSubTab(sub);
    if (actionState) {
      localStorage.setItem('reteh_pending_action', JSON.stringify(actionState));
    }
    setIsMobileSidebarOpen(false);
  };

  const handleOpenProjectDetails = (projectId) => {
    setActiveProjectId(projectId);
    setActiveTab('project-details');
    setIsMobileSidebarOpen(false);
  };

  const renderCurrentView = () => {
    switch (activeTab) {
      case 'home':
        return <HomeView onNavigate={navigateTo} onOpenWorkflowModal={handleOpenWorkflowModal} />;
      case 'projects':
        return <ProjectsView currentUser={authUser} onOpenProject={handleOpenProjectDetails} />;
      case 'project-details':
        return (
          <ProjectDetailsView
            projectId={activeProjectId}
            onBack={() => setActiveTab('projects')}
            currentUser={authUser}
          />
        );
      case 'workflows':
        return <WorkflowsView onOpenModal={handleOpenWorkflowModal} />;
      case 'notifications':
        return <NotificationsCenterView />;
      case 'control':
        return <ControlCenterView subTab={subTab} setSubTab={setSubTab} />;
      case 'settings':
        return <SettingsView />;
      default:
        return <HomeView onNavigate={navigateTo} onOpenWorkflowModal={handleOpenWorkflowModal} />;
    }
  };

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <VoiceAssistantProvider>
          <VoiceAssistantHUD />
          <div style={{ display: 'flex', width: '100vw', height: '100vh', overflow: 'hidden', backgroundColor: 'var(--bg-dark)' }}>
          <Sidebar 
            activeTab={activeTab} 
            setActiveTab={setActiveTab} 
            subTab={subTab} 
            setSubTab={setSubTab}
            isCollapsed={isSidebarCollapsed}
            setIsCollapsed={setIsSidebarCollapsed}
            isMobileOpen={isMobileSidebarOpen}
            onCloseMobile={() => setIsMobileSidebarOpen(false)}
            onOpenCommandPalette={() => setIsCommandOpen(true)}
          />

          {/* Main App Content Layout */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', position: 'relative', minHeight: 0 }}>
            {/* Mobile hamburger button (hidden on desktop) */}
            <button 
              onClick={() => setIsMobileSidebarOpen(prev => !prev)}
              className="show-on-mobile btn-icon"
              style={{
                position: 'absolute',
                top: '12px',
                left: '12px',
                zIndex: 30,
                background: 'rgba(13, 15, 26, 0.85)',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                padding: '6px',
                backdropFilter: 'blur(10px)'
              }}
              title="Toggle Navigation"
            >
              <Menu size={18} color="var(--text-primary)" />
            </button>

            {/* View Renderer Body */}
            <main style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', minHeight: 0, height: '100%', position: 'relative' }}>
              {/* Keep ChatView mounted always so active streams, generation state, and message tree are never lost on tab change */}
              <div style={{ flex: 1, height: '100%', display: activeTab === 'chat' ? 'flex' : 'none', flexDirection: 'column', minHeight: 0 }}>
                <ChatView />
              </div>

              {activeTab !== 'chat' && (
                <div style={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
                  {renderCurrentView()}
                </div>
              )}
            </main>

            {/* Footer Status Bar */}
            <FooterStatus />
          </div>

          {/* Interactive Modals */}
          <CommandPaletteModal 
            isOpen={isCommandOpen} 
            onClose={() => setIsCommandOpen(false)}
            onNavigate={navigateTo}
          />

          <NewWorkflowModal
            isOpen={isWorkflowOpen}
            initialData={workflowModalData}
            onClose={() => {
              setIsWorkflowOpen(false);
              setWorkflowModalData(null);
            }}
            onCreate={async (newWf) => {
              await createWorkflow(newWf);
              navigateTo('workflows');
            }}
          />
        </div>
        </VoiceAssistantProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

