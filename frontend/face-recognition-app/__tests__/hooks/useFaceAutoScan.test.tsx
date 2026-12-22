import { act, renderHook, waitFor } from '@testing-library/react-native';
import { useFaceAutoScan } from '@/hooks/useFaceAutoScan';
import { LogUser } from '@/functions/models/user';

const photo: LogUser = { image: { uri: 'file:///face.jpg', name: 'face.jpg', type: 'image/jpeg' } };

// Each answer is what the server says for one attempt: true = recognized.
function scanner(answers: boolean[]) {
  const onScan = jest.fn(async () => answers.shift() ?? false);
  const takePhoto = jest.fn(async () => photo);
  return { onScan, takePhoto };
}

it('keeps scanning until a photo is recognized, then stops', async () => {
  const { onScan, takePhoto } = scanner([false, false, true]);
  const { result } = renderHook(() =>
    useFaceAutoScan({ takePhoto, onScan, intervalMs: 1, maxAttempts: 10 }),
  );

  act(() => result.current.start());

  await waitFor(() => expect(result.current.status).toBe('recognized'));
  expect(onScan).toHaveBeenCalledTimes(3);
  expect(onScan).toHaveBeenCalledWith(photo);
  expect(takePhoto).toHaveBeenCalledTimes(3);
});

it('gives up after the last attempt without asking the server again', async () => {
  const { onScan, takePhoto } = scanner([]);
  const { result } = renderHook(() =>
    useFaceAutoScan({ takePhoto, onScan, intervalMs: 1, maxAttempts: 4 }),
  );

  act(() => result.current.start());

  await waitFor(() => expect(result.current.status).toBe('failed'));
  expect(onScan).toHaveBeenCalledTimes(4);
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(onScan).toHaveBeenCalledTimes(4);
});

it('counts a camera error as a failed attempt and keeps going', async () => {
  const { onScan } = scanner([true]);
  const takePhoto = jest
    .fn()
    .mockRejectedValueOnce(new Error('camera busy'))
    .mockResolvedValue(photo);
  const { result } = renderHook(() =>
    useFaceAutoScan({ takePhoto, onScan, intervalMs: 1, maxAttempts: 5 }),
  );

  act(() => result.current.start());

  await waitFor(() => expect(result.current.status).toBe('recognized'));
  expect(takePhoto).toHaveBeenCalledTimes(2);
  expect(onScan).toHaveBeenCalledTimes(1);
});

it('retry starts a new round after giving up', async () => {
  const { onScan, takePhoto } = scanner([false, false, true]);
  const { result } = renderHook(() =>
    useFaceAutoScan({ takePhoto, onScan, intervalMs: 1, maxAttempts: 2 }),
  );

  act(() => result.current.start());
  await waitFor(() => expect(result.current.status).toBe('failed'));

  act(() => result.current.start());

  await waitFor(() => expect(result.current.status).toBe('recognized'));
  expect(onScan).toHaveBeenCalledTimes(3);
});

it('stops taking photos once unmounted', async () => {
  const { onScan, takePhoto } = scanner([]);
  const { result, unmount } = renderHook(() =>
    useFaceAutoScan({ takePhoto, onScan, intervalMs: 5, maxAttempts: 100 }),
  );

  act(() => result.current.start());
  await waitFor(() => expect(takePhoto).toHaveBeenCalled());
  unmount();
  const calls = takePhoto.mock.calls.length;

  await new Promise((resolve) => setTimeout(resolve, 40));

  expect(takePhoto.mock.calls.length).toBeLessThanOrEqual(calls + 1);
});
