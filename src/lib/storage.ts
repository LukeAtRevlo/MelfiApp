import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";

/**
 * State that survives restarts, saved on the device under `key`.
 * `ready` is false until the saved value has loaded, so screens don't flash the defaults.
 * Saved objects are merged over `initial`, so fields added later get their defaults.
 */
export function usePersistedState<T>(key: string, initial: T): [T, Dispatch<SetStateAction<T>>, boolean] {
  const [value, setValue] = useState(initial);
  const [ready, setReady] = useState(false);
  const initialRef = useRef(initial);

  useEffect(() => {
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
    if (ready) AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});
  }, [key, ready, value]);

  return [value, setValue, ready];
}
