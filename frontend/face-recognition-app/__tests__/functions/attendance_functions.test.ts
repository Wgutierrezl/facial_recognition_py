import api from '@/functions/api_function';
import {
  GetActualAttendance,
  GetAllAttendance,
  GetMyAttendance,
  isRetryableFaceError,
  RegisterEntrance,
  RegisterExit,
} from '@/functions/attendance_functions';
import { captureFormParts, httpError } from './mockApi';

jest.mock('@/functions/api_function', () => require('./mockApi').mockApiModule());

const mockedApi = api as unknown as { get: jest.Mock; post: jest.Mock };
const face = { uri: 'file:///face.jpg' };

beforeEach(() => jest.restoreAllMocks());
beforeEach(() => jest.clearAllMocks());

describe('GetAllAttendance', () => {
  it('maps the filter to query params and omits empty ones', async () => {
    mockedApi.get.mockResolvedValue({ data: [] });

    await GetAllAttendance({
      user_id: 'u1',
      place_id: 0,
      start_date: new Date('2026-12-01T12:00:00Z'),
      end_date: new Date('2026-12-21T12:00:00Z'),
    });

    expect(mockedApi.get).toHaveBeenCalledWith('/attendance', {
      params: { user_id: 'u1', place_id: 0, from: '2026-12-01', to: '2026-12-21' },
    });
  });

  it('throws the backend message', async () => {
    mockedApi.get.mockRejectedValue(httpError(403, "You don't have permission to perform this action"));
    await expect(GetAllAttendance()).rejects.toThrow("You don't have permission to perform this action");
  });
});

describe('GetMyAttendance', () => {
  it('returns the history', async () => {
    mockedApi.get.mockResolvedValue({ data: [{ id: 1 }] });
    await expect(GetMyAttendance()).resolves.toEqual([{ id: 1 }]);
    expect(mockedApi.get).toHaveBeenCalledWith('/attendance/me');
  });
});

describe('GetActualAttendance', () => {
  it('returns nothing when there is no check-in today (404)', async () => {
    mockedApi.get.mockRejectedValue(httpError(404, 'You have not checked in today'));
    await expect(GetActualAttendance()).resolves.toBeUndefined();
  });

  it('rethrows any other failure', async () => {
    const error = httpError(500);
    mockedApi.get.mockRejectedValue(error);
    await expect(GetActualAttendance()).rejects.toBe(error);
  });
});

describe('RegisterEntrance', () => {
  it('posts the place and the face as multipart', async () => {
    mockedApi.post.mockResolvedValue({ data: { id: 7 } });
    const parts = captureFormParts();

    await expect(RegisterEntrance({ place_id: 3, file: face })).resolves.toEqual({ id: 7 });

    const [url, , config] = mockedApi.post.mock.calls[0];
    expect(url).toBe('/attendance/check-in');
    expect(parts()).toEqual({
      place_id: '3',
      image: { uri: face.uri, type: 'image/jpeg', name: 'face.jpg' },
    });
    expect(config.headers['Content-Type']).toBe('multipart/form-data');
  });

  it('throws the backend message', async () => {
    mockedApi.post.mockRejectedValue(httpError(409, 'You already checked in today at 08:00'));
    await expect(RegisterEntrance({ place_id: 3, file: face })).rejects.toThrow(
      'You already checked in today at 08:00'
    );
  });
});

describe('RegisterExit', () => {
  it('posts the face to check-out', async () => {
    mockedApi.post.mockResolvedValue({ data: { id: 7 } });
    await RegisterExit({ file: face });
    expect(mockedApi.post.mock.calls[0][0]).toBe('/attendance/check-out');
  });

  it('explains when the server does not answer', async () => {
    mockedApi.post.mockRejectedValue({ request: {}, message: 'Network Error' });
    await expect(RegisterExit({ file: face })).rejects.toThrow(
      'No se pudo conectar con el servidor. Verifica tu conexión.'
    );
  });
});

describe('attendance errors keep the HTTP status and detail', () => {
  it('a rejected check-in carries status and detail', async () => {
    mockedApi.post.mockRejectedValue(httpError(400, 'Face not recognized'));
    await expect(RegisterEntrance({ place_id: 3, file: face })).rejects.toMatchObject({
      message: 'Face not recognized',
      status: 400,
      detail: 'Face not recognized',
    });
  });

  it('a check-out without an answer is marked as a network error', async () => {
    mockedApi.post.mockRejectedValue({ request: {}, message: 'Network Error' });
    await expect(RegisterExit({ file: face })).rejects.toMatchObject({ network: true });
  });
});

describe('isRetryableFaceError', () => {
  // Builds the error RegisterEntrance / RegisterExit throw for an HTTP failure.
  async function errorFor(rejection: unknown): Promise<unknown> {
    mockedApi.post.mockRejectedValue(rejection);
    return RegisterExit({ file: face }).catch((error) => error);
  }

  it.each([
    ['422 no face detected', httpError(422, 'No face detected in the image')],
    ['400 face not recognized', httpError(400, 'Face not recognized')],
    ['400 face of another user', httpError(400, 'The face does not match the signed-in user')],
    ['a network error', { request: {}, message: 'Network Error' }],
  ])('retries %s', async (_case, rejection) => {
    expect(isRetryableFaceError(await errorFor(rejection))).toBe(true);
  });

  it.each([
    ['400 already checked in', httpError(400, 'You already checked in today at 08:00:00')],
    ['400 no open check-in', httpError(400, 'There is no open check-in for today')],
    ['401 session expired', httpError(401, 'Could not validate credentials')],
    ['503 service unavailable', httpError(503, 'Face recognition is unavailable')],
  ])('stops on %s', async (_case, rejection) => {
    expect(isRetryableFaceError(await errorFor(rejection))).toBe(false);
  });

  it('stops on an error that is not an attendance error', () => {
    expect(isRetryableFaceError(new Error('boom'))).toBe(false);
    expect(isRetryableFaceError(undefined)).toBe(false);
  });
});
