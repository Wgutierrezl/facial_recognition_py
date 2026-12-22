import React from 'react';
import { Image } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import UserAvatar, { initials } from '@/components/ui/UserAvatar';
import StorageService from '@/functions/storage';
import api from '@/functions/api_function';

jest.mock('@/functions/storage');

beforeEach(() => {
  jest.clearAllMocks();
  (StorageService.getToken as jest.Mock).mockResolvedValue('jwt');
});

it('takes up to two initials of a name', () => {
  expect(initials('Ana María Gómez')).toBe('AM');
  expect(initials('  luis ')).toBe('L');
});

it('requests the photo with the session token and keeps the initials until it loads', async () => {
  render(<UserAvatar userId="u1" name="Ana Gómez" size={56} />);

  expect(screen.getByText('AG')).toBeTruthy();
  const image = await waitFor(() => screen.UNSAFE_getByType(Image));
  expect(image.props.source).toEqual({
    uri: `${api.defaults.baseURL}/users/u1/photo`,
    headers: { Authorization: 'Bearer jwt' },
  });
});

it('drops the photo and keeps the initials when the request fails', async () => {
  render(<UserAvatar userId="u1" name="Ana Gómez" size={56} />);
  const image = await waitFor(() => screen.UNSAFE_getByType(Image));

  await act(async () => {
    fireEvent(image, 'error', { nativeEvent: { error: '404' } });
  });

  expect(screen.UNSAFE_queryByType(Image)).toBeNull();
  expect(screen.getByText('AG')).toBeTruthy();
});
