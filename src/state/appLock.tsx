import * as LocalAuthentication from "expo-local-authentication";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState, Platform } from "react-native";

import { usePersistedState } from "@/lib/storage";

/** How long melfi can be in the background before it asks again (SH-24) */
export type LockAfter = 0 | 60 | 300;

type LockSettings = {
  enabled: boolean;
  lockAfterSeconds: LockAfter;
  /** The one-time "Lock melfi with Face ID?" (SH-25) has been shown */
  asked: boolean;
};

const DEFAULTS: LockSettings = { enabled: false, lockAfterSeconds: 60, asked: false };

/** What the phone can check with, in its own words: "Face ID", "Touch ID", "fingerprint", or "passcode" only */
type Method = { available: boolean; name: string };

type AppLockContextValue = {
  ready: boolean;
  enabled: boolean;
  lockAfterSeconds: LockAfter;
  asked: boolean;
  /** Locked right now: the lock screen shows */
  locked: boolean;
  /** melfi isn't in front (app switcher, a system prompt): the yellow cover shows */
  covered: boolean;
  method: Method;
  /** Asks for Face ID / fingerprint / passcode. True if it was them */
  unlock: () => Promise<boolean>;
  /** Turns the lock on after checking it works on this phone; false if they cancelled or it can't */
  enable: () => Promise<boolean>;
  disable: () => void;
  setLockAfter: (seconds: LockAfter) => void;
  markAsked: () => void;
};

const AppLockContext = createContext<AppLockContextValue | null>(null);

async function findMethod(): Promise<Method> {
  try {
    const level = await LocalAuthentication.getEnrolledLevelAsync();
    if (level === LocalAuthentication.SecurityLevel.NONE) return { available: false, name: "a passcode" };
    const biometric = level >= LocalAuthentication.SecurityLevel.BIOMETRIC_WEAK;
    const types = biometric ? await LocalAuthentication.supportedAuthenticationTypesAsync() : [];
    const face = types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION);
    const finger = types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT);
    if (Platform.OS === "ios") {
      return { available: true, name: face ? "Face ID" : finger ? "Touch ID" : "your passcode" };
    }
    return { available: true, name: finger ? "fingerprint" : face ? "face unlock" : "your screen lock" };
  } catch {
    return { available: false, name: "a passcode" };
  }
}

/**
 * App lock (TASKS section 9, APP-28, SH-24, SH-25, APP-29). melfi has no password, so this keeps
 * client names private on a phone someone else picks up. Off until the therapist turns it on. When on,
 * melfi starts locked and locks again after being in the background for the chosen time. The phone's
 * own Face ID, fingerprint or passcode does the checking; nothing about it leaves the phone.
 * Whatever the setting, melfi covers itself whenever it isn't in front, so the app switcher shows no names.
 */
export function AppLockProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings, ready] = usePersistedState<LockSettings>("melfi:app-lock", DEFAULTS);
  const [method, setMethod] = useState<Method>({ available: false, name: "Face ID" });
  // Starts locked; only matters once the lock is on (`locked` below)
  const [lockedFlag, setLockedFlag] = useState(true);
  const [covered, setCovered] = useState(AppState.currentState !== "active");
  const backgroundAt = useRef<number | null>(null);
  const checking = useRef(false);
  const latest = useRef(settings);
  useEffect(() => {
    latest.current = settings;
  });

  useEffect(() => {
    void findMethod().then(setMethod);
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      setCovered(state !== "active");
      if (state === "background") {
        backgroundAt.current = Date.now();
        return;
      }
      if (state !== "active") return;
      // Back in front: Face ID may have been set up or removed meanwhile
      void findMethod().then(setMethod);
      const away = backgroundAt.current;
      backgroundAt.current = null;
      const { enabled, lockAfterSeconds } = latest.current;
      // The Face ID prompt only makes melfi "inactive", never "background", so unlocking can't lock it again
      if (enabled && away !== null && Date.now() - away >= lockAfterSeconds * 1000) setLockedFlag(true);
    });
    return () => subscription.remove();
  }, []);

  const check = useCallback(async (promptMessage: string) => {
    if (checking.current) return false;
    checking.current = true;
    try {
      const result = await LocalAuthentication.authenticateAsync({ promptMessage, cancelLabel: "Cancel" });
      return result.success;
    } catch {
      return false;
    } finally {
      checking.current = false;
    }
  }, []);

  const unlock = useCallback(async () => {
    const ok = await check("Unlock melfi");
    if (ok) setLockedFlag(false);
    return ok;
  }, [check]);

  const enable = useCallback(async () => {
    const found = await findMethod();
    setMethod(found);
    if (!found.available) return false;
    const ok = await check("Turn on app lock");
    if (ok) {
      setLockedFlag(false);
      setSettings((current) => ({ ...current, enabled: true, asked: true }));
    }
    return ok;
  }, [check, setSettings]);

  const disable = useCallback(() => setSettings((current) => ({ ...current, enabled: false })), [setSettings]);
  const setLockAfter = useCallback(
    (seconds: LockAfter) => setSettings((current) => ({ ...current, lockAfterSeconds: seconds })),
    [setSettings],
  );
  const markAsked = useCallback(() => setSettings((current) => ({ ...current, asked: true })), [setSettings]);

  const value = useMemo<AppLockContextValue>(
    () => ({
      ready,
      enabled: settings.enabled,
      lockAfterSeconds: settings.lockAfterSeconds,
      asked: settings.asked,
      locked: settings.enabled && lockedFlag,
      covered,
      method,
      unlock,
      enable,
      disable,
      setLockAfter,
      markAsked,
    }),
    [ready, settings, lockedFlag, covered, method, unlock, enable, disable, setLockAfter, markAsked],
  );

  return <AppLockContext.Provider value={value}>{children}</AppLockContext.Provider>;
}

export function useAppLock() {
  const context = useContext(AppLockContext);
  if (!context) throw new Error("useAppLock must be used inside AppLockProvider");
  return context;
}

/** "Face ID" for iPhones with it; "fingerprint" etc. elsewhere; title case for headings */
export const methodTitle = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);
