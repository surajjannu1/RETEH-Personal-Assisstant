import React, { useState, useEffect } from 'react';
import Sidebar from './components/common/Sidebar';
import Header from './components/common/Header';
import FooterStatus from './components/common/FooterStatus';
import CommandPaletteModal from './components/common/CommandPaletteModal';
import NewWorkflowModal from './components/common/NewWorkflowModal';
import { ThemeProvider } from './context/ThemeContext';

import HomeView from './components/views/HomeView';
import ChatView from './components/views/ChatView';
import ProjectsView from './components/views/ProjectsView';
import WorkflowsView from './components/views/WorkflowsView';
import ControlCenterView from './components/views/ControlCenterView';
import SettingsView from './components/views/SettingsView';

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [subTab, setSubTab] = useState('overview');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isWorkflowOpen, setIsWorkflowOpen] = useState(false);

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

  const navigateTo = (tab, sub = 'overview') => {
    setActiveTab(tab);
    setSubTab(sub);
    setIsMobileSidebarOpen(false);
  };

  const renderCurrentView = () => {
    switch (activeTab) {
      case 'home':
        return <HomeView onNavigate={navigateTo} onOpenWorkflowModal={() => setIsWorkflowOpen(true)} />;
      case 'chat':
        return <ChatView />;
      case 'projects':
        return <ProjectsView />;
      case 'workflows':
        return <WorkflowsView onOpenModal={() => setIsWorkflowOpen(true)} />;
      case 'notifications':
        return <HomeView onNavigate={navigateTo} onOpenWorkflowModal={() => setIsWorkflowOpen(true)} />;
      case 'control':
        return <ControlCenterView subTab={subTab} setSubTab={setSubTab} />;
      case 'settings':
        return <SettingsView />;
      default:
        return <HomeView onNavigate={navigateTo} onOpenWorkflowModal={() => setIsWorkflowOpen(true)} />;
    }
  };

  return (
    <ThemeProvider>
      <div style={{ display: 'flex', width: '100vw', height: '100vh', overflow: 'hidden', backgroundColor: 'var(--bg-dark)' }}>
        {/* Primary Sidebar */}
        <Sidebar 
          activeTab={activeTab} 
          setActiveTab={setActiveTab} 
          subTab={subTab} 
          setSubTab={setSubTab}
          isCollapsed={isSidebarCollapsed}
          setIsCollapsed={setIsSidebarCollapsed}
          isMobileOpen={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
        />

        {/* Main App Content Layout */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', position: 'relative' }}>
          {/* Header Bar */}
          <Header 
            activeTab={activeTab} 
            subTab={subTab} 
            onOpenCommandPalette={() => setIsCommandOpen(true)}
            onToggleMobileSidebar={() => setIsMobileSidebarOpen(prev => !prev)}
          />

          {/* View Renderer Body */}
          <main style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            {renderCurrentView()}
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
          onClose={() => setIsWorkflowOpen(false)}
          onCreate={(newWf) => {
            navigateTo('workflows');
          }}
        />
      </div>
    </ThemeProvider>
  );
}

