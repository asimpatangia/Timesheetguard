
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer 
} from 'recharts';
import { 
  Users, MapPin, Search, Download, Filter, ArrowUpRight, Shield, 
  AlertTriangle, Navigation, CheckCircle2, Map as MapIcon, 
  UserPlus, Radio, Info, ChevronRight, X, MousePointer2, Maximize2, Minimize2, Loader2,
  Trash2, Edit3, Key, UserCircle
} from 'lucide-react';
import { MOCK_TOWERS, MOCK_USERS, GEOFENCE_RADIUS_METERS } from '../constants';
import { User, Tower, UserRole } from '../types';
import L from 'leaflet';

const STATS_DATA = [
  { name: '08:00', attendance: 45 },
  { name: '10:00', attendance: 52 },
  { name: '12:00', attendance: 48 },
  { name: '14:00', attendance: 58 },
  { name: '16:00', attendance: 62 },
  { name: '18:00', attendance: 55 },
];

const AdminView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'assignment' | 'management'>('overview');
  const [guards, setGuards] = useState<User[]>(() => {
    const saved = localStorage.getItem('towerguard_guards');
    return saved ? JSON.parse(saved) : MOCK_USERS;
  });
  
  const [selectedGuard, setSelectedGuard] = useState<User | null>(null);
  const [selectedTower, setSelectedTower] = useState<Tower | null>(null);
  const [customLocation, setCustomLocation] = useState<{lat: number, lng: number} | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [mapSearchQuery, setMapSearchQuery] = useState('');
  const [isSearchingMap, setIsSearchingMap] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showToast, setShowToast] = useState<string | null>(null);
  
  const [towers, setTowers] = useState<Tower[]>(() => {
    const saved = localStorage.getItem('towerguard_towers');
    return saved ? JSON.parse(saved) : MOCK_TOWERS;
  });

  // Added missing state variables for User management
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [userFormData, setUserFormData] = useState({
    id: '',
    name: '',
    username: '',
    password: '',
    assignedTowerId: ''
  });

  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<{ [key: string]: L.Marker }>({});
  const customMarkerRef = useRef<L.Marker | null>(null);
  const searchMarkerRef = useRef<L.Marker | null>(null);

  // Sync state to LocalStorage
  useEffect(() => {
    localStorage.setItem('towerguard_guards', JSON.stringify(guards));
  }, [guards]);

  useEffect(() => {
    localStorage.setItem('towerguard_towers', JSON.stringify(towers));
  }, [towers]);

  const filteredGuards = useMemo(() => {
    return guards.filter(g => 
      g.role === UserRole.GUARD && (
        g.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        g.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        g.username.toLowerCase().includes(searchQuery.toLowerCase())
      )
    );
  }, [guards, searchQuery]);

  // Leaflet Map Initialization
  useEffect(() => {
    if (activeTab === 'assignment' && !mapRef.current) {
      const container = document.getElementById('assignment-map');
      if (container) {
        mapRef.current = L.map(container).setView([40.7128, -74.0060], 13);
        
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(mapRef.current);

        mapRef.current.on('click', (e: L.LeafletMouseEvent) => {
          setCustomLocation({ lat: e.latlng.lat, lng: e.latlng.lng });
          setSelectedTower(null);
          if (searchMarkerRef.current) {
            searchMarkerRef.current.remove();
            searchMarkerRef.current = null;
          }
        });
      }
    }

    return () => {
      if (activeTab !== 'assignment' && mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [activeTab]);

  useEffect(() => {
    if (mapRef.current) {
      setTimeout(() => {
        mapRef.current?.invalidateSize();
      }, 300);
    }
  }, [isFullscreen]);

  // Update Markers
  useEffect(() => {
    if (!mapRef.current) return;

    const currentMarkers = Object.values(markersRef.current) as L.Marker[];
    currentMarkers.forEach(m => m.remove());
    markersRef.current = {};

    towers.forEach(tower => {
      const isSelected = selectedTower?.id === tower.id;
      const isAssignedToSelectedGuard = selectedGuard?.assignedTowerId === tower.id;

      const marker = L.marker([tower.latitude, tower.longitude], {
        icon: L.divIcon({
          className: 'custom-div-icon',
          html: `
            <div class="flex flex-col items-center">
              <div class="p-2 rounded-full shadow-lg border-2 ${isSelected ? 'bg-blue-600 text-white border-white scale-125' : isAssignedToSelectedGuard ? 'bg-green-600 text-white border-white' : 'bg-gray-800 text-blue-400 border-gray-700'} transition-all duration-300">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h.01"/><path d="M7 16h.01"/><path d="M17 16h.01"/><path d="M8 12h.01"/><path d="M16 12h.01"/><path d="M12 12h.01"/><path d="M12 8h.01"/><path d="M12 4h.01"/></svg>
              </div>
              <div class="mt-1 px-2 py-0.5 bg-gray-900/80 text-[8px] text-white font-bold rounded uppercase whitespace-nowrap">${tower.name}</div>
            </div>
          `,
          iconSize: [30, 42],
          iconAnchor: [15, 42]
        })
      }).addTo(mapRef.current!);

      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        setSelectedTower(tower);
        setCustomLocation(null);
      });

      markersRef.current[tower.id] = marker;
    });

    if (customMarkerRef.current) customMarkerRef.current.remove();
    if (customLocation) {
      customMarkerRef.current = L.marker([customLocation.lat, customLocation.lng], {
        icon: L.divIcon({
          className: 'custom-div-icon',
          html: `
            <div class="flex flex-col items-center">
              <div class="p-2 rounded-full bg-orange-500 text-white shadow-xl animate-bounce border-2 border-white scale-125">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8z"/><circle cx="12" cy="12" r="3"/></svg>
              </div>
              <div class="mt-1 px-2 py-0.5 bg-orange-600 text-[8px] text-white font-bold rounded uppercase whitespace-nowrap">New Target</div>
            </div>
          `,
          iconSize: [30, 42],
          iconAnchor: [15, 42]
        })
      }).addTo(mapRef.current!);
    }
  }, [towers, selectedTower, customLocation, selectedGuard, guards]);

  const handleMapSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mapSearchQuery.trim() || !mapRef.current) return;

    setIsSearchingMap(true);
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(mapSearchQuery)}`);
      const data = await response.json();

      if (data && data.length > 0) {
        const { lat, lon } = data[0];
        const latitude = parseFloat(lat);
        const longitude = parseFloat(lon);

        mapRef.current.flyTo([latitude, longitude], 15);
        setCustomLocation({ lat: latitude, lng: longitude });
        setSelectedTower(null);

        if (searchMarkerRef.current) searchMarkerRef.current.remove();
        searchMarkerRef.current = L.circleMarker([latitude, longitude], {
          radius: 12,
          fillColor: '#3b82f6',
          color: '#fff',
          weight: 2,
          opacity: 1,
          fillOpacity: 0.6
        }).addTo(mapRef.current);
      } else {
        alert("Location not found.");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSearchingMap(false);
    }
  };

  const handleAssign = () => {
    if (!selectedGuard) return;

    let targetTowerId = '';
    let targetTowerName = '';

    if (selectedTower) {
      targetTowerId = selectedTower.id;
      targetTowerName = selectedTower.name;
    } else if (customLocation) {
      const newTowerId = `LOC-${Math.random().toString(36).substr(2, 5).toUpperCase()}`;
      const newTower: Tower = {
        id: newTowerId,
        name: `Custom Site (${customLocation.lat.toFixed(2)}, ${customLocation.lng.toFixed(2)})`,
        latitude: customLocation.lat,
        longitude: customLocation.lng,
        radius: GEOFENCE_RADIUS_METERS
      };
      setTowers(prev => [...prev, newTower]);
      targetTowerId = newTowerId;
      targetTowerName = newTower.name;
    }

    if (!targetTowerId) return;

    setGuards(prev => prev.map(g => 
      g.id === selectedGuard.id 
        ? { ...g, assignedTowerId: targetTowerId } 
        : g
    ));

    setSelectedGuard(prev => prev ? { ...prev, assignedTowerId: targetTowerId } : null);
    setShowToast(`Assigned ${selectedGuard.name} to ${targetTowerName}`);
    setTimeout(() => setShowToast(null), 3000);
    setCustomLocation(null);
  };

  // Guard Management Functions
  const openAddUser = () => {
    setEditingUser(null);
    setUserFormData({
      id: `U-${Math.floor(100 + Math.random() * 900)}`,
      name: '',
      username: '',
      password: '',
      assignedTowerId: ''
    });
    setIsUserModalOpen(true);
  };

  const openEditUser = (user: User) => {
    setEditingUser(user);
    setUserFormData({
      id: user.id,
      name: user.name,
      username: user.username,
      password: user.password || 'tower123',
      assignedTowerId: user.assignedTowerId || ''
    });
    setIsUserModalOpen(true);
  };

  const handleDeleteUser = (userId: string) => {
    if (confirm("Are you sure you want to remove this guard? All shift history for this user will be archived.")) {
      setGuards(prev => prev.filter(u => u.id !== userId));
      setShowToast("Guard removed successfully");
      setTimeout(() => setShowToast(null), 3000);
    }
  };

  const handleUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingUser) {
      setGuards(prev => prev.map(u => 
        u.id === editingUser.id 
          ? { ...u, ...userFormData, role: UserRole.GUARD } 
          : u
      ));
      setShowToast("Guard details updated");
    } else {
      const newUser: User = {
        ...userFormData,
        role: UserRole.GUARD,
        assignedTowerId: userFormData.assignedTowerId || null
      };
      setGuards(prev => [...prev, newUser]);
      setShowToast("New guard registered");
    }
    setIsUserModalOpen(false);
    setTimeout(() => setShowToast(null), 3000);
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-8">
      {/* Navigation Tabs */}
      <div className="flex bg-white p-1 rounded-2xl shadow-sm border border-gray-100 w-fit">
        {[
          { id: 'overview', label: 'Overview', icon: Shield },
          { id: 'assignment', label: 'Geo-Assignment', icon: MapPin },
          { id: 'management', label: 'Guard Management', icon: Users },
        ].map((tab) => (
          <button 
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${activeTab === tab.id ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : 'text-gray-500 hover:bg-gray-50'}`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { label: 'Active Guards', value: guards.filter(u => u.role === 'GUARD').length.toString(), icon: Shield, color: 'text-blue-600', bg: 'bg-blue-50' },
              { label: 'Total Towers', value: towers.length.toString(), icon: MapPin, color: 'text-purple-600', bg: 'bg-purple-50' },
              { label: 'Pending Reports', value: '07', icon: AlertTriangle, color: 'text-orange-600', bg: 'bg-orange-50' },
              { label: 'Radius Violations', value: '02', icon: MousePointer2, color: 'text-red-600', bg: 'bg-red-50' },
            ].map((stat, i) => (
              <div key={i} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <div className="flex items-center justify-between mb-4">
                  <div className={`${stat.bg} ${stat.color} p-3 rounded-xl`}>
                    <stat.icon className="w-6 h-6" />
                  </div>
                </div>
                <p className="text-sm font-medium text-gray-500">{stat.label}</p>
                <p className="text-3xl font-black text-gray-900 mt-1">{stat.value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <h3 className="text-lg font-bold text-gray-800 mb-8">Daily Site Traffic</h3>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={STATS_DATA}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
                    <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '12px', border: 'none' }} />
                    <Bar dataKey="attendance" fill="#3b82f6" radius={[6, 6, 0, 0]} barSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <h3 className="text-lg font-bold text-gray-800 mb-6">Live Site Events</h3>
              <div className="space-y-6">
                {[
                  { guard: 'John Doe', tower: 'Central-01', action: 'Checked In', time: '2m ago', type: 'success' },
                  { guard: 'Jane Smith', tower: 'West-04', action: 'Auto Check-Out', time: '15m ago', type: 'error' },
                ].map((feed, i) => (
                  <div key={i} className="flex gap-4">
                    <div className={`w-1 h-12 rounded-full ${feed.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-gray-900 truncate">{feed.guard}</p>
                      <p className="text-xs text-gray-500">{feed.action} at <span className="text-blue-600 font-semibold">{feed.tower}</span></p>
                      <span className="text-[10px] font-medium text-gray-400">{feed.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {activeTab === 'assignment' && (
        <div className={`grid grid-cols-1 lg:grid-cols-12 gap-6 ${isFullscreen ? 'fixed inset-0 z-[100] bg-white p-0 m-0 overflow-hidden' : 'h-[700px]'}`}>
          {!isFullscreen && (
            <div className="lg:col-span-4 bg-white rounded-3xl shadow-sm border border-gray-100 flex flex-col overflow-hidden">
              <div className="p-6 border-b border-gray-50">
                <h3 className="text-xl font-black text-gray-900 mb-4">Select Guard</h3>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input 
                    type="text" 
                    placeholder="Search guards..."
                    className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl outline-none text-sm"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {filteredGuards.map((guard) => (
                  <button
                    key={guard.id}
                    onClick={() => setSelectedGuard(guard)}
                    className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all ${
                      selectedGuard?.id === guard.id ? 'bg-blue-600 text-white shadow-lg shadow-blue-100' : 'hover:bg-gray-50 text-gray-900'
                    }`}
                  >
                    <div className="flex items-center gap-3 text-left">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${selectedGuard?.id === guard.id ? 'bg-white/20' : 'bg-blue-50 text-blue-600'}`}>
                        {guard.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-bold">{guard.name}</p>
                        <p className={`text-[10px] font-medium uppercase ${selectedGuard?.id === guard.id ? 'text-white/60' : 'text-gray-400'}`}>
                          {guard.assignedTowerId || 'Unassigned'}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 opacity-50" />
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className={`${isFullscreen ? 'col-span-12' : 'lg:col-span-8'} relative bg-gray-200 ${isFullscreen ? '' : 'rounded-3xl overflow-hidden'} border border-gray-100 shadow-inner`}>
            <div id="assignment-map" className="w-full h-full z-0" />
            
            <div className="absolute top-6 left-1/2 -translate-x-1/2 z-10 w-full max-w-md px-6 pointer-events-none">
              <form onSubmit={handleMapSearch} className="bg-white/90 backdrop-blur shadow-2xl rounded-2xl p-1.5 flex items-center gap-2 border border-gray-100 pointer-events-auto">
                <div className="flex-1 relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-600" />
                  <input 
                    type="text" 
                    placeholder="Search site location..."
                    className="w-full pl-9 pr-4 py-2 bg-transparent text-sm font-medium outline-none"
                    value={mapSearchQuery}
                    onChange={(e) => setMapSearchQuery(e.target.value)}
                  />
                </div>
                <button type="submit" disabled={isSearchingMap} className="bg-blue-600 text-white p-2 rounded-xl transition-all active:scale-95">
                  {isSearchingMap ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
                </button>
              </form>
            </div>

            <div className="absolute top-6 right-6 z-10 flex flex-col gap-2">
              <button onClick={() => setIsFullscreen(!isFullscreen)} className="bg-white/90 backdrop-blur p-3 rounded-2xl shadow-xl border border-gray-100 text-gray-700">
                {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
              </button>
            </div>

            {(selectedTower || customLocation) && (
              <div className="absolute bottom-6 right-6 w-80 z-[1000] animate-in slide-in-from-bottom-4">
                <div className="bg-white rounded-2xl shadow-2xl p-6 border border-gray-100">
                  <div className="flex justify-between items-start mb-4">
                    <div className={`p-2 rounded-lg ${customLocation ? 'bg-orange-100 text-orange-600' : 'bg-blue-50 text-blue-600'}`}>
                      {customLocation ? <MapPin className="w-6 h-6" /> : <Radio className="w-6 h-6" />}
                    </div>
                    <button onClick={() => { setSelectedTower(null); setCustomLocation(null); }} className="p-1 text-gray-400 hover:text-gray-600 bg-gray-50 rounded-lg">
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <h4 className="text-lg font-black text-gray-900">{selectedTower ? selectedTower.name : 'Target Coordinates'}</h4>
                  <p className="text-xs text-gray-500 font-mono mt-1">LAT: {(selectedTower?.latitude || customLocation?.lat)?.toFixed(6)}</p>
                  <p className="text-xs text-gray-500 font-mono">LNG: {(selectedTower?.longitude || customLocation?.lng)?.toFixed(6)}</p>

                  <div className="mt-6 pt-6 border-t border-gray-100">
                    {selectedGuard ? (
                      <button
                        onClick={handleAssign}
                        disabled={selectedGuard.assignedTowerId === selectedTower?.id}
                        className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 shadow-lg disabled:bg-gray-100 disabled:text-gray-400"
                      >
                        {selectedGuard.assignedTowerId === selectedTower?.id ? <CheckCircle2 className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
                        {selectedGuard.assignedTowerId === selectedTower?.id ? 'Assigned' : `Tag ${selectedGuard.name.split(' ')[0]}`}
                      </button>
                    ) : (
                      <div className="p-4 bg-blue-50 text-blue-700 rounded-xl text-xs font-bold flex items-center gap-3">
                        <Users className="w-5 h-5" />
                        Select a guard to complete tagging.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'management' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
            <div>
              <h3 className="text-2xl font-black text-gray-900">Guard Directory</h3>
              <p className="text-gray-500 text-sm">Manage personnel credentials and site access</p>
            </div>
            <div className="flex w-full sm:w-auto gap-3">
              <div className="relative flex-1 sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input 
                  type="text" 
                  placeholder="Filter guards..."
                  className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-100 rounded-xl outline-none text-sm"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <button 
                onClick={openAddUser}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 shadow-lg shadow-blue-100 transition-all active:scale-95"
              >
                <UserPlus className="w-4 h-4" />
                Add Guard
              </button>
            </div>
          </div>

          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-xs font-bold uppercase tracking-wider">
                  <th className="px-6 py-4">Security ID</th>
                  <th className="px-6 py-4">Full Name</th>
                  <th className="px-6 py-4">Username</th>
                  <th className="px-6 py-4">Assigned Site</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredGuards.map((guard) => (
                  <tr key={guard.id} className="hover:bg-gray-50 transition-colors group">
                    <td className="px-6 py-4">
                      <span className="font-mono text-xs font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded">
                        {guard.id}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-bold text-gray-900">{guard.name}</td>
                    <td className="px-6 py-4 text-gray-600">{guard.username}</td>
                    <td className="px-6 py-4">
                      <span className="text-xs font-medium text-gray-500 flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {guard.assignedTowerId || 'Pending Assignment'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <button 
                        onClick={() => openEditUser(guard)}
                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDeleteUser(guard.id)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* User Edit/Add Modal */}
      {isUserModalOpen && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in duration-200">
            <div className="p-6 border-b flex justify-between items-center bg-gray-50">
              <h2 className="text-xl font-black text-gray-900 flex items-center gap-2">
                {editingUser ? <Edit3 className="w-5 h-5 text-blue-600" /> : <UserPlus className="w-5 h-5 text-blue-600" />}
                {editingUser ? 'Edit Guard Profile' : 'New Guard Registration'}
              </h2>
              <button onClick={() => setIsUserModalOpen(false)} className="text-gray-400 hover:text-gray-600 bg-white p-1 rounded-full shadow-sm">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleUserSubmit} className="p-8 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Security ID</label>
                  <div className="relative">
                    <Shield className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                      type="text" 
                      className="w-full pl-9 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm font-bold"
                      value={userFormData.id}
                      onChange={(e) => setUserFormData({...userFormData, id: e.target.value})}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Username</label>
                  <div className="relative">
                    <UserCircle className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                      type="text" 
                      className="w-full pl-9 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm font-bold"
                      value={userFormData.username}
                      onChange={(e) => setUserFormData({...userFormData, username: e.target.value})}
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Full Legal Name</label>
                <input 
                  type="text" 
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm font-bold"
                  value={userFormData.name}
                  placeholder="e.g. Robert Martin"
                  onChange={(e) => setUserFormData({...userFormData, name: e.target.value})}
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Access Password</label>
                <div className="relative">
                  <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input 
                    type="text" 
                    className="w-full pl-9 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm font-bold"
                    value={userFormData.password}
                    onChange={(e) => setUserFormData({...userFormData, password: e.target.value})}
                    required
                  />
                </div>
              </div>

              <div className="pt-4">
                <button 
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-2xl shadow-xl shadow-blue-100 transition-all active:scale-95"
                >
                  {editingUser ? 'Update Records' : 'Register Guard'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showToast && (
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-[3000] animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="bg-gray-900 text-white px-8 py-4 rounded-2xl shadow-2xl flex items-center gap-4 border border-gray-700">
            <div className="bg-green-500 p-2 rounded-full">
              <CheckCircle2 className="w-5 h-5 text-white" />
            </div>
            <span className="text-sm font-bold tracking-tight">{showToast}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminView;
