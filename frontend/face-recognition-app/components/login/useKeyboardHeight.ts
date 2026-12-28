import { useEffect, useState } from 'react';
import { Keyboard, KeyboardEvent } from 'react-native';

// Height of the on-screen keyboard while it is open, 0 otherwise.
// Android with edge-to-edge does not resize the window, so screens pad their scroll content with it.
export function useKeyboardHeight(onShow?: () => void): number {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (event: KeyboardEvent) => {
      setHeight(event.endCoordinates.height);
      onShow?.();
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, [onShow]);

  return height;
}
