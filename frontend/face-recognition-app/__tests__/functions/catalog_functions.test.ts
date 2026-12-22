import api from '@/functions/api_function';
import { CreateArea, GetAllAreas } from '@/functions/area_functions';
import { CreatePlace, GetAllPlaces } from '@/functions/place_functions';
import { httpError } from './mockApi';

jest.mock('@/functions/api_function', () => require('./mockApi').mockApiModule());

const mockedApi = api as unknown as { get: jest.Mock; post: jest.Mock };

beforeEach(() => jest.clearAllMocks());

it.each([
  ['/areas', () => CreateArea({ name: 'IT' })],
  ['/places', () => CreatePlace({ name: 'HQ', latitude: '', longitude: '', radius_meters: 80 })],
])('creating on %s throws the duplicate-name message', async (_url, create) => {
  mockedApi.post.mockRejectedValue(httpError(409, "An item named 'IT' already exists"));
  await expect(create()).rejects.toThrow("An item named 'IT' already exists");
});

it.each([
  ['/areas', GetAllAreas],
  ['/places', GetAllPlaces],
])('listing %s returns nothing without a session', async (url, list) => {
  mockedApi.get.mockRejectedValue(httpError(401));
  await expect(list()).resolves.toBeUndefined();
  expect(mockedApi.get).toHaveBeenCalledWith(url);
});
