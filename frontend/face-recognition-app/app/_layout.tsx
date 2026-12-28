import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { AuthProvider } from '@/components/context/AuthContext';
import { AdminProvider } from '@/components/context/AdminContext';
import { AttendanceProvider } from '@/components/context/AttendanceContext';
import { SettingsProvider } from '@/components/context/SettingsContext';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <AuthProvider>
      <SettingsProvider>
        <AdminProvider>
          <AttendanceProvider>
            <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
              <Stack screenOptions={{ headerShown: false }} />
              <StatusBar style="auto" />
            </ThemeProvider>
          </AttendanceProvider>
        </AdminProvider>
      </SettingsProvider>
    </AuthProvider>
  );
}
