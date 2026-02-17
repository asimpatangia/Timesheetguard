
import React, { useState, useEffect } from 'react';
import { 
  HashRouter as Router, 
  Routes, 
  Route, 
  Navigate, 
  useNavigate 
} from 'react-router-dom';
import { ShieldAlert, Loader2, LogIn } from 'lucide-react';

import { User, UserRole, AuthState } from './types';
import { MOCK_USERS } from './constants';
import Header from './components/common/Header';
import GuardView from './components/GuardView';
import AdminView from './components/AdminView';

const Login: React.FC<{ onLogin: (user: User) => void }> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    // Simulate auth check with dynamic guards list from local storage if available
    setTimeout(() => {
      const savedGuards = localStorage.getItem('towerguard_guards');
      const currentGuards: User[] = savedGuards ? JSON.parse(savedGuards) : MOCK_USERS;
      
      const user = currentGuards.find(u => u.username === username);
      
      if (user && (user.password === password || (!user.password && password === 'tower123'))) {
        onLogin(user);
      } else {
        setError('Invalid credentials. Please contact administration for site access.');
      }
      setIsLoading(false);
    }, 1000);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
      <div className="bg-white p-8 rounded-3xl shadow-xl shadow-gray-200 border border-gray-100 w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="bg-blue-600 p-4 rounded-2xl mb-4 shadow-lg shadow-blue-200">
            <ShieldAlert className="text-white w-10 h-10" />
          </div>
          <h1 className="text-3xl font-black text-gray-900">TowerGuard Pro</h1>
          <p className="text-gray-500 mt-2 font-medium">Security Site Management</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700 uppercase tracking-wide ml-1">Username</label>
            <input
              type="text"
              className="w-full px-4 py-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
              placeholder="Enter your username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700 uppercase tracking-wide ml-1">Password</label>
            <input
              type="password"
              className="w-full px-4 py-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && (
            <div className="p-4 bg-red-50 text-red-600 rounded-xl text-sm font-medium border border-red-100">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-2xl shadow-lg shadow-blue-200 transition-all flex items-center justify-center gap-2 active:scale-95 disabled:bg-blue-300"
          >
            {isLoading ? (
              <Loader2 className="animate-spin w-6 h-6" />
            ) : (
              <>
                <LogIn className="w-6 h-6" />
                SIGN IN
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [authState, setAuthState] = useState<AuthState>(() => {
    const saved = localStorage.getItem('towerguard_session');
    return saved ? JSON.parse(saved) : { user: null, isAuthenticated: false };
  });

  useEffect(() => {
    localStorage.setItem('towerguard_session', JSON.stringify(authState));
  }, [authState]);

  const handleLogin = (user: User) => {
    setAuthState({ user, isAuthenticated: true });
  };

  const handleLogout = () => {
    setAuthState({ user: null, isAuthenticated: false });
    localStorage.removeItem('towerguard_session');
  };

  if (!authState.isAuthenticated) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <Router>
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Header user={authState.user} onLogout={handleLogout} />
        
        <main className="flex-1">
          <Routes>
            <Route 
              path="/" 
              element={
                authState.user?.role === UserRole.ADMIN 
                  ? <Navigate to="/admin" replace /> 
                  : <Navigate to="/guard" replace />
              } 
            />
            <Route 
              path="/guard" 
              element={
                authState.user?.role === UserRole.GUARD 
                  ? <GuardView user={authState.user} onLogout={handleLogout} /> 
                  : <Navigate to="/" replace />
              } 
            />
            <Route 
              path="/admin" 
              element={
                authState.user?.role === UserRole.ADMIN 
                  ? <AdminView /> 
                  : <Navigate to="/" replace />
              } 
            />
          </Routes>
        </main>
      </div>
    </Router>
  );
};

export default App;
