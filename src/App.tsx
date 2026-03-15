import React, { useState, useEffect, createContext, useContext } from 'react';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  User 
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  collection, 
  onSnapshot, 
  query, 
  where,
  getDocs
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { UserProfile, GlobalSettings } from './types';
import { 
  LayoutDashboard, 
  Users, 
  Clock, 
  CheckSquare, 
  Calendar, 
  FileText, 
  MapPin, 
  Settings as SettingsIcon,
  LogOut,
  User as UserIcon,
  Menu,
  X,
  Bell
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Contexts
const AuthContext = createContext<{
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
} | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

const SettingsContext = createContext<GlobalSettings | null>(null);
export const useSettings = () => useContext(SettingsContext);

// Components
import Dashboard from './components/Dashboard';
import Attendance from './components/Attendance';
import Tasks from './components/Tasks';
import Leaves from './components/Leaves';
import Reports from './components/Reports';
import Admin from './components/Admin';
import FieldWork from './components/FieldWork';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<GlobalSettings | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const docRef = doc(db, 'users', u.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setProfile(docSnap.data() as UserProfile);
        } else {
          // Check if it's the first user (CEO)
          const usersSnap = await getDocs(collection(db, 'users'));
          if (usersSnap.empty) {
            const newProfile: UserProfile = {
              uid: u.uid,
              employeeId: 'CEO-001',
              name: u.displayName || 'CEO',
              role: 'CEO',
              dateOfJoining: new Date().toISOString().split('T')[0],
              officeNumber: '',
              personalNumber: '',
              officeEmail: u.email || '',
              personalEmail: '',
              address: '',
              profilePhoto: u.photoURL || '',
              salary: 0,
              permissions: ['all']
            };
            await setDoc(docRef, newProfile);
            setProfile(newProfile);
          } else {
            // Not a CEO and no profile found - wait for CEO to create
            setProfile(null);
          }
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    // Listen to settings
    const settingsUnsub = onSnapshot(doc(db, 'settings', 'global'), (doc) => {
      if (doc.exists()) {
        setSettings(doc.data() as GlobalSettings);
      } else {
        // Default settings
        setSettings({
          lunchBreak: { start: '13:00', end: '14:00' },
          ceoRoleName: 'CEO',
          officeGeofence: { lat: 0, lng: 0, radius: 100 }
        });
      }
    });

    return () => {
      unsubscribe();
      settingsUnsub();
    };
  }, []);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error('Login failed', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f5f5f0]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#5A5A40]"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f5f5f0] p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-8 rounded-[32px] shadow-xl max-w-md w-full text-center"
        >
          <div className="w-20 h-20 bg-[#5A5A40] rounded-full flex items-center justify-center mx-auto mb-6">
            <Users className="text-white w-10 h-10" />
          </div>
          <h1 className="text-3xl font-serif font-bold text-[#1a1a1a] mb-2">Webmatix</h1>
          <p className="text-[#5A5A40] mb-8">Employee Management Portal</p>
          <button 
            onClick={handleLogin}
            className="w-full py-4 bg-[#5A5A40] text-white rounded-full font-medium hover:bg-[#4a4a30] transition-colors flex items-center justify-center gap-3"
          >
            <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
            Sign in with Google
          </button>
        </motion.div>
      </div>
    );
  }

  if (user && !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f5f5f0] p-4">
        <div className="bg-white p-8 rounded-[32px] shadow-xl max-w-md w-full text-center">
          <h2 className="text-2xl font-serif font-bold mb-4">Access Pending</h2>
          <p className="text-gray-600 mb-6">Your account is not yet registered in the system. Please contact the CEO to create your employee profile.</p>
          <button onClick={() => signOut(auth)} className="text-[#5A5A40] underline">Sign Out</button>
        </div>
      </div>
    );
  }

  const isAdmin = profile?.role === 'CEO';

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'attendance', label: 'Attendance', icon: Clock },
    { id: 'tasks', label: 'Tasks', icon: CheckSquare },
    { id: 'fieldwork', label: 'Field Work', icon: MapPin },
    { id: 'leaves', label: 'Leaves', icon: Calendar },
    { id: 'reports', label: 'Reports', icon: FileText },
    ...(isAdmin ? [{ id: 'admin', label: 'Admin', icon: SettingsIcon }] : []),
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard />;
      case 'attendance': return <Attendance />;
      case 'tasks': return <Tasks />;
      case 'fieldwork': return <FieldWork />;
      case 'leaves': return <Leaves />;
      case 'reports': return <Reports />;
      case 'admin': return <Admin />;
      default: return <Dashboard />;
    }
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, isAdmin }}>
      <SettingsContext.Provider value={settings}>
        <div className="min-h-screen bg-[#f5f5f0] flex">
          {/* Sidebar */}
          <AnimatePresence mode="wait">
            {isSidebarOpen && (
              <motion.aside
                initial={{ x: -300 }}
                animate={{ x: 0 }}
                exit={{ x: -300 }}
                className="w-72 bg-white border-r border-gray-200 flex flex-col fixed inset-y-0 z-50 lg:relative"
              >
                <div className="p-6 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#5A5A40] rounded-xl flex items-center justify-center">
                      <Users className="text-white w-6 h-6" />
                    </div>
                    <span className="font-serif font-bold text-xl">Webmatix</span>
                  </div>
                  <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden">
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <nav className="flex-1 px-4 space-y-2 overflow-y-auto">
                  {navItems.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setActiveTab(item.id)}
                      className={cn(
                        "w-full flex items-center gap-4 px-4 py-3 rounded-2xl transition-all duration-200",
                        activeTab === item.id 
                          ? "bg-[#5A5A40] text-white shadow-lg shadow-[#5A5A40]/20" 
                          : "text-gray-500 hover:bg-gray-100"
                      )}
                    >
                      <item.icon className="w-5 h-5" />
                      <span className="font-medium">{item.label}</span>
                    </button>
                  ))}
                </nav>

                <div className="p-6 border-t border-gray-100">
                  <div className="flex items-center gap-3 mb-6">
                    <img 
                      src={profile?.profilePhoto || 'https://picsum.photos/seed/user/100/100'} 
                      className="w-10 h-10 rounded-full object-cover"
                      alt="Profile"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{profile?.name}</p>
                      <p className="text-xs text-gray-500 truncate">{profile?.role}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => signOut(auth)}
                    className="w-full flex items-center gap-3 px-4 py-2 text-red-500 hover:bg-red-50 rounded-xl transition-colors"
                  >
                    <LogOut className="w-5 h-5" />
                    <span className="font-medium">Sign Out</span>
                  </button>
                </div>
              </motion.aside>
            )}
          </AnimatePresence>

          {/* Main Content */}
          <main className="flex-1 flex flex-col min-w-0">
            <header className="h-20 bg-white border-b border-gray-200 px-6 flex items-center justify-between sticky top-0 z-40">
              <div className="flex items-center gap-4">
                {!isSidebarOpen && (
                  <button onClick={() => setIsSidebarOpen(true)} className="p-2 hover:bg-gray-100 rounded-lg">
                    <Menu className="w-6 h-6" />
                  </button>
                )}
                <h2 className="text-xl font-serif font-semibold text-gray-800">
                  {navItems.find(i => i.id === activeTab)?.label}
                </h2>
              </div>

              <div className="flex items-center gap-4">
                <button className="p-2 text-gray-400 hover:text-gray-600 relative">
                  <Bell className="w-6 h-6" />
                  <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
                </button>
                <div className="h-8 w-px bg-gray-200 mx-2"></div>
                <div className="flex items-center gap-3">
                  <div className="text-right hidden sm:block">
                    <p className="text-sm font-medium">{profile?.name}</p>
                    <p className="text-xs text-gray-500">{profile?.employeeId}</p>
                  </div>
                  <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                    <UserIcon className="w-6 h-6 text-gray-400" />
                  </div>
                </div>
              </div>
            </header>

            <div className="flex-1 p-6 overflow-y-auto">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  {renderContent()}
                </motion.div>
              </AnimatePresence>
            </div>
          </main>
        </div>
      </SettingsContext.Provider>
    </AuthContext.Provider>
  );
}
