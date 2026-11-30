import { useAuth } from "@clerk/expo";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { ApiError, useApi } from "@/api/client";
import { dismissInsightItem } from "@/api/insights";
import { accountReady } from "@/api/me";
import { getUpdates, type ApiUpdates } from "@/api/updates";
import { usePersistedState } from "@/lib/storage";
import { buildUpdates, countUpdates, type UpdateEntry } from "@/lib/updatesView";
import { useNotifications } from "@/state/notifications";

type Loaded = {
  owner?: string;
  status: "idle" | "loading" | "loaded" | "failed";
  data?: ApiUpdates;
  problem?: string;
};

type UpdatesContextValue = {
  status: Loaded["status"];
  problem?: string;
  /** Needs you first, then what happened, newest first */
  entries: UpdateEntry[];
  /** For the bell and Today's card */
  unread: number;
  needsYou: number;
  isUnread: (key: string) => boolean;
  /** Everything showing counts as seen (opening Updates) */
  markAllSeen: () => void;
  /** "Keep it": gone straight away; comes back with a calm ApiError if the server says no */
  dismiss: (id: string) => Promise<void>;
  reload: () => Promise<void>;
};

const UpdatesContext = createContext<UpdatesContextValue | null>(null);

/**
 * The Updates list (the bell on Today), from GET /updates plus the phone's own items. In-app only:
 * nothing is pushed or shown on the lock screen. What's been seen is remembered on this phone as item
 * keys (session and link ids, never names). Privacy: the server sends client ids only.
 */
export function UpdatesProvider({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const api = useApi();
  const { notifications } = useNotifications();
  const [seenList, setSeenList] = usePersistedState("melfi:updates-seen", [] as string[]);
  const [loaded, setLoaded] = useState<Loaded>({ status: "idle" });
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  // Bumped on every load, so an older load's answer is ignored
  const generation = useRef(0);

  const load = useCallback(
    async (owner: string) => {
      const mine = ++generation.current;
      // Keep showing what's there while it refreshes
      setLoaded((current) => (current.owner === owner && current.data ? current : { owner, status: "loading" }));
      try {
        await accountReady(api, owner);
        const data = await getUpdates(api);
        if (generation.current === mine) setLoaded({ owner, status: "loaded", data });
      } catch (e) {
        if (generation.current !== mine) return;
        setLoaded((current) =>
          current.owner === owner && current.data
            ? current
            : {
                owner,
                status: "failed",
                problem: e instanceof ApiError ? e.message : "We couldn't load your updates. Please try again.",
              },
        );
      }
    },
    [api],
  );

  useEffect(() => {
    if (isLoaded && isSignedIn && userId) void load(userId);
  }, [isLoaded, isSignedIn, userId, load]);

  const reload = useCallback(async () => {
    if (userId) await load(userId);
  }, [userId, load]);

  const dismiss = useCallback(
    async (id: string) => {
      setDismissed((current) => new Set(current).add(id));
      try {
        await dismissInsightItem(api, id);
      } catch (e) {
        setDismissed((current) => {
          const next = new Set(current);
          next.delete(id);
          return next;
        });
        throw e;
      }
    },
    [api],
  );

  // Another account's updates are never shown
  const data = isSignedIn && loaded.owner === userId ? loaded.data : undefined;
  const entries = useMemo(() => buildUpdates(data, notifications, dismissed), [data, notifications, dismissed]);
  const seen = useMemo(() => new Set(seenList), [seenList]);

  // Remembers only what's showing now, so the list on the phone stays small
  const markAllSeen = useCallback(() => {
    const keys = entries.map((e) => e.key);
    setSeenList((previous) =>
      keys.length === previous.length && keys.every((k) => previous.includes(k)) ? previous : keys,
    );
  }, [entries, setSeenList]);

  const value = useMemo<UpdatesContextValue>(() => {
    const counts = countUpdates(entries, seen);
    return {
      status: isSignedIn && loaded.owner === userId ? loaded.status : "loading",
      problem: loaded.problem,
      entries,
      unread: counts.unread,
      needsYou: counts.needsYou,
      isUnread: (key) => !seen.has(key),
      markAllSeen,
      dismiss,
      reload,
    };
  }, [entries, seen, isSignedIn, loaded, userId, markAllSeen, dismiss, reload]);

  return <UpdatesContext.Provider value={value}>{children}</UpdatesContext.Provider>;
}

export function useUpdates() {
  const context = useContext(UpdatesContext);
  if (!context) throw new Error("useUpdates must be used inside UpdatesProvider");
  return context;
}
