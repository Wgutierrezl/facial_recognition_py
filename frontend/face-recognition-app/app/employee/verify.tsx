import React, { useCallback, useEffect } from 'react';
import { Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import FaceScanner from '@/components/FaceScanner';
import { useAttendanceContext } from '@/components/context/AttendanceContext';
import { isRetryableFaceError } from '@/functions/attendance_functions';
import { LogUser } from '@/functions/models/user';
import { StopScan } from '@/hooks/useFaceAutoScan';

type VerifyParams = {
  action?: string;
  placeId?: string;
};

const COPY = {
  entrada: { title: 'Marcar entrada', success: 'Entrada registrada correctamente' },
  salida: { title: 'Marcar salida', success: 'Salida registrada correctamente' },
};

// Check-in (needs the place chosen on /employee/site) or check-out by face: the scanner
// keeps sending silent photos, retrying only face misses, until one is accepted.
export default function VerifyRoute() {
  const router = useRouter();
  const { checkIn, checkOut, refreshMyAttendances } = useAttendanceContext();
  const { action, placeId } = useLocalSearchParams<VerifyParams>();
  const actionType = action === 'salida' ? 'salida' : 'entrada';
  const selectedPlaceId = Number(placeId);
  const missingPlace = actionType === 'entrada' && !selectedPlaceId;

  const backToDashboard = useCallback(() => router.dismissTo('/employee'), [router]);

  useEffect(() => {
    if (!missingPlace) return;
    Alert.alert('Error', 'No se seleccionó una sede');
    backToDashboard();
  }, [missingPlace, backToDashboard]);

  // One attempt: true when recorded, false to try another photo, StopScan when
  // another photo cannot help (the error is shown once and the scan ends).
  const handleScan = useCallback(
    async (data: LogUser): Promise<boolean> => {
      try {
        if (actionType === 'entrada') {
          await checkIn({ place_id: selectedPlaceId, file: data.image });
        } else {
          await checkOut({ file: data.image });
        }
      } catch (error: any) {
        if (isRetryableFaceError(error)) return false;
        const message = error?.message || 'Ha ocurrido un error inesperado';
        Alert.alert('Error', message);
        backToDashboard();
        throw new StopScan(message);
      }
      Alert.alert('Éxito', COPY[actionType].success);
      await refreshMyAttendances();
      backToDashboard();
      return true;
    },
    [actionType, selectedPlaceId, checkIn, checkOut, refreshMyAttendances, backToDashboard],
  );

  if (missingPlace) return null;

  return (
    <FaceScanner
      title={COPY[actionType].title}
      subtitle="Mira a la cámara para confirmar tu identidad"
      onScan={handleScan}
      onCancel={backToDashboard}
    />
  );
}
