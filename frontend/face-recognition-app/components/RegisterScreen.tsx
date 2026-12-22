import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { useAuthContext } from './context/AuthContext';
import { Camera, UserPlus, Check } from 'lucide-react-native';
import { styles } from '@/styles/RegisterScreenStyles';
import { colors } from '@/constants/theme';
import BackButton from './ui/BackButton';
import Dropdown from './ui/Dropdown';
import ErrorBox from './ui/ErrorBox';
import FacialVerification from './FacialVerification';
import { ImageFile, LogUser, UserCreate } from '@/functions/models/user';

interface RegisterScreenProps {
  onBack: () => void;
  onRegisterSuccess: () => void;
}

const RegisterScreen: React.FC<RegisterScreenProps> = ({ onBack, onRegisterSuccess }) => {
  const { registerUser, areas, places, loading: contextLoading } = useAuthContext();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    area: null as number | null,
    place: null as number | null,
  });
  const [facialCaptured, setFacialCaptured] = useState(false);
  const [facialFile, setFacialFile] = useState<ImageFile | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showFacialVerification, setShowFacialVerification] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (name: keyof typeof formData, value: string | number | null) => {
    setFormData({ ...formData, [name]: value });
  };

  const handleCaptureFacial = () => {
    setShowFacialVerification(true);
  };

  const handleFacialVerificationSuccess = (data: LogUser) => {
    setFacialFile(data.image);
    setFacialCaptured(true);
    setShowFacialVerification(false);
    setError('');
  };

  const handleFacialVerificationCancel = () => {
    setShowFacialVerification(false);
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.email || !formData.password || !formData.area || !formData.place) {
      setError('Todos los campos son obligatorios');
      return;
    }

    if (!facialCaptured || !facialFile) {
      setError('Debes capturar tu imagen facial');
      return;
    }

    const data: UserCreate = {
      name: formData.name,
      email: formData.email,
      password: formData.password,
      area_id: formData.area,
      place_id: formData.place,
      file: facialFile
    }

    setSubmitting(true);
    // registerUser already alerted the failure; stay on the form so it can be fixed.
    const user = await registerUser(data);
    setSubmitting(false);
    if (user) {
      onRegisterSuccess();
    }
  };

  return (
    <View style={styles.container}>
      {/* Componente de verificación facial */}
      {showFacialVerification && (
        <FacialVerification
          actionType="entrada"
          onSuccess={handleFacialVerificationSuccess}
          onCancel={handleFacialVerificationCancel}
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
                  onChangeText={(value) => handleChange('name', value)}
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
                  onChangeText={(value) => handleChange('email', value)}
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
                  onChangeText={(value) => handleChange('password', value)}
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
                  onSelect={(value) => handleChange('area', value ?? null)}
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
                  onSelect={(value) => handleChange('place', value ?? null)}
                />
              </View>

              {/* Captura Facial */}
              <View style={[styles.formGroup, styles.facialContainer]}>
                <View style={styles.facialIconBox}>
                  <Camera size={48} color={colors.gray400} />
                </View>
                <Text style={styles.facialTitle}>
                  Captura Facial Obligatoria *
                </Text>
                <Text style={styles.facialSubtitle}>
                  Esta imagen se usará para autenticación y asistencia
                </Text>
                {!facialCaptured ? (
                  <TouchableOpacity
                    onPress={handleCaptureFacial}
                    style={styles.captureButton}
                  >
                    <Text style={styles.captureButtonText}>Capturar Rostro</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.capturedContainer}>
                    <View style={styles.capturedIconBox}>
                      <Check size={32} color={colors.green600} />
                    </View>
                    <Text style={styles.capturedText}>
                      Rostro Capturado
                    </Text>
                  </View>
                )}
              </View>

              {/* Botón Submit */}
              <TouchableOpacity
                onPress={handleSubmit}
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