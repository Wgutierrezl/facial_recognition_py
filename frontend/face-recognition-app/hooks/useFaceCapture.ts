import { useRef, useState } from 'react';
import { Alert } from 'react-native';
import { CameraView } from 'expo-camera';
import { LogUser } from '@/functions/models/user';

export type CaptureState = 'scanning' | 'loading' | 'success' | 'error';

// Camera readiness and the manual capture flow of the face verification modal.
export function useFaceCapture(onSuccess: (data: LogUser) => void) {
  const cameraRef = useRef<CameraView>(null);
  const [state, setState] = useState<CaptureState>('scanning');
  const [cameraReady, setCameraReady] = useState(false);
  const [canCapture, setCanCapture] = useState(false);

  // The capture button appears a moment after the camera reports ready.
  const handleCameraReady = () => {
    setCameraReady(true);
    setTimeout(() => setCanCapture(true), 1500);
  };

  // Manual capture
  const capture = async () => {
    try {
      // Verificación más robusta
      if (!cameraRef.current) {
        Alert.alert('Error', 'Cámara no inicializada');
        setState('error');
        return;
      }

      if (!cameraReady) {
        Alert.alert('Error', 'La cámara aún no está lista');
        return;
      }

      setState('loading');

      // Pequeño delay para asegurar que el estado se actualice
      await new Promise(resolve => setTimeout(resolve, 300));

      // Verificar nuevamente antes de capturar
      if (!cameraRef.current) {
        setState('error');
        Alert.alert('Error', 'Se perdió la referencia de la cámara');
        return;
      }

      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        skipProcessing: true,
      });

      if (!photo?.uri) {
        throw new Error('No se capturó imagen');
      }

      const logUser: LogUser = {
        image: {
          uri: photo.uri,
          name: 'face.jpg',
          type: 'image/jpeg',
        },
      };

      setState('success');

      setTimeout(() => {
        onSuccess(logUser);
      }, 500);

    } catch {
      setState('error');
      Alert.alert('Error', 'No se pudo capturar el rostro');
    }
  };

  // Back to scanning; the camera has to report ready again.
  const retry = () => {
    setState('scanning');
    setCameraReady(false);
    setCanCapture(false);
  };

  return { cameraRef, state, cameraReady, canCapture, handleCameraReady, capture, retry };
}
