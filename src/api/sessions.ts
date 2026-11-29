// /sessions: booked appointments at exact times. Sessions can't overlap (409), unless one is cancelled.
// There's no DELETE: cancel with PATCH so the history is kept.
// Times come back in UTC ("…Z"); send them with an offset, e.g. from Date.toISOString().

import type { ApiClient } from "@/api/client";

export type ApiSessionStatus = "BOOKED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";

export type ApiSession = {
  id: string;
  clientId: string;
  locationId: string;
  /** May be an archived type; null if booked without one */
  sessionTypeId: string | null;
  startDateTime: string;
  endDateTime: string;
  status: ApiSessionStatus;
  /** Read-only. When the client's reminder went out (UTC), or null if it hasn't. Moving the session clears it */
  reminderSentAt: string | null;
  /**
   * Read-only. When the reminder will go out (UTC, 9am the day before in the therapist's time zone),
   * or null if none will: already sent, not BOOKED, booked after that 9am, or the day before has passed
   */
  reminderDueAt: string | null;
};

export type NewSession = {
  clientId: string;
  locationId: string;
  sessionTypeId?: string;
  startDateTime: string;
  endDateTime: string;
};

export type SessionUpdate = Partial<Pick<ApiSession, "locationId" | "startDateTime" | "endDateTime" | "status">> & {
  /** Only with status CANCELLED: true emails the client that it's cancelled; left out, they aren't told */
  notifyClient?: boolean;
};

/**
 * Sessions on these calendar dates (both included, at most 92 days), cancelled ones too.
 * `timeZone` (IANA, e.g. "Europe/London") decides where each day starts and ends.
 */
export const getSessions = (api: ApiClient, from: string, to: string, timeZone: string) =>
  api.get<ApiSession[]>(`/sessions?from=${from}&to=${to}&timeZone=${encodeURIComponent(timeZone)}`);

/**
 * One client's previous sessions (started before now), newest first, cancelled and did-not-attend too.
 * For the next page, pass the last one's startDateTime as `before`; fewer than `limit` back means no more.
 */
export const getClientSessions = (api: ApiClient, clientId: string, options: { before?: string; limit?: number } = {}) => {
  // By hand: React Native's URLSearchParams doesn't support everything on every version
  const query = [
    options.before && `before=${encodeURIComponent(options.before)}`,
    options.limit && `limit=${options.limit}`,
  ].filter(Boolean);
  const suffix = query.length ? `?${query.join("&")}` : "";
  return api.get<ApiSession[]>(`/clients/${encodeURIComponent(clientId)}/sessions${suffix}`);
};

/** 409 if the time overlaps another session */
export const createSession = (api: ApiClient, session: NewSession) => api.post<ApiSession>("/sessions", session);

/** To move, send both start and end. 409 if the new time overlaps another session */
export const updateSession = (api: ApiClient, id: string, change: SessionUpdate) =>
  api.patch<ApiSession>(`/sessions/${id}`, change);
