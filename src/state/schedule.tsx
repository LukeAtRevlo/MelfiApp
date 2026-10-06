import { useAuth } from "@clerk/expo";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { ApiError, useApi, type ApiClient } from "@/api/client";
import { createPlace, deletePlace, getPlaces, updatePlace, type PlaceUpdate } from "@/api/places";
import {
  createSessionType,
  deleteSessionType,
  getSessionTypes,
  orderSessionTypes,
  updateSessionType,
  type SessionTypeUpdate,
} from "@/api/sessionTypes";
import { createOverride, deleteOverride, getOverrides, getSchedule, putSchedule } from "@/api/schedule";
import { defaultSchedule, type Place, type SessionType, type WeeklySchedule } from "@/data/schedule";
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
  sessionTypeFromApi,
} from "@/lib/scheduleMapping";
import { usePersistedState } from "@/lib/storage";

/** Kept on the server: hours, one-off changes, places and session types. Held in memory only */
type ServerPart = Pick<WeeklySchedule, "days" | "overrides" | "places" | "sessionTypes">;

/** No endpoints for these yet (PATCH /schedule), so they're saved on the phone */
type PhonePart = Pick<WeeklySchedule, "dailyCapacity" | "bufferMinutes" | "cancellationHours">;

const phoneDefaults: PhonePart = {
  dailyCapacity: defaultSchedule.dailyCapacity,
  bufferMinutes: defaultSchedule.bufferMinutes,
  cancellationHours: defaultSchedule.cancellationHours,
};

const pickPhonePart = (s: WeeklySchedule): PhonePart => ({
  dailyCapacity: s.dailyCapacity,
  bufferMinutes: s.bufferMinutes,
  cancellationHours: s.cancellationHours,
});

/** What a new account starts with, created once if there are no session types yet */
const FIRST_SESSION_TYPE = { name: "Session", durationMinutes: 50 };

/** What the server last confirmed, as JSON, to compare with what's on screen */
type Saved = { hasSchedule: boolean; days: string; overrides: Record<string, { id: string; json: string }> };

type LoadStatus = "idle" | "loading" | "loaded" | "failed";

