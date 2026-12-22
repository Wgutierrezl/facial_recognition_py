import React from 'react';
import { Alert, Text, TouchableOpacity, View } from 'react-native';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import StorageService from '@/functions/storage';
import * as users from '@/functions/users_functions';
import * as attendance from '@/functions/attendance_functions';
import { GetAllAreas } from '@/functions/area_functions';
import { GetAllPlaces } from '@/functions/place_functions';

jest.mock('@/functions/storage');
jest.mock('@/functions/users_functions');
jest.mock('@/functions/attendance_functions');
jest.mock('@/functions/area_functions');
jest.mock('@/functions/place_functions');

// The camera cannot run under Jest: the stub confirms or cancels the capture on press.
jest.mock('@/components/FacialVerification', () => {
  const { Text: RNText, TouchableOpacity: Touchable, View: RNView } = jest.requireActual('react-native');
  return {
    __esModule: true,
    default: ({ actionType, onSuccess, onCancel }: any) => (
      <RNView>
        <RNText>{`verificar ${actionType}`}</RNText>
        <Touchable onPress={() => onSuccess({ image: { uri: 'file:///face.jpg' } })}>
          <RNText>Confirmar rostro</RNText>
        </Touchable>
        <Touchable onPress={onCancel}>
          <RNText>Cancelar verificación</RNText>
        </Touchable>
      </RNView>
    ),
  };
});

const mocked = <T extends (...args: any[]) => any>(fn: T) => fn as unknown as jest.MockedFunction<T>;

const employee = {
  user_id: 'u1',
  name: 'Ana',
  email: 'ana@example.com',
  role: { id: 2, name: 'employee' },
  area: { id: 2, name: 'IT' },
  place: { id: 1, name: 'HQ' },
} as any;
const admin = { ...employee, user_id: 'a1', name: 'Admin', role: { id: 1, name: 'admin' } } as any;

// Real route files with their real layouts and providers.
const routes = {
  _layout: require('@/app/_layout'),
  index: require('@/app/index'),
  register: require('@/app/register'),
  'employee/_layout': require('@/app/employee/_layout'),
  'employee/index': require('@/app/employee/index'),
  'employee/history': require('@/app/employee/history'),
  'employee/site': require('@/app/employee/site'),
  'employee/verify': require('@/app/employee/verify'),
  'admin/_layout': require('@/app/admin/_layout'),
  'admin/index': require('@/app/admin/index'),
  'admin/employees': require('@/app/admin/employees'),
};

function signInAs(user: any) {
  mocked(users.LoginManually).mockResolvedValue({
    user_id: user.user_id,
    name: user.name,
    role: user.role.name,
    token: 'jwt',
  });
  mocked(users.GetProfile).mockResolvedValue(user);
}

async function renderApp(initialUrl = '/') {
  const result = renderRouter(routes, { initialUrl });
  await waitFor(() => expect(GetAllPlaces).toHaveBeenCalled());
  return result;
}

async function login(user: any) {
  signInAs(user);
  const result = await renderApp();
  fireEvent.changeText(screen.getByPlaceholderText('tu@email.com'), user.email);
  fireEvent.changeText(screen.getByPlaceholderText('••••••'), 'secret');
  await act(async () => {
    fireEvent.press(screen.getByText('Iniciar Sesión'));
  });
  return result;
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  mocked(GetAllPlaces).mockResolvedValue([{ id: 1, name: 'HQ' }, { id: 7, name: 'Branch North' }] as any);
  mocked(GetAllAreas).mockResolvedValue([{ id: 2, name: 'IT' }]);
  mocked(users.GetAllUsers).mockResolvedValue([]);
  mocked(attendance.GetMyAttendance).mockResolvedValue([]);
  mocked(attendance.GetActualAttendance).mockResolvedValue(undefined as any);
  mocked(attendance.GetAllAttendance).mockResolvedValue([]);
});

it('sends a visitor without a session from /employee to login', async () => {
  const app = await renderApp('/employee');
  await waitFor(() => expect(app.getPathname()).toBe('/'));
  expect(screen.getByText('Iniciar Sesión')).toBeTruthy();
});

it('sends a visitor without a session from /admin to login', async () => {
  const app = await renderApp('/admin');
  await waitFor(() => expect(app.getPathname()).toBe('/'));
});

it('lands an employee on /employee and replaces login in the history', async () => {
  const app = await login(employee);

  await waitFor(() => expect(app.getPathname()).toBe('/employee'));
  expect(screen.getByText('Marcar entrada')).toBeTruthy();
  expect(StorageService.saveRole).toHaveBeenCalledWith('employee');
  expect(screen.queryByText('Iniciar Sesión')).toBeNull();
  expect(require('expo-router').router.canGoBack()).toBe(false);
});

it('lands an admin on /admin', async () => {
  const app = await login(admin);

  await waitFor(() => expect(app.getPathname()).toBe('/admin'));
  expect(screen.getByText('Hola, Admin')).toBeTruthy();
  expect(screen.queryByText('Marcar entrada')).toBeNull();
});

it('the "Empleados" KPI opens the registered employees and goes back to the panel', async () => {
  mocked(users.GetAllUsers).mockResolvedValue([employee, admin]);
  const app = await login(admin);
  await waitFor(() => expect(app.getPathname()).toBe('/admin'));

  fireEvent.press(screen.getByRole('button', { name: 'Ver empleados' }));

  await waitFor(() => expect(app.getPathname()).toBe('/admin/employees'));
  await waitFor(() => expect(screen.getByText('ana@example.com')).toBeTruthy());
  expect(screen.queryByText('Admin')).toBeNull();

  fireEvent.press(screen.getByRole('button', { name: 'Volver' }));
  await waitFor(() => expect(app.getPathname()).toBe('/admin'));
});

