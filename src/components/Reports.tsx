import React, { useState, useEffect } from 'react';
import { collection, addDoc, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../App';
import { DailyReport } from '../types';
import { FileText, Plus, Calendar, BarChart3, PieChart, TrendingUp } from 'lucide-react';
import { format, startOfMonth, endOfMonth } from 'date-fns';

export default function Reports() {
  const { profile, isAdmin } = useAuth();
  const [reports, setReports] = useState<DailyReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newReport, setNewReport] = useState<Partial<DailyReport>>({});

  useEffect(() => {
    if (!profile) return;
    const q = isAdmin 
      ? query(collection(db, 'dailyReports'), orderBy('date', 'desc'))
      : query(collection(db, 'dailyReports'), where('userId', '==', profile.uid), orderBy('date', 'desc'));

    const unsub = onSnapshot(q, (snap) => {
      setReports(snap.docs.map(d => ({ id: d.id, ...d.data() } as DailyReport)));
      setLoading(false);
    });

    return () => unsub();
  }, [profile, isAdmin]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !newReport.workSummary) return;

    const report: DailyReport = {
      userId: profile.uid,
      date: format(new Date(), 'yyyy-MM-dd'),
      workSummary: newReport.workSummary,
      tasksCompleted: newReport.tasksCompleted || '',
      issuesFaced: newReport.issuesFaced || '',
      nextPlan: newReport.nextPlan || ''
    };

    await addDoc(collection(db, 'dailyReports'), report);
    setShowAddModal(false);
    setNewReport({});
  };

  if (loading) return <div>Loading reports...</div>;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-serif font-bold">Work Reports & Analytics</h2>
        {!isAdmin && (
          <button 
            onClick={() => setShowAddModal(true)}
            className="bg-[#5A5A40] text-white px-6 py-3 rounded-full flex items-center gap-2 hover:bg-[#4a4a30] transition-colors"
          >
            <Plus className="w-5 h-5" />
            Submit Daily Report
          </button>
        )}
      </div>

      {isAdmin && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-[32px] shadow-sm border border-gray-100">
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 bg-blue-50 rounded-2xl text-blue-500">
                <BarChart3 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-gray-500 font-medium">Monthly Reports</p>
                <p className="text-2xl font-serif font-bold">{reports.length}</p>
              </div>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full bg-blue-500 w-[70%]"></div>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-[32px] shadow-sm border border-gray-100">
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-500">
                <TrendingUp className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-gray-500 font-medium">Efficiency Rate</p>
                <p className="text-2xl font-serif font-bold">92%</p>
              </div>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500 w-[92%]"></div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-[32px] shadow-sm border border-gray-100">
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 bg-indigo-50 rounded-2xl text-indigo-500">
                <PieChart className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-gray-500 font-medium">Task Completion</p>
                <p className="text-2xl font-serif font-bold">85%</p>
              </div>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full bg-indigo-500 w-[85%]"></div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6">
        {reports.map((report) => (
          <div key={report.id} className="bg-white p-8 rounded-[32px] shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-[#f5f5f0] rounded-2xl flex items-center justify-center text-[#5A5A40]">
                  <FileText className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-lg">Daily Report</h3>
                  <p className="text-sm text-gray-500">{format(new Date(report.date), 'EEEE, MMMM do, yyyy')}</p>
                </div>
              </div>
              {isAdmin && (
                <span className="text-xs font-bold text-[#5A5A40] bg-[#f5f5f0] px-3 py-1 rounded-full uppercase">
                  Employee ID: {report.userId.substring(0, 8)}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <div>
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Work Summary</h4>
                  <p className="text-gray-700 leading-relaxed">{report.workSummary}</p>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Tasks Completed</h4>
                  <p className="text-gray-700 leading-relaxed">{report.tasksCompleted || 'None listed'}</p>
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Issues Faced</h4>
                  <p className="text-gray-700 leading-relaxed">{report.issuesFaced || 'None reported'}</p>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Next Plan</h4>
                  <p className="text-gray-700 leading-relaxed">{report.nextPlan || 'Not specified'}</p>
                </div>
              </div>
            </div>
          </div>
        ))}
        {reports.length === 0 && (
          <div className="p-12 text-center text-gray-500 italic bg-white rounded-[32px] border border-gray-100">
            No reports submitted yet.
          </div>
        )}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <h3 className="text-2xl font-serif font-bold mb-6">Daily Work Report</h3>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl text-amber-700 text-sm mb-4">
                Note: Reports must be submitted before 11:59 PM today.
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Work Summary</label>
                <textarea 
                  required
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#5A5A40] outline-none h-32"
                  placeholder="What did you work on today?"
                  value={newReport.workSummary || ''}
                  onChange={e => setNewReport({...newReport, workSummary: e.target.value})}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Tasks Completed</label>
                <input 
                  type="text"
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#5A5A40] outline-none"
                  value={newReport.tasksCompleted || ''}
                  onChange={e => setNewReport({...newReport, tasksCompleted: e.target.value})}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Issues Faced</label>
                  <textarea 
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#5A5A40] outline-none h-24"
                    value={newReport.issuesFaced || ''}
                    onChange={e => setNewReport({...newReport, issuesFaced: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Next Plan</label>
                  <textarea 
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#5A5A40] outline-none h-24"
                    value={newReport.nextPlan || ''}
                    onChange={e => setNewReport({...newReport, nextPlan: e.target.value})}
                  />
                </div>
              </div>

              <div className="flex gap-4">
                <button 
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-4 bg-gray-100 text-gray-600 rounded-full font-bold hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 py-4 bg-[#5A5A40] text-white rounded-full font-bold hover:bg-[#4a4a30] transition-colors"
                >
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
