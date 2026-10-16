import { useAuth } from "@clerk/expo";
import { useCallback, useEffect, useMemo, useState } from "react";

import { ApiError, useApi } from "@/api/client";
import { getAvailability, type ApiFreeSlot, type AvailabilityQuery } from "@/api/availability";
import { toDateKey } from "@/lib/dates";

/** A free start time, in the phone's local time */
export type FreeTime = {
  /** "YYYY-MM-DD", local */
  date: string;
  /** Minutes since local midnight */
  minutes: number;
  /** The places this time can be at */
  placeIds: string[];
};

export type AvailabilityStatus = "loading" | "loaded" | "failed";

const toFreeTime = (slot: ApiFreeSlot): FreeTime => {
  const start = new Date(slot.start);
  return { date: toDateKey(start), minutes: start.getHours() * 60 + start.getMinutes(), placeIds: slot.locationIds };
};

type Result = { key: string; times?: FreeTime[]; problem?: string };

/**
 * Free start times from the backend's /availability, for a range of dates. It already takes the weekly
 * hours, one-off changes, booked sessions, buffer and daily limit into account. Pass `undefined` to wait
 * (e.g. until a session type is chosen). Asks again whenever the query or `version` changes.
 */
export function useAvailability(query: AvailabilityQuery | undefined, version = 0) {
  const api = useApi();
  const { userId } = useAuth();
  const [result, setResult] = useState<Result>({ key: "" });
  // A request is identified by what it asks for, so an old answer can't stand in for a new question
  const key = query ? JSON.stringify([userId, query, version]) : "";
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!query || !key) return;
    let current = true;
    getAvailability(api, query)
      .then((availability) => {
        if (current) setResult({ key, times: availability.days.flatMap((day) => day.slots.map(toFreeTime)) });
      })
      .catch((e: unknown) => {
        if (current) {
          setResult({
            key,
            problem: e instanceof ApiError ? e.message : "We couldn't find your free times. Please try again.",
          });
        }
      });
    return () => {
      current = false;
    };
    // query is captured through key, which changes whenever it does
  }, [api, key, attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  const status: AvailabilityStatus =
    result.key !== key || !key ? "loading" : result.times ? "loaded" : "failed";

  /** Free times grouped by local date */
  const byDate = useMemo(() => {
    const groups: Record<string, FreeTime[]> = {};
    if (result.key === key) for (const time of result.times ?? []) (groups[time.date] ??= []).push(time);
    return groups;
  }, [result, key]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return { status, byDate, problem: result.key === key ? result.problem : undefined, retry };
}
