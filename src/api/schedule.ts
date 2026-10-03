// /schedule and /schedule/overrides: the usual week, and one-off changes to single dates.
// Times are "H:mm" (sent as "HH:mm", which the backend also accepts). Days are "MONDAY"…"SUNDAY".

import type { ApiClient } from "@/api/client";

export const API_WEEKDAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"] as const;
export type ApiWeekday = (typeof API_WEEKDAYS)[number];

export type ApiSlot = { startTime: string; endTime: string; locationIds: string[] };

export type ApiSchedule = { id: string; slots: Record<ApiWeekday, ApiSlot[]> };

export type ApiOverride = {
  id: string;
  /** "YYYY-MM-DD" */
  date: string;
  /** A day off; slots is then empty */
  unavailable: boolean;
  reason: string | null;
  slots: ApiSlot[];
};

export type NewOverride = { date: string; unavailable: boolean; reason?: string; slots?: ApiSlot[] };

/** 404 until the therapist has saved a week */
export const getSchedule = (api: ApiClient) => api.get<ApiSchedule>("/schedule");

/** Replaces the whole week; send all seven days */
export const putSchedule = (api: ApiClient, slots: Record<ApiWeekday, ApiSlot[]>) =>
  api.put<ApiSchedule>("/schedule", { slots });

/** Both dates included; at most 366 days apart */
export const getOverrides = (api: ApiClient, from: string, to: string) =>
  api.get<ApiOverride[]>(`/schedule/overrides?from=${from}&to=${to}`);

/** 409 if that date already has one; delete it first */
export const createOverride = (api: ApiClient, override: NewOverride) =>
  api.post<ApiOverride>("/schedule/overrides", override);

export const deleteOverride = (api: ApiClient, id: string) => api.delete(`/schedule/overrides/${id}`);
