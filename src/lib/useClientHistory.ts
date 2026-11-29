import { useCallback, useEffect, useRef, useState } from "react";

import { ApiError, useApi } from "@/api/client";
import { getClientSessions } from "@/api/sessions";
import { HISTORY_PAGE_SIZE, pastSessionFromApi, type PastSession } from "@/lib/clientHistory";
import { useSchedule } from "@/state/schedule";

type Status = "loading" | "ready" | "error";

const LOAD_PROBLEM = "We couldn't load their previous sessions.";

/**
 * A client's previous sessions from the backend, newest first, a page at a time. Nothing is kept once
 * the screen closes (client details stay in memory only, and only while they're needed).
 */
export function useClientHistory(clientId: string | undefined) {
  const api = useApi();
  const { placeById } = useSchedule();
  const [sessions, setSessions] = useState<PastSession[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [problem, setProblem] = useState<string>();
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  // Bumped by "Try again" to load the first page afresh
  const [attempt, setAttempt] = useState(0);

  // The latest place lookup, without refetching the history whenever the schedule reloads
  const places = useRef(placeById);
  useEffect(() => {
    places.current = placeById;
  });

  /** One page as the app shows it, and whether there may be more after it */
  const fetchPage = useCallback(
    async (id: string, before?: string) => {
      const page = await getClientSessions(api, id, { before, limit: HISTORY_PAGE_SIZE });
      return {
        mapped: page.map((s) => pastSessionFromApi(s, places.current(s.locationId))),
        more: page.length === HISTORY_PAGE_SIZE,
      };
    },
    [api],
  );

  // The first page, whenever the client changes or they try again
  useEffect(() => {
    if (!clientId) return;
    let live = true;
    fetchPage(clientId)
      .then(({ mapped, more }) => {
        if (!live) return;
        setSessions(mapped);
        setHasMore(more);
        setStatus("ready");
      })
      .catch((e: unknown) => {
        if (!live) return;
        setProblem(e instanceof ApiError ? e.message : LOAD_PROBLEM);
        setStatus("error");
      });
    return () => {
      live = false;
    };
  }, [clientId, fetchPage, attempt]);

  const retry = useCallback(() => {
    setStatus("loading");
    setProblem(undefined);
    setAttempt((n) => n + 1);
  }, []);

  const loadMore = useCallback(() => {
    const last = sessions[sessions.length - 1];
    if (!clientId || !hasMore || loadingMore || !last) return;
    setLoadingMore(true);
    fetchPage(clientId, last.startDateTime)
      .then(({ mapped, more }) => {
        setSessions((shown) => [...shown, ...mapped]);
        setHasMore(more);
      })
      // Stop asking rather than retry in a loop as they scroll; what's shown stays
      .catch(() => setHasMore(false))
      .finally(() => setLoadingMore(false));
  }, [clientId, fetchPage, hasMore, loadingMore, sessions]);

  return { sessions, status, problem, hasMore, loadingMore, loadMore, retry };
}
