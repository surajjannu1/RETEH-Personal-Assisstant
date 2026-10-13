import React from 'react';
import ControlOverview from './control/ControlOverview';
import ControlRuntime from './control/ControlRuntime';
import ControlModels from './control/ControlModels';
import ControlMemory from './control/ControlMemory';
import ControlInventory from './control/ControlInventory';
import ControlIntegrations from './control/ControlIntegrations';

export default function ControlCenterView({ subTab, setSubTab }) {
  const renderSubView = () => {
    switch (subTab) {
      case 'overview':
        return <ControlOverview onSelectSubTab={setSubTab} />;
      case 'runtime':
        return <ControlRuntime />;
      case 'models':
        return <ControlModels />;
      case 'memory':
        return <ControlMemory />;
      case 'inventory':
      case 'plugins':
        return <ControlInventory initialTab="skills" />;
      case 'integrations':
        return <ControlIntegrations />;
      default:
        return <ControlOverview onSelectSubTab={setSubTab} />;
    }
  };

  const isConstrained = subTab === 'inventory' || subTab === 'plugins' || subTab === 'integrations';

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
      {/* Render Active Sub-Page */}
      {renderSubView()}
    </div>
  );
}
