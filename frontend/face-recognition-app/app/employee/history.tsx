import React from 'react';
import { useRouter } from 'expo-router';
import EmployeeHistory from '@/components/EmployeeHistory';
import { useAuthContext } from '@/components/context/AuthContext';

export default function EmployeeHistoryRoute() {
  const router = useRouter();
  const { currentUser } = useAuthContext();

  if (!currentUser) return null;

  return <EmployeeHistory user={currentUser} onBack={() => router.dismissTo('/employee')} />;
}
