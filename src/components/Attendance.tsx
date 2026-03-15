import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  doc, 
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth, useSettings } from '../App';
import { AttendanceRecord } from '../types';
import { 
  Play, 
  Square, 
  Coffee, 
  MapPin, 
  Clock, 
  AlertTriangle,
  CheckCircle2
} from 'lucide-react';
import { format, differenceInMinutes, isAfter, parse } from 'date-fns';

export default function Attendance() {
  const { profile } = useAuth();
  const settings = useSettings();
  const [todayRecord, setTodayRecord] = useState<AttendanceRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isLocating, setIsLocating] = useState(false);

  useEffect(() => {
    if (!profile) return;
    const today = format(new Date(), 'yyyy-MM-dd');
    const q = query(
      collection(db, 'attendance'),
      where('userId', '==', profile.uid),
      where('date', '==', today)
    );

    const unsub = onSnapshot(q, (snap) => {
      if (!snap.empty) {
        setTodayRecord({ id: snap.docs[0].id, ...snap.docs[0].data() } as AttendanceRecord);
      } else {
        setTodayRecord(null);
      }
      setLoading(false);
    });

    return () => unsub();
  }, [profile]);

  const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371e3; // metres
    const φ1 = lat1 * Math.PI/180;
    const φ2 = lat2 * Math.PI/180;
    const Δφ = (lat2-lat1) * Math.PI/180;
    const Δλ = (lon2-lon1) * Math.PI/180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c; // in metres
  };

  const handleCheckIn = async () => {
    if (!profile || !settings) return;
    setIsLocating(true);
    
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const { latitude, longitude } = pos.coords;
      const dist = getDistance(
        latitude, 
        longitude, 
        settings.officeGeofence.lat, 
        settings.officeGeofence.lng
      );
      
      const isOutside = dist > settings.officeGeofence.radius;
      const now = new Date();
      const cutoff = parse('10:30', 'HH:mm', now);
      const isHalfDay = isAfter(now, cutoff);

      const record: AttendanceRecord = {
        userId: profile.uid,
        date: format(now, 'yyyy-MM-dd'),
        checkIn: now.toISOString(),
        breaks: [],
        isOutsideOffice: isOutside,
        location: { lat: latitude, lng: longitude },
        status: isOutside ? 'pending' : 'approved',
        isHalfDay
      };

      await addDoc(collection(db, 'attendance'), record);
      setIsLocating(false);
    }, (err) => {
      alert('Location access denied. Please enable GPS to check in.');
      setIsLocating(false);
    });
  };

  const handleCheckOut = async () => {
    if (!todayRecord?.id) return;
    const now = new Date();
    const checkIn = new Date(todayRecord.checkIn!);
    const totalMinutes = differenceInMinutes(now, checkIn);
    
    // Subtract breaks
    let breakMinutes = 0;
    todayRecord.breaks.forEach(b => {
      if (b.end) {
        breakMinutes += differenceInMinutes(new Date(b.end), new Date(b.start));
      }
    });

    await updateDoc(doc(db, 'attendance', todayRecord.id), {
      checkOut: now.toISOString(),
      workingHours: (totalMinutes - breakMinutes) / 60
    });
  };

  const handleBreakIn = async () => {
    if (!todayRecord?.id) return;
    const breaks = [...todayRecord.breaks, { start: new Date().toISOString() }];
    await updateDoc(doc(db, 'attendance', todayRecord.id), { breaks });
  };

  const handleBreakOut = async () => {
    if (!todayRecord?.id) return;
    const breaks = [...todayRecord.breaks];
    breaks[breaks.length - 1].end = new Date().toISOString();
    await updateDoc(doc(db, 'attendance', todayRecord.id), { breaks });
  };

  if (loading) return <div>Loading attendance...</div>;

  const isOnBreak = todayRecord?.breaks.length && !todayRecord.breaks[todayRecord.breaks.length - 1].end;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="bg-white p-8 rounded-[32px] shadow-sm border border-gray-100 text-center">
        <h2 className="text-3xl font-serif font-bold mb-2">Daily Attendance</h2>
        <p className="text-gray-500 mb-8">{format(new Date(), 'EEEE, MMMM do')}</p>

        <div className="flex flex-wrap justify-center gap-6">
          {!todayRecord ? (
            <button 
              onClick={handleCheckIn}
              disabled={isLocating}
              className="w-48 h-48 rounded-full bg-[#5A5A40] text-white flex flex-col items-center justify-center gap-3 shadow-xl hover:bg-[#4a4a30] transition-all disabled:opacity-50"
            >
              <Play className="w-12 h-12 fill-current" />
              <span className="font-bold text-lg">{isLocating ? 'Locating...' : 'Check In'}</span>
            </button>
          ) : !todayRecord.checkOut ? (
            <>
              <button 
                onClick={handleCheckOut}
                className="w-40 h-40 rounded-full bg-rose-500 text-white flex flex-col items-center justify-center gap-2 shadow-lg hover:bg-rose-600 transition-all"
              >
                <Square className="w-8 h-8 fill-current" />
                <span className="font-bold">Check Out</span>
              </button>
              
              <button 
                onClick={isOnBreak ? handleBreakOut : handleBreakIn}
                className={`w-40 h-40 rounded-full ${isOnBreak ? 'bg-amber-500' : 'bg-indigo-500'} text-white flex flex-col items-center justify-center gap-2 shadow-lg transition-all`}
              >
                <Coffee className="w-8 h-8" />
                <span className="font-bold">{isOnBreak ? 'End Break' : 'Start Break'}</span>
              </button>
            </>
          ) : (
            <div className="w-48 h-48 rounded-full bg-emerald-100 text-emerald-600 flex flex-col items-center justify-center gap-2 border-2 border-emerald-200">
              <CheckCircle2 className="w-12 h-12" />
              <span className="font-bold text-lg">Completed</span>
            </div>
          )}
        </div>

        {todayRecord?.isOutsideOffice && todayRecord.status === 'pending' && (
          <div className="mt-8 p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-3 text-amber-700 text-sm">
            <AlertTriangle className="w-5 h-5" />
            <span>Outside office check-in detected. Waiting for HR approval.</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-[32px] shadow-sm border border-gray-100">
          <h3 className="text-xl font-serif font-bold mb-6 flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#5A5A40]" />
            Today's Timeline
          </h3>
          <div className="space-y-6 relative before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-gray-100">
            {todayRecord?.checkIn && (
              <div className="relative pl-8">
                <div className="absolute left-0 top-1.5 w-5 h-5 rounded-full bg-emerald-500 border-4 border-white shadow-sm"></div>
                <p className="text-sm font-bold">Check In</p>
                <p className="text-xs text-gray-500">{format(new Date(todayRecord.checkIn), 'hh:mm a')}</p>
                {todayRecord.isHalfDay && <span className="text-[10px] bg-amber-100 text-amber-600 px-2 py-0.5 rounded-full">Half Day</span>}
              </div>
            )}
            {todayRecord?.breaks.map((b, i) => (
              <React.Fragment key={i}>
                <div className="relative pl-8">
                  <div className="absolute left-0 top-1.5 w-5 h-5 rounded-full bg-amber-500 border-4 border-white shadow-sm"></div>
                  <p className="text-sm font-bold">Break {i + 1} Start</p>
                  <p className="text-xs text-gray-500">{format(new Date(b.start), 'hh:mm a')}</p>
                </div>
                {b.end && (
                  <div className="relative pl-8">
                    <div className="absolute left-0 top-1.5 w-5 h-5 rounded-full bg-indigo-500 border-4 border-white shadow-sm"></div>
                    <p className="text-sm font-bold">Break {i + 1} End</p>
                    <p className="text-xs text-gray-500">{format(new Date(b.end), 'hh:mm a')}</p>
                  </div>
                )}
              </React.Fragment>
            ))}
            {todayRecord?.checkOut && (
              <div className="relative pl-8">
                <div className="absolute left-0 top-1.5 w-5 h-5 rounded-full bg-rose-500 border-4 border-white shadow-sm"></div>
                <p className="text-sm font-bold">Check Out</p>
                <p className="text-xs text-gray-500">{format(new Date(todayRecord.checkOut), 'hh:mm a')}</p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white p-8 rounded-[32px] shadow-sm border border-gray-100">
          <h3 className="text-xl font-serif font-bold mb-6 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#5A5A40]" />
            Location Info
          </h3>
          {todayRecord?.location ? (
            <div className="space-y-4">
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-xs text-gray-500 mb-1">Coordinates</p>
                <p className="text-sm font-mono">{todayRecord.location.lat.toFixed(6)}, {todayRecord.location.lng.toFixed(6)}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-xs text-gray-500 mb-1">Status</p>
                <p className="text-sm font-medium">
                  {todayRecord.isOutsideOffice ? 'Outside Office' : 'Inside Office'}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-gray-500 text-sm italic">No location data available for today.</p>
          )}
        </div>
      </div>
    </div>
  );
}
