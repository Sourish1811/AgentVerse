import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card } from '@/components/ui/card';
import { ArrowLeft, Plus, CheckCircle2, Circle, Trash2, Clock } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const TaskManager = ({ user, onLogout }) => {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    priority: 'medium',
    scheduled_time: ''
  });

  const token = localStorage.getItem('token');

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    try {
      const response = await axios.get(`${API}/tasks`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTasks(response.data);
    } catch (error) {
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  const createTask = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/tasks`, newTask, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Task created successfully');
      setNewTask({ title: '', description: '', priority: 'medium', scheduled_time: '' });
      setDialogOpen(false);
      loadTasks();
    } catch (error) {
      toast.error('Failed to create task');
    }
  };

  const updateTaskStatus = async (taskId, status) => {
    try {
      await axios.patch(
        `${API}/tasks/${taskId}`,
        null,
        {
          params: { status },
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      toast.success('Task updated');
      loadTasks();
    } catch (error) {
      toast.error('Failed to update task');
    }
  };

  const deleteTask = async (taskId) => {
    try {
      await axios.delete(`${API}/tasks/${taskId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Task deleted');
      loadTasks();
    } catch (error) {
      toast.error('Failed to delete task');
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'text-red-600 bg-red-50 border-red-200';
      case 'medium': return 'text-amber-600 bg-amber-50 border-amber-200';
      case 'low': return 'text-green-600 bg-green-50 border-green-200';
      default: return 'text-sky-600 bg-sky-50 border-sky-200';
    }
  };

  const groupedTasks = {
    pending: tasks.filter(t => t.status === 'pending'),
    in_progress: tasks.filter(t => t.status === 'in_progress'),
    completed: tasks.filter(t => t.status === 'completed')
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-blue-50 to-cyan-50">
      {/* Header */}
      <header className="glass-morphism border-b border-sky-100 px-6 py-4">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              onClick={() => navigate('/dashboard')}
              variant="ghost"
              size="icon"
              data-testid="back-to-dashboard-btn"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <span className="text-4xl">⚡</span>
            <div>
              <h1 className="text-2xl font-bold gradient-text">Task Manager</h1>
              <p className="text-sm text-sky-600">Organize and automate your tasks</p>
            </div>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="btn-primary" data-testid="add-task-btn">
                <Plus className="w-4 h-4 mr-2" />
                Add Task
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Create New Task</DialogTitle>
              </DialogHeader>
              <form onSubmit={createTask} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    placeholder="Task title"
                    value={newTask.title}
                    onChange={(e) => setNewTask({...newTask, title: e.target.value})}
                    required
                    data-testid="task-title-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Task description"
                    value={newTask.description}
                    onChange={(e) => setNewTask({...newTask, description: e.target.value})}
                    required
                    data-testid="task-description-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="priority">Priority</Label>
                  <Select
                    value={newTask.priority}
                    onValueChange={(value) => setNewTask({...newTask, priority: value})}
                  >
                    <SelectTrigger data-testid="task-priority-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="scheduled_time">Schedule (Optional)</Label>
                  <Input
                    id="scheduled_time"
                    type="datetime-local"
                    value={newTask.scheduled_time}
                    onChange={(e) => setNewTask({...newTask, scheduled_time: e.target.value})}
                    data-testid="task-schedule-input"
                  />
                </div>
                <Button type="submit" className="w-full btn-primary" data-testid="create-task-btn">
                  Create Task
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      {/* Task Board */}
      <div className="container mx-auto px-6 py-8">
        {loading ? (
          <div className="text-center py-12">
            <p className="text-sky-600">Loading tasks...</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-6">
            {/* Pending */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <Circle className="w-5 h-5 text-sky-500" />
                <h2 className="text-xl font-bold text-sky-900">Pending</h2>
                <span className="text-sky-600">({groupedTasks.pending.length})</span>
              </div>
              {groupedTasks.pending.map(task => (
                <Card
                  key={task.id}
                  className="p-4 glass-morphism border-l-4 border-sky-400 fade-in"
                  data-testid={`task-${task.id}`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-sky-900">{task.title}</h3>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => deleteTask(task.id)}
                      data-testid={`delete-task-${task.id}`}
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                  <p className="text-sm text-sky-600 mb-3">{task.description}</p>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs px-2 py-1 rounded-full border ${getPriorityColor(task.priority)}`}>
                      {task.priority}
                    </span>
                    <Button
                      size="sm"
                      onClick={() => updateTaskStatus(task.id, 'in_progress')}
                      data-testid={`start-task-${task.id}`}
                    >
                      Start
                    </Button>
                  </div>
                  {task.scheduled_time && (
                    <div className="mt-2 flex items-center gap-1 text-xs text-sky-500">
                      <Clock className="w-3 h-3" />
                      {new Date(task.scheduled_time).toLocaleString()}
                    </div>
                  )}
                </Card>
              ))}
              {groupedTasks.pending.length === 0 && (
                <p className="text-center text-sky-400 py-8">No pending tasks</p>
              )}
            </div>

            {/* In Progress */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <Circle className="w-5 h-5 text-amber-500" />
                <h2 className="text-xl font-bold text-sky-900">In Progress</h2>
                <span className="text-sky-600">({groupedTasks.in_progress.length})</span>
              </div>
              {groupedTasks.in_progress.map(task => (
                <Card
                  key={task.id}
                  className="p-4 glass-morphism border-l-4 border-amber-400 fade-in"
                  data-testid={`task-${task.id}`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-sky-900">{task.title}</h3>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => deleteTask(task.id)}
                      data-testid={`delete-task-${task.id}`}
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                  <p className="text-sm text-sky-600 mb-3">{task.description}</p>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs px-2 py-1 rounded-full border ${getPriorityColor(task.priority)}`}>
                      {task.priority}
                    </span>
                    <Button
                      size="sm"
                      onClick={() => updateTaskStatus(task.id, 'completed')}
                      data-testid={`complete-task-${task.id}`}
                    >
                      Complete
                    </Button>
                  </div>
                </Card>
              ))}
              {groupedTasks.in_progress.length === 0 && (
                <p className="text-center text-sky-400 py-8">No tasks in progress</p>
              )}
            </div>

            {/* Completed */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <CheckCircle2 className="w-5 h-5 text-green-500" />
                <h2 className="text-xl font-bold text-sky-900">Completed</h2>
                <span className="text-sky-600">({groupedTasks.completed.length})</span>
              </div>
              {groupedTasks.completed.map(task => (
                <Card
                  key={task.id}
                  className="p-4 glass-morphism border-l-4 border-green-400 opacity-75 fade-in"
                  data-testid={`task-${task.id}`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-sky-900 line-through">{task.title}</h3>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => deleteTask(task.id)}
                      data-testid={`delete-task-${task.id}`}
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                  <p className="text-sm text-sky-600">{task.description}</p>
                </Card>
              ))}
              {groupedTasks.completed.length === 0 && (
                <p className="text-center text-sky-400 py-8">No completed tasks</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TaskManager;
