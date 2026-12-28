import React, { useEffect, useMemo } from 'react';
import { useRouter } from 'expo-router';
import EmployeesScreen from '@/components/admin/EmployeesScreen';
import { useAuthContext } from '@/components/context/AuthContext';

export default function EmployeesRoute() {
  const router = useRouter();
  const { users, getUsers } = useAuthContext();

  // Refreshes the users, so a deep link or a new registration shows up.
  useEffect(() => {
    getUsers();
  }, [getUsers]);

  const employees = useMemo(() => users.filter((user) => user.role?.name === 'employee'), [users]);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/admin');
  };

  return <EmployeesScreen employees={employees} onBack={goBack} />;
}
