import React from 'react';
import { Redirect, Stack } from 'expo-router';
import { useAuthContext } from '@/components/context/AuthContext';
import { homeRoute, HomeRoute } from '@/utils/routes';

interface ProtectedStackProps {
  // The dashboard this route group belongs to.
  home: HomeRoute;
}

// Stack for a signed-in area: sends visitors without a session to login and
// users of another role to their own dashboard.
const ProtectedStack: React.FC<ProtectedStackProps> = ({ home }) => {
  const { currentUser } = useAuthContext();

  if (!currentUser) {
    return <Redirect href="/" />;
  }

  const userHome = homeRoute(currentUser.role?.name);
  if (userHome !== home) {
    return <Redirect href={userHome} />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
};

export default ProtectedStack;
