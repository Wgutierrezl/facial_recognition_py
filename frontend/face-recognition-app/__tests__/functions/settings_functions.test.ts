import api from '@/functions/api_function';
import { GetSettings, UpdateSettings } from '@/functions/settings_functions';
import { httpError } from './mockApi';

jest.mock('@/functions/api_function', () => {
  const module = require('./mockApi').mockApiModule();
  module.default.put = jest.fn();
  return module;
});

const mockedApi = api as unknown as { get: jest.Mock; put: jest.Mock };

beforeEach(() => jest.clearAllMocks());

it('reads the organization settings', async () => {
  mockedApi.get.mockResolvedValue({ data: { time_format: '12h' } });
  await expect(GetSettings()).resolves.toEqual({ time_format: '12h' });
  expect(mockedApi.get).toHaveBeenCalledWith('/settings');
});

it('saves the time format and returns the stored settings', async () => {
  mockedApi.put.mockResolvedValue({ data: { time_format: '24h' } });
  await expect(UpdateSettings({ time_format: '24h' })).resolves.toEqual({ time_format: '24h' });
  expect(mockedApi.put).toHaveBeenCalledWith('/settings', { time_format: '24h' });
});

it('throws the server message when saving fails', async () => {
  mockedApi.put.mockRejectedValue(httpError(403, 'Admin role required'));
  await expect(UpdateSettings({ time_format: '12h' })).rejects.toThrow('Admin role required');
});
