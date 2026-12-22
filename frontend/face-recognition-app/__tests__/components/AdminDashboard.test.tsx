import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import AdminDashboard from '@/components/AdminDashboard';
import { useAdminContext } from '@/components/context/AdminContext';
import { useAuthContext } from '@/components/context/AuthContext';
import { useAttendanceContext } from '@/components/context/AttendanceContext';

jest.mock('@/components/context/AdminContext');
jest.mock('@/components/context/AuthContext');
jest.mock('@/components/context/AttendanceContext');
jest.mock('@/functions/storage');

const admin = { user_id: 'a1', name: 'Admin', role: { id: 1, name: 'admin' } } as any;
const ana = {
  user_id: 'u1',
  name: 'Ana Gómez',
  role: { id: 2, name: 'employee' },
  area: { id: 2, name: 'IT' },
  place: { id: 1, name: 'HQ' },
} as any;
const addPlace = jest.fn();
const addArea = jest.fn();
const refreshCatalog = jest.fn().mockResolvedValue(undefined);
const downloadReport = jest.fn();
const onOpenEmployees = jest.fn();

// Local calendar day as YYYY-MM-DD, the same day the period chips use.
const pad = (n: number) => String(n).padStart(2, '0');
const now = new Date();
const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

const attendances = [
  {
    id: 1,
    user: ana,
    place: { id: 1, name: 'HQ' },
    work_date: today,
    entry_time: '07:58:00',
    exit_time: null,
    total_hours: null,
    face_verified: 'yes',
  },
];

function renderDashboard() {
  (useAdminContext as jest.Mock).mockReturnValue({
    addPlace,
    addArea,
    getAllAttendances: jest.fn().mockResolvedValue(attendances),
  });
  (useAuthContext as jest.Mock).mockReturnValue({
    getUsers: jest.fn().mockResolvedValue([ana]),
    users: [ana, admin],
    places: [{ id: 1, name: 'HQ' }],
    areas: [{ id: 2, name: 'IT' }],
    refreshCatalog,
  });
  (useAttendanceContext as jest.Mock).mockReturnValue({ downloadReport });
  render(<AdminDashboard user={admin} onLogout={jest.fn()} onOpenEmployees={onOpenEmployees} />);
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

it('greets the admin in the header and counts the catalog', async () => {
  renderDashboard();

  expect(screen.getByText('Panel de administración')).toBeTruthy();
  expect(screen.getByText('Hola, Admin')).toBeTruthy();
  expect(screen.getByLabelText('Cerrar sesión')).toBeTruthy();
  expect(screen.getByLabelText('Ver sedes')).toHaveTextContent('1 sede');
  expect(screen.getByLabelText('Ver áreas')).toHaveTextContent('1 área');
  await waitFor(() => expect(screen.getByText('Entrada 07:58 · HQ')).toBeTruthy());
});

it('opens the employees list from the "Empleados" KPI', async () => {
  renderDashboard();

  fireEvent.press(screen.getByRole('button', { name: 'Ver empleados' }));

  expect(onOpenEmployees).toHaveBeenCalledTimes(1);
});

it('shows each attendance with its status chip', async () => {
  renderDashboard();

  await waitFor(() => expect(screen.getByText('Ana Gómez')).toBeTruthy());
  expect(screen.getByText('Entrada 07:58 · HQ')).toBeTruthy();
  expect(screen.getByText('En turno')).toBeTruthy();
  expect(screen.getByText('AG')).toBeTruthy();
});

it('the "Hoy" chip limits the export to today', async () => {
  renderDashboard();
  await waitFor(() => expect(screen.getByText('Ana Gómez')).toBeTruthy());

  fireEvent.press(screen.getByRole('button', { name: 'Hoy' }));
  fireEvent.press(screen.getByRole('button', { name: 'Exportar reporte Excel' }));

  await waitFor(() => expect(downloadReport).toHaveBeenCalled());
  expect(downloadReport).toHaveBeenCalledWith({
    user_id: undefined,
    place_id: undefined,
    area_id: undefined,
    start_date: new Date(today),
    end_date: new Date(today),
  });
});

it('the place chip filters the list and the export, and "Todas" clears it', async () => {
  renderDashboard();
  await waitFor(() => expect(screen.getByText('Ana Gómez')).toBeTruthy());

  fireEvent.press(screen.getByRole('button', { name: 'Filtrar por sede' }));
  fireEvent.press(screen.getByRole('button', { name: 'HQ' }));
  fireEvent.press(screen.getByRole('button', { name: 'Exportar reporte Excel' }));

  await waitFor(() => expect(downloadReport).toHaveBeenCalledTimes(1));
  expect(downloadReport).toHaveBeenLastCalledWith(expect.objectContaining({ place_id: 1 }));

  fireEvent.press(screen.getByRole('button', { name: 'Filtrar por sede' }));
  fireEvent.press(screen.getByRole('button', { name: 'Todas' }));
  fireEvent.press(screen.getByRole('button', { name: 'Exportar reporte Excel' }));

  await waitFor(() => expect(downloadReport).toHaveBeenCalledTimes(2));
  expect(downloadReport).toHaveBeenLastCalledWith(expect.objectContaining({ place_id: undefined }));
});

it('lists only the places when the place count is pressed, and only the areas for the area count', async () => {
  renderDashboard();

  fireEvent.press(screen.getByLabelText('Ver sedes'));
  expect(screen.getByText('HQ', { exact: true })).toBeTruthy();
  expect(screen.queryByText('IT', { exact: true })).toBeNull();

  fireEvent.press(screen.getByLabelText('Ver áreas'));
  expect(screen.getByText('IT', { exact: true })).toBeTruthy();
  expect(screen.queryByText('HQ', { exact: true })).toBeNull();

  fireEvent.press(screen.getByLabelText('Ocultar áreas'));
  expect(screen.queryByText('IT', { exact: true })).toBeNull();
  await waitFor(() => expect(screen.getByText('Entrada 07:58 · HQ')).toBeTruthy());
});

it('asks for the new place name in a dialog that "Cancelar" closes', async () => {
  renderDashboard();

  fireEvent.press(screen.getByLabelText('Agregar sede'));
  expect(screen.getByText('Nueva sede')).toBeTruthy();

  fireEvent.press(screen.getByText('Cancelar'));
  expect(screen.queryByText('Nueva sede')).toBeNull();
  expect(screen.queryByPlaceholderText('Nombre de la sede')).toBeNull();
  await waitFor(() => expect(screen.getByText('Entrada 07:58 · HQ')).toBeTruthy());
});
