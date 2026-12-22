import React from 'react';
import { Alert } from 'react-native';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AuthProvider, useAuthContext } from '@/components/context/AuthContext';
import StorageService from '@/functions/storage';
import * as users from '@/functions/users_functions';
import { GetAllAreas } from '@/functions/area_functions';
import { GetAllPlaces } from '@/functions/place_functions';

jest.mock('@/functions/storage');
jest.mock('@/functions/users_functions');
jest.mock('@/functions/area_functions');
jest.mock('@/functions/place_functions');

const mocked = <T extends (...args: any[]) => any>(fn: T) => fn as unknown as jest.MockedFunction<T>;

const session = { user_id: 'u1', name: 'Ana', role: 'employee', token: 'jwt' };
const profile = { user_id: 'u1', name: 'Ana' } as any;
const face = { image: { uri: 'file:///face.jpg' } };

const wrapper = ({ children }: { children: React.ReactNode }) => <AuthProvider>{children}</AuthProvider>;

async function renderAuth() {
  const hook = renderHook(() => useAuthContext(), { wrapper });
  await waitFor(() => expect(hook.result.current.loading).toBe(false));
  return hook;
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  mocked(GetAllPlaces).mockResolvedValue([{ id: 1, name: 'HQ' } as any]);
  mocked(GetAllAreas).mockResolvedValue([{ id: 2, name: 'IT' }]);
  mocked(users.GetProfile).mockResolvedValue(profile);
});

it('loads places and areas on start', async () => {
  const { result } = await renderAuth();
  expect(result.current.places).toEqual([{ id: 1, name: 'HQ' }]);
  expect(result.current.areas).toEqual([{ id: 2, name: 'IT' }]);
});

it('refreshCatalog reloads places and areas', async () => {
  const { result } = await renderAuth();
  mocked(GetAllAreas).mockResolvedValue([{ id: 2, name: 'IT' }, { id: 3, name: 'HR' }]);

  await act(() => result.current.refreshCatalog());

  expect(result.current.areas).toHaveLength(2);
});

it.each([
  ['password', (ctx: any) => ctx.loginUser({ email: 'ana@example.com', password: 'x' }), users.LoginManually],
  ['face', (ctx: any) => ctx.loginWithFacial(face), users.GetUserByFaceId],
])('%s login stores token, role and user id, then loads the profile', async (_kind, login, api) => {
  mocked(api).mockResolvedValue(session);
  const { result } = await renderAuth();

  let user;
  await act(async () => {
    user = await login(result.current);
  });

  expect(user).toBe(profile);
  expect(result.current.currentUser).toBe(profile);
  expect(StorageService.saveToken).toHaveBeenCalledWith('jwt');
  expect(StorageService.saveRole).toHaveBeenCalledWith('employee');
  expect(StorageService.saveUserId).toHaveBeenCalledWith('u1');
});

it('face login returns null and stores nothing when the face is not recognized', async () => {
  mocked(users.GetUserByFaceId).mockResolvedValue(undefined);
  const { result } = await renderAuth();

  let user;
  await act(async () => {
    user = await result.current.loginWithFacial(face);
  });

  expect(user).toBeNull();
  expect(StorageService.saveToken).not.toHaveBeenCalled();
});

it('registerUser alerts the backend message and returns null on failure', async () => {
  mocked(users.RegisterUser).mockRejectedValue(new Error('A user with this email already exists'));
  const { result } = await renderAuth();

  let user;
  await act(async () => {
    user = await result.current.registerUser({} as any);
  });

  expect(user).toBeNull();
  expect(Alert.alert).toHaveBeenCalledWith(
    'Error',
    'Ha ocurrido un error inesperado: A user with this email already exists'
  );
});

it('logout clears the user and the stored session', async () => {
  mocked(users.LoginManually).mockResolvedValue(session);
  const { result } = await renderAuth();
  await act(async () => {
    await result.current.loginUser({ email: 'a', password: 'b' });
  });

  await act(async () => {
    await result.current.logout();
  });

  expect(result.current.currentUser).toBeNull();
  expect(StorageService.ClearSession).toHaveBeenCalled();
});

it('keeps getUsers stable after loading users, so effects that use it run once', async () => {
  mocked(users.GetAllUsers).mockResolvedValue([profile]);
  const { result } = await renderAuth();
  const getUsers = result.current.getUsers;

  await act(() => result.current.getUsers());

  expect(result.current.users).toEqual([profile]);
  expect(result.current.getUsers).toBe(getUsers);
});
