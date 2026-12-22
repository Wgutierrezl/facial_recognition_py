import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import AdminDashboard from '@/components/AdminDashboard';
import { useAdminContext } from '@/components/context/AdminContext';
import { useAuthContext } from '@/components/context/AuthContext';
import { useAttendanceContext } from '@/components/context/AttendanceContext';

jest.mock('@/components/context/AdminContext');
jest.mock('@/components/context/AuthContext');
jest.mock('@/components/context/AttendanceContext');

const admin = { user_id: 'a1', name: 'Admin', role: { id: 1, name: 'admin' } } as any;
const addPlace = jest.fn();
const addArea = jest.fn();
const refreshCatalog = jest.fn().mockResolvedValue(undefined);

function renderDashboard() {
  (useAdminContext as jest.Mock).mockReturnValue({
    addPlace,
    addArea,
    getAllAttendances: jest.fn().mockResolvedValue([]),
  });
  (useAuthContext as jest.Mock).mockReturnValue({
    getUsers: jest.fn().mockResolvedValue([]),
    users: [],
    places: [{ id: 1, name: 'HQ' }],
    areas: [{ id: 2, name: 'IT' }],
    refreshCatalog,
  });
  (useAttendanceContext as jest.Mock).mockReturnValue({ downloadReport: jest.fn() });
  render(<AdminDashboard user={admin} onLogout={jest.fn()} />);
}

beforeEach(() => jest.clearAllMocks());

it.each([
  ['sede', 'Agregar sede', 'Nombre de la sede', addPlace, { name: 'Branch North', latitude: '', longitude: '', radius_meters: 80 }],
  ['área', 'Agregar área', 'Nombre del área', addArea, { name: 'Branch North' }],
])('a new %s reloads the lists and closes the form', async (_kind, button, placeholder, add, body) => {
  add.mockResolvedValue({ id: 5, name: 'Branch North' });
  renderDashboard();

  fireEvent.press(screen.getByLabelText(button));
  fireEvent.changeText(screen.getByPlaceholderText(placeholder), 'Branch North');
  fireEvent.press(screen.getByText('Agregar'));

  await waitFor(() => expect(refreshCatalog).toHaveBeenCalled());
  expect(add).toHaveBeenCalledWith(body);
  expect(screen.queryByPlaceholderText(placeholder)).toBeNull();
});

it('keeps the form open when creating fails', async () => {
  addPlace.mockResolvedValue(undefined);
  renderDashboard();

  fireEvent.press(screen.getByLabelText('Agregar sede'));
  fireEvent.changeText(screen.getByPlaceholderText('Nombre de la sede'), 'HQ');
  fireEvent.press(screen.getByText('Agregar'));

  await waitFor(() => expect(addPlace).toHaveBeenCalled());
  expect(screen.getByPlaceholderText('Nombre de la sede')).toBeTruthy();
  expect(refreshCatalog).not.toHaveBeenCalled();
});
