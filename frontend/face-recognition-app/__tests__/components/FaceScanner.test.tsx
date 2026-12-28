import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import FaceScanner from '@/components/FaceScanner';
import { useCameraPermissions } from 'expo-camera';

const mockTakePicture = jest.fn();

// A camera that is ready at once and returns a fixed photo.
jest.mock('expo-camera', () => {
  const React = require('react');
  const { View } = require('react-native');
  const CameraView = React.forwardRef(({ onCameraReady }: any, ref: any) => {
    React.useImperativeHandle(ref, () => ({ takePictureAsync: mockTakePicture }));
    React.useEffect(() => onCameraReady?.(), [onCameraReady]);
    return <View />;
  });
  return { CameraView, useCameraPermissions: jest.fn() };
});

const permissionHook = useCameraPermissions as jest.Mock;

beforeEach(() => {
  mockTakePicture.mockReset().mockResolvedValue({ uri: 'file:///face.jpg' });
  permissionHook.mockReturnValue([{ granted: true }, jest.fn()]);
});

it('scans as soon as the camera is ready, with silent photos, until recognized', async () => {
  const onScan = jest.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  render(<FaceScanner onScan={onScan} onCancel={jest.fn()} intervalMs={1} maxAttempts={5} />);

  await waitFor(() => expect(screen.getByText('¡Rostro reconocido!')).toBeTruthy());
  expect(onScan).toHaveBeenCalledTimes(2);
  expect(onScan).toHaveBeenCalledWith({
    image: { uri: 'file:///face.jpg', name: 'face.jpg', type: 'image/jpeg' },
  });
  expect(mockTakePicture).toHaveBeenCalledWith(expect.objectContaining({ shutterSound: false }));
  expect(screen.queryByText('Capturar rostro')).toBeNull();
});

it('offers a retry after the last failed attempt', async () => {
  const onScan = jest.fn().mockResolvedValue(false);
  render(<FaceScanner onScan={onScan} onCancel={jest.fn()} intervalMs={1} maxAttempts={2} />);

  await waitFor(() => expect(screen.getByText('No te reconocimos')).toBeTruthy());
  expect(onScan).toHaveBeenCalledTimes(2);

  onScan.mockResolvedValue(true);
  fireEvent.press(screen.getByRole('button', { name: 'Intentar de nuevo' }));

  await waitFor(() => expect(screen.getByText('¡Rostro reconocido!')).toBeTruthy());
  expect(onScan).toHaveBeenCalledTimes(3);
});

it('cancel closes the scanner', async () => {
  const onCancel = jest.fn();
  render(<FaceScanner onScan={jest.fn().mockResolvedValue(false)} onCancel={onCancel} intervalMs={50} maxAttempts={50} />);

  fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));

  expect(onCancel).toHaveBeenCalled();
});

it('asks for the camera when the permission is missing', () => {
  const requestPermission = jest.fn();
  permissionHook.mockReturnValue([{ granted: false }, requestPermission]);
  render(<FaceScanner onScan={jest.fn()} onCancel={jest.fn()} />);

  fireEvent.press(screen.getByRole('button', { name: 'Permitir cámara' }));

  expect(requestPermission).toHaveBeenCalled();
});
