import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Camera, Check } from 'lucide-react-native';
import { colors } from '@/constants/theme';
import { styles } from '@/styles/RegisterScreenStyles';

interface FacialCaptureFieldProps {
  captured: boolean;
  onCapture: () => void;
}

// Dashed box of the registration form that opens the camera or confirms the capture.
const FacialCaptureField: React.FC<FacialCaptureFieldProps> = ({ captured, onCapture }) => (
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
    {!captured ? (
      <TouchableOpacity
        onPress={onCapture}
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
);

export default FacialCaptureField;
