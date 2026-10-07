import { useSyncExternalStore } from 'react'
import type { StoreApi } from 'zustand/vanilla'

/**
 * React binding for a vanilla zustand store. Unlike zustand's `create`, the server snapshot is the
 * *current* state, so each prerendered route renders its own state (and hydration sees the same).
 */
export function bindStore<S>(store: StoreApi<S>) {
  return Object.assign(<T>(selector: (s: S) => T): T => {
    const get = () => selector(store.getState())
    return useSyncExternalStore(store.subscribe, get, get)
  }, store)
}
