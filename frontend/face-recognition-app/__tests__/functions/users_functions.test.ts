import api from '@/functions/api_function';
import {
  GetAllUsers,
  GetProfile,
  GetUserByFaceId,
  LoginManually,
  RegisterUser,
} from '@/functions/users_functions';
import { captureFormParts, httpError } from './mockApi';

jest.mock('@/functions/api_function', () => require('./mockApi').mockApiModule());

const mockedApi = api as unknown as { get: jest.Mock; post: jest.Mock };
const session = { user_id: 'u1', name: 'Ana', role: 'employee', token: 't' };
const newUser = {
  name: 'Ana',
  email: 'ana@example.com',
  password: 'secret123',
  area_id: 1,
  place_id: 2,
  file: { uri: 'file:///face.jpg' },
};

beforeEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('RegisterUser', () => {
  it('posts the form with the face photo', async () => {
    mockedApi.post.mockResolvedValue({ data: { user_id: 'u1' } });
    const parts = captureFormParts();

    await expect(RegisterUser(newUser)).resolves.toEqual({ user_id: 'u1' });

    expect(mockedApi.post.mock.calls[0][0]).toBe('/auth/register');
    expect(parts()).toMatchObject({
      name: 'Ana',
      email: 'ana@example.com',
      password: 'secret123',
      area_id: '1',
      place_id: '2',
      file: { uri: 'file:///face.jpg', type: 'image/jpeg' },
    });
  });

  it('requires a face photo', async () => {
    await expect(RegisterUser({ ...newUser, file: undefined as any })).rejects.toThrow(
      'Se requiere una imagen facial para el registro'
    );
    expect(mockedApi.post).not.toHaveBeenCalled();
  });

  it('throws the backend message', async () => {
    mockedApi.post.mockRejectedValue(httpError(409, 'A user with this email already exists'));
    await expect(RegisterUser(newUser)).rejects.toThrow('A user with this email already exists');
  });
});

describe('GetUserByFaceId', () => {
  it('returns the session', async () => {
    mockedApi.post.mockResolvedValue({ data: session });
    await expect(GetUserByFaceId({ image: { uri: 'u' } })).resolves.toEqual(session);
    expect(mockedApi.post.mock.calls[0][0]).toBe('/auth/login/face');
  });

  it('returns nothing when the face is not recognized', async () => {
    mockedApi.post.mockRejectedValue(httpError(401, 'Face not recognized'));
    await expect(GetUserByFaceId({ image: { uri: 'u' } })).resolves.toBeUndefined();
  });
});

describe('LoginManually', () => {
  it('returns nothing on invalid credentials', async () => {
    mockedApi.post.mockRejectedValue(httpError(401, 'Invalid email or password'));
    await expect(LoginManually({ email: 'a', password: 'b' })).resolves.toBeUndefined();
  });

  it('rethrows other failures', async () => {
    const error = httpError(500);
    mockedApi.post.mockRejectedValue(error);
    await expect(LoginManually({ email: 'a', password: 'b' })).rejects.toBe(error);
  });
});

describe('GetAllUsers and GetProfile', () => {
  it('return nothing without a session', async () => {
    mockedApi.get.mockRejectedValue(httpError(401));
    await expect(GetAllUsers()).resolves.toBeUndefined();
    await expect(GetProfile()).resolves.toBeUndefined();
  });

  it('GetProfile returns nothing when the user was deleted', async () => {
    mockedApi.get.mockRejectedValue(httpError(404));
    await expect(GetProfile()).resolves.toBeUndefined();
  });
});
