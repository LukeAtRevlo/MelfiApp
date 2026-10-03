import { useAuth } from "@clerk/expo";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { ApiError, useApi, type ApiClient } from "@/api/client";
import { createLocation, getLocations } from "@/api/locations";
import { createOverride, deleteOverride, getOverrides, getSchedule, putSchedule } from "@/api/schedule";
import { defaultSchedule, type Place, type WeeklySchedule } from "@/data/schedule";
import { addDays, toDateKey } from "@/lib/dates";
import {
  daysFromApi,
  daysToApi,
  needsPlace,
  normaliseApiDays,
  normaliseApiOverride,
  overrideFromApi,
  overrideToApi,
  placeFromApi,
  placeToApi,
} from "@/lib/scheduleMapping";
import { usePersistedState } from "@/lib/storage";

/** Kept on the server: hours, one-off changes and places. Held in memory only */
type ServerPart = Pick<WeeklySchedule, "days" | "overrides" | "places">;

/** No endpoints for these yet, so they're saved on the phone */
type PhonePart = Pick<WeeklySchedule, "dailyCapacity" | "bufferMinutes" | "sessionTypes" | "cancellationHours">;

const phoneDefaults: PhonePart = {
  dailyCapacity: defaultSchedule.dailyCapacity,
  bufferMinutes: defaultSchedule.bufferMinutes,
  sessionTypes: defaultSchedule.sessionTypes,
  cancellationHours: defaultSchedule.cancellationHours,
};

const pickPhonePart = (s: WeeklySchedule): PhonePart => ({
  dailyCapacity: s.dailyCapacity,
  bufferMinutes: s.bufferMinutes,
  sessionTypes: s.sessionTypes,
  cancellationHours: s.cancellationHours,
});

/** What the server last confirmed, as JSON, to compare with what's on screen */
type Saved = { hasSchedule: boolean; days: string; overrides: Record<string, { id: string; json: string }> };

type LoadStatus = "idle" | "loading" | "loaded" | "failed";

type AccountState = { owner?: string; status: LoadStatus; server?: ServerPart; problem?: ScheduleProblem };

const idle: AccountState = { status: "idle" };
const loading: AccountState = { status: "loading" };

/** One-off changes are loaded from a week ago to just under a year ahead (the backend allows 366 days) */
const overrideRange = () => {
  const from = addDays(new Date(), -7);
  return { from: toDateKey(from), to: toDateKey(addDays(from, 365)) };
};

/** Why the schedule couldn't load or save, and what would fix it */
export type ScheduleProblem = { message: string; fix: "retry" | "add-place" };

const NEEDS_PLACE: ScheduleProblem = {
  message: "Add a place where you see clients, so your working hours can be saved.",
  fix: "add-place",
};
const problem = (message: string): ScheduleProblem => ({ message, fix: "retry" });

/** The server's places, week and one-off changes, plus a record of them to compare later edits with */
async function fetchSchedule(api: ApiClient): Promise<{ server: ServerPart; saved: Saved }> {
  const [locations, week] = await Promise.all([
    getLocations(api),
    getSchedule(api).catch((e: unknown) => {
      // Nothing saved yet: start from the usual defaults, sent with the first change
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    }),
  ]);
  const { from, to } = overrideRange();
  // Overrides need a saved week first
  const overrides = week ? await getOverrides(api, from, to) : [];

  return {
    server: {
      places: locations.map(placeFromApi),
      days: week ? daysFromApi(week) : defaultSchedule.days,
      overrides: Object.fromEntries(overrides.map((o) => [o.date, overrideFromApi(o)])),
    },
    saved: {
      hasSchedule: week !== null,
      days: week ? JSON.stringify(normaliseApiDays(week)) : "",
      overrides: Object.fromEntries(
        overrides.map((o) => [o.date, { id: o.id, json: JSON.stringify(normaliseApiOverride(o)) }]),
      ),
    },
  };
}

type ScheduleContextValue = {
  schedule: WeeklySchedule;
  updateSchedule: (change: (current: WeeklySchedule) => WeeklySchedule) => void;
  /** Adds a place on the server. Throws an ApiError with a calm message if it can't */
  addPlace: (place: Omit<Place, "id">) => Promise<Place>;
  /** Saved settings have loaded, and the server's schedule too once signed in (or failed to) */
  ready: boolean;
  /**
   * The server's hours, one-off changes and places are here. Until then `schedule` holds placeholder
   * defaults, which mustn't be shown as the therapist's own: wrap hours on screen in ScheduleGate.
   */
  loaded: boolean;
  /** Why the schedule couldn't load or save; changes on screen aren't saved meanwhile */
  problem?: ScheduleProblem;
  /** Load again after a failed load, or send unsaved changes again */
  retry: () => void;
};

const ScheduleContext = createContext<ScheduleContextValue | null>(null);

/**
 * The working week for the whole app. Hours, one-off changes and places come from the backend and
 * are kept in memory; each change is shown straight away, then the differences from what the server
 * last confirmed are sent one request at a time. Nothing is sent until the server's copy has loaded,
 * so the defaults can never overwrite a real week. Daily limit, buffer, session types and
 * cancellation notice stay on the phone until the backend has endpoints for them.
 */
