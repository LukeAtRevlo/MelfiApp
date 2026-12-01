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

import { ApiError, useApi } from "@/api/client";
import {
  dismissInsightItem,
  getInsights,
  rateSummary,
  type ApiInsights,
  type RatingReason,
  type SummaryRating,
} from "@/api/insights";
import { accountReady } from "@/api/me";
import { mergeNeedsYou, periodRange, type InsightPeriod, type NeedsYouEntry } from "@/lib/insightsView";
import { useNotifications } from "@/state/notifications";

/** While the summary is being written: how often to ask again, and how many times before giving up */
const POLL_EVERY_MS = 3_000;
const POLL_TRIES = 10;

type Loaded = {
  owner?: string;
  /** "from:to", so an answer for another period is never shown */
  key?: string;
  status: "idle" | "loading" | "loaded" | "failed";
  data?: ApiInsights;
  problem?: string;
  /** Still PENDING after every try: show the totals without a sentence, calmly */
  summaryGaveUp?: boolean;
};

type InsightsContextValue = {
  period: InsightPeriod;
  setPeriod: (period: InsightPeriod) => void;
  /** e.g. "This week · 24–30 November" */
  label: string;
  status: Loaded["status"];
  data?: ApiInsights;
  problem?: string;
  /** The summary is being written (show the breathing dot) */
  summaryPending: boolean;
  /** It took too long: show the totals on their own */
  summaryGaveUp: boolean;
  /** The server's items and the phone's (payment, trial, busy days), dismissed ones left out */
  needsYou: NeedsYouEntry[];
  /** For the tab's dot: server items plus phone ones not yet seen */
  needsYouCount: number;
  /** "Keep it" / "Done": gone straight away; comes back with a calm ApiError if the server says no */
  dismiss: (id: string) => Promise<void>;
  /**
   * Thumbs up or down on the AI summary showing (APP-33); null takes it back. Shows straight away;
   * comes back with a calm ApiError if the server says no (e.g. the summary was just rewritten)
   */
  rate: (rating: SummaryRating | null, reason?: RatingReason | null) => Promise<void>;
  /** Call when the tab is opened: marks the phone's items as seen */
  markSeen: () => void;
  /** Loads again, e.g. pull to refresh or opening the tab */
  reload: () => Promise<void>;
};

const InsightsContext = createContext<InsightsContextValue | null>(null);

/**
 * The Insights tab's data, from GET /insights. Privacy: the server sends client ids only; names are
 * filled in on screen from the in-memory client list. Nothing here is saved on the phone.
 */
export function InsightsProvider({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const api = useApi();
  const { notifications, isUnseen, markAllSeen } = useNotifications();

  const [period, setPeriod] = useState<InsightPeriod>("week");
  const range = periodRange(period);
  const rangeKey = `${range.from}:${range.to}`;

  const [loaded, setLoaded] = useState<Loaded>({ status: "idle" });
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const pollTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Bumped on every new load, so an older load's answers and retries are ignored
  const generation = useRef(0);

  const load = useCallback(
    async (owner: string, from: string, to: string) => {
      const key = `${from}:${to}`;
      const mine = ++generation.current;
      clearTimeout(pollTimer.current);
      setLoaded((current) =>
        // Keep showing what's there while it refreshes; only a new period starts from loading
        current.owner === owner && current.key === key && current.data
          ? current
          : { owner, key, status: "loading" },
      );

      const ask = async (tries: number): Promise<void> => {
        try {
          await accountReady(api, owner);
          const data = await getInsights(api, from, to);
          if (generation.current !== mine) return;
          const pending = data.summary.status === "PENDING";
          setLoaded({ owner, key, status: "loaded", data, summaryGaveUp: pending && tries >= POLL_TRIES });
          if (pending && tries < POLL_TRIES) {
            pollTimer.current = setTimeout(() => void ask(tries + 1), POLL_EVERY_MS);
          }
        } catch (e) {
          if (generation.current !== mine) return;
          setLoaded((current) =>
            // A retry that fails keeps what's already showing; the sentence just stops waiting
            current.data && current.key === key
              ? { ...current, summaryGaveUp: true }
              : {
                  owner,
                  key,
                  status: "failed",
                  problem: e instanceof ApiError ? e.message : "We couldn't load your insights. Please try again.",
                },
          );
        }
      };
      await ask(1);
    },
    [api],
  );

  // Signed in, or another period chosen: load it
  useEffect(() => {
    if (!isLoaded || !isSignedIn || !userId) return;
    const [from, to] = rangeKey.split(":");
    void load(userId, from, to);
  }, [isLoaded, isSignedIn, userId, rangeKey, load]);

  // Stop asking once nothing's listening
  useEffect(() => () => clearTimeout(pollTimer.current), []);

  const reload = useCallback(async () => {
    if (!userId) return;
    const [from, to] = rangeKey.split(":");
    await load(userId, from, to);
  }, [userId, rangeKey, load]);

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

  const rate = useCallback(
    async (rating: SummaryRating | null, reason: RatingReason | null = null) => {
      const summary = loaded.data?.summary;
      const [fromDate, toDate] = (loaded.key ?? "").split(":");
      if (!summary?.fingerprint || !fromDate || !toDate) return;
      const previous = { rating: summary.rating ?? null, ratingReason: summary.ratingReason ?? null };
      const show = (change: { rating: SummaryRating | null; ratingReason: RatingReason | null }) =>
        setLoaded((current) =>
          current.data && current.data.summary.fingerprint === summary.fingerprint
            ? { ...current, data: { ...current.data, summary: { ...current.data.summary, ...change } } }
            : current,
        );
      show({ rating, ratingReason: rating === "DOWN" ? reason : null });
      try {
        await rateSummary(api, {
          fromDate,
          toDate,
          fingerprint: summary.fingerprint,
          rating,
          reason: rating === "DOWN" ? reason : null,
        });
      } catch (e) {
        show(previous);
        throw e;
      }
    },
    [api, loaded.data?.summary, loaded.key],
  );

  // Another account's insights are never shown
  const mine = isSignedIn && loaded.owner === userId && loaded.key === rangeKey ? loaded : undefined;
  const data = mine?.data;

  const value = useMemo<InsightsContextValue>(() => {
    // Busy days are a pattern, shown in their own "Busy days ahead" card, not a decision to make
    const decisions = notifications.filter((n) => n.kind !== "over-limit");
    const needsYou = mergeNeedsYou(data?.needsYou ?? [], decisions, dismissed);
    const serverCount = needsYou.filter((entry) => entry.source === "server").length;
    const unseenCount = decisions.filter((n) => isUnseen(n.id)).length;
    return {
      period,
      setPeriod,
      label: range.label,
      status: mine?.status ?? "loading",
      data,
      problem: mine?.problem,
      summaryPending: data?.summary.status === "PENDING" && !mine?.summaryGaveUp,
      summaryGaveUp: !!mine?.summaryGaveUp,
      needsYou,
      needsYouCount: serverCount + unseenCount,
      dismiss,
      rate,
      markSeen: markAllSeen,
      reload,
    };
  }, [period, range.label, mine, data, notifications, dismissed, isUnseen, dismiss, rate, markAllSeen, reload]);

  return <InsightsContext.Provider value={value}>{children}</InsightsContext.Provider>;
}

export function useInsights() {
  const context = useContext(InsightsContext);
  if (!context) throw new Error("useInsights must be used inside InsightsProvider");
  return context;
}
