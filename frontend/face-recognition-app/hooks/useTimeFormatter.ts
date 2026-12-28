import { useCallback } from 'react';
import { useSettingsContext } from '@/components/context/SettingsContext';
import { formatTime } from '@/utils/date';

// Formats a "HH:MM[:SS]" time or a Date in the organization's time format.
export function useTimeFormatter(): (time: string | Date) => string {
  const { timeFormat } = useSettingsContext();
  return useCallback((time: string | Date) => formatTime(time, timeFormat), [timeFormat]);
}
