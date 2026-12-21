import React, { useState } from 'react';
import { Alert } from 'react-native';
import { useAuthContext, AuthProvider } from '@/components/context/AuthContext';
import { AdminProvider } from '@/components/context/AdminContext';
import { AttendanceProvider, useAttendanceContext } from '@/components/context/AttendanceContext';
import LoginScreen from '@/components/LoginScreen';
import AdminDashboard from '@/components/AdminDashboard';
import RegisterScreen from '@/components/RegisterScreen';
import EmployeeDashboard from '@/components/EmployeeDashboard';
import SiteSelection from '@/components/SiteSelection';
import FacialVerification from '@/components/FacialVerification';
import EmployeeHistory from '@/components/EmployeeHistory';
import { LogUser } from '@/functions/models/user';
import StorageService from '@/functions/storage';

type Screen =
  | 'login'
  | 'register'
  | 'employeeDashboard'
  | 'adminDashboard'
  | 'siteSelection'
  | 'facialVerification'
  | 'employeeHistory';

type ActionType = 'entrada' | 'salida';

function AppContent() {
  const { currentUser, logout } = useAuthContext();
  const { markEntry, markExit } = useAttendanceContext();

  const [currentScreen, setCurrentScreen] = useState<Screen>('login');
  const [pendingAction, setPendingAction] = useState<ActionType | null>(null);
  const [selectedPlaceId, setSelectedPlaceId] = useState<number | null>(null);

  const handleLogin = async () => {
    const role = await StorageService.getRole();
    setCurrentScreen(role === 'employee' ? 'employeeDashboard' : 'adminDashboard');
  };

  const handleLogout = () => {
    logout();
    setCurrentScreen('login');
  };

  const handleSiteSelected = (placeId: number) => {
    setSelectedPlaceId(placeId);
    setPendingAction('entrada');
    setCurrentScreen('facialVerification');
  };

  const handleMarkExit = () => {
    setPendingAction('salida');
    setCurrentScreen('facialVerification');
  };

  const backToEmployeeDashboard = () => {
    setPendingAction(null);
    setSelectedPlaceId(null);
    setCurrentScreen('employeeDashboard');
  };

  // Face capture confirmed: mark the pending check-in or check-out.
  const handleFacialSuccess = async (data: LogUser) => {
    try {
      if (pendingAction === 'entrada') {
        if (!selectedPlaceId) {
          Alert.alert('Error', 'No se seleccionó una sede');
          backToEmployeeDashboard();
          return;
        }
        await markEntry({ place_id: selectedPlaceId, file: data.image });
      } else if (pendingAction === 'salida') {
        await markExit({ file: data.image });
      }
    } catch {
      // The attendance context already showed the alert.
    }
    backToEmployeeDashboard();
  };

  return (
    <>
      {currentScreen === 'login' && (
        <LoginScreen
          onLogin={handleLogin}
          onNavigateToRegister={() => setCurrentScreen('register')}
        />
      )}

      {currentScreen === 'register' && (
        <RegisterScreen
          onBack={() => setCurrentScreen('login')}
          onRegisterSuccess={() => setCurrentScreen('login')}
        />
      )}

      {currentScreen === 'employeeDashboard' && currentUser && (
        <EmployeeDashboard
          user={currentUser}
          onLogout={handleLogout}
          onNavigateToHistory={() => setCurrentScreen('employeeHistory')}
          onSelectSiteForEntry={() => setCurrentScreen('siteSelection')}
          onMarkExit={handleMarkExit}
        />
      )}

      {currentScreen === 'adminDashboard' && currentUser && (
        <AdminDashboard user={currentUser} onLogout={handleLogout} />
      )}

      {currentScreen === 'siteSelection' && (
        <SiteSelection
          onSelectSite={handleSiteSelected}
          onCancel={() => setCurrentScreen('employeeDashboard')}
        />
      )}

      {currentScreen === 'facialVerification' && (
        <FacialVerification
          actionType={pendingAction || 'entrada'}
          onSuccess={handleFacialSuccess}
          onCancel={backToEmployeeDashboard}
        />
      )}

      {currentScreen === 'employeeHistory' && currentUser && (
        <EmployeeHistory user={currentUser} onBack={() => setCurrentScreen('employeeDashboard')} />
      )}
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AdminProvider>
        <AttendanceProvider>
          <AppContent />
        </AttendanceProvider>
      </AdminProvider>
    </AuthProvider>
  );
}
