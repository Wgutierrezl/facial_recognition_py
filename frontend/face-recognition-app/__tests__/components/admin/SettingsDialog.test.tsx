import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import SettingsButton from '@/components/admin/SettingsButton';
import { SettingsProvider } from '@/components/context/SettingsContext';
import { useAuthContext } from '@/components/context/AuthContext';
import { GetSettings, UpdateSettings } from '@/functions/settings_functions';

jest.mock('@/components/context/AuthContext');
jest.mock('@/functions/settings_functions');

beforeEach(() => {
  jest.clearAllMocks();
  (useAuthContext as jest.Mock).mockReturnValue({ currentUser: { user_id: 'a1' } });
  (GetSettings as jest.Mock).mockResolvedValue({ time_format: '24h' });
});

it('switches the organization time format from the "Ajustes" dialog', async () => {
  (UpdateSettings as jest.Mock).mockResolvedValue({ time_format: '12h' });
  render(
    <SettingsProvider>
      <SettingsButton />
    </SettingsProvider>
  );
  await waitFor(() => expect(GetSettings).toHaveBeenCalled());

  fireEvent.press(screen.getByLabelText('Ajustes'));
  expect(screen.getByText('Formato de hora')).toBeTruthy();
  expect(screen.getByRole('radio', { name: '24 horas' })).toBeChecked();
  expect(screen.getByText('Ejemplo: 17:30')).toBeTruthy();

  fireEvent.press(screen.getByRole('radio', { name: '12 horas' }));
  await waitFor(() => expect(screen.getByText('Ejemplo: 5:30 p. m.')).toBeTruthy());
  expect(UpdateSettings).toHaveBeenCalledWith({ time_format: '12h' });
  expect(screen.getByRole('radio', { name: '12 horas' })).toBeChecked();
  expect(screen.getByRole('radio', { name: '24 horas' })).not.toBeChecked();

  fireEvent.press(screen.getByText('Cerrar'));
  await waitFor(() => expect(screen.queryByText('Formato de hora')).toBeNull());
});
