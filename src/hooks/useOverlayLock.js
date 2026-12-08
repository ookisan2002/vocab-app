import { useEffect } from 'react';
import { lockOverlay, unlockOverlay } from '../utils/overlayScrollLock';

export function useOverlayLock(isOpen) {
  const locked = Boolean(isOpen);

  useEffect(() => {
    if (!locked) return undefined;
    lockOverlay();
    return () => {
      unlockOverlay();
    };
  }, [locked]);
}

export default useOverlayLock;
