import React, { useState, useEffect } from 'react';
import { collection, addDoc, query, where, onSnapshot, updateDoc, doc, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../App';
import { LeaveRequest } from '../types';
import { Calendar, Plus, CheckCircle2, XCircle, Clock, MoreHorizontal } from 'lucide-react';
import { format } from 'date-fns';

export default function Leaves() {
  const { profile, isAdmin } = useAuth();
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [newLeave, setNewLeave] = useState<Partial<LeaveRequest>>({
    type: 'Full Day',
    status: 'pending'
  });

  useEffect(() => {
    if (!profile) return;
    const q = isAdmin 
      ? query(collection(db, 'leaves'), orderBy('date', 'desc'))
      : query(collection(db, 'leaves'), where('userId', '==', profile.uid), orderBy('date', 'desc'));

    const unsub = onSnapshot(q, (snap) => {
      setLeaves(snap.docs.map(d => ({ id: d.id, ...d.data() } as LeaveRequest)));
      setLoading(false);
    });

    return () => unsub();
  }, [profile, isAdmin]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !newLeave.date || !newLeave.reason) return;

    const request: LeaveRequest = {
      userId: profile.uid,
      date: newLeave.date,
      type: newLeave.type as 'Half Day' | 'Full Day',
      reason: newLeave.reason,
      status: 'pending'
    };

    await addDoc(collection(db, 'leaves'), request);
    setShowApplyModal(false);
    setNewLeave({ type: 'Full Day', status: 'pending' });
  };

  const handleStatusUpdate = async (leaveId: string, status: 'approved' | 'rejected') => {
    if (!isAdmin) return;
    await updateDoc(doc(db, 'leaves', leaveId), { status });
  };

  const togglePaid = async (leaveId: string, currentPaid: boolean) => {
    if (!isAdmin) return;
    await updateDoc(doc(db, 'leaves', leaveId), { isPaid: !currentPaid });
  };

  if (loading) return <div>Loading leaves...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-serif font-bold">Leave Management</h2>
        <button 
          onClick={() => setShowApplyModal(true)}
          className="bg-[#5A5A40] text-white px-6 py-3 rounded-full flex items-center gap-2 hover:bg-[#4a4a30] transition-colors"
        >
          <Plus className="w-5 h-5" />
          Apply for Leave
        </button>
      </div>

      <div className="bg-white rounded-[32px] shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500 font-bold">
              <th className="px-6 py-4">Employee</th>
              <th className="px-6 py-4">Date</th>
              <th className="px-6 py-4">Type</th>
              <th className="px-6 py-4">Reason</th>
              <th className="px-6 py-4">Status</th>
              {isAdmin && <th className="px-6 py-4">Payment</th>}
              {isAdmin && <th className="px-6 py-4 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {leaves.map((leave) => (
              <tr key={leave.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-xs font-bold text-gray-500">
                      {leave.userId.substring(0, 2).toUpperCase()}
                    </div>
                    <span className="text-sm font-medium">Employee</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm">{format(new Date(leave.date), 'MMM d, yyyy')}</td>
                <td className="px-6 py-4">
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${
                    leave.type === 'Full Day' ? 'bg-blue-100 text-blue-600' : 'bg-amber-100 text-amber-600'
                  }`}>
                    {leave.type}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">{leave.reason}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    {leave.status === 'pending' && <Clock className="w-4 h-4 text-amber-500" />}
                    {leave.status === 'approved' && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                    {leave.status === 'rejected' && <XCircle className="w-4 h-4 text-rose-500" />}
                    <span className={`text-sm font-medium ${
                      leave.status === 'pending' ? 'text-amber-600' :
                      leave.status === 'approved' ? 'text-emerald-600' : 'text-rose-600'
                    }`}>
                      {leave.status.charAt(0).toUpperCase() + leave.status.slice(1)}
                    </span>
                  </div>
                </td>
                {isAdmin && (
                  <td className="px-6 py-4">
                    <button 
                      onClick={() => togglePaid(leave.id!, !!leave.isPaid)}
                      className={`px-3 py-1 rounded-full text-[10px] font-bold ${
                        leave.isPaid ? 'bg-emerald-100 text-emerald-600' : 'bg-gray-100 text-gray-400'
                      }`}
                    >
                      {leave.isPaid ? 'PAID' : 'UNPAID'}
                    </button>
                  </td>
                )}
                {isAdmin && (
                  <td className="px-6 py-4 text-right">
                    {leave.status === 'pending' && (
                      <div className="flex justify-end gap-2">
                        <button 
                          onClick={() => handleStatusUpdate(leave.id!, 'approved')}
                          className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg"
                        >
                          <CheckCircle2 className="w-5 h-5" />
                        </button>
                        <button 
                          onClick={() => handleStatusUpdate(leave.id!, 'rejected')}
                          className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg"
                        >
                          <XCircle className="w-5 h-5" />
                        </button>
                      </div>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {leaves.length === 0 && (
          <div className="p-12 text-center text-gray-500 italic">No leave requests found.</div>
        )}
      </div>

      {showApplyModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] p-8 max-w-md w-full">
            <h3 className="text-2xl font-serif font-bold mb-6">Apply for Leave</h3>
            <form onSubmit={handleApply} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
                <input 
                  type="date" 
                  required
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#5A5A40] outline-none"
                  value={newLeave.date || ''}
                  onChange={e => setNewLeave({...newLeave, date: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
                <select 
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#5A5A40] outline-none"
                  value={newLeave.type}
                  onChange={e => setNewLeave({...newLeave, type: e.target.value as any})}
                >
                  <option value="Full Day">Full Day</option>
                  <option value="Half Day">Half Day</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Reason</label>
                <textarea 
                  required
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#5A5A40] outline-none h-24"
                  value={newLeave.reason || ''}
                  onChange={e => setNewLeave({...newLeave, reason: e.target.value})}
                />
              </div>
              <div className="flex gap-4">
                <button 
                  type="button"
                  onClick={() => setShowApplyModal(false)}
                  className="flex-1 py-4 bg-gray-100 text-gray-600 rounded-full font-bold hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 py-4 bg-[#5A5A40] text-white rounded-full font-bold hover:bg-[#4a4a30] transition-colors"
                >
                  Submit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
