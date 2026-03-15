import React, { useState, useEffect, useRef } from 'react';
import { collection, addDoc, query, where, onSnapshot, updateDoc, doc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../App';
import { FieldVisit } from '../types';
import { Camera, MapPin, CheckCircle2, Navigation, ArrowRight, ArrowLeft, Clock } from 'lucide-react';
import { format } from 'date-fns';

export default function FieldWork() {
  const { profile } = useAuth();
  const [activeVisit, setActiveVisit] = useState<FieldVisit | null>(null);
  const [loading, setLoading] = useState(true);
  const [isCapturing, setIsCapturing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!profile) return;
    const q = query(
      collection(db, 'fieldVisits'),
      where('userId', '==', profile.uid)
    );

    const unsub = onSnapshot(q, (snap) => {
      const visits = snap.docs.map(d => ({ id: d.id, ...d.data() } as FieldVisit));
      // Find the most recent incomplete visit
      const incomplete = visits.find(v => !v.returnToOffice);
      setActiveVisit(incomplete || null);
      setLoading(false);
    });

    return () => unsub();
  }, [profile]);

  const startCamera = async () => {
    setIsCapturing(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error('Camera failed', err);
      alert('Could not access camera.');
      setIsCapturing(false);
    }
  };

  const capturePhoto = (): Promise<string> => {
    return new Promise((resolve) => {
      if (videoRef.current && canvasRef.current) {
        const context = canvasRef.current.getContext('2d');
        if (context) {
          canvasRef.current.width = videoRef.current.videoWidth;
          canvasRef.current.height = videoRef.current.videoHeight;
          context.drawImage(videoRef.current, 0, 0);
          const photo = canvasRef.current.toDataURL('image/jpeg');
          // Stop camera
          const stream = videoRef.current.srcObject as MediaStream;
          stream.getTracks().forEach(track => track.stop());
          setIsCapturing(false);
          resolve(photo);
        }
      }
    });
  };

  const getPosition = (): Promise<GeolocationPosition> => {
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject);
    });
  };

  const handleArrival = async () => {
    const clientName = prompt('Enter Client Name:');
    const reason = prompt('Reason for visit:');
    if (!clientName || !profile) return;

    await startCamera();
    // Wait for user to click capture button (simplified for now - auto capture after 2s)
    setTimeout(async () => {
      const photo = await capturePhoto();
      const pos = await getPosition();
      
      const visit: FieldVisit = {
        userId: profile.uid,
        clientName,
        reason: reason || '',
        notes: '',
        arrival: {
          time: new Date().toISOString(),
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          photo
        }
      };

      await addDoc(collection(db, 'fieldVisits'), visit);
    }, 2000);
  };

  const handleExit = async () => {
    if (!activeVisit?.id) return;
    await startCamera();
    setTimeout(async () => {
      const photo = await capturePhoto();
      const pos = await getPosition();
      await updateDoc(doc(db, 'fieldVisits', activeVisit.id!), {
        exit: {
          time: new Date().toISOString(),
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          photo
        }
      });
    }, 2000);
  };

  const handleReturn = async () => {
    if (!activeVisit?.id) return;
    await startCamera();
    setTimeout(async () => {
      const photo = await capturePhoto();
      const pos = await getPosition();
      await updateDoc(doc(db, 'fieldVisits', activeVisit.id!), {
        returnToOffice: {
          time: new Date().toISOString(),
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          photo
        }
      });
    }, 2000);
  };

  if (loading) return <div>Loading field visits...</div>;

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="bg-white p-8 rounded-[32px] shadow-sm border border-gray-100">
        <h2 className="text-2xl font-serif font-bold mb-6">Field Work Tracking</h2>
        
        {isCapturing && (
          <div className="fixed inset-0 bg-black z-[200] flex flex-col items-center justify-center">
            <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
            <canvas ref={canvasRef} className="hidden" />
            <div className="absolute bottom-10 text-white text-center">
              <p className="mb-4">Capturing photo with GPS data...</p>
              <div className="w-16 h-16 border-4 border-white rounded-full animate-pulse"></div>
            </div>
          </div>
        )}

        {!activeVisit ? (
          <button 
            onClick={handleArrival}
            className="w-full py-8 border-2 border-dashed border-gray-200 rounded-[32px] flex flex-col items-center gap-4 hover:border-[#5A5A40] hover:bg-[#f5f5f0] transition-all group"
          >
            <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center group-hover:bg-[#5A5A40] transition-colors">
              <Navigation className="w-8 h-8 text-gray-400 group-hover:text-white" />
            </div>
            <div className="text-center">
              <p className="font-bold text-lg">Start New Field Visit</p>
              <p className="text-sm text-gray-500">Log arrival at client location</p>
            </div>
          </button>
        ) : (
          <div className="space-y-6">
            <div className="p-6 bg-[#f5f5f0] rounded-[24px]">
              <h3 className="font-bold text-lg mb-1">{activeVisit.clientName}</h3>
              <p className="text-sm text-gray-600 mb-4">{activeVisit.reason}</p>
              <div className="flex items-center gap-2 text-xs text-[#5A5A40] font-medium">
                <Clock className="w-4 h-4" />
                Arrived at {format(new Date(activeVisit.arrival!.time), 'hh:mm a')}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {!activeVisit.exit ? (
                <button 
                  onClick={handleExit}
                  className="flex items-center justify-between p-6 bg-white border border-gray-200 rounded-[24px] hover:border-[#5A5A40] transition-all"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-rose-50 rounded-xl flex items-center justify-center">
                      <ArrowRight className="text-rose-500 w-6 h-6" />
                    </div>
                    <div className="text-left">
                      <p className="font-bold">Log Exit</p>
                      <p className="text-xs text-gray-500">Capture photo & GPS at client exit</p>
                    </div>
                  </div>
                  <Camera className="text-gray-300 w-6 h-6" />
                </button>
              ) : (
                <button 
                  onClick={handleReturn}
                  className="flex items-center justify-between p-6 bg-white border border-gray-200 rounded-[24px] hover:border-[#5A5A40] transition-all"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center">
                      <ArrowLeft className="text-emerald-500 w-6 h-6" />
                    </div>
                    <div className="text-left">
                      <p className="font-bold">Return to Office</p>
                      <p className="text-xs text-gray-500">Final photo & GPS at office return</p>
                    </div>
                  </div>
                  <Camera className="text-gray-300 w-6 h-6" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="bg-white p-8 rounded-[32px] shadow-sm border border-gray-100">
        <h3 className="text-xl font-serif font-bold mb-6">Recent Visits</h3>
        <div className="space-y-4">
          <p className="text-gray-500 text-sm italic">No completed visits found.</p>
        </div>
      </div>
    </div>
  );
}
