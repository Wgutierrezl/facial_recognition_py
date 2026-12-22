import React from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { CheckCircle, XCircle } from 'lucide-react-native';
import { colors } from '@/constants/theme';
import { styles } from '@/styles/FacialVerificationStyles';

// Shown while the photo is being taken.
export const CaptureLoading: React.FC = () => (
  <View style={styles.loadingContainer}>
    <View style={styles.loadingIconBox}>
      <ActivityIndicator size="large" color={colors.white} />
    </View>
    <View style={styles.loadingCard}>
      <Text style={styles.loadingTitle}>
        Verificando identidad
      </Text>
      <Text style={styles.loadingSubtitle}>
        Por favor espera un momento...
      </Text>
    </View>
  </View>
);

// Shown once the photo is ready, before the parent sends it.
export const CaptureSuccess: React.FC = () => (
  <View style={styles.successContainer}>
    <View style={styles.successIconBox}>
      <CheckCircle size={64} color={colors.white} />
    </View>
    <View style={styles.successCard}>
      {/* Only the photo is ready here: the server confirms or rejects it afterwards. */}
      <Text style={styles.successTitle}>¡Rostro capturado!</Text>
      <Text style={styles.successDescription}>
        Enviando para verificación...
      </Text>
    </View>
  </View>
);

interface CaptureErrorProps {
  onCancel: () => void;
  onRetry: () => void;
}

// Shown when the photo could not be taken.
export const CaptureError: React.FC<CaptureErrorProps> = ({ onCancel, onRetry }) => (
  <View style={styles.errorContainer}>
    <View style={styles.errorIconBox}>
      <XCircle size={64} color={colors.white} />
    </View>
    <View style={styles.errorCard}>
      <Text style={styles.errorTitle}>No se pudo capturar el rostro</Text>
      <Text style={styles.errorSubtitle}>
        Intenta de nuevo con buena iluminación
      </Text>

      <View style={styles.buttonContainer}>
        <TouchableOpacity 
          onPress={onCancel}
          style={styles.cancelButton}
        >
          <Text style={styles.cancelButtonText}>Cancelar</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onRetry}
          style={styles.retryButton}
        >
          <Text style={styles.retryButtonText}>Reintentar</Text>
        </TouchableOpacity>
      </View>
    </View>
  </View>
);
