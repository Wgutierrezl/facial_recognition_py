import React from 'react';
import { useRouter } from 'expo-router';
import AdminDashboard from '@/components/AdminDashboard';
import { useAuthContext } from '@/components/context/AuthContext';

export default function AdminRoute() {
  const router = useRouter();
  const { currentUser, logout } = useAuthContext();

  // The layout redirects when there is no session; this covers the logout render.
  if (!currentUser) return null;

  const handleLogout = () => {
    logout();
    router.replace('/');
  };

  return <AdminDashboard user={currentUser} onLogout={handleLogout} />;
}