it('keeps an employee out of the admin dashboard', async () => {
  const app = await login(employee);
  await waitFor(() => expect(app.getPathname()).toBe('/employee'));

  await act(async () => {
    const { router } = require('expo-router');
    router.push('/admin');
  });

  await waitFor(() => expect(app.getPathname()).toBe('/employee'));
});

it('check-in passes the chosen place to verification and returns to the dashboard', async () => {
  mocked(attendance.RegisterEntrance).mockResolvedValue({ id: 1 } as any);
  const app = await login(employee);
  await waitFor(() => expect(app.getPathname()).toBe('/employee'));

  fireEvent.press(screen.getByText('Marcar entrada'));
  await waitFor(() => expect(app.getPathname()).toBe('/employee/site'));
  fireEvent.press(screen.getByText('Branch North'));
  fireEvent.press(screen.getByText('Continuar'));

  await waitFor(() => expect(app.getPathname()).toBe('/employee/verify'));
  expect(app.getSearchParams()).toEqual({ action: 'entrada', placeId: '7' });
  expect(screen.getByText('verificar entrada')).toBeTruthy();

  await act(async () => {
    fireEvent.press(screen.getByText('Confirmar rostro'));
  });

  expect(attendance.RegisterEntrance).toHaveBeenCalledWith({
    place_id: 7,
    file: { uri: 'file:///face.jpg' },
  });
  await waitFor(() => expect(app.getPathname()).toBe('/employee'));
  expect(Alert.alert).toHaveBeenCalledWith('Éxito', 'Entrada registrada correctamente');
});

it('check-in without a place alerts and returns to the dashboard', async () => {
  const app = await login(employee);
  await waitFor(() => expect(app.getPathname()).toBe('/employee'));

  await act(async () => {
    const { router } = require('expo-router');
    router.push({ pathname: '/employee/verify', params: { action: 'entrada' } });
  });
  await act(async () => {
    fireEvent.press(screen.getByText('Confirmar rostro'));
  });

  expect(Alert.alert).toHaveBeenCalledWith('Error', 'No se seleccionó una sede');
  expect(attendance.RegisterEntrance).not.toHaveBeenCalled();
  await waitFor(() => expect(app.getPathname()).toBe('/employee'));
});

it('check-out verifies the face and returns to the dashboard', async () => {
  mocked(attendance.GetActualAttendance).mockResolvedValue({ id: 1, exit_time: null } as any);
  mocked(attendance.RegisterExit).mockResolvedValue({ id: 1 } as any);
  const app = await login(employee);
  await waitFor(() => expect(screen.getByText('Marcar salida')).toBeTruthy());

  fireEvent.press(screen.getByText('Marcar salida'));
  await waitFor(() => expect(app.getPathname()).toBe('/employee/verify'));
  expect(app.getSearchParams()).toEqual({ action: 'salida' });

  await act(async () => {
    fireEvent.press(screen.getByText('Confirmar rostro'));
  });

  expect(attendance.RegisterExit).toHaveBeenCalledWith({ file: { uri: 'file:///face.jpg' } });
  await waitFor(() => expect(app.getPathname()).toBe('/employee'));
});

it('cancelling site selection or verification returns to the dashboard', async () => {
  const app = await login(employee);
  await waitFor(() => expect(app.getPathname()).toBe('/employee'));

  fireEvent.press(screen.getByText('Marcar entrada'));
  await waitFor(() => expect(app.getPathname()).toBe('/employee/site'));
  fireEvent.press(screen.getByText('Cancelar'));
  await waitFor(() => expect(app.getPathname()).toBe('/employee'));

  fireEvent.press(screen.getByText('Marcar entrada'));
  await waitFor(() => expect(app.getPathname()).toBe('/employee/site'));
  fireEvent.press(screen.getByText('HQ'));
  fireEvent.press(screen.getByText('Continuar'));
  await waitFor(() => expect(app.getPathname()).toBe('/employee/verify'));
  fireEvent.press(screen.getByText('Cancelar verificación'));
  await waitFor(() => expect(app.getPathname()).toBe('/employee'));
  expect(attendance.RegisterEntrance).not.toHaveBeenCalled();
});

it('history opens from the dashboard and goes back to it', async () => {
  const app = await login(employee);
  await waitFor(() => expect(app.getPathname()).toBe('/employee'));

  fireEvent.press(screen.getByText('Ver historial'));
  await waitFor(() => expect(app.getPathname()).toBe('/employee/history'));
  fireEvent.press(screen.getByLabelText('Volver al inicio'));
  await waitFor(() => expect(app.getPathname()).toBe('/employee'));
});

it.each([
  ['employee', employee, '/employee'],
  ['admin', admin, '/admin'],
])('logout as %s returns to login and clears the session', async (_role, user, home) => {
  const app = await login(user);
  await waitFor(() => expect(app.getPathname()).toBe(home));

  await act(async () => {
    fireEvent.press(screen.getByLabelText('Cerrar sesión'));
  });

  await waitFor(() => expect(app.getPathname()).toBe('/'));
  expect(screen.getByText('Iniciar Sesión')).toBeTruthy();
  expect(StorageService.ClearSession).toHaveBeenCalled();
});

it('register opens from login and returns to it', async () => {
  const app = await renderApp();

  fireEvent.press(screen.getByText('Regístrate aquí'));
  await waitFor(() => expect(app.getPathname()).toBe('/register'));
  fireEvent.press(screen.getByText('Volver al login'));
  await waitFor(() => expect(app.getPathname()).toBe('/'));
});
