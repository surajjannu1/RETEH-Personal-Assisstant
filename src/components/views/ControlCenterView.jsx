import React from 'react';
import ControlOverview from './control/ControlOverview';
import ControlRuntime from './control/ControlRuntime';
import ControlModels from './control/ControlModels';
import ControlMemory from './control/ControlMemory';
import ControlPlugins from './control/ControlPlugins';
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
      case 'plugins':
        return <ControlPlugins />;
      case 'integrations':
        return <ControlIntegrations />;
      default:
        return <ControlOverview onSelectSubTab={setSubTab} />;
    }
  };

  return (
    <div style={{ flex: 1, padding: '24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Render Active Sub-Page */}
      {renderSubView()}
    </div>
  );
}
