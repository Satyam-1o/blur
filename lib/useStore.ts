"use client";

import { useSyncExternalStore } from "react";
import {
  getServerStoreSnapshot,
  getStoreSnapshot,
  subscribeStore,
  type AppStore,
} from "./storage";

/** Subscribe to the persisted app store (name, best score, history). */
export function useStore(): AppStore {
  return useSyncExternalStore(subscribeStore, getStoreSnapshot, getServerStoreSnapshot);
}