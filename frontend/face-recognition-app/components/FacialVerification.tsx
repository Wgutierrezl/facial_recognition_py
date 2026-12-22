import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
} from 'react-native';
import {
  CameraView,
  useCameraPermissions,
} from 'expo-camera';
import { styles } from '@/styles/FacialVerificationStyles';
import { colors } from '@/constants/theme';
import { LogUser } from '@/functions/models/user';
import { useFaceCapture } from '@/hooks/useFaceCapture';
import { CaptureError, CaptureLoading, CaptureSuccess } from './facial/CaptureResult';

interface FacialVerificationProps {
  actionType: 'entrada' | 'salida';
  onSuccess: (data: LogUser) => void;
  onCancel: () => void;
}

// Full-screen dark modal that hosts every step of the verification.
// The Android back button cancels, like the "Cancelar" buttons.
const VerificationModal: React.FC<{ children: React.ReactNode; onClose: () => void }> = ({
  children,
  onClose,
}) => (
  <Modal visible transparent animationType="fade" onRequestClose={onClose}>
    <View style={styles.overlay}>
      <View style={styles.container}>{children}</View>
    </View>
  </Modal>
);

const FacialVerification: React.FC<FacialVerificationProps> = ({
  actionType,
  onSuccess,
  onCancel,
}) => {
  const [permission, requestPermission] = useCameraPermissions();
  const { cameraRef, state, cameraReady, canCapture, handleCameraReady, capture, retry } = useFaceCapture(onSuccess);

  // Waiting for the camera permission
  if (!permission) {
    return (
      <VerificationModal onClose={onCancel}>
        <ActivityIndicator size="large" color={colors.blue400} />
        <Text style={styles.statusText}>
          Cargando cámara...
        </Text>
      </VerificationModal>
    );
  }

  // Camera permission denied
  if (!permission.granted) {
    return (
      <VerificationModal onClose={onCancel}>
        <Text style={styles.permissionText}>
          Se requiere acceso a la cámara
        </Text>

        <TouchableOpacity 
          onPress={requestPermission}
          style={styles.retryButton}
        >
          <Text style={styles.retryButtonText}>Permitir cámara</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          onPress={onCancel} 
          style={[styles.cancelButton, styles.permissionCancelButton]}
        >
          <Text style={styles.cancelButtonText}>Cancelar</Text>
        </TouchableOpacity>
      </VerificationModal>
    );
  }

  return (
    <VerificationModal onClose={onCancel}>
      {/* Mantener la cámara SIEMPRE montada - solo ocultar visualmente */}
      <View style={[
        styles.cameraWrapper,
        state !== 'scanning' && styles.cameraHidden
      ]}>
        <View style={styles.scanFrame}>
          <CameraView
            ref={cameraRef}
            facing="front"
            style={styles.camera}
            onCameraReady={handleCameraReady}
          />
        </View>

        {/* Indicador de progreso circular */}
        {cameraReady && !canCapture && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color={colors.blue400} />
          </View>
        )}
      </View>

      {/* ESCANEANDO */}
      {state === 'scanning' && (
        <View style={styles.scanningContainer}>
          {/* Título principal */}
          <Text style={styles.scanningTitle}>
            Control de Asistencia
          </Text>
          
          <Text style={styles.scanningSubtitle}>
            Verificando rostro para marcar {actionType}
          </Text>

          {/* Espacio para la cámara que está arriba */}
          <View style={styles.cameraSpacer} />

          {/* Botón de captura */}
          {canCapture ? (
            <TouchableOpacity
              onPress={capture}
              style={styles.captureButton}
            >
              <Text style={styles.captureButtonText}>
                Capturar rostro
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.preparingContainer}>
              <ActivityIndicator size="small" color={colors.amber300} />
              <Text style={styles.preparingText}>
                Preparando cámara...
              </Text>
            </View>
          )}

          {/* Botón cancelar en la parte inferior */}
          <TouchableOpacity 
            onPress={onCancel}
            style={styles.bottomCancelButton}
          >
            <Text style={styles.bottomCancelButtonText}>Cancelar</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* CARGANDO */}
      {state === 'loading' && <CaptureLoading />}

      {/* ÉXITO */}
      {state === 'success' && <CaptureSuccess />}

      {/* ERROR */}
      {state === 'error' && <CaptureError onCancel={onCancel} onRetry={retry} />}
    </VerificationModal>
  );
};

export default FacialVerification;
