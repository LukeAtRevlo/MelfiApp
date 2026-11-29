import { useAuth } from "@clerk/expo";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { ApiError, useApi, type ApiClient } from "@/api/client";
import {
  createPlace,
  deletePlace,
  getPlaces,
  updatePlace,
  type PlaceUpdate,
} from "@/api/places";
import { accountReady } from "@/api/me";
import {
  deleteOverrideOn,
  getOverrides,
  getSchedule,
  patchSchedule,
  putOverride,
  putSchedule,
} from "@/api/schedule";
import {
  createSessionType,
  deleteSessionType,
  getSessionTypes,
  orderSessionTypes,
  updateSessionType,
  type SessionTypeUpdate,
} from "@/api/sessionTypes";
import {
  defaultSchedule,
  type Place,
  type SessionType,
  type WeeklySchedule,
} from "@/data/schedule";
import { addDays, toDateKey } from "@/lib/dates";
import {
  daysFromApi,
  daysToApi,
  needsPlace,
  normaliseApiDays,
  normaliseApiOverride,
  normaliseApiSettings,
  overrideFromApi,
  overrideToApi,
  placeFromApi,
  placeToApi,
  sessionTypeFromApi,
  settingsFromApi,
  settingsToApi,
  type ScheduleSettings,
} from "@/lib/scheduleMapping";
import { deviceTimeZone } from "@/lib/sessionMapping";
import { useSubscription } from "@/state/subscription";

/** Everything here comes from the server and is held in memory only */
type ServerPart = Pick<
  WeeklySchedule,
  "days" | "overrides" | "places" | "sessionTypes"
> &
  ScheduleSettings;

const pickSettings = (s: ScheduleSettings): ScheduleSettings => ({
  timeZone: s.timeZone,
  bufferMinutes: s.bufferMinutes,
  dailyCapacity: s.dailyCapacity,
  cancellationHours: s.cancellationHours,
  minimumNoticeHours: s.minimumNoticeHours,
});

/** A new account's settings: melfi's defaults, in the phone's time zone */
const firstSettings = (): ScheduleSettings => ({
  timeZone: deviceTimeZone(),
  bufferMinutes: defaultSchedule.bufferMinutes,
  dailyCapacity: defaultSchedule.dailyCapacity,
  cancellationHours: defaultSchedule.cancellationHours,
  minimumNoticeHours: defaultSchedule.minimumNoticeHours,
});

/** What a new account starts with, created once if there are no session types yet */
const FIRST_SESSION_TYPE = { name: "Session", durationMinutes: 50 };

/** What the server last confirmed, as JSON, to compare with what's on screen */
type Saved = {
  hasSchedule: boolean;
  days: string;
  settings: string;
  overrides: Record<string, string>;
};

const nothingSaved = (): Saved => ({
  hasSchedule: false,
  days: "",
  settings: "",
  overrides: {},
});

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
  message:
    "Add a place where you see clients, so your working hours can be saved.",
  fix: "add-place",
};
const problem = (message: string): ScheduleProblem => ({
  message,
  fix: "retry",
});

/** A new account's first session type, being created; shared so two loads at once don't make two */
let creatingFirstType:
  { owner: string; type: ReturnType<typeof createSessionType> } | undefined;

function createFirstSessionType(api: ApiClient, owner: string) {
  if (creatingFirstType?.owner === owner) return creatingFirstType.type;
  const entry = { owner, type: createSessionType(api, FIRST_SESSION_TYPE) };
  creatingFirstType = entry;
  entry.type.catch(() => {
    if (creatingFirstType === entry) creatingFirstType = undefined;
  });
  return entry.type;
}

