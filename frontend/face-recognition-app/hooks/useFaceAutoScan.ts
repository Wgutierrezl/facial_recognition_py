import { useCallback, useEffect, useRef, useState } from 'react';
import { LogUser } from '@/functions/models/user';

export type ScanStatus = 'idle' | 'scanning' | 'recognized' | 'failed' | 'stopped';

// Thrown by onScan when another photo cannot help (for example, already checked in):
// the scan ends at once and keeps the message.
export class StopScan extends Error {}

interface FaceAutoScanOptions {
  // Takes one photo from the camera.
  takePhoto: () => Promise<LogUser>;
  // Sends the photo to the server; resolves true when the face was recognized,
  // false to try another photo, or throws StopScan to end the scan.
  onScan: (photo: LogUser) => Promise<boolean>;
  // Pause between attempts.
  intervalMs?: number;
  // Attempts per round before giving up (10 x 1.5 s is about 15 s).
  maxAttempts?: number;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Scans without a capture button: takes a photo, asks the server, and repeats
// until the face is recognized or the round runs out of attempts.
export function useFaceAutoScan({
  takePhoto,
  onScan,
  intervalMs = 1500,
  maxAttempts = 10,
}: FaceAutoScanOptions) {
  const [status, setStatus] = useState<ScanStatus>('idle');
  const [attempt, setAttempt] = useState(0);
  const [stopMessage, setStopMessage] = useState<string>();
  // Each round gets an id; a newer round or an unmount makes older loops stop.
  const round = useRef(0);

  useEffect(() => () => {
    round.current += 1;
  }, []);

  const start = useCallback(() => {
    const id = ++round.current;
    const active = () => round.current === id;

    setStatus('scanning');
    setAttempt(0);
    setStopMessage(undefined);

    (async () => {
      for (let n = 1; n <= maxAttempts; n++) {
        if (!active()) return;
        setAttempt(n);
        let recognized = false;
        try {
          const photo = await takePhoto();
          if (!active()) return;
          recognized = await onScan(photo);
        } catch (error) {
          if (error instanceof StopScan) {
            if (active()) {
              setStopMessage(error.message);
              setStatus('stopped');
            }
            return;
          }
          // A camera or network hiccup counts as a failed attempt.
        }
        if (!active()) return;
        if (recognized) {
          setStatus('recognized');
          return;
        }
        if (n < maxAttempts) await wait(intervalMs);
      }
      if (active()) setStatus('failed');
    })();
  }, [takePhoto, onScan, intervalMs, maxAttempts]);

  return { status, attempt, maxAttempts, stopMessage, start };
}
