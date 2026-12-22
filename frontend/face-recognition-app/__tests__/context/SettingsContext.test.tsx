import React from 'react';
import { Alert } from 'react-native';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { SettingsProvider, useSettingsContext } from '@/components/context/SettingsContext';
import { useAuthContext } from '@/components/context/AuthContext';
import { GetSettings, UpdateSettings } from '@/functions/settings_functions';

jest.mock('@/components/context/AuthContext');
jest.mock('@/functions/settings_functions');

const wrapper = ({ children }: { children: React.ReactNode }) => <SettingsProvider>{children}</SettingsProvider>;

function signedIn(user: unknown = { user_id: 'u1' }) {
  (useAuthContext as jest.Mock).mockReturnValue({ currentUser: user });
}

beforeEach(() => jest.clearAllMocks());

it('uses 24h and loads nothing without a session', () => {
  signedIn(null);
  const { result } = renderHook(() => useSettingsContext(), { wrapper });
  expect(result.current.timeFormat).toBe('24h');
  expect(GetSettings).not.toHaveBeenCalled();
});

it('loads the organization time format once a session exists', async () => {
  signedIn();
  (GetSettings as jest.Mock).mockResolvedValue({ time_format: '12h' });
  const { result } = renderHook(() => useSettingsContext(), { wrapper });
  await waitFor(() => expect(result.current.timeFormat).toBe('12h'));
  expect(GetSettings).toHaveBeenCalledTimes(1);
});

it('falls back to 24h silently when loading fails', async () => {
  signedIn();
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  (GetSettings as jest.Mock).mockRejectedValue(new Error('offline'));
  const { result } = renderHook(() => useSettingsContext(), { wrapper });
  await waitFor(() => expect(GetSettings).toHaveBeenCalled());
  await act(async () => {});
  expect(result.current.timeFormat).toBe('24h');
  expect(alert).not.toHaveBeenCalled();
});

it('saves a new format and keeps the old one with an alert when saving fails', async () => {
  signedIn();
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  (GetSettings as jest.Mock).mockResolvedValue({ time_format: '24h' });
  (UpdateSettings as jest.Mock).mockResolvedValueOnce({ time_format: '12h' });
  const { result } = renderHook(() => useSettingsContext(), { wrapper });
  await waitFor(() => expect(GetSettings).toHaveBeenCalled());

  await act(() => result.current.setTimeFormat('12h'));
  expect(UpdateSettings).toHaveBeenCalledWith({ time_format: '12h' });
  expect(result.current.timeFormat).toBe('12h');

  (UpdateSettings as jest.Mock).mockRejectedValueOnce(new Error('Admin role required'));
  await act(() => result.current.setTimeFormat('24h'));
  expect(result.current.timeFormat).toBe('12h');
  expect(alert).toHaveBeenCalledWith('Error', expect.stringContaining('Admin role required'));
});
