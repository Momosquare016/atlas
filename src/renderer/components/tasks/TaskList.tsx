import React, { useEffect, useState } from 'react';
import { Task, Priority } from '../../../shared/types';
import { useTaskStore } from '../../stores/taskStore';
import { useProjectStore } from '../../stores/projectStore';
import TaskCard from './TaskCard';
import TaskForm from './TaskForm';

export default function TaskList() {
  const { tasks, loadTasks, createTask, updateTask, deleteTask } = useTaskStore();
  const loadProjects = useProjectStore((s) => s.loadProjects);
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  useEffect(() => {
    loadTasks();
    loadProjects();
  }, [loadTasks, loadProjects]);

  const handleSave = async (data: { name: string; priority: Priority; color: string; isRepetitive?: boolean; projectId?: string }) => {
    if (editingTask) {
      await updateTask({ ...editingTask, ...data });
    } else {
      await createTask(data);
    }
    setShowForm(false);
    setEditingTask(null);
  };

  const handleEdit = (task: Task) => {
    setEditingTask(task);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    await deleteTask(id);
  };

  return (
    <div className="settings-section">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2>Tasks</h2>
        <button className="btn btn-primary" onClick={() => { setEditingTask(null); setShowForm(true); }}>
          + New Task
        </button>
      </div>

      {tasks.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-dim)' }}>
          No tasks yet. Create one to get started!
        </div>
      ) : (
        <div className="task-list">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {showForm && (
        <TaskForm
          task={editingTask}
          onSave={handleSave}
          onCancel={() => { setShowForm(false); setEditingTask(null); }}
        />
      )}
    </div>
  );
}
