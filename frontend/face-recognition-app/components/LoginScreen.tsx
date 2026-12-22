import React, { useCallback, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Eye, EyeOff, Lock, LogIn, Mail, ScanFace } from 'lucide-react-native';
import { useAuthContext } from './context/AuthContext';
import { styles } from '@/styles/LoginScreenStyles';
import { colors } from '@/constants/theme';
import Button from './ui/Button';
import ErrorBox from './ui/ErrorBox';
import FaceScanner from './FaceScanner';
import HeroBackground from './login/HeroBackground';
import IconField from './login/IconField';
import { useKeyboardHeight } from './login/useKeyboardHeight';
import { LoginDTO, LogUser, UserResponse } from '@/functions/models/user';

interface LoginScreenProps {
  onLogin: (user: UserResponse) => void;
  onNavigateToRegister: () => void;
}

// Share of the screen height taken by the indigo hero.
const HERO_HEIGHT_RATIO = 0.42;

const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin, onNavigateToRegister }) => {
  const { loginUser, loginWithFacial } = useAuthContext();
  const { height: windowHeight } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const passwordRef = useRef<TextInput>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showFacialVerification, setShowFacialVerification] = useState(false);

  // The form sits at the bottom of the scroll view: bring it above the keyboard when it opens.
  const scrollFormIntoView = useCallback(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, []);
  const keyboardHeight = useKeyboardHeight(scrollFormIntoView);

  const canSubmit = email.trim() !== '' && password !== '';

  const handleTraditionalLogin = async () => {
    if (!canSubmit || loading) return;
    const data: LoginDTO = {
      email: email.trim(),
      password: password,
    };
    setError('');
    setLoading(true);
    try {
      const user = await loginUser(data);
      if (user) {
        onLogin(user);
      } else {
        setError('Credenciales incorrectas');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFacialLogin = () => {
    setShowFacialVerification(true);
  };

  // One scan attempt: true when the server recognized the face and the session started.
  const handleFaceScan = useCallback(
    async (data: LogUser) => {
      const user = await loginWithFacial(data);
      if (!user) return false;
      onLogin(user);
      return true;
    },
    [loginWithFacial, onLogin],
  );

  const handleFacialVerificationCancel = () => {
    setShowFacialVerification(false);
    setError('');
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Face login scans on its own: no capture button */}
      {showFacialVerification && (
        <FaceScanner onScan={handleFaceScan} onCancel={handleFacialVerificationCancel} />
      )}

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={[
            styles.scrollContent,
            // iOS is handled by KeyboardAvoidingView; Android edge-to-edge does not resize the window.
            Platform.OS === 'android' && { paddingBottom: keyboardHeight },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Hero */}
          <View style={[styles.hero, { minHeight: windowHeight * HERO_HEIGHT_RATIO }]}>
            <HeroBackground />
            <View style={styles.heroContent}>
              <View style={styles.brandTile}>
                <ScanFace size={38} color={colors.white} strokeWidth={1.8} />
              </View>
              <Text style={styles.appName} accessibilityRole="header">
                Asistencia Facial
              </Text>
              <Text style={styles.tagline}>Marca tu jornada con solo mirar la cámara</Text>

              <Pressable
                onPress={handleFacialLogin}
                accessibilityRole="button"
                accessibilityLabel="Entrar con mi rostro"
                style={({ pressed }) => [styles.faceButton, pressed && styles.faceButtonPressed]}
              >
                <ScanFace size={24} color={colors.primaryDark} />
                <Text style={styles.faceButtonText}>Entrar con mi rostro</Text>
              </Pressable>
            </View>
          </View>

          {/* Email and password sheet */}
          <View style={styles.sheet}>
            <View style={styles.sheetContent}>
              <ErrorBox message={error} />

              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>O ingresa con tu correo</Text>
                <View style={styles.dividerLine} />
              </View>

              <IconField
                label="Correo electrónico"
                icon={<Mail size={20} color={colors.gray400} />}
                value={email}
                onChangeText={setEmail}
                placeholder="tu@email.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                textContentType="emailAddress"
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
                submitBehavior="submit"
              />

              <IconField
                ref={passwordRef}
                label="Contraseña"
                icon={<Lock size={20} color={colors.gray400} />}
                value={password}
                onChangeText={setPassword}
                placeholder="••••••"
                secureTextEntry={!passwordVisible}
                autoCapitalize="none"
                autoComplete="password"
                textContentType="password"
                returnKeyType="go"
                onSubmitEditing={handleTraditionalLogin}
                trailing={
                  <Pressable
                    onPress={() => setPasswordVisible((visible) => !visible)}
                    accessibilityRole="button"
                    accessibilityLabel={passwordVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    hitSlop={8}
                    style={styles.eyeButton}
                  >
                    {passwordVisible ? (
                      <EyeOff size={20} color={colors.gray500} />
                    ) : (
                      <Eye size={20} color={colors.gray500} />
                    )}
                  </Pressable>
                }
              />

              <Button
                label="Iniciar sesión"
                variant="primary"
                icon={<LogIn size={20} color={colors.white} />}
                onPress={handleTraditionalLogin}
                loading={loading}
                disabled={!canSubmit}
                style={styles.submitButton}
              />

              <View style={styles.footer}>
                <Text style={styles.footerText}>¿No tienes cuenta?</Text>
                <Pressable
                  onPress={onNavigateToRegister}
                  accessibilityRole="link"
                  accessibilityLabel="Regístrate"
                  hitSlop={8}
                >
                  <Text style={styles.footerLink}>Regístrate</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default LoginScreen;
