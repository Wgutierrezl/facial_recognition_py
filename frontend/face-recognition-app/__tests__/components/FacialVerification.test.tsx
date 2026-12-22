import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import FacialVerification from '@/components/FacialVerification';
import { useCameraPermissions } from 'expo-camera';

// A camera that is ready at once and returns a fixed photo.
jest.mock('expo-camera', () => {
  const React = require('react');
  const { View } = require('react-native');
  const CameraView = React.forwardRef(({ onCameraReady }: any, ref: any) => {
    React.useImperativeHandle(ref, () => ({
      takePictureAsync: jest.fn().mockResolvedValue({ uri: 'file:///face.jpg' }),
    }));
    React.useEffect(() => onCameraReady?.(), [onCameraReady]);
    return <View />;
  });
  return { CameraView, useCameraPermissions: jest.fn() };
});

const permissionHook = useCameraPermissions as jest.Mock;

beforeEach(() => {
  jest.useFakeTimers();
  permissionHook.mockReturnValue([{ granted: true }, jest.fn()]);
});

afterEach(() => jest.useRealTimers());

it('asks for the camera when the permission is missing', () => {
  const requestPermission = jest.fn();
  permissionHook.mockReturnValue([{ granted: false }, requestPermission]);
  render(<FacialVerification actionType="entrada" onSuccess={jest.fn()} onCancel={jest.fn()} />);

  fireEvent.press(screen.getByText('Permitir cámara'));

  expect(requestPermission).toHaveBeenCalled();
});

it('hands the photo over without claiming the attendance was registered', async () => {
  const onSuccess = jest.fn();
  render(<FacialVerification actionType="entrada" onSuccess={onSuccess} onCancel={jest.fn()} />);

  await act(() => jest.advanceTimersByTimeAsync(1500));
  fireEvent.press(screen.getByText('Capturar rostro'));
  await act(() => jest.advanceTimersByTimeAsync(300));

  expect(screen.getByText('¡Rostro capturado!')).toBeTruthy();
  expect(screen.queryByText(/registrada correctamente/)).toBeNull();

  await act(() => jest.advanceTimersByTimeAsync(500));
  expect(onSuccess).toHaveBeenCalledWith({
    image: { uri: 'file:///face.jpg', name: 'face.jpg', type: 'image/jpeg' },
  });
});
