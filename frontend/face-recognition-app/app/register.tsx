import React from 'react';
import { useRouter } from 'expo-router';
import RegisterScreen from '@/components/RegisterScreen';

export default function RegisterRoute() {
  const router = useRouter();
  const backToLogin = () => router.dismissTo('/');

  return <RegisterScreen onBack={backToLogin} onRegisterSuccess={backToLogin} />;
}
