import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  orderBy 
} from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../App';
import { Task, UserProfile } from '../types';
import { 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  Filter,
  MoreVertical,
  User as UserIcon,
  X
} from 'lucide-react';
import { format, isAfter } from 'date-fns';

export default function Tasks() {
  const { profile, isAdmin } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTask, setNewTask] = useState<Partial<Task>>({
    assignees: [],
    status: 'scheduled'
  });

  useEffect(() => {
    const q = query(collection(db, 'tasks'), orderBy('deadline', 'asc'));
    const unsub = onSnapshot(q, (snap) => {
      setTasks(snap.docs.map(d => ({ id: d.id, ...d.data() } as Task)));
      setLoading(false);
    });

    const usersUnsub = onSnapshot(collection(db, 'users'), (snap) => {
      setUsers(snap.docs.map(d => d.data() as UserProfile));
    });

    return () => {
      unsub();
      usersUnsub();
    };
  }, []);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !newTask.title || !newTask.deadline) return;

    const task: Task = {
      ...newTask as Task,
      createdBy: profile.uid,
      status: 'scheduled'
    };

    await addDoc(collection(db, 'tasks'), task);
    setShowAddModal(false);
    setNewTask({ assignees: [], status: 'scheduled' });
  };

  const handleCompleteTask = async (taskId: string, deadline: string) => {
    const now = new Date();
    const isDelayed = isAfter(now, new Date(deadline));
    
    if (isDelayed) {
      const reason = prompt('This task is delayed. Please provide a reason:');
      if (!reason) return;
      await updateDoc(doc(db, 'tasks', taskId), {
        status: 'completed',
        completedAt: now.toISOString(),
        delayReason: reason
      });
    } else {
      await updateDoc(doc(db, 'tasks', taskId), {
        status: 'completed',
        completedAt: now.toISOString()
      });
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!isAdmin) return;
    if (confirm('Are you sure you want to delete this task?')) {
      await deleteDoc(doc(db, 'tasks', taskId));
    }
  };

  if (loading) return <div>Loading tasks...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-serif font-bold">Task Management</h2>
        <button 
          onClick={() => setShowAddModal(true)}
          className="bg-[#5A5A40] text-white px-6 py-3 rounded-full flex items-center gap-2 hover:bg-[#4a4a30] transition-colors"
        >
          <Plus className="w-5 h-5" />
          Create Task
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {tasks.map((task) => (
          <div key={task.id} className="bg-white p-6 rounded-[32px] shadow-sm border border-gray-100 flex flex-col">
            <div className="flex justify-between items-start mb-4">
              <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                task.status === 'completed' ? 'bg-emerald-100 text-emerald-600' :
                task.status === 'delayed' ? 'bg-rose-100 text-rose-600' : 'bg-indigo-100 text-indigo-600'
              }`}>
                {task.status}
              </span>
              {isAdmin && (
                <button onClick={() => handleDeleteTask(task.id!)} className="text-gray-400 hover:text-red-500">
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <h3 className="text-lg font-serif font-bold mb-2">{task.title}</h3>
            <p className="text-sm text-gray-500 mb-4 line-clamp-2">{task.description}</p>

            <div className="space-y-3 mb-6 flex-1">
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <Clock className="w-4 h-4" />
                <span>Deadline: {format(new Date(task.deadline), 'MMM d, h:mm a')}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <UserIcon className="w-4 h-4" />
                <span>Assignees: {task.assignees.length} employees</span>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-50 flex items-center justify-between">
              {task.status !== 'completed' ? (
                <button 
                  onClick={() => handleCompleteTask(task.id!, task.deadline)}
                  className="w-full py-2 bg-[#f5f5f0] text-[#5A5A40] rounded-xl font-medium hover:bg-[#5A5A40] hover:text-white transition-all flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Mark Complete
                </button>
              ) : (
                <div className="text-xs text-emerald-600 font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" />
                  Completed on {format(new Date(task.completedAt!), 'MMM d')}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-serif font-bold">New Task</h3>
              <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-gray-100 rounded-full">
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Title</label>
                <input 
                  type="text" 
                  required
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#5A5A40] outline-none"
                  value={newTask.title || ''}
                  onChange={e => setNewTask({...newTask, title: e.target.value})}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <textarea 
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#5A5A40] outline-none h-32"
                  value={newTask.description || ''}
                  onChange={e => setNewTask({...newTask, description: e.target.value})}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Deadline</label>
                  <input 
                    type="datetime-local" 
                    required
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#5A5A40] outline-none"
                    value={newTask.deadline || ''}
                    onChange={e => setNewTask({...newTask, deadline: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Assignees</label>
                  <select 
                    multiple
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#5A5A40] outline-none h-24"
                    onChange={e => {
                      const values = Array.from(e.target.selectedOptions, option => (option as HTMLOptionElement).value);
                      setNewTask({...newTask, assignees: values});
                    }}
                  >
                    {users.filter(u => u.role !== 'CEO').map(u => (
                      <option key={u.uid} value={u.uid}>{u.name} ({u.role})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Primary Responsibility</label>
                  <input 
                    type="text"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
                    value={newTask.primaryResponsibility || ''}
                    onChange={e => setNewTask({...newTask, primaryResponsibility: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Secondary Responsibility</label>
                  <input 
                    type="text"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
                    value={newTask.secondaryResponsibility || ''}
                    onChange={e => setNewTask({...newTask, secondaryResponsibility: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Final Responsibility</label>
                  <input 
                    type="text"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
                    value={newTask.finalResponsibility || ''}
                    onChange={e => setNewTask({...newTask, finalResponsibility: e.target.value})}
                  />
                </div>
              </div>

              <button 
                type="submit"
                className="w-full py-4 bg-[#5A5A40] text-white rounded-full font-bold hover:bg-[#4a4a30] transition-colors"
              >
                Create Task
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
