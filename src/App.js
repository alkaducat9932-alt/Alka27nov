import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { PublicClientApplication } from '@azure/msal-browser';
import { MsalProvider } from '@azure/msal-react';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import ClientMaster from './components/ClientMaster';
import OTPVerification from './components/OTPVerification';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { msalConfig } from './config/authConfig';
import './App.css';

const msalInstance = new PublicClientApplication(msalConfig);

function AppRoutes() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner">Loading...</div>
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/"
        element={user ? <Navigate to="/dashboard" replace /> : <Login />}
      />
      <Route
        path="/dashboard"
        element={user ? <Dashboard /> : <Navigate to="/" replace />}
      />
      <Route
        path="/client-master"
        element={user ? <ClientMaster /> : <Navigate to="/" replace />}
      />
      <Route
        path="/verify-otp"
        element={<OTPVerification />}
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <MsalProvider instance={msalInstance}>
      <AuthProvider>
        <Router>  {/* No basename - this gives clean URLs */}
          <div className="App">
            <AppRoutes />
          </div>
        </Router>
      </AuthProvider>
    </MsalProvider>
  );
}

export default App;