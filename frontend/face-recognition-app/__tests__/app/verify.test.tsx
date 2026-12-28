import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import VerifyRoute from '@/app/employee/verify';

const mockTakePicture = jest.fn();
const mockDismissTo = jest.fn();
const mockParams: { action?: string; placeId?: string } = {};
const mockAttendance = {
  checkIn: jest.fn(),
  checkOut: jest.fn(),
  refreshMyAttendances: jest.fn(),
};

// A camera that is ready at once and returns a fixed photo.
jest.mock('expo-camera', () => {
  const React = require('react');
  const { View } = require('react-native');
  const CameraView = React.forwardRef(({ onCameraReady }: any, ref: any) => {
    React.useImperativeHandle(ref, () => ({ takePictureAsync: mockTakePicture }));
    React.useEffect(() => onCameraReady?.(), [onCameraReady]);
    return <View />;
  });
  return { CameraView, useCameraPermissions: () => [{ granted: true }, jest.fn()] };
});

jest.mock('expo-router', () => ({
  useRouter: () => ({ dismissTo: mockDismissTo }),
  useLocalSearchParams: () => mockParams,
}));

jest.mock('@/components/context/AttendanceContext', () => ({
  useAttendanceContext: () => mockAttendance,
}));

// The real scanner, with a short pause between attempts so retries run fast.
jest.mock('@/components/FaceScanner', () => {
  const Real = jest.requireActual('@/components/FaceScanner').default;
  return { __esModule: true, default: (props: any) => <Real {...props} intervalMs={1} /> };
});

const httpFailure = (status: number, detail: string) => Object.assign(new Error(detail), { status, detail });
const photo = { uri: 'file:///face.jpg', name: 'face.jpg', type: 'image/jpeg' };

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  mockTakePicture.mockResolvedValue({ uri: 'file:///face.jpg' });
  mockAttendance.refreshMyAttendances.mockResolvedValue(undefined);
  delete mockParams.action;
  delete mockParams.placeId;
});

it('check-in scans without a capture button and confirms once when recognized', async () => {
  Object.assign(mockParams, { action: 'entrada', placeId: '7' });
  mockAttendance.checkIn.mockResolvedValue({ id: 1 });

  render(<VerifyRoute />);

  expect(screen.getByText('Marcar entrada')).toBeTruthy();
  expect(screen.getByText('Mira a la cámara para confirmar tu identidad')).toBeTruthy();
  expect(screen.queryByText('Capturar rostro')).toBeNull();
  await waitFor(() => expect(mockDismissTo).toHaveBeenCalledWith('/employee'));
  expect(mockAttendance.checkIn).toHaveBeenCalledWith({ place_id: 7, file: photo });
  expect(Alert.alert).toHaveBeenCalledTimes(1);
  expect(Alert.alert).toHaveBeenCalledWith('Éxito', 'Entrada registrada correctamente');
  expect(mockAttendance.refreshMyAttendances).toHaveBeenCalledTimes(1);
  expect(mockDismissTo).toHaveBeenCalledTimes(1);
});

it('check-out retries face misses silently until the face is recognized', async () => {
  mockParams.action = 'salida';
  mockAttendance.checkOut
    .mockRejectedValueOnce(httpFailure(422, 'No face detected in the image'))
    .mockRejectedValueOnce(httpFailure(400, 'Face not recognized'))
    .mockRejectedValueOnce(httpFailure(400, 'The face does not match the signed-in user'))
    .mockRejectedValueOnce(Object.assign(new Error('Sin conexión'), { network: true }))
    .mockResolvedValueOnce({ id: 1 });

  render(<VerifyRoute />);

  expect(screen.getByText('Marcar salida')).toBeTruthy();
  await waitFor(() => expect(mockDismissTo).toHaveBeenCalledWith('/employee'));
  expect(mockAttendance.checkOut).toHaveBeenCalledTimes(5);
  expect(mockAttendance.checkOut).toHaveBeenCalledWith({ file: photo });
  expect(Alert.alert).toHaveBeenCalledTimes(1);
  expect(Alert.alert).toHaveBeenCalledWith('Éxito', 'Salida registrada correctamente');
  expect(mockAttendance.refreshMyAttendances).toHaveBeenCalledTimes(1);
});

it('an error that is not a face miss stops the scan, alerts once and returns', async () => {
  Object.assign(mockParams, { action: 'entrada', placeId: '7' });
  mockAttendance.checkIn.mockRejectedValue(httpFailure(400, 'You already checked in today at 08:00:00'));

  render(<VerifyRoute />);

  await waitFor(() => expect(mockDismissTo).toHaveBeenCalledWith('/employee'));
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(mockAttendance.checkIn).toHaveBeenCalledTimes(1);
  expect(Alert.alert).toHaveBeenCalledTimes(1);
  expect(Alert.alert).toHaveBeenCalledWith('Error', 'You already checked in today at 08:00:00');
  expect(mockAttendance.refreshMyAttendances).not.toHaveBeenCalled();
});

it('after the last attempt it offers a retry, and cancel returns to the dashboard', async () => {
  mockParams.action = 'salida';
  mockAttendance.checkOut.mockRejectedValue(httpFailure(400, 'Face not recognized'));

  render(<VerifyRoute />);

  await waitFor(() => expect(screen.getByText('No te reconocimos')).toBeTruthy(), { timeout: 3000 });
  expect(mockAttendance.checkOut).toHaveBeenCalledTimes(10);
  expect(screen.getByRole('button', { name: 'Intentar de nuevo' })).toBeTruthy();
  expect(Alert.alert).not.toHaveBeenCalled();

  fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
  expect(mockDismissTo).toHaveBeenCalledWith('/employee');
});

it('check-in without a place alerts and returns without scanning', async () => {
  mockParams.action = 'entrada';

  render(<VerifyRoute />);

  await waitFor(() => expect(mockDismissTo).toHaveBeenCalledWith('/employee'));
  expect(Alert.alert).toHaveBeenCalledWith('Error', 'No se seleccionó una sede');
  expect(mockTakePicture).not.toHaveBeenCalled();
  expect(mockAttendance.checkIn).not.toHaveBeenCalled();
});
