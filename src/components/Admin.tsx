import React, { useState, useEffect } from 'react';
import { 
  collection, 
  onSnapshot, 
  setDoc, 
  doc, 
  updateDoc, 
  deleteDoc, 
  addDoc 
} from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth, useSettings } from '../App';
import { UserProfile, Holiday, GlobalSettings } from '../types';
import { 
  Users, 
  Calendar, 
  Settings as SettingsIcon, 
  Plus, 
  Trash2, 
  Edit2, 
  DollarSign,
  MapPin,
  Clock,
  Save,
  X
} from 'lucide-react';
import { format } from 'date-fns';

export default function Admin() {
  const { profile, isAdmin } = useAuth();
  const settings = useSettings();
  const [employees, setEmployees] = useState<UserProfile[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [activeSubTab, setActiveSubTab] = useState<'employees' | 'holidays' | 'settings'>('employees');
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Partial<UserProfile> | null>(null);
  const [localSettings, setLocalSettings] = useState<GlobalSettings | null>(null);

  useEffect(() => {
    if (!isAdmin) return;
    
    const employeesUnsub = onSnapshot(collection(db, 'users'), (snap) => {
      setEmployees(snap.docs.map(d => d.data() as UserProfile));
    });

    const holidaysUnsub = onSnapshot(collection(db, 'holidays'), (snap) => {
      setHolidays(snap.docs.map(d => ({ id: d.id, ...d.data() } as Holiday)));
    });

    if (settings) setLocalSettings(settings);

    return () => {
      employeesUnsub();
      holidaysUnsub();
    };
  }, [isAdmin, settings]);

  const handleSaveEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmployee?.uid) return;
    await setDoc(doc(db, 'users', editingEmployee.uid), editingEmployee);
    setShowEmployeeModal(false);
    setEditingEmployee(null);
  };

  const handleSaveSettings = async () => {
    if (!localSettings) return;
    await setDoc(doc(db, 'settings', 'global'), localSettings);
    alert('Settings saved successfully!');
  };

  const handleAddHoliday = async () => {
    const name = prompt('Holiday Name:');
    const date = prompt('Date (YYYY-MM-DD):');
    if (name && date) {
      await addDoc(collection(db, 'holidays'), { name, date });
    }
  };

  if (!isAdmin) return <div className="p-8 text-center text-rose-500 font-bold">Access Denied</div>;

  return (
    <div className="space-y-8">
      <div className="flex gap-4 p-1 bg-white rounded-2xl w-fit shadow-sm border border-gray-100">
        <button 
          onClick={() => setActiveSubTab('employees')}
          className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeSubTab === 'employees' ? 'bg-[#5A5A40] text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}
        >
          Employees
        </button>
        <button 
          onClick={() => setActiveSubTab('holidays')}
          className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeSubTab === 'holidays' ? 'bg-[#5A5A40] text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}
        >
          Holidays
        </button>
        <button 
          onClick={() => setActiveSubTab('settings')}
          className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeSubTab === 'settings' ? 'bg-[#5A5A40] text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}
        >
          Settings
        </button>
      </div>

      {activeSubTab === 'employees' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-serif font-bold">Employee Management</h3>
            <button 
              onClick={() => {
                setEditingEmployee({ 
                  role: 'Employee', 
                  permissions: [], 
                  dateOfJoining: new Date().toISOString().split('T')[0] 
                });
                setShowEmployeeModal(true);
              }}
              className="bg-[#5A5A40] text-white px-4 py-2 rounded-xl flex items-center gap-2 text-sm"
            >
              <Plus className="w-4 h-4" />
              Add Employee
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {employees.map(emp => (
              <div key={emp.uid} className="bg-white p-6 rounded-[32px] shadow-sm border border-gray-100">
                <div className="flex items-center gap-4 mb-6">
                  <img src={emp.profilePhoto || 'https://picsum.photos/seed/user/100/100'} className="w-14 h-14 rounded-2xl object-cover" />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold truncate">{emp.name}</h4>
                    <p className="text-xs text-gray-500">{emp.employeeId} • {emp.role}</p>
                  </div>
                  <button 
                    onClick={() => {
                      setEditingEmployee(emp);
                      setShowEmployeeModal(true);
                    }}
                    className="p-2 hover:bg-gray-50 rounded-lg text-gray-400"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-2 mb-6">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">Joined</span>
                    <span className="font-medium">{emp.dateOfJoining}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">Salary</span>
                    <span className="font-bold text-[#5A5A40]">₹{emp.salary?.toLocaleString()}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button className="flex-1 py-2 bg-gray-50 text-gray-600 rounded-xl text-xs font-bold hover:bg-gray-100">View Profile</button>
                  <button className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeSubTab === 'holidays' && (
        <div className="bg-white p-8 rounded-[32px] shadow-sm border border-gray-100">
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-xl font-serif font-bold">Holiday Calendar</h3>
            <button onClick={handleAddHoliday} className="bg-[#5A5A40] text-white px-4 py-2 rounded-xl flex items-center gap-2 text-sm">
              <Plus className="w-4 h-4" />
              Add Holiday
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {holidays.map(h => (
              <div key={h.id} className="p-4 bg-[#f5f5f0] rounded-2xl flex items-center justify-between">
                <div>
                  <p className="font-bold text-sm">{h.name}</p>
                  <p className="text-xs text-gray-500">{format(new Date(h.date), 'MMM d, yyyy')}</p>
                </div>
                <button onClick={() => deleteDoc(doc(db, 'holidays', h.id!))} className="text-rose-500 p-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeSubTab === 'settings' && localSettings && (
        <div className="bg-white p-8 rounded-[32px] shadow-sm border border-gray-100 max-w-2xl">
          <h3 className="text-xl font-serif font-bold mb-8">Global Configuration</h3>
          <div className="space-y-8">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                  <Clock className="w-4 h-4" /> Lunch Start
                </label>
                <input 
                  type="time" 
                  className="w-full px-4 py-3 rounded-xl border border-gray-200"
                  value={localSettings.lunchBreak.start}
                  onChange={e => setLocalSettings({...localSettings, lunchBreak: {...localSettings.lunchBreak, start: e.target.value}})}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                  <Clock className="w-4 h-4" /> Lunch End
                </label>
                <input 
                  type="time" 
                  className="w-full px-4 py-3 rounded-xl border border-gray-200"
                  value={localSettings.lunchBreak.end}
                  onChange={e => setLocalSettings({...localSettings, lunchBreak: {...localSettings.lunchBreak, end: e.target.value}})}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">CEO Role Name</label>
              <input 
                type="text" 
                className="w-full px-4 py-3 rounded-xl border border-gray-200"
                value={localSettings.ceoRoleName}
                onChange={e => setLocalSettings({...localSettings, ceoRoleName: e.target.value})}
              />
            </div>

            <div className="p-6 bg-[#f5f5f0] rounded-[24px] space-y-4">
              <h4 className="font-bold flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#5A5A40]" /> Office Geofence
              </h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Latitude</label>
                  <input 
                    type="number" 
                    step="any"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200"
                    value={localSettings.officeGeofence.lat}
                    onChange={e => setLocalSettings({...localSettings, officeGeofence: {...localSettings.officeGeofence, lat: parseFloat(e.target.value)}})}
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Longitude</label>
                  <input 
                    type="number" 
                    step="any"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200"
                    value={localSettings.officeGeofence.lng}
                    onChange={e => setLocalSettings({...localSettings, officeGeofence: {...localSettings.officeGeofence, lng: parseFloat(e.target.value)}})}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Radius (meters)</label>
                <input 
                  type="number" 
                  className="w-full px-3 py-2 rounded-lg border border-gray-200"
                  value={localSettings.officeGeofence.radius}
                  onChange={e => setLocalSettings({...localSettings, officeGeofence: {...localSettings.officeGeofence, radius: parseInt(e.target.value)}})}
                />
              </div>
            </div>

            <button 
              onClick={handleSaveSettings}
              className="w-full py-4 bg-[#5A5A40] text-white rounded-full font-bold flex items-center justify-center gap-2 hover:bg-[#4a4a30] transition-colors"
            >
              <Save className="w-5 h-5" />
              Save Settings
            </button>
          </div>
        </div>
      )}

      {showEmployeeModal && editingEmployee && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-serif font-bold">Edit Employee</h3>
              <button onClick={() => setShowEmployeeModal(false)} className="p-2 hover:bg-gray-100 rounded-full">
                <X className="w-6 h-6" />
              </button>
            </div>
            <form onSubmit={handleSaveEmployee} className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">UID (Firebase Auth ID)</label>
                  <input 
                    type="text" 
                    required
                    className="w-full px-4 py-3 rounded-xl border border-gray-200"
                    value={editingEmployee.uid || ''}
                    onChange={e => setEditingEmployee({...editingEmployee, uid: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Employee ID</label>
                  <input 
                    type="text" 
                    required
                    className="w-full px-4 py-3 rounded-xl border border-gray-200"
                    value={editingEmployee.employeeId || ''}
                    onChange={e => setEditingEmployee({...editingEmployee, employeeId: e.target.value})}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                  <input 
                    type="text" 
                    required
                    className="w-full px-4 py-3 rounded-xl border border-gray-200"
                    value={editingEmployee.name || ''}
                    onChange={e => setEditingEmployee({...editingEmployee, name: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Role</label>
                  <select 
                    className="w-full px-4 py-3 rounded-xl border border-gray-200"
                    value={editingEmployee.role}
                    onChange={e => setEditingEmployee({...editingEmployee, role: e.target.value as any})}
                  >
                    <option value="Employee">Employee</option>
                    <option value="HR">HR</option>
                    <option value="CEO">CEO</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Monthly Salary</label>
                <div className="relative">
                  <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input 
                    type="number" 
                    className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200"
                    value={editingEmployee.salary || 0}
                    onChange={e => setEditingEmployee({...editingEmployee, salary: parseInt(e.target.value)})}
                  />
                </div>
              </div>
              <button 
                type="submit"
                className="w-full py-4 bg-[#5A5A40] text-white rounded-full font-bold hover:bg-[#4a4a30] transition-colors"
              >
                Save Employee Profile
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
