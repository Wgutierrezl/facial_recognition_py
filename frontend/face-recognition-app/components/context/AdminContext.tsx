import React, { createContext, useCallback, useContext, ReactNode } from 'react';
import { Alert } from 'react-native';

import { AreaCreate, AreaResponse } from '@/functions/models/area';
import { PlaceCreate, PlaceResponse } from '@/functions/models/place';
import { AttendanceResponse } from '@/functions/models/attendance';
import { CreatePlace } from '@/functions/place_functions';
import { CreateArea } from '@/functions/area_functions';
import { GetAllAttendance } from '@/functions/attendance_functions';

interface AdminContextType {
  addPlace: (data: PlaceCreate) => Promise<PlaceResponse | void>;
  addArea: (data: AreaCreate) => Promise<AreaResponse | void>;
  getAllAttendances: () => Promise<AttendanceResponse[]>;
}

const AdminContext = createContext<AdminContextType | undefined>(undefined);

export const AdminProvider = ({ children }: { children: ReactNode }) => {
  const addPlace = async (data: PlaceCreate): Promise<PlaceResponse | void> => {
    try {
      return await CreatePlace(data);
    } catch (error: any) {
      Alert.alert(`Error al crear sede: ${error.message}`);
    }
  };

  const addArea = async (data: AreaCreate): Promise<AreaResponse | void> => {
    try {
      return await CreateArea(data);
    } catch (error: any) {
      Alert.alert(`Error al crear área: ${error.message}`);
    }
  };

  // Stable so screens can load attendances from an effect without reloading on every render.
  const getAllAttendances = useCallback(async (): Promise<AttendanceResponse[]> => {
    try {
      return await GetAllAttendance();
    } catch (error: any) {
      Alert.alert(`Error al obtener asistencias: ${error.message}`);
      return [];
    }
  }, []);

  return (
    <AdminContext.Provider value={{ addPlace, addArea, getAllAttendances }}>
      {children}
    </AdminContext.Provider>
  );
};

export const useAdminContext = () => {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error('useAdminContext must be used within AdminProvider');
  }
  return context;
};
