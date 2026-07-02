import React, { useEffect } from 'react';
import XpCircle from './XpCircle';
import { useXpStore } from '../../stores/xpStore';
import { useTaskStore } from '../../stores/taskStore';

interface Props {
  taskIds: string[];
}

export default function XpCircleGroup({ taskIds }: Props) {
  const { xpData, loadXpData } = useXpStore();
  const tasks = useTaskStore((s) => s.tasks);

  useEffect(() => {
    loadXpData();
    const interval = setInterval(loadXpData, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, [loadXpData]);

  if (taskIds.length === 0) {
    return (
      <div style={{ color: 'var(--text-dim)', fontSize: 12, textAlign: 'center', padding: 8 }}>
        No active tasks
      </div>
    );
  }

  return (
    <div className="xp-circle-group">
      {taskIds.map((taskId) => {
        const xp = xpData.find((x) => x.taskId === taskId);
        const task = tasks.find((t) => t.id === taskId);
        if (!xp || !task) return null;

        return (
          <XpCircle
            key={taskId}
            xpData={xp}
            taskName={task.name}
            priority={task.priority}
          />
        );
      })}
    </div>
  );
}
