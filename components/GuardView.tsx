
import React, { useState, useEffect, useMemo } from 'react';
import { MapPin, CheckCircle2, XCircle, AlertCircle, History, FileText, Navigation } from 'lucide-react';
import { User, Tower, AttendanceLog, IncidentReport } from '../types';
import { MOCK_TOWERS, GEOFENCE_RADIUS_METERS } from '../constants';
import { calculateDistance } from '../utils/geo';
import IncidentReportForm from './IncidentReportForm';

interface GuardViewProps {
  user: User;
  onLogout: () => void;
}

const GuardView: React.FC<GuardViewProps> = ({ user }) => {
  // Use useMemo to find the assigned tower from the latest towers list (Mock + LocalStorage)
  const assignedTower = useMemo(() => {
    const savedTowersRaw = localStorage.getItem('towerguard_towers');
    const savedTowers: Tower[] = savedTowersRaw ? JSON.parse(savedTowersRaw) : MOCK_TOWERS;
    return savedTowers.find(t => t.id === user.assignedTowerId);
  }, [user.assignedTowerId]);
  
  const [currentLocation, setCurrentLocation] = useState<GeolocationPosition | null>(null);
  const [distanceToTower, setDistanceToTower] = useState<number | null>(null);
  const [activeLog, setActiveLog] = useState<AttendanceLog | null>(null);
  const [isReporting, setIsReporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<AttendanceLog[]>([]);
  const [incidentReports, setIncidentReports] = useState<IncidentReport[]>([]);

  // Track position
  useEffect(() => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setCurrentLocation(pos);
      },
      (err) => {
        setError("Location permission denied. Please enable GPS to check in.");
      },
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  // Update distance whenever location or assigned tower changes
  useEffect(() => {
    if (currentLocation && assignedTower) {
      const dist = calculateDistance(
        currentLocation.coords.latitude,
        currentLocation.coords.longitude,
        assignedTower.latitude,
        assignedTower.longitude
      );
      setDistanceToTower(dist);
    }
  }, [currentLocation, assignedTower]);

  // Auto Check-out monitoring
  useEffect(() => {
    if (!activeLog || distanceToTower === null) return;

    if (distanceToTower > GEOFENCE_RADIUS_METERS) {
      const checkoutLog = {
        ...activeLog,
        checkOutTime: Date.now(),
        checkOutLat: currentLocation?.coords.latitude,
        checkOutLong: currentLocation?.coords.longitude,
        autoCheckoutFlag: true
      };
      
      setActiveLog(null);
      setLogs(prev => [checkoutLog, ...prev]);
      alert(`AUTO CHECK-OUT: You have left the permitted ${GEOFENCE_RADIUS_METERS}-meter radius of the tower.`);
    }
  }, [distanceToTower, activeLog, currentLocation]);

  const handleCheckIn = () => {
    if (!currentLocation) {
      alert("Searching for GPS signal... Please wait.");
      return;
    }

    if (distanceToTower === null) {
      alert("Calculating distance to site...");
      return;
    }

    if (distanceToTower > GEOFENCE_RADIUS_METERS) {
      alert(`Access Denied: You are ${Math.round(distanceToTower)}m away. You must be within ${GEOFENCE_RADIUS_METERS}m of ${assignedTower?.name}.`);
      return;
    }

    const newLog: AttendanceLog = {
      id: `LOG-${Date.now()}`,
      userId: user.id,
      towerId: assignedTower?.id || 'UNKNOWN',
      checkInTime: Date.now(),
      checkInLat: currentLocation.coords.latitude,
      checkInLong: currentLocation.coords.longitude,
      autoCheckoutFlag: false
    };

    setActiveLog(newLog);
    setError(null);
  };

  const handleCheckOut = () => {
    if (!activeLog) return;
    
    const checkoutLog = {
      ...activeLog,
      checkOutTime: Date.now(),
      checkOutLat: currentLocation?.coords.latitude,
      checkOutLong: currentLocation?.coords.longitude,
    };

    setActiveLog(null);
    setLogs(prev => [checkoutLog, ...prev]);
  };

  const handleIncidentSubmit = (report: IncidentReport) => {
    setIncidentReports(prev => [report, ...prev]);
  };

  return (
    <div className="max-w-xl mx-auto p-4 space-y-6">
      {/* Status Card */}
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <h2 className="text-gray-400 text-[10px] font-black uppercase tracking-[0.2em] mb-1">Assigned Guard Site</h2>
            <h3 className="text-2xl font-black text-gray-900 leading-tight">
              {assignedTower?.name || 'Searching for Site...'}
            </h3>
            {!assignedTower && (
              <p className="text-red-500 text-xs font-bold mt-2 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                No site assigned. Contact Admin.
              </p>
            )}
            {assignedTower && (
              <p className="text-sm text-gray-500 flex items-center gap-1 mt-2">
                <Navigation className="w-3 h-3 text-blue-500" />
                GPS: {assignedTower.latitude.toFixed(4)}, {assignedTower.longitude.toFixed(4)}
              </p>
            )}
          </div>
          <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${activeLog ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
            {activeLog ? 'ON DUTY' : 'OFF DUTY'}
          </div>
        </div>

        <div className="bg-gray-50 rounded-2xl p-5 flex items-center justify-between border border-gray-100/50">
          <div className="flex items-center gap-4">
            <div className={`p-3 rounded-2xl shadow-sm ${distanceToTower !== null && distanceToTower <= GEOFENCE_RADIUS_METERS ? 'bg-green-500 text-white' : 'bg-red-500 text-white'} transition-all`}>
              <MapPin className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Proximity</p>
              <p className="text-xl font-black text-gray-900">
                {distanceToTower !== null ? `${Math.round(distanceToTower)}m` : 'Finding GPS...'}
              </p>
            </div>
          </div>
          {distanceToTower !== null && (
            <div className={`text-[10px] font-black px-3 py-1.5 rounded-xl uppercase tracking-widest ${distanceToTower <= GEOFENCE_RADIUS_METERS ? 'text-green-700 bg-green-100' : 'text-red-700 bg-red-100'}`}>
              {distanceToTower <= GEOFENCE_RADIUS_METERS ? 'Secure Range' : 'Too Far'}
            </div>
          )}
        </div>
      </div>

      {/* Main Actions */}
      <div className="grid grid-cols-1 gap-4">
        {!activeLog ? (
          <button
            onClick={handleCheckIn}
            className="group relative h-28 bg-blue-600 active:bg-blue-700 text-white rounded-3xl shadow-xl shadow-blue-100 flex items-center justify-center gap-5 transition-all active:scale-95 overflow-hidden"
          >
            <CheckCircle2 className="w-12 h-12" />
            <span className="text-3xl font-black tracking-tight uppercase">Check-In</span>
          </button>
        ) : (
          <button
            onClick={handleCheckOut}
            className="h-28 bg-red-500 active:bg-red-600 text-white rounded-3xl shadow-xl shadow-red-100 flex items-center justify-center gap-5 transition-all active:scale-95"
          >
            <XCircle className="w-12 h-12" />
            <span className="text-3xl font-black tracking-tight uppercase">Check-Out</span>
          </button>
        )}

        <button
          onClick={() => setIsReporting(true)}
          className="h-24 bg-orange-500 active:bg-orange-600 text-white rounded-3xl shadow-lg shadow-orange-100 flex items-center justify-center gap-5 transition-all active:scale-95"
        >
          <AlertCircle className="w-10 h-10" />
          <span className="text-2xl font-black tracking-tight uppercase">Report Issue</span>
        </button>
      </div>

      {/* History Sections */}
      <div className="space-y-4 pt-4">
        <h4 className="font-black text-gray-900 text-lg flex items-center gap-2">
          <History className="w-5 h-5 text-blue-600" />
          Shift Logs
        </h4>
        
        {logs.length === 0 ? (
          <div className="bg-white border-2 border-dashed border-gray-100 p-10 rounded-3xl text-center">
            <p className="text-gray-400 font-bold">No shifts recorded today</p>
          </div>
        ) : (
          <div className="space-y-3">
            {logs.map(log => (
              <div key={log.id} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex justify-between items-center group hover:border-blue-200 transition-all">
                <div>
                  <p className="font-black text-gray-900">
                    {new Date(log.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    {log.checkOutTime && ` — ${new Date(log.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                  </p>
                  <p className="text-[10px] text-gray-400 font-black uppercase tracking-wider mt-0.5">{log.towerId}</p>
                </div>
                {log.autoCheckoutFlag && (
                  <span className="bg-orange-100 text-orange-600 text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-tighter shadow-sm">Auto Exit</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {incidentReports.length > 0 && (
        <div className="space-y-4 pt-4">
          <h4 className="font-black text-gray-900 text-lg flex items-center gap-2">
            <FileText className="w-5 h-5 text-orange-600" />
            Active Incident Feed
          </h4>
          <div className="space-y-3">
            {incidentReports.map(rep => (
              <div key={rep.id} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
                <div className="flex justify-between items-start mb-3">
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{new Date(rep.timestamp).toLocaleString()}</span>
                  <span className={`text-[10px] font-black px-3 py-1 rounded-full uppercase ${rep.status === 'OPEN' ? 'bg-blue-100 text-blue-600' : 'bg-gray-100'}`}>
                    {rep.status}
                  </span>
                </div>
                <p className="text-sm font-bold text-gray-800 line-clamp-2 leading-relaxed">{rep.comment}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {isReporting && currentLocation && (
        <IncidentReportForm 
          userId={user.id}
          towerId={assignedTower?.id || 'UNKNOWN'}
          currentLocation={{ lat: currentLocation.coords.latitude, lng: currentLocation.coords.longitude }}
          onClose={() => setIsReporting(false)}
          onSubmit={handleIncidentSubmit}
        />
      )}

      {error && (
        <div className="fixed bottom-4 left-4 right-4 bg-red-600 text-white p-4 rounded-2xl shadow-2xl animate-bounce flex items-center gap-3 font-bold text-sm">
          <AlertCircle className="w-6 h-6 flex-shrink-0" />
          {error}
        </div>
      )}
    </div>
  );
};

export default GuardView;
