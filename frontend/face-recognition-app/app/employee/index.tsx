import React from 'react';
import { useRouter } from 'expo-router';
import EmployeeDashboard from '@/components/EmployeeDashboard';
import { useAuthContext } from '@/components/context/AuthContext';

export default function EmployeeDashboardRoute() {
  const router = useRouter();
  const { currentUser, logout } = useAuthContext();

  // The layout redirects when there is no session; this covers the logout render.
  if (!currentUser) return null;

  const handleLogout = () => {
    logout();
    router.replace('/');
  };

  return (
    <EmployeeDashboard
      user={currentUser}
      onLogout={handleLogout}
      onNavigateToHistory={() => router.push('/employee/history')}
      onSelectSiteForEntry={() => router.push('/employee/site')}
      onMarkExit={() => router.push({ pathname: '/employee/verify', params: { action: 'salida' } })}
    />
  );
}
