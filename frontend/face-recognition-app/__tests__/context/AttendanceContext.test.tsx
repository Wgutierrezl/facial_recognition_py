import React from 'react';
import { Alert } from 'react-native';
import { act, renderHook } from '@testing-library/react-native';
import { AttendanceProvider, useAttendanceContext } from '@/components/context/AttendanceContext';
import * as attendance from '@/functions/attendance_functions';

jest.mock('@/functions/attendance_functions');

const mocked = <T extends (...args: any[]) => any>(fn: T) => fn as unknown as jest.MockedFunction<T>;
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <AttendanceProvider>{children}</AttendanceProvider>
);
const face = { uri: 'file:///face.jpg' };

async function renderWithToday(today: object | undefined) {
  mocked(attendance.GetMyAttendance).mockResolvedValue(today ? [today as any] : []);
  mocked(attendance.GetActualAttendance).mockResolvedValue(today as any);
  const hook = renderHook(() => useAttendanceContext(), { wrapper });
  await act(() => hook.result.current.refreshMyAttendances());
  return hook;
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

it.each([
  ['no check-in today', undefined, { canMarkEntry: true, canMarkExit: false, finishedToday: false }],
  ['an open check-in', { exit_time: null }, { canMarkEntry: false, canMarkExit: true, finishedToday: false }],
  ['a closed check-in', { exit_time: '17:00:00' }, { canMarkEntry: false, canMarkExit: false, finishedToday: true }],
])('with %s it derives the available actions', async (_case, today, expected) => {
  const { result } = await renderWithToday(today);
  expect(result.current).toMatchObject(expected);
  expect(result.current.attendances).toHaveLength(today ? 1 : 0);
});

it('markEntry confirms and reloads after the server accepts', async () => {
  const { result } = await renderWithToday(undefined);
  mocked(attendance.RegisterEntrance).mockResolvedValue({ id: 1 } as any);

  await act(() => result.current.markEntry({ place_id: 3, file: face }));

  expect(attendance.RegisterEntrance).toHaveBeenCalledWith({ place_id: 3, file: face });
  expect(Alert.alert).toHaveBeenCalledWith('Éxito', 'Entrada registrada correctamente');
  expect(attendance.GetActualAttendance).toHaveBeenCalledTimes(2);
});

it('markExit alerts the backend message and rethrows', async () => {
  const { result } = await renderWithToday({ exit_time: null });
  mocked(attendance.RegisterExit).mockRejectedValue(new Error('There is no open check-in for today'));

  await act(async () => {
    await expect(result.current.markExit({ file: face })).rejects.toThrow('There is no open check-in for today');
  });

  expect(Alert.alert).toHaveBeenCalledWith('Error', 'There is no open check-in for today');
});

it.each([
  ['checkIn', 'RegisterEntrance', { place_id: 3, file: face }],
  ['checkOut', 'RegisterExit', { file: face }],
] as const)('%s calls the server and throws its error without alerting', async (method, fn, data) => {
  const { result } = await renderWithToday(undefined);
  const error = Object.assign(new Error('Face not recognized'), { status: 400 });
  mocked(attendance[fn]).mockRejectedValueOnce(error).mockResolvedValueOnce({ id: 9 } as any);

  await act(async () => {
    await expect((result.current[method] as any)(data)).rejects.toBe(error);
  });
  await act(async () => {
    await expect((result.current[method] as any)(data)).resolves.toEqual({ id: 9 });
  });

  expect(attendance[fn]).toHaveBeenCalledWith(data);
  expect(Alert.alert).not.toHaveBeenCalled();
});

it('downloadReport alerts when the report fails', async () => {
  const { result } = await renderWithToday(undefined);
  mocked(attendance.DownloadExcelReport).mockRejectedValue(new Error('boom'));

  await act(() => result.current.downloadReport({}));

  expect(Alert.alert).toHaveBeenCalledWith(
    'Error',
    'No se pudo generar el reporte. Por favor intenta de nuevo.',
    [{ text: 'OK' }]
  );
});