export function ScheduleProvider({ children }: { children: ReactNode }) {
  const [phone, setPhone, phoneReady] = usePersistedState("melfi:settings", phoneDefaults);
  const { isLoaded, isSignedIn, userId } = useAuth();
  const api = useApi();

  // Tagged with the account it belongs to, so another account's week is never shown, even for a moment
  const [account, setAccount] = useState<AccountState>(idle);
  // Signed in but nothing yet for this account means it's on its way
  const mine = !isSignedIn ? idle : account.owner === userId ? account : loading;
  const { server, status, problem: currentProblem } = mine;
  const setProblem = useCallback((next: ScheduleProblem | undefined) => setAccount((a) => ({ ...a, problem: next })), []);

  // Latest values for the save queue, which runs outside React's render cycle
  const serverRef = useRef<ServerPart | undefined>(undefined);
  const savedRef = useRef<Saved>({ hasSchedule: false, days: "", overrides: {} });
  const queueRef = useRef<Promise<void>>(Promise.resolve());

  const showServer = useCallback((next: ServerPart) => {
    serverRef.current = next;
    setAccount((a) => ({ ...a, server: next }));
  }, []);

  const load = useCallback(
    (owner: string) => {
      serverRef.current = undefined;
      fetchSchedule(api)
        .then(({ server: loaded, saved }) => {
          savedRef.current = saved;
          serverRef.current = loaded;
          setAccount({ owner, status: "loaded", server: loaded });
        })
        .catch((e: unknown) => {
          const message = e instanceof ApiError ? e.message : "We couldn't load your schedule. Please try again.";
          setAccount({ owner, status: "failed", problem: problem(message) });
        });
    },
    [api],
  );

  // Signed in (or switched account): load. Signed out: drop what's held, so nothing more is sent.
  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn || !userId) {
      serverRef.current = undefined;
      savedRef.current = { hasSchedule: false, days: "", overrides: {} };
      return;
    }
    load(userId);
  }, [isLoaded, isSignedIn, userId, load]);

  /** Sends whatever differs from what the server last confirmed */
  const syncNow = useCallback(async () => {
    const desired = serverRef.current;
    if (!desired) return;
    const saved = savedRef.current;
    const placeIds = desired.places.map((p) => p.id);

    if (needsPlace([...desired.days, ...Object.values(desired.overrides)], placeIds)) {
      setProblem(NEEDS_PLACE);
      return;
    }

    try {
      const days = JSON.stringify(daysToApi(desired.days, placeIds));
      if (!saved.hasSchedule || days !== saved.days) {
        await putSchedule(api, daysToApi(desired.days, placeIds));
        saved.hasSchedule = true;
        saved.days = days;
      }

      for (const date of Object.keys(saved.overrides)) {
        if (date in desired.overrides) continue;
        await deleteOverride(api, saved.overrides[date].id);
        delete saved.overrides[date];
      }

      for (const [date, slots] of Object.entries(desired.overrides)) {
        const payload = overrideToApi(date, slots, placeIds);
        const json = JSON.stringify(payload);
        const existing = saved.overrides[date];
        if (existing?.json === json) continue;
        // No way to edit an override yet: replace it
        if (existing) {
          await deleteOverride(api, existing.id);
          delete saved.overrides[date];
        }
        const created = await createOverride(api, payload);
        saved.overrides[date] = { id: created.id, json };
      }

      setProblem(undefined);
    } catch (e) {
      setProblem(
        problem(
          e instanceof ApiError && !e.isOffline
            ? "Some changes to your schedule couldn't be saved. Please try again."
            : "We couldn't save your schedule just now. Check your connection and try again.",
        ),
      );
    }
  }, [api, setProblem]);

  const sync = useCallback(() => {
    queueRef.current = queueRef.current.then(syncNow);
  }, [syncNow]);

  const schedule = useMemo<WeeklySchedule>(
    () => ({ ...defaultSchedule, ...phone, ...(server ?? {}) }),
    [phone, server],
  );

  const updateSchedule = useCallback(
    (change: (current: WeeklySchedule) => WeeklySchedule) => {
      const current: WeeklySchedule = { ...defaultSchedule, ...phone, ...(serverRef.current ?? {}) };
      const next = change(current);
      setPhone(pickPhonePart(next));

      // Until the server's copy has loaded, hours can't change: sending them could overwrite it
      const loaded = serverRef.current;
      if (status !== "loaded" || !loaded) return;
      if (next.days === loaded.days && next.overrides === loaded.overrides) return;
      showServer({ ...loaded, days: next.days, overrides: next.overrides });
      sync();
    },
    [phone, setPhone, status, showServer, sync],
  );

  const addPlace = useCallback(
    async (place: Omit<Place, "id">) => {
      const created = placeFromApi(await createLocation(api, placeToApi(place)));
      const loaded = serverRef.current;
      if (loaded) {
        showServer({ ...loaded, places: [...loaded.places, created] });
        // Hours offer every place, so they're saved again with the new one (and any waiting on a place)
        sync();
      } else if (userId) {
        // Added while the schedule was still loading: load again so the new place is included
        load(userId);
      }
      return created;
    },
    [api, showServer, sync, userId, load],
  );

  const retry = useCallback(() => {
    if (status === "failed" && userId) load(userId);
    else sync();
  }, [status, userId, load, sync]);

  const ready = phoneReady && (!isSignedIn || status === "loaded" || status === "failed");

  const value = useMemo(
    () => ({ schedule, updateSchedule, addPlace, ready, loaded: status === "loaded", problem: currentProblem, retry }),
    [schedule, updateSchedule, addPlace, ready, status, currentProblem, retry],
  );

  return <ScheduleContext.Provider value={value}>{children}</ScheduleContext.Provider>;
}

export function useSchedule() {
  const context = useContext(ScheduleContext);
  if (!context) throw new Error("useSchedule must be used inside ScheduleProvider");
  return context;
}
