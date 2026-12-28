import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { Alert } from "react-native";

import { TimeFormat } from "@/functions/models/settings";
import { GetSettings, UpdateSettings } from "@/functions/settings_functions";
import { useAuthContext } from "./AuthContext";

export const DEFAULT_TIME_FORMAT: TimeFormat = "24h";

interface SettingsContextType {
  // Organization-wide clock format every screen shows times in.
  timeFormat: TimeFormat;
  // Admin only: saves the format for the whole organization.
  setTimeFormat: (format: TimeFormat) => Promise<void>;
  refreshSettings: () => Promise<void>;
}

// Without a provider (e.g. isolated screens) times use the default format.
export const SettingsContext = createContext<SettingsContextType>({
  timeFormat: DEFAULT_TIME_FORMAT,
  setTimeFormat: async () => {},
  refreshSettings: async () => {},
});

// Loads the organization settings once a session exists. Must sit inside AuthProvider.
export const SettingsProvider = ({ children }: { children: ReactNode }) => {
  const { currentUser } = useAuthContext();
  const [timeFormat, setFormat] = useState<TimeFormat>(DEFAULT_TIME_FORMAT);
  const userId = currentUser?.user_id;

  // A failed load keeps the default silently: the format is cosmetic.
  const refreshSettings = useCallback(async () => {
    try {
      const settings = await GetSettings();
      setFormat(settings?.time_format === "12h" ? "12h" : DEFAULT_TIME_FORMAT);
    } catch {
      setFormat(DEFAULT_TIME_FORMAT);
    }
  }, []);

  useEffect(() => {
    if (userId) refreshSettings();
  }, [userId, refreshSettings]);

  // On failure the previous format stays and the admin is told why.
  const setTimeFormat = useCallback(async (format: TimeFormat) => {
    try {
      const settings = await UpdateSettings({ time_format: format });
      setFormat(settings.time_format);
    } catch (error: any) {
      Alert.alert("Error", `No se pudo guardar el formato de hora: ${error.message}`);
    }
  }, []);

  return (
    <SettingsContext.Provider value={{ timeFormat, setTimeFormat, refreshSettings }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettingsContext = () => useContext(SettingsContext);