type AccountState = {
  owner?: string;
  status: LoadStatus;
  server?: ServerPart;
  /** Removed places, kept so past sessions can still say where they were */
  archived?: Place[];
  problem?: ScheduleProblem;
};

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
async function fetchSchedule(api: ApiClient): Promise<{ server: ServerPart; archived: Place[]; saved: Saved }> {
  const [places, week, types] = await Promise.all([
    getPlaces(api, true),
    getSchedule(api).catch((e: unknown) => {
      // Nothing saved yet: start from the usual defaults, sent with the first change
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    }),
    getSessionTypes(api),
  ]);
  // Every account needs at least one kind of session to book
  const sessionTypes = types.length > 0 ? types : [await createSessionType(api, FIRST_SESSION_TYPE)];
  const { from, to } = overrideRange();
  // Overrides need a saved week first
  const overrides = week ? await getOverrides(api, from, to) : [];

  return {
    archived: places.filter((p) => p.archived).map(placeFromApi),
    server: {
      places: places.filter((p) => !p.archived).map(placeFromApi),
      sessionTypes: sessionTypes.map(sessionTypeFromApi),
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
  /** Renames a place or changes its address. Throws an ApiError with a calm message if it can't */
  editPlace: (id: string, change: PlaceUpdate) => Promise<void>;
  /**
   * Removes (archives) a place: first takes it out of the hours, then removes it. Throws an ApiError with
   * a calm message if it can't, e.g. it's the only place and there are hours that need one.
   */
  removePlace: (id: string) => Promise<void>;
  /** Whether a place can be removed now: not the last one while there are hours to offer it in */
  canRemovePlace: (id: string) => boolean;
  /** Adds a session type at the end of the list. Throws an ApiError with a calm message if it can't */
  addSessionType: (type: Omit<SessionType, "id">) => Promise<void>;
  /** Changes a session type's name, length or price (`pricePence: null` removes the price) */
  editSessionType: (id: string, change: { name?: string; minutes?: number; pricePence?: number | null }) => Promise<void>;
  /** Removes (archives) a session type; past sessions keep it. The last one can't be removed */
  removeSessionType: (id: string) => Promise<void>;
  /** Makes it the usual session by moving it to the top */
  makeUsualSessionType: (id: string) => Promise<void>;
  /** Any place, including removed ones, e.g. to say where a past session was */
  placeById: (id: string) => Place | undefined;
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
  /** Loads everything from the server again, e.g. pull to refresh. Resolves once it's back */
  reload: () => Promise<void>;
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
  const { server, status, problem: currentProblem, archived } = mine;
  const setProblem = useCallback((next: ScheduleProblem | undefined) => setAccount((a) => ({ ...a, problem: next })), []);

  // Latest values for the save queue, which runs outside React's render cycle
  const serverRef = useRef<ServerPart | undefined>(undefined);
  const savedRef = useRef<Saved>({ hasSchedule: false, days: "", overrides: {} });
  const queueRef = useRef<Promise<unknown>>(Promise.resolve());

  const showServer = useCallback((next: ServerPart) => {
    serverRef.current = next;
    setAccount((a) => ({ ...a, server: next }));
  }, []);

  const load = useCallback(
    (owner: string) => {
      serverRef.current = undefined;
      return fetchSchedule(api)
        .then(({ server: loaded, archived: removed, saved }) => {
          savedRef.current = saved;
          serverRef.current = loaded;
          setAccount({ owner, status: "loaded", server: loaded, archived: removed });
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

  /** Sends whatever differs from what the server last confirmed. True once it all matches */
  const syncNow = useCallback(async (): Promise<boolean> => {
    const desired = serverRef.current;
    if (!desired) return false;
    const saved = savedRef.current;
    const placeIds = desired.places.map((p) => p.id);

    if (needsPlace([...desired.days, ...Object.values(desired.overrides)], placeIds)) {
      setProblem(NEEDS_PLACE);
      return false;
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
      return true;
    } catch (e) {
      setProblem(
        problem(
          e instanceof ApiError && !e.isOffline
            ? "Some changes to your schedule couldn't be saved. Please try again."
            : "We couldn't save your schedule just now. Check your connection and try again.",
        ),
      );
      return false;
    }
  }, [api, setProblem]);

  /** Queues a save after any already waiting; resolves true once everything matches the server */
  const sync = useCallback(() => {
    const run = queueRef.current.then(syncNow);
    queueRef.current = run;
    return run;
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
      void sync();
    },
    [phone, setPhone, status, showServer, sync],
  );

  const addPlace = useCallback(
    async (place: Omit<Place, "id">) => {
      const created = placeFromApi(await createPlace(api, placeToApi(place)));
      const loaded = serverRef.current;
      if (loaded) {
        showServer({ ...loaded, places: [...loaded.places, created] });
        // Hours offer every place, so they're saved again with the new one (and any waiting on a place)
        void sync();
      } else if (userId) {
        // Added while the schedule was still loading: load again so the new place is included
        load(userId);
      }
      return created;
    },
    [api, showServer, sync, userId, load],
  );

  const editPlace = useCallback(
    async (id: string, change: PlaceUpdate) => {
      const updated = placeFromApi(await updatePlace(api, id, change));
      const loaded = serverRef.current;
      if (loaded) showServer({ ...loaded, places: loaded.places.map((p) => (p.id === id ? updated : p)) });
    },
    [api, showServer],
  );

  const canRemovePlace = useCallback(
    (id: string) => {
      const loaded = serverRef.current ?? server;
      if (!loaded) return false;
      const othersLeft = loaded.places.some((p) => p.id !== id);
      return othersLeft || !needsPlace([...loaded.days, ...Object.values(loaded.overrides)], []);
    },
    [server],
  );

  const removePlace = useCallback(
    async (id: string) => {
      const loaded = serverRef.current;
      const place = loaded?.places.find((p) => p.id === id);
      if (!loaded || !place) return;
      if (!canRemovePlace(id)) {
        throw new ApiError(400, "Your hours need at least one place. Add another place before removing this one.");
      }

      // The backend won't remove a place that hours still use, and hours offer every place:
      // save the hours without it first, then remove it
      showServer({ ...loaded, places: loaded.places.filter((p) => p.id !== id) });
      const saved = await sync();
      const reloadTruth = () => {
        if (userId) load(userId);
      };
      if (!saved) {
        reloadTruth();
        throw new ApiError(0, "We couldn't update your hours, so the place wasn't removed. Please try again.");
      }
      try {
        await deletePlace(api, id);
        setAccount((a) => ({ ...a, archived: [...(a.archived ?? []), place] }));
      } catch (e) {
        reloadTruth();
        if (e instanceof ApiError && e.status === 409) {
          throw new ApiError(409, "This place is still used on some dates in your hours. Change those days first.");
        }
        throw e;
      }
    },
    [api, canRemovePlace, showServer, sync, userId, load],
  );

  /** Replaces the session types shown with the server's latest list */
  const showTypes = useCallback(
    (sessionTypes: SessionType[]) => {
      const loaded = serverRef.current;
      if (loaded) showServer({ ...loaded, sessionTypes });
    },
    [showServer],
  );

  const addSessionType = useCallback(
    async (type: Omit<SessionType, "id">) => {
      const created = sessionTypeFromApi(
        await createSessionType(api, {
          name: type.name,
          durationMinutes: type.minutes,
          ...(type.pricePence !== undefined && { pricePence: type.pricePence }),
        }),
      );
      showTypes([...(serverRef.current?.sessionTypes ?? []), created]);
    },
    [api, showTypes],
  );

  const editSessionType = useCallback(
    async (id: string, change: { name?: string; minutes?: number; pricePence?: number | null }) => {
      const update: SessionTypeUpdate = {
        ...(change.name !== undefined && { name: change.name }),
        ...(change.minutes !== undefined && { durationMinutes: change.minutes }),
        ...(change.pricePence === null ? { clearPrice: true } : change.pricePence !== undefined && { pricePence: change.pricePence }),
      };
      const updated = sessionTypeFromApi(await updateSessionType(api, id, update));
      showTypes((serverRef.current?.sessionTypes ?? []).map((t) => (t.id === id ? updated : t)));
    },
    [api, showTypes],
  );

  const removeSessionType = useCallback(
    async (id: string) => {
      const current = serverRef.current?.sessionTypes ?? [];
      if (current.length <= 1) throw new ApiError(400, "You need at least one kind of session.");
      await deleteSessionType(api, id);
      showTypes(current.filter((t) => t.id !== id));
    },
    [api, showTypes],
  );

  const makeUsualSessionType = useCallback(
    async (id: string) => {
      const current = serverRef.current?.sessionTypes ?? [];
      const ids = [id, ...current.map((t) => t.id).filter((t) => t !== id)];
      const ordered = await orderSessionTypes(api, ids);
      showTypes(ordered.map(sessionTypeFromApi));
    },
    [api, showTypes],
  );

  const placeById = useCallback(
    (id: string) => server?.places.find((p) => p.id === id) ?? archived?.find((p) => p.id === id),
    [server, archived],
  );

  const retry = useCallback(() => {
    if (status === "failed" && userId) void load(userId);
    else void sync();
  }, [status, userId, load, sync]);

  // Saves anything waiting first, so a reload can't bring back what's just been changed
  const reload = useCallback(async () => {
    if (!userId) return;
    await queueRef.current;
    await load(userId);
  }, [userId, load]);

  const ready = phoneReady && (!isSignedIn || status === "loaded" || status === "failed");

  const value = useMemo(
    () => ({
      schedule,
      updateSchedule,
      addPlace,
      editPlace,
      removePlace,
      canRemovePlace,
      addSessionType,
      editSessionType,
      removeSessionType,
      makeUsualSessionType,
      placeById,
      ready,
      loaded: status === "loaded",
      problem: currentProblem,
      retry,
      reload,
    }),
    [schedule, updateSchedule, addPlace, editPlace, removePlace, canRemovePlace, addSessionType, editSessionType, removeSessionType, makeUsualSessionType, placeById, ready, status, currentProblem, retry, reload],
  );

  return <ScheduleContext.Provider value={value}>{children}</ScheduleContext.Provider>;
}

export function useSchedule() {
  const context = useContext(ScheduleContext);
  if (!context) throw new Error("useSchedule must be used inside ScheduleProvider");
  return context;
}
