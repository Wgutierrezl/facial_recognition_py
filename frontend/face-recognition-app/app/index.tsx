import React from 'react';
import { useRouter } from 'expo-router';
import LoginScreen from '@/components/LoginScreen';
import { homeRoute } from '@/utils/routes';

export default function LoginRoute() {
  const router = useRouter();

  return (
    <LoginScreen
      // Replace, so back from the dashboard does not return to login.
      onLogin={(user) => router.replace(homeRoute(user.role?.name))}
      onNavigateToRegister={() => router.push('/register')}
    />
  );
}
