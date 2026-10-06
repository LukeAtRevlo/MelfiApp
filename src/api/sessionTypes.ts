// /session-types: the kinds of session offered, in the therapist's order. The first is the usual one.
// Removing one archives it: past sessions keep pointing at it.

import type { ApiClient } from "@/api/client";

export type ApiSessionType = {
  id: string;
  name: string;
  durationMinutes: number;
  /** Whole pence, for display only (melfi doesn't take payment for sessions); null if not set */
  pricePence: number | null;
  /** 0 = first = the usual one */
  position: number;
  archived: boolean;
};

export type NewSessionType = { name: string; durationMinutes: number; pricePence?: number };

/** Send only what changes; `clearPrice: true` removes the price */
export type SessionTypeUpdate = Partial<NewSessionType> & { clearPrice?: boolean };

/** Active types in order (archived ones too, last, with `includeArchived`) */
export const getSessionTypes = (api: ApiClient, includeArchived = false) =>
  api.get<ApiSessionType[]>(`/session-types${includeArchived ? "?includeArchived=true" : ""}`);

/** Added at the end of the order */
export const createSessionType = (api: ApiClient, type: NewSessionType) =>
  api.post<ApiSessionType>("/session-types", type);

export const updateSessionType = (api: ApiClient, id: string, change: SessionTypeUpdate) =>
  api.patch<ApiSessionType>(`/session-types/${id}`, change);

/** Every active type exactly once, first = the usual one */
export const orderSessionTypes = (api: ApiClient, ids: string[]) =>
  api.put<ApiSessionType[]>("/session-types/order", { ids });

/** Archives it; the rest move up */
export const deleteSessionType = (api: ApiClient, id: string) => api.delete(`/session-types/${id}`);
