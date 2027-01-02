import { useSyncExternalStore } from 'react';
import {
  portableStatePersistence,
  subscribePortableStatePersistence,
  type PortableStatePersistence,
} from '@almamesh/store';

/** Where this device keeps the data right now. Re-renders when that changes. */
export function usePortablePersistence(): PortableStatePersistence {
  return useSyncExternalStore(
    subscribePortableStatePersistence,
    portableStatePersistence,
    portableStatePersistence,
  );
}
