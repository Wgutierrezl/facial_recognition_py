import { createContext, ReactNode, useCallback, useContext, useState, useEffect } from "react";
import StorageService from "@/functions/storage";
import { Alert } from "react-native";

import { AreaResponse } from "@/functions/models/area";
import { PlaceResponse } from "@/functions/models/place";
import {
  LoginDTO,
  LogUser,
  SessionDTO,
  UserCreate,
  UserResponse
} from "@/functions/models/user";

import {
  RegisterUser,
  LoginManually,
  GetUserByFaceId,
  GetProfile,
  GetAllUsers
} from "@/functions/users_functions";

import { GetAllAreas } from "@/functions/area_functions";
import { GetAllPlaces } from "@/functions/place_functions";

interface AuthProviderProps {
  children: ReactNode;
}

interface AuthContextType {
  currentUser: UserResponse | null;
  places: PlaceResponse[];
  areas: AreaResponse[];
  users: UserResponse[];
  loading: boolean;

  registerUser: (userData: UserCreate) => Promise<UserResponse | null>;
  loginUser: (data: LoginDTO) => Promise<UserResponse | null>;
  loginWithFacial: (data: LogUser) => Promise<UserResponse | null>;
  getUsers: () => Promise<UserResponse[] | null>;
  refreshCatalog: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [currentUser, setCurrentUser] = useState<UserResponse | null>(null);
  const [places, setPlaces] = useState<PlaceResponse[]>([]);
  const [areas, setAreas] = useState<AreaResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);

  // Places and areas feed the registration form and the admin filters.
  const refreshCatalog = useCallback(async () => {
    try {
      setLoading(true);
      const [placesRes, areasRes] = await Promise.all([GetAllPlaces(), GetAllAreas()]);
      setPlaces(placesRes ?? []);
      setAreas(areasRes ?? []);
    } catch (error: any) {
      Alert.alert("Error", `Ha ocurrido un error inesperado: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  const registerUser = async (
    userData: UserCreate
  ): Promise<UserResponse | null> => {
    try {
      return await RegisterUser(userData);
    } catch (error: any) {
      Alert.alert("Error", `Ha ocurrido un error inesperado: ${error.message}`);
      return null;
    }
  };

  // Stable so screens can load users from an effect without reloading on every render.
  const getUsers = useCallback(async (): Promise<UserResponse[] | null> => {
    try {
      const response = await GetAllUsers();
      const data = response ?? [];
      setUsers(data);
      return data;
    } catch {
      Alert.alert('Aún no hay usuarios registrados en la aplicación');
      setUsers([]);
      return null;
    }
  }, []);

  const loginUser = async (
    data: LoginDTO
  ): Promise<UserResponse | null> => {
    try {
      const session = await LoginManually(data);
      if (!session) return null;
      return await startSession(session);
    } catch (error: any) {
      Alert.alert("Error", `Ha ocurrido un error inesperado: ${error.message}`);
      return null;
    }
  };

  const loginWithFacial = async (
    data: LogUser
  ): Promise<UserResponse | null> => {
    try {
      const session = await GetUserByFaceId(data);
      if (!session) return null;
      return await startSession(session);
    } catch (error: any) {
      Alert.alert("Error", `Ha ocurrido un error inesperado: ${error.message}`);
      return null;
    }
  };

  // Stores the session and loads the signed-in user's profile.
  const startSession = async (session: SessionDTO): Promise<UserResponse | null> => {
    await StorageService.saveToken(session.token);
    await StorageService.saveRole(session.role);
    await StorageService.saveUserId(session.user_id);
    const profile = await GetProfile();
    if (profile) {
      setCurrentUser(profile);
      return profile;
    }
    return null;
  };

  const logout = async () => {
    setCurrentUser(null);
    await StorageService.ClearSession();
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        places,
        areas,
        users,
        loading,
        registerUser,
        loginUser,
        loginWithFacial,
        getUsers,
        refreshCatalog,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuthContext = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuthContext must be used within AuthProvider");
  }
  return context;
};