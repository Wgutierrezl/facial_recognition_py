import React, { useCallback, useEffect, useRef } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, Modal, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { CheckCircle, XCircle } from 'lucide-react-native';
import { colors, radius } from '@/constants/theme';
import { LogUser } from '@/functions/models/user';
import { useFaceAutoScan } from '@/hooks/useFaceAutoScan';
import Button from './ui/Button';

interface FaceScannerProps {
  // Sends one photo to the server; resolves true when the face was recognized,
  // false to try again, or throws StopScan to end the scan with a message.
  onScan: (photo: LogUser) => Promise<boolean>;
  onCancel: () => void;
  title?: string;
  subtitle?: string;
  intervalMs?: number;
  maxAttempts?: number;
}

const OVAL_WIDTH = 240;
const OVAL_HEIGHT = 300;

// Face scan without a capture button (login, check-in, check-out): the camera keeps
// taking silent photos until one is recognized.
const FaceScanner: React.FC<FaceScannerProps> = ({
  onScan,
  onCancel,
  intervalMs,
  maxAttempts,
  title = 'Escaneando rostro',
  subtitle = 'Mira a la cámara y mantén tu cara dentro del óvalo',
}) => {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const takePhoto = useCallback(async (): Promise<LogUser> => {
    const photo = await cameraRef.current?.takePictureAsync({
      quality: 0.5,
      skipProcessing: true,
      shutterSound: false,
    });
    if (!photo?.uri) throw new Error('No photo');
    return { image: { uri: photo.uri, name: 'face.jpg', type: 'image/jpeg' } };
  }, []);

  const scan = useFaceAutoScan({ takePhoto, onScan, intervalMs, maxAttempts });
  const { status, attempt, stopMessage, start } = scan;

  // Pulsing oval border while scanning, unless the user asked for reduced motion.
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (status !== 'scanning') {
      pulse.setValue(1);
      return;
    }
    let loop: Animated.CompositeAnimation | undefined;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce || cancelled) return;
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 0.35, duration: 700, useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        ]),
      );
      loop.start();
    });
    return () => {
      cancelled = true;
      loop?.stop();
    };
  }, [status, pulse]);

  const ringColor =
    status === 'recognized'
      ? colors.emerald500
      : status === 'failed' || status === 'stopped'
        ? colors.red400
        : colors.primaryTint;

  let body: React.ReactNode;
  if (!permission) {
    body = <ActivityIndicator size="large" color={colors.primaryTint} />;
  } else if (!permission.granted) {
    body = (
      <View style={styles.actions}>
        <Text style={styles.title}>Se requiere acceso a la cámara</Text>
        <Button label="Permitir cámara" onPress={requestPermission} />
        <Button label="Cancelar" variant="secondary" onPress={onCancel} />
      </View>
    );
  } else {
    body = (
      <>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>

        <View style={styles.ovalBox}>
          <View style={styles.oval}>
            <CameraView ref={cameraRef} facing="front" style={styles.camera} onCameraReady={start} />
          </View>
          <Animated.View
            pointerEvents="none"
            style={[styles.ring, { borderColor: ringColor, opacity: pulse }]}
          />
        </View>

        <View style={styles.status} accessibilityLiveRegion="polite">
          {status === 'idle' && <Text style={styles.statusText}>Preparando cámara...</Text>}
          {status === 'scanning' && (
            <View style={styles.statusRow}>
              <ActivityIndicator color={colors.primaryTint} />
              <Text style={styles.statusText}>
                Buscando tu rostro... ({attempt} de {scan.maxAttempts})
              </Text>
            </View>
          )}
          {status === 'recognized' && (
            <View style={styles.statusRow}>
              <CheckCircle size={22} color={colors.emerald500} />
              <Text style={styles.statusText}>¡Rostro reconocido!</Text>
            </View>
          )}
          {status === 'failed' && (
            <View style={styles.statusRow}>
              <XCircle size={22} color={colors.red400} />
              <Text style={styles.statusText}>No te reconocimos</Text>
            </View>
          )}
          {status === 'stopped' && (
            <View style={styles.statusRow}>
              <XCircle size={22} color={colors.red400} />
              <Text style={styles.statusText}>{stopMessage}</Text>
            </View>
          )}
        </View>

        <View style={styles.actions}>
          {status === 'failed' && <Button label="Intentar de nuevo" onPress={start} />}
          <Button label="Cancelar" variant="secondary" onPress={onCancel} />
        </View>
      </>
    );
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>{body}</View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 16,
  },
  title: {
    color: colors.white,
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
  },
  subtitle: {
    color: colors.primaryTint,
    fontSize: 15,
    textAlign: 'center',
  },
  ovalBox: {
    width: OVAL_WIDTH + 16,
    height: OVAL_HEIGHT + 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
  },
  oval: {
    width: OVAL_WIDTH,
    height: OVAL_HEIGHT,
    borderRadius: OVAL_WIDTH / 2,
    overflow: 'hidden',
    backgroundColor: colors.black,
  },
  camera: {
    flex: 1,
  },
  ring: {
    position: 'absolute',
    width: OVAL_WIDTH + 16,
    height: OVAL_HEIGHT + 16,
    borderRadius: (OVAL_WIDTH + 16) / 2,
    borderWidth: 4,
  },
  status: {
    minHeight: 28,
    justifyContent: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statusText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
    flexShrink: 1,
  },
  actions: {
    width: '100%',
    maxWidth: 360,
    gap: 12,
    borderRadius: radius.lg,
  },
});

export default FaceScanner;
