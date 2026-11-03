import React, { useState, useEffect } from 'react';
import ControlOverview from './control/ControlOverview';
import ControlRuntime from './control/ControlRuntime';
import ControlModels from './control/ControlModels';
import ControlMemory from './control/ControlMemory';
import ControlInventory from './control/ControlInventory';
import ControlIntegrations from './control/ControlIntegrations';

export default function ControlCenterView({ subTab, setSubTab }) {
  const currentSubTab = subTab || 'overview';
  const [visitedSubTabs, setVisitedSubTabs] = useState(() => new Set([currentSubTab === 'plugins' ? 'inventory' : currentSubTab]));

  useEffect(() => {
    setVisitedSubTabs(prev => {
      const key = currentSubTab === 'plugins' ? 'inventory' : currentSubTab;
      if (prev.has(key)) return prev;
      const next = new Set(prev);
      next.add(key);
      return next;
    });
  }, [currentSubTab]);

  const isConstrained = currentSubTab === 'inventory' || currentSubTab === 'plugins' || currentSubTab === 'integrations';

  return (
    <div style={{ 
      flex: 1, 
      padding: '24px', 
      overflowY: isConstrained ? 'hidden' : 'auto', 
      overflowX: 'hidden',
      display: 'flex', 
      flexDirection: 'column', 
      gap: '20px',
      height: '100%',
      minHeight: 0,
      boxSizing: 'border-box'
    }}>
      {visitedSubTabs.has('overview') && (
        <div style={{ display: currentSubTab === 'overview' ? 'flex' : 'none', flexDirection: 'column', flex: 1, minHeight: 0, height: '100%' }}>
          <ControlOverview onSelectSubTab={setSubTab} />
        </div>
      )}

      {visitedSubTabs.has('runtime') && (
        <div style={{ display: currentSubTab === 'runtime' ? 'flex' : 'none', flexDirection: 'column', flex: 1, minHeight: 0, height: '100%' }}>
          <ControlRuntime />
        </div>
      )}

      {visitedSubTabs.has('models') && (
        <div style={{ display: currentSubTab === 'models' ? 'flex' : 'none', flexDirection: 'column', flex: 1, minHeight: 0, height: '100%' }}>
          <ControlModels />
        </div>
      )}

      {visitedSubTabs.has('memory') && (
        <div style={{ display: currentSubTab === 'memory' ? 'flex' : 'none', flexDirection: 'column', flex: 1, minHeight: 0, height: '100%' }}>
          <ControlMemory />
        </div>
      )}

      {visitedSubTabs.has('inventory') && (
        <div style={{ display: (currentSubTab === 'inventory' || currentSubTab === 'plugins') ? 'flex' : 'none', flexDirection: 'column', flex: 1, minHeight: 0, height: '100%' }}>
          <ControlInventory initialTab="skills" />
        </div>
      )}

      {visitedSubTabs.has('integrations') && (
        <div style={{ display: currentSubTab === 'integrations' ? 'flex' : 'none', flexDirection: 'column', flex: 1, minHeight: 0, height: '100%' }}>
          <ControlIntegrations />
        </div>
      )}
    </div>
  );
}
