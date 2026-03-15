import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../App';
import { UserProfile, AttendanceRecord, Task } from '../types';
import { 
  Users, 
  UserCheck, 
  UserX, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  TrendingUp,
  Calendar
} from 'lucide-react';
import { motion } from 'motion/react';
import { format, startOfDay, endOfDay, isToday } from 'date-fns';

export default function Dashboard() {
  const { profile, isAdmin } = useAuth();
  const [stats, setStats] = useState({
    totalEmployees: 0,
    presentToday: 0,
    absentToday: 0,
    tasks: {
      scheduled: 0,
      completed: 0,
      delayed: 0
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const today = format(new Date(), 'yyyy-MM-dd');

    // Total Employees
    const usersUnsub = onSnapshot(collection(db, 'users'), (snap) => {
      const total = snap.size;
      
      // Present Today
      const attendanceQuery = query(
        collection(db, 'attendance'),
        where('date', '==', today)
      );
      
      const attUnsub = onSnapshot(attendanceQuery, (attSnap) => {
        const present = attSnap.size;
        setStats(prev => ({
          ...prev,
          totalEmployees: total,
          presentToday: present,
          absentToday: total - present
        }));
      });

      return () => attUnsub();
    });

    // Tasks Stats
    const tasksUnsub = onSnapshot(collection(db, 'tasks'), (snap) => {
      const tasks = snap.docs.map(d => d.data() as Task);
      setStats(prev => ({
        ...prev,
        tasks: {
          scheduled: tasks.filter(t => t.status === 'scheduled').length,
          completed: tasks.filter(t => t.status === 'completed').length,
          delayed: tasks.filter(t => t.status === 'delayed').length
        }
      }));
      setLoading(false);
    });

    return () => {
      usersUnsub();
      tasksUnsub();
    };
  }, []);

  const StatCard = ({ title, value, icon: Icon, color, subValue }: any) => (
    <motion.div 
      whileHover={{ y: -5 }}
      className="bg-white p-6 rounded-[32px] shadow-sm border border-gray-100 flex flex-col justify-between"
    >
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-2xl ${color}`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
        {subValue && <span className="text-xs font-medium text-gray-400">{subValue}</span>}
      </div>
      <div>
        <h3 className="text-gray-500 text-sm font-medium mb-1">{title}</h3>
        <p className="text-3xl font-serif font-bold text-gray-900">{value}</p>
      </div>
    </motion.div>
  );

  if (loading) return <div className="p-8 text-center">Loading stats...</div>;

  return (
    <div className="space-y-8">
      {/* CEO View */}
      {isAdmin && (
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-serif font-bold text-gray-900">Company Overview</h2>
            <div className="flex items-center gap-2 text-sm text-gray-500 bg-white px-4 py-2 rounded-full border border-gray-100">
              <Calendar className="w-4 h-4" />
              {format(new Date(), 'MMMM d, yyyy')}
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard 
              title="Total Employees" 
              value={stats.totalEmployees} 
              icon={Users} 
              color="bg-blue-500" 
            />
            <StatCard 
              title="Present Today" 
              value={stats.presentToday} 
              icon={UserCheck} 
              color="bg-emerald-500" 
              subValue={`${Math.round((stats.presentToday / stats.totalEmployees) * 100) || 0}% Attendance`}
            />
            <StatCard 
              title="Absent Today" 
              value={stats.absentToday} 
              icon={UserX} 
              color="bg-rose-500" 
            />
            <StatCard 
              title="Task Efficiency" 
              value={`${Math.round((stats.tasks.completed / (stats.tasks.completed + stats.tasks.delayed || 1)) * 100)}%`} 
              icon={TrendingUp} 
              color="bg-amber-500" 
            />
          </div>
        </section>
      )}

      {/* Task Stats */}
      <section>
        <h2 className="text-2xl font-serif font-bold text-gray-900 mb-6">Task Performance</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard 
            title="Scheduled Tasks" 
            value={stats.tasks.scheduled} 
            icon={Clock} 
            color="bg-indigo-500" 
          />
          <StatCard 
            title="Completed Tasks" 
            value={stats.tasks.completed} 
            icon={CheckCircle2} 
            color="bg-emerald-500" 
          />
          <StatCard 
            title="Delayed Tasks" 
            value={stats.tasks.delayed} 
            icon={AlertCircle} 
            color="bg-rose-500" 
          />
        </div>
      </section>

      {/* Recent Activity / Lists could go here */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-[32px] shadow-sm border border-gray-100">
          <h3 className="text-xl font-serif font-bold mb-6">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-4">
            <button className="p-4 rounded-2xl bg-[#f5f5f0] hover:bg-[#ebebe5] transition-colors text-left">
              <p className="font-medium text-[#5A5A40]">Mark Attendance</p>
              <p className="text-xs text-gray-500">Check in for today</p>
            </button>
            <button className="p-4 rounded-2xl bg-[#f5f5f0] hover:bg-[#ebebe5] transition-colors text-left">
              <p className="font-medium text-[#5A5A40]">Submit Report</p>
              <p className="text-xs text-gray-500">Daily work summary</p>
            </button>
            <button className="p-4 rounded-2xl bg-[#f5f5f0] hover:bg-[#ebebe5] transition-colors text-left">
              <p className="font-medium text-[#5A5A40]">Request Leave</p>
              <p className="text-xs text-gray-500">Apply for time off</p>
            </button>
            <button className="p-4 rounded-2xl bg-[#f5f5f0] hover:bg-[#ebebe5] transition-colors text-left">
              <p className="font-medium text-[#5A5A40]">Field Visit</p>
              <p className="text-xs text-gray-500">Log client meeting</p>
            </button>
          </div>
        </div>

        <div className="bg-white p-8 rounded-[32px] shadow-sm border border-gray-100">
          <h3 className="text-xl font-serif font-bold mb-6">Upcoming Holidays</h3>
          <div className="space-y-4">
            <p className="text-gray-500 text-sm italic">No upcoming holidays scheduled.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
