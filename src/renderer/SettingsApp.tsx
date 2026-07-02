import React, { useEffect, useState } from 'react';
import TaskList from './components/tasks/TaskList';
import ProjectList from './components/projects/ProjectList';

import HudElementsSettings from './components/settings/HudElementsSettings';
import TransparencySettings from './components/settings/TransparencySettings';
import ShortcutSettings from './components/settings/ShortcutSettings';
import EmailSettings from './components/settings/EmailSettings';
import DisplaySettings from './components/settings/DisplaySettings';
import StatisticsSettings from './components/settings/StatisticsSettings';
import SupportSettings from './components/settings/SupportSettings';
import { useSettingsStore } from './stores/settingsStore';
import { useTaskStore } from './stores/taskStore';
import { useProjectStore } from './stores/projectStore';
import './styles/settings.css';

type Tab = 'tasks' | 'projects' | 'statistics' | 'hudElements' | 'display' | 'transparency' | 'shortcuts' | 'notifications' | 'support';

export default function SettingsApp() {
  const [activeTab, setActiveTab] = useState<Tab>('tasks');
  const loadSettings = useSettingsStore((s) => s.loadSettings);
  const loadTasks = useTaskStore((s) => s.loadTasks);
  const loadProjects = useProjectStore((s) => s.loadProjects);

  useEffect(() => {
    loadSettings();
    loadTasks();
    loadProjects();
  }, [loadSettings, loadTasks, loadProjects]);

  const tabs: { key: Tab; label: string }[] = [
    { key: 'tasks', label: 'Daily Tasks' },
    { key: 'projects', label: 'Projects' },
    { key: 'statistics', label: 'Statistics' },
    { key: 'hudElements', label: 'HUD Elements' },
    { key: 'display', label: 'Display' },
    { key: 'transparency', label: 'Transparency' },
    { key: 'shortcuts', label: 'Shortcuts' },
    { key: 'notifications', label: 'Notifications' },
    { key: 'support', label: 'Support' },
  ];

  return (
    <div className="settings-app">
      <div className="settings-titlebar">
        <span className="settings-title">ATLAS SETTINGS</span>
        <button className="titlebar-close" onClick={() => window.atlas.window.closeSettings()}>
          x
        </button>
      </div>

      <div className="settings-body">
        <div className="settings-sidebar">
          {tabs.map((tab) => (
            <div
              key={tab.key}
              className={`sidebar-item ${activeTab === tab.key ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </div>
          ))}
        </div>

        <div className="settings-content">
          {activeTab === 'tasks' && <TaskList />}
          {activeTab === 'projects' && <ProjectList />}
          {activeTab === 'statistics' && <StatisticsSettings />}
          {activeTab === 'hudElements' && <HudElementsSettings />}
          {activeTab === 'display' && <DisplaySettings />}
          {activeTab === 'transparency' && <TransparencySettings />}
          {activeTab === 'shortcuts' && <ShortcutSettings />}
          {activeTab === 'notifications' && <EmailSettings />}
          {activeTab === 'support' && <SupportSettings />}
        </div>
      </div>
    </div>
  );
}
