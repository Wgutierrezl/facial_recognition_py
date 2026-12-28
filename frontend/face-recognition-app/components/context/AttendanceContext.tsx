import { createContext, ReactNode, useCallback, useContext, useState } from "react";
import { Alert } from "react-native";

import {
  RegisterEntrance,
  RegisterExit,
  GetMyAttendance,
  GetActualAttendance,
  DownloadExcelReport,
} from "@/functions/attendance_functions";
import {
  AttendanceEntrance,
  AttendanceExit,
  AttendanceFilter,
  AttendanceResponse,
} from "@/functions/models/attendance";

interface AttendanceContextType {
  attendances: AttendanceResponse[];
  canMarkEntry: boolean;
  canMarkExit: boolean;
  finishedToday: boolean;
  markEntry: (data: AttendanceEntrance) => Promise<void>;
  markExit: (data: AttendanceExit) => Promise<void>;
  // Same requests without alerts or reload: they throw the raw error, so the face
  // scanner can retry a face miss quietly and decide what to show.
  checkIn: (data: AttendanceEntrance) => Promise<AttendanceResponse>;
  checkOut: (data: AttendanceExit) => Promise<AttendanceResponse>;
  refreshMyAttendances: () => Promise<void>;
  downloadReport: (data: AttendanceFilter) => Promise<void>;
}

const AttendanceContext = createContext<AttendanceContextType | undefined>(undefined);

export const AttendanceProvider = ({ children }: { children: ReactNode }) => {
  const [attendances, setAttendances] = useState<AttendanceResponse[]>([]);
  const [actualAttendance, setActualAttendance] = useState<AttendanceResponse | void>();

  // Stable identity, so screens can load it from an effect.
  const refreshMyAttendances = useCallback(async () => {
    try {
      const [history, today] = await Promise.all([GetMyAttendance(), GetActualAttendance()]);
      setAttendances(history);
      setActualAttendance(today);
    } catch (error: any) {
      Alert.alert(`ha ocurrido un error inesperado ${error.message}`);
    }
  }, []);

  // Runs a face-verified check-in or check-out, then reloads today's state.
  // Shows the outcome and rethrows failures so the caller can reset its flow.
  const runAttendanceAction = async (action: () => Promise<AttendanceResponse>, successMessage: string) => {
    try {
      await action();
      Alert.alert('Éxito', successMessage);
      await refreshMyAttendances();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Ha ocurrido un error inesperado');
      throw error;
    }
  };

  const markEntry = (data: AttendanceEntrance) =>
    runAttendanceAction(() => RegisterEntrance(data), 'Entrada registrada correctamente');

  const markExit = (data: AttendanceExit) =>
    runAttendanceAction(() => RegisterExit(data), 'Salida registrada correctamente');

  const downloadReport = async (data: AttendanceFilter) => {
    try {
      await DownloadExcelReport(data);
      Alert.alert('Éxito', 'El reporte se ha generado correctamente', [{ text: 'OK' }]);
    } catch {
      Alert.alert('Error', 'No se pudo generar el reporte. Por favor intenta de nuevo.', [{ text: 'OK' }]);
    }
  };

  return (
    <AttendanceContext.Provider
      value={{
        attendances,
        canMarkEntry: !actualAttendance,
        canMarkExit: !!actualAttendance && !actualAttendance.exit_time,
        finishedToday: !!actualAttendance && !!actualAttendance.exit_time,
        markEntry,
        markExit,
        checkIn: RegisterEntrance,
        checkOut: RegisterExit,
        refreshMyAttendances,
        downloadReport,
      }}
    >
      {children}
    </AttendanceContext.Provider>
  );
};

export const useAttendanceContext = () => {
  const context = useContext(AttendanceContext);
  if (!context) {
    throw new Error("useAttendanceContext must be used within AttendanceProvider");
  }
  return context;
};
