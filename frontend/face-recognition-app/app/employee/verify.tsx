import React from 'react';
import { Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import FacialVerification from '@/components/FacialVerification';
import { useAttendanceContext } from '@/components/context/AttendanceContext';
import { LogUser } from '@/functions/models/user';

type VerifyParams = {
  action?: string;
  placeId?: string;
};

// Face verification for a check-in (needs the place chosen on /employee/site) or a check-out.
export default function VerifyRoute() {
  const router = useRouter();
  const { markEntry, markExit } = useAttendanceContext();
  const { action, placeId } = useLocalSearchParams<VerifyParams>();
  const actionType = action === 'salida' ? 'salida' : 'entrada';

  const backToDashboard = () => router.dismissTo('/employee');

  // Face capture confirmed: mark the check-in or check-out.
  const handleSuccess = async (data: LogUser) => {
    try {
      if (actionType === 'entrada') {
        const selectedPlaceId = Number(placeId);
        if (!selectedPlaceId) {
          Alert.alert('Error', 'No se seleccionó una sede');
          backToDashboard();
          return;
        }
        await markEntry({ place_id: selectedPlaceId, file: data.image });
      } else {
        await markExit({ file: data.image });
      }
    } catch {
      // The attendance context already showed the alert.
    }
    backToDashboard();
  };

  return <FacialVerification actionType={actionType} onSuccess={handleSuccess} onCancel={backToDashboard} />;
}