/** The server's week, settings, places and one-off changes, plus a record of them to compare later edits with */
async function fetchSchedule(
  api: ApiClient,
  owner: string,
): Promise<{ server: ServerPart; archived: Place[]; saved: Saved }> {
  // The account exists before anything else is asked for (a new one is made on the first request)
  await accountReady(api, owner);
  const [places, week, types] = await Promise.all([
    getPlaces(api, true),
    getSchedule(api).catch((e: unknown) => {
      // Nothing saved yet: start from melfi's defaults, sent with the first change
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    }),
    getSessionTypes(api),
  ]);
  // A new account's first kind of session is made once they have access (see the provider): creating it
  // is a change, which the server refuses (402) before a trial has started
  const sessionTypes = types;
  const { from, to } = overrideRange();
  // Overrides need a saved week first
  const overrides = week ? await getOverrides(api, from, to) : [];

  return {
    archived: places.filter((p) => p.archived).map(placeFromApi),
    server: {
      places: places.filter((p) => !p.archived).map(placeFromApi),
      sessionTypes: sessionTypes.map(sessionTypeFromApi),
      days: week ? daysFromApi(week) : defaultSchedule.days,
      overrides: Object.fromEntries(
        overrides.map((o) => [o.date, overrideFromApi(o)]),
      ),
      ...(week
        ? settingsFromApi(week)
        : firstSettings()),
    },
    saved: {
      hasSchedule: week !== null,
      days: week ? JSON.stringify(normaliseApiDays(week)) : "",
      settings: week ? JSON.stringify(normaliseApiSettings(week)) : "",
      overrides: Object.fromEntries(
        overrides.map((o) => [o.date, JSON.stringify(normaliseApiOverride(o))]),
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
  /** Changes a session type's name or length */
  editSessionType: (
    id: string,
    change: { name?: string; minutes?: number },
  ) => Promise<void>;
  /** Removes (archives) a session type; past sessions keep it. The last one can't be removed */
  removeSessionType: (id: string) => Promise<void>;
  /** Makes it the usual session by moving it to the top */
  makeUsualSessionType: (id: string) => Promise<void>;
  /** Any place, including removed ones, e.g. to say where a past session was */
  placeById: (id: string) => Place | undefined;
  /** The server's schedule has loaded once signed in (or failed to) */
  ready: boolean;
  /**
   * The server's hours, settings, one-off changes and places are here. Until then `schedule` holds
   * placeholder defaults, which mustn't be shown as the therapist's own: wrap hours on screen in ScheduleGate.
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
 * The working week for the whole app: hours, settings (time zone, buffer, daily limit, cancellation
 * notice), one-off changes, places and session types, all from the backend and kept in memory. Each change
 * is shown straight away, then the differences from what the server last confirmed are sent one request at
 * a time. Nothing is sent until the server's copy has loaded, so the defaults can never overwrite a real week.
 */
export function ScheduleProvider({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const api = useApi();

  // Tagged with the account it belongs to, so another account's week is never shown, even for a moment
  const [account, setAccount] = useState<AccountState>(idle);
  // Signed in but nothing yet for this account means it's on its way
  const mine = !isSignedIn
    ? idle
    : account.owner === userId
      ? account
      : loading;
  const { server, status, problem: currentProblem, archived } = mine;
  const setProblem = useCallback(
    (next: ScheduleProblem | undefined) =>
      setAccount((a) => ({ ...a, problem: next })),
    [],
  );

  // Latest values for the save queue, which runs outside React's render cycle
  const serverRef = useRef<ServerPart | undefined>(undefined);
  const savedRef = useRef<Saved>(nothingSaved());
  const queueRef = useRef<Promise<unknown>>(Promise.resolve());

  const showServer = useCallback((next: ServerPart) => {
    serverRef.current = next;
    setAccount((a) => ({ ...a, server: next }));
  }, []);

  /** Sends whatever differs from what the server last confirmed. True once it all matches */
  const syncNow = useCallback(async (): Promise<boolean> => {
    const desired = serverRef.current;
    if (!desired) return false;
    const saved = savedRef.current;
    const placeIds = desired.places.map((p) => p.id);

    try {
      // Settings first: they need no place, and create the schedule if there isn't one yet
      const settings = settingsToApi(pickSettings(desired));
      if (JSON.stringify(settings) !== saved.settings) {
        // In a PATCH, a null limit means "unchanged"; removing the limit needs saying so
        const updated = await patchSchedule(api, {
          ...settings,
          ...(settings.dailySessionLimit === null && { clearDailySessionLimit: true }),
        });
        saved.settings = JSON.stringify(normaliseApiSettings(updated));
        if (!saved.hasSchedule) {
          saved.hasSchedule = true;
          saved.days = JSON.stringify(normaliseApiDays(updated));
        }
      }

      if (
        needsPlace(
          [...desired.days, ...Object.values(desired.overrides)],
          placeIds,
        )
      ) {
        setProblem(NEEDS_PLACE);
        return false;
      }

      const days = daysToApi(desired.days, placeIds);
      const daysJson = JSON.stringify(days);
      if (!saved.hasSchedule || daysJson !== saved.days) {
        await putSchedule(api, days);
        saved.hasSchedule = true;
        saved.days = daysJson;
      }

      for (const date of Object.keys(saved.overrides)) {
        if (date in desired.overrides) continue;
        await deleteOverrideOn(api, date);
        delete saved.overrides[date];
      }

      for (const [date, slots] of Object.entries(desired.overrides)) {
        const payload = overrideToApi(date, slots, placeIds);
        const json = JSON.stringify(payload);
        if (saved.overrides[date] === json) continue;
        await putOverride(api, payload);
        saved.overrides[date] = json;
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

  const load = useCallback(
    (owner: string) => {
      serverRef.current = undefined;
      return fetchSchedule(api, owner)
        .then(({ server: loaded, archived: removed, saved }) => {
          savedRef.current = saved;
          serverRef.current = loaded;
          setAccount({
            owner,
            status: "loaded",
            server: loaded,
            archived: removed,
          });
          // Settings the app reads differently from how they're stored (e.g. a server that doesn't send
          // minimum notice yet): save what the app shows
          if (
            saved.hasSchedule &&
            JSON.stringify(settingsToApi(pickSettings(loaded))) !==
              saved.settings
          )
            void sync();
        })
        .catch((e: unknown) => {
          const message =
            e instanceof ApiError
              ? e.message
              : "We couldn't load your schedule. Please try again.";
          setAccount({ owner, status: "failed", problem: problem(message) });
        });
    },
    [api, sync],
  );

  // Signed in (or switched account): load. Signed out: drop what's held, so nothing more is sent.
  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn || !userId) {
      serverRef.current = undefined;
      savedRef.current = nothingSaved();
      return;
    }
    void load(userId);
  }, [isLoaded, isSignedIn, userId, load]);

  const schedule = useMemo<WeeklySchedule>(
    () => ({ ...defaultSchedule, ...(server ?? {}) }),
    [server],
  );

  const updateSchedule = useCallback(
    (change: (current: WeeklySchedule) => WeeklySchedule) => {
      // Until the server's copy has loaded, nothing can change: sending it could overwrite the real week
      const loaded = serverRef.current;
      if (status !== "loaded" || !loaded) return;
      const next = change({ ...defaultSchedule, ...loaded });
      const settingsChanged =
        JSON.stringify(pickSettings(next)) !==
        JSON.stringify(pickSettings(loaded));
      if (
        next.days === loaded.days &&
        next.overrides === loaded.overrides &&
        !settingsChanged
      )
        return;
      showServer({
        ...loaded,
        ...pickSettings(next),
        days: next.days,
        overrides: next.overrides,
      });
      void sync();
    },
    [status, showServer, sync],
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
        void load(userId);
      }
      return created;
    },
    [api, showServer, sync, userId, load],
  );

  const editPlace = useCallback(
    async (id: string, change: PlaceUpdate) => {
      const updated = placeFromApi(await updatePlace(api, id, change));
      const loaded = serverRef.current;
      if (loaded)
        showServer({
          ...loaded,
          places: loaded.places.map((p) => (p.id === id ? updated : p)),
        });
    },
    [api, showServer],
  );

  const canRemovePlace = useCallback(
    (id: string) => {
      const loaded = serverRef.current ?? server;
      if (!loaded) return false;
      const othersLeft = loaded.places.some((p) => p.id !== id);
      return (
        othersLeft ||
        !needsPlace([...loaded.days, ...Object.values(loaded.overrides)], [])
      );
    },
    [server],
  );

  const removePlace = useCallback(
    async (id: string) => {
      const loaded = serverRef.current;
      const place = loaded?.places.find((p) => p.id === id);
      if (!loaded || !place) return;
      if (!canRemovePlace(id)) {
        throw new ApiError(
          400,
          "Your hours need at least one place. Add another place before removing this one.",
        );
      }

      // The backend won't remove a place that hours still use, and hours offer every place:
      // save the hours without it first, then remove it
      showServer({
        ...loaded,
        places: loaded.places.filter((p) => p.id !== id),
      });
      const saved = await sync();
      const reloadTruth = () => {
        if (userId) void load(userId);
      };
      if (!saved) {
        reloadTruth();
        throw new ApiError(
          0,
          "We couldn't update your hours, so the place wasn't removed. Please try again.",
        );
      }
      try {
        await deletePlace(api, id);
        setAccount((a) => ({ ...a, archived: [...(a.archived ?? []), place] }));
      } catch (e) {
        reloadTruth();
        if (e instanceof ApiError && e.status === 409) {
          throw new ApiError(
            409,
            "This place is still used on some dates in your hours. Change those days first.",
          );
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

  // Every account needs at least one kind of session to book. A new account gets one as soon as it has
  // access (straight after starting the trial), not before, so nothing is saved while on the paywall.
  const { status: access } = useSubscription();
  const needsFirstType = status === "loaded" && server?.sessionTypes.length === 0;
  useEffect(() => {
    if (!needsFirstType || access !== "active" || !userId) return;
    createFirstSessionType(api, userId)
      .then((created) => showTypes([sessionTypeFromApi(created)]))
      .catch(() => {
        // Not yet allowed or offline: tried again the next time access or the schedule changes
      });
  }, [needsFirstType, access, userId, api, showTypes]);

  const addSessionType = useCallback(
    async (type: Omit<SessionType, "id">) => {
      const created = sessionTypeFromApi(
        await createSessionType(api, {
          name: type.name,
          durationMinutes: type.minutes,
        }),
      );
      showTypes([...(serverRef.current?.sessionTypes ?? []), created]);
    },
    [api, showTypes],
  );

  const editSessionType = useCallback(
    async (id: string, change: { name?: string; minutes?: number }) => {
      const update: SessionTypeUpdate = {
        ...(change.name !== undefined && { name: change.name }),
        ...(change.minutes !== undefined && {
          durationMinutes: change.minutes,
        }),
      };
      const updated = sessionTypeFromApi(
        await updateSessionType(api, id, update),
      );
      showTypes(
        (serverRef.current?.sessionTypes ?? []).map((t) =>
          t.id === id ? updated : t,
        ),
      );
    },
    [api, showTypes],
  );

  const removeSessionType = useCallback(
    async (id: string) => {
      const current = serverRef.current?.sessionTypes ?? [];
      if (current.length <= 1)
        throw new ApiError(400, "You need at least one kind of session.");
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
    (id: string) =>
      server?.places.find((p) => p.id === id) ??
      archived?.find((p) => p.id === id),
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

  const ready = !isSignedIn || status === "loaded" || status === "failed";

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
    [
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
      status,
      currentProblem,
      retry,
      reload,
    ],
  );

  return (
    <ScheduleContext.Provider value={value}>
      {children}
    </ScheduleContext.Provider>
  );
}

export function useSchedule() {
  const context = useContext(ScheduleContext);
  if (!context)
    throw new Error("useSchedule must be used inside ScheduleProvider");
  return context;
}
