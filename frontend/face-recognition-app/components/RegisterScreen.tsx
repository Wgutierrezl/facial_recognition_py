import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { useAuthContext } from './context/AuthContext';
import { UserPlus } from 'lucide-react-native';
import { styles } from '@/styles/RegisterScreenStyles';
import { colors } from '@/constants/theme';
import BackButton from './ui/BackButton';
import Dropdown from './ui/Dropdown';
import ErrorBox from './ui/ErrorBox';
import FacialCaptureField from './register/FacialCaptureField';
import { useRegisterForm } from '@/hooks/useRegisterForm';
import FacialVerification from './FacialVerification';
import { LogUser } from '@/functions/models/user';

interface RegisterScreenProps {
  onBack: () => void;
  onRegisterSuccess: () => void;
}

const RegisterScreen: React.FC<RegisterScreenProps> = ({ onBack, onRegisterSuccess }) => {
  const { areas, places, loading: contextLoading } = useAuthContext();
  const { formData, setField, faceCaptured, setFace, submitting, error, submit } = useRegisterForm(onRegisterSuccess);
  const [showFacialVerification, setShowFacialVerification] = useState(false);

  const handleFacialVerificationSuccess = (data: LogUser) => {
    setFace(data.image);
    setShowFacialVerification(false);
  };

  return (
    <View style={styles.container}>
      {/* Componente de verificación facial */}
      {showFacialVerification && (
        <FacialVerification
          actionType="entrada"
          onSuccess={handleFacialVerificationSuccess}
          onCancel={() => setShowFacialVerification(false)}
        />
      )}

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <ErrorBox message={error} />
          <BackButton label="Volver al login" onPress={onBack} style={styles.backButton} />

          <View style={styles.headerSection}>
            <View style={styles.headerIcon}>
              <UserPlus size={32} color={colors.blue600} />
            </View>
            <Text style={styles.headerTitle}>Registro de Empleado</Text>
            <Text style={styles.headerSubtitle}>
              Completa todos los datos para registrarte
            </Text>
          </View>

          {/* Mostrar loading mientras se cargan los datos */}
          {contextLoading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={colors.blue600} />
              <Text style={styles.loadingText}>
                Cargando datos...
              </Text>
            </View>
          ) : (
            <View style={styles.formContainer}>
              {/* Nombre */}
              <View>
                <Text style={styles.label}>
                  Nombre Completo *
                </Text>
                <TextInput
                  value={formData.name}
                  onChangeText={(value) => setField('name', value)}
                  style={styles.input}
                  placeholder="Juan Pérez"
                  placeholderTextColor={colors.gray400}
                />
              </View>

              {/* Email */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>Email *</Text>
                <TextInput
                  value={formData.email}
                  onChangeText={(value) => setField('email', value)}
                  style={styles.input}
                  placeholder="tu@email.com"
                  placeholderTextColor={colors.gray400}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              {/* Contraseña */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>
                  Contraseña *
                </Text>
                <TextInput
                  value={formData.password}
                  onChangeText={(value) => setField('password', value)}
                  style={styles.input}
                  placeholder="••••••"
                  placeholderTextColor={colors.gray400}
                  secureTextEntry
                />
              </View>

              {/* Área */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>Área *</Text>
                <Dropdown
                  options={areas.map((area) => ({ value: area.id, label: area.name }))}
                  value={formData.area}
                  placeholder="Selecciona un área"
                  emptyLabel="No hay áreas disponibles"
                  onSelect={(value) => setField('area', value ?? null)}
                />
              </View>

              {/* Sede */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>Sede *</Text>
                <Dropdown
                  options={places.map((place) => ({ value: place.id, label: place.name }))}
                  value={formData.place}
                  placeholder="Selecciona una sede"
                  emptyLabel="No hay sedes disponibles"
                  onSelect={(value) => setField('place', value ?? null)}
                />
              </View>

              {/* Captura Facial */}
              <FacialCaptureField captured={faceCaptured} onCapture={() => setShowFacialVerification(true)} />

              {/* Botón Submit */}
              <TouchableOpacity
                onPress={submit}
                disabled={submitting}
                style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
              >
                {submitting ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.submitButtonText}>Registrarse</Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

export default RegisterScreen;