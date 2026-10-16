import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";

/**
 * For testing against the backend: EXPO_PUBLIC_DISABLE_LOCAL_STORAGE=true in .env.local stops the app
 * reading or saving anything on the phone, so every start is clean. Sign-in still persists (Clerk).
 */
export const LOCAL_STORAGE_DISABLED = process.env.EXPO_PUBLIC_DISABLE_LOCAL_STORAGE === "true";

if (__DEV__ && LOCAL_STORAGE_DISABLED) {
  console.warn("[storage] Local storage is off (EXPO_PUBLIC_DISABLE_LOCAL_STORAGE). Nothing is saved on this phone.");
}

/**
 * State that survives restarts, saved on the device under `key`.
 * `ready` is false until the saved value has loaded, so screens don't flash the defaults.
 * Saved objects are merged over `initial`, so fields added later get their defaults.
 * Going back to `initial` itself (the same value, as after clearSavedData) removes the saved copy, so
 * nothing lingers on the phone. With local storage off, it's plain in-memory state that starts from `initial`.
 */
export function usePersistedState<T>(key: string, initial: T): [T, Dispatch<SetStateAction<T>>, boolean] {
  const [value, setValue] = useState(initial);
  const [ready, setReady] = useState(LOCAL_STORAGE_DISABLED);
  const initialRef = useRef(initial);

  // Everything saved was just wiped (account deleted or signed out): forget it in memory too
  useEffect(() => {
    const reset = () => setValue(initialRef.current);
    clearListeners.add(reset);
    return () => {
      clearListeners.delete(reset);
    };
  }, []);

  useEffect(() => {
    if (LOCAL_STORAGE_DISABLED) return;
    let cancelled = false;
    AsyncStorage.getItem(key)
      .then((raw) => {
        if (cancelled || raw === null) return;
        const saved = JSON.parse(raw) as T;
        const base = initialRef.current;
        const isObject = (v: unknown) => typeof v === "object" && v !== null && !Array.isArray(v);
        setValue(isObject(base) && isObject(saved) ? { ...base, ...saved } : saved);
      })
      .catch(() => {
        // Unreadable storage: carry on with the defaults rather than blocking the app
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [key]);

  useEffect(() => {
    if (!ready || LOCAL_STORAGE_DISABLED) return;
    const save =
      value === initialRef.current ? AsyncStorage.removeItem(key) : AsyncStorage.setItem(key, JSON.stringify(value));
    save.catch(() => {});
  }, [key, ready, value]);

  return [value, setValue, ready];
}

/**
 * Saved items from earlier builds that nothing reads any more. "melfi:sessions" held sessions with
 * (sample) client names; "melfi:schedule" held the week, and "melfi:sessions:v2" sessions and booking
 * links, before they moved to the server.
 */
const RETIRED_KEYS = [
  "melfi:sessions",
  "melfi:schedule",
  "melfi:sessions:v2",
  "melfi:settings",
  // Booking links live on the backend now
  "melfi:booking-links",
];

/** Deletes retired saved items. Safe to run on every start: removing a missing key does nothing. */
export function clearRetiredStorage() {
  AsyncStorage.multiRemove(RETIRED_KEYS).catch(() => {
    // Not worth bothering anyone over; it's tried again next start
  });
}

/** Everything melfi saves on the phone, for wiping after the account is deleted */
const ACCOUNT_KEYS = [
  "melfi:profile",
  "melfi:calendars",
  "melfi:getting-started-dismissed",
  "melfi:notifications-seen",
];

/** Every usePersistedState on screen, so a wipe resets what's in memory as well as what's saved */
const clearListeners = new Set<() => void>();

/**
 * Removes all of melfi's saved data from this phone, and resets the same state in memory so the next
 * change doesn't write it back. Runs after the account is deleted and whenever someone signs out.
 */
export async function clearSavedData() {
  clearListeners.forEach((reset) => reset());
  await AsyncStorage.multiRemove([...ACCOUNT_KEYS, ...RETIRED_KEYS]).catch(() => {});
}
